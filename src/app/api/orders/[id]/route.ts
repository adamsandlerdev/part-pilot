import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { salesOrderSchema } from "@/lib/validations/order";
import { generateOrderNumber } from "@/lib/utils";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId } = await getTenantContext();
    const { id } = await params;

    const order = await prisma.salesOrder.findFirst({
      where: { id, tenantId },
      include: {
        customer: true,
        user: { select: { name: true } },
        items: {
          include: {
            part: { select: { id: true, sku: true, name: true, sellingPrice: true, stockQty: true } },
          },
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
    const data = salesOrderSchema.parse(body);

    const existing = await prisma.salesOrder.findFirst({
      where: { id, tenantId },
      include: { items: true },
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (existing.status !== "DRAFT") {
      return NextResponse.json({ error: "Only draft orders can be edited" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const partIds = data.items.map((i) => i.partId);
      const parts = await tx.part.findMany({
        where: { tenantId, id: { in: partIds }, isActive: true },
      });
      const partsMap = new Map(parts.map((p) => [p.id, p]));

      let subtotal = 0;
      const itemsWithTotals = data.items.map((item) => {
        const part = partsMap.get(item.partId)!;
        if (!part) throw new Error(`Part ${item.partId} not found or inactive`);
        const unitPrice = Number(part.sellingPrice);
        const lineTotal = unitPrice * item.qty * (1 - item.discount / 100);
        subtotal += lineTotal;
        return { partId: item.partId, qty: item.qty, unitPrice, discount: item.discount, lineTotal };
      });

      const discountAmount = subtotal * (data.discount / 100);
      const afterDiscount = subtotal - discountAmount;
      const taxAmount = afterDiscount * (data.tax / 100);
      const total = afterDiscount + taxAmount;

      await tx.salesOrderItem.deleteMany({ where: { salesOrderId: id } });

      return tx.salesOrder.update({
        where: { id },
        data: {
          customerId: data.customerId || null,
          vehicleId: data.vehicleId || null,
          notes: data.notes,
          discount: data.discount,
          subtotal,
          tax: taxAmount,
          total,
          items: { create: itemsWithTotals },
        },
        include: {
          items: { include: { part: { select: { name: true, sku: true } } } },
          customer: { select: { name: true } },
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
