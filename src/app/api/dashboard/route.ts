import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";

export async function GET() {
  try {
    const tenantId = await getTenantId();

    const [
      totalParts,
      lowStockParts,
      totalCustomers,
      pendingOrders,
      pendingPOs,
      recentOrders,
      lowStockItems,
    ] = await Promise.all([
      prisma.part.count({ where: { tenantId, isActive: true } }),
      // lowStockParts is derived below from lowStockItems, so just placeholder
      Promise.resolve(0),
      prisma.customer.count({ where: { tenantId } }),
      prisma.salesOrder.count({ where: { tenantId, status: { in: ["DRAFT", "CONFIRMED"] } } }),
      prisma.purchaseOrder.count({ where: { tenantId, status: { in: ["DRAFT", "ORDERED"] } } }),
      prisma.salesOrder.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { customer: { select: { name: true } } },
      }),
      prisma.part.findMany({
        where: { tenantId, isActive: true },
        orderBy: { stockQty: "asc" },
        take: 20,
        select: { id: true, name: true, sku: true, stockQty: true, reorderLevel: true },
      }),
    ]);

    const lowStock = lowStockItems.filter((p) => p.stockQty <= p.reorderLevel);

    return NextResponse.json({
      stats: {
        totalParts,
        lowStockCount: lowStock.length,
        totalCustomers,
        pendingOrders,
        pendingPOs,
      },
      recentOrders,
      lowStockItems: lowStock,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
