import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { purchaseOrderSchema } from "@/lib/validations/purchase-order";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId } = await getTenantContext();
    const { id } = await params;

    const order = await prisma.purchaseOrder.findFirst({
      where: { id, tenantId },
      include: {
        supplier: true,
        user: { select: { name: true } },
        items: {
          include: { part: { select: { id: true, sku: true, name: true, stockQty: true } } },
        },
      },
    });

    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(order);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const { id } = await params;
    const body = await req.json();
    const data = purchaseOrderSchema.parse(body);

    const existing = await prisma.purchaseOrder.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (existing.status !== "DRAFT") {
      return NextResponse.json({ error: "Only draft POs can be edited" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const partIds = data.items.map((i) => i.partId);
      const parts = await tx.part.findMany({ where: { tenantId, id: { in: partIds } } });
      const partsMap = new Map(parts.map((p) => [p.id, p]));

      let subtotal = 0;
      const itemsWithTotals = data.items.map((item) => {
        if (!partsMap.has(item.partId)) throw new Error(`Part ${item.partId} not found`);
        const lineTotal = item.unitCost * item.qty;
        subtotal += lineTotal;
        return { partId: item.partId, qty: item.qty, unitCost: item.unitCost, lineTotal };
      });

      const taxAmount = subtotal * (data.tax / 100);
      const total = subtotal + taxAmount;

      await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });

      return tx.purchaseOrder.update({
        where: { id },
        data: {
          supplierId: data.supplierId || null,
          notes: data.notes,
          subtotal,
          tax: taxAmount,
          total,
          items: { create: itemsWithTotals },
        },
        include: {
          items: { include: { part: { select: { name: true, sku: true } } } },
          supplier: { select: { name: true } },
        },
      });
    });

    return NextResponse.json(updated);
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
