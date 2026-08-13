import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { stockAdjustSchema } from "@/lib/validations/part";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const { id } = await params;
    const body = await req.json();
    const { qty, note } = stockAdjustSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const part = await tx.part.findFirst({ where: { id, tenantId } });
      if (!part) throw new Error("Part not found");

      const newQty = part.stockQty + qty;
      if (newQty < 0) throw new Error("Stock cannot go below zero");

      const updated = await tx.part.update({
        where: { id },
        data: { stockQty: newQty },
      });

      const movement = await tx.stockMovement.create({
        data: {
          tenantId,
          partId: id,
          userId,
          type: qty > 0 ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT",
          qty: Math.abs(qty),
          qtyBefore: part.stockQty,
          qtyAfter: newQty,
          note,
          referenceType: "Manual",
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "STOCK_ADJUSTMENT",
          entityType: "Part",
          entityId: id,
          before: { stockQty: part.stockQty },
          after: { stockQty: newQty, adjustment: qty, note },
        },
      });

      return { part: updated, movement };
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
