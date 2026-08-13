import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { purchaseOrderSchema } from "@/lib/validations/purchase-order";
import { generateOrderNumber } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { tenantId } = await getTenantContext();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");

    const where = {
      tenantId,
      ...(search && {
        OR: [
          { orderNumber: { contains: search, mode: "insensitive" as const } },
          { supplier: { name: { contains: search, mode: "insensitive" as const } } },
        ],
      }),
      ...(status && { status: status as "DRAFT" | "ORDERED" | "RECEIVED" | "CANCELLED" }),
    };

    const [orders, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where,
        include: {
          supplier: { select: { id: true, name: true } },
          user: { select: { name: true } },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.purchaseOrder.count({ where }),
    ]);

    return NextResponse.json({ orders, total, page, pageSize });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const body = await req.json();
    const data = purchaseOrderSchema.parse(body);

    const order = await prisma.$transaction(async (tx) => {
      const partIds = data.items.map((i) => i.partId);
      const parts = await tx.part.findMany({
        where: { tenantId, id: { in: partIds } },
      });
      const partsMap = new Map(parts.map((p) => [p.id, p]));

      for (const item of data.items) {
        if (!partsMap.has(item.partId)) {
          throw new Error(`Part ${item.partId} not found`);
        }
      }

      let subtotal = 0;
      const itemsWithTotals = data.items.map((item) => {
        const lineTotal = item.unitCost * item.qty;
        subtotal += lineTotal;
        return { partId: item.partId, qty: item.qty, unitCost: item.unitCost, lineTotal };
      });

      const taxAmount = subtotal * (data.tax / 100);
      const total = subtotal + taxAmount;
      const orderNumber = generateOrderNumber("PO");

      const created = await tx.purchaseOrder.create({
        data: {
          tenantId,
          userId,
          supplierId: data.supplierId || null,
          orderNumber,
          status: "DRAFT",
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

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "CREATE_PO",
          entityType: "PurchaseOrder",
          entityId: created.id,
          after: { orderNumber, status: "DRAFT", total } as object,
        },
      });

      return created;
    });

    return NextResponse.json(order, { status: 201 });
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
