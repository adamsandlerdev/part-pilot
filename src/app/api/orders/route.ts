import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { salesOrderSchema } from "@/lib/validations/order";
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
          { customer: { name: { contains: search, mode: "insensitive" as const } } },
        ],
      }),
      ...(status && { status: status as "DRAFT" | "CONFIRMED" | "COMPLETED" | "CANCELLED" }),
    };

    const [orders, total] = await Promise.all([
      prisma.salesOrder.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true } },
          user: { select: { name: true } },
          _count: { select: { items: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.salesOrder.count({ where }),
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
    const data = salesOrderSchema.parse(body);

    const order = await prisma.$transaction(async (tx) => {
      // Fetch parts to get server-side prices
      const partIds = data.items.map((i) => i.partId);
      const parts = await tx.part.findMany({
        where: { tenantId, id: { in: partIds }, isActive: true },
      });

      const partsMap = new Map(parts.map((p) => [p.id, p]));

      // Validate all parts exist and are active
      for (const item of data.items) {
        if (!partsMap.has(item.partId)) {
          throw new Error(`Part ${item.partId} not found or inactive`);
        }
      }

      // Calculate totals server-side
      let subtotal = 0;
      const itemsWithTotals = data.items.map((item) => {
        const part = partsMap.get(item.partId)!;
        const unitPrice = Number(part.sellingPrice);
        const lineTotal = unitPrice * item.qty * (1 - item.discount / 100);
        subtotal += lineTotal;
        return {
          partId: item.partId,
          qty: item.qty,
          unitPrice,
          discount: item.discount,
          lineTotal,
        };
      });

      const discountAmount = subtotal * (data.discount / 100);
      const afterDiscount = subtotal - discountAmount;
      const taxAmount = afterDiscount * (data.tax / 100);
      const total = afterDiscount + taxAmount;

      const orderNumber = generateOrderNumber("SO");

      const created = await tx.salesOrder.create({
        data: {
          tenantId,
          userId,
          customerId: data.customerId || null,
          vehicleId: data.vehicleId || null,
          orderNumber,
          status: "DRAFT",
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

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "CREATE_ORDER",
          entityType: "SalesOrder",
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
