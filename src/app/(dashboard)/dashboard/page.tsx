import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function DashboardPage() {
  const tenantId = await getTenantId();

  const [
    totalParts,
    allParts,
    totalCustomers,
    pendingOrders,
    pendingPOs,
    recentOrders,
  ] = await Promise.all([
    prisma.part.count({ where: { tenantId, isActive: true } }),
    prisma.part.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, sku: true, stockQty: true, reorderLevel: true },
    }),
    prisma.customer.count({ where: { tenantId } }),
    prisma.salesOrder.count({ where: { tenantId, status: { in: ["DRAFT", "CONFIRMED"] } } }),
    prisma.purchaseOrder.count({ where: { tenantId, status: { in: ["DRAFT", "ORDERED"] } } }),
    prisma.salesOrder.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { customer: { select: { name: true } } },
    }),
  ]);

  const lowStockItems = allParts.filter((p) => p.stockQty <= p.reorderLevel);

  const stats = [
    { label: "Total Parts", value: totalParts, href: "/inventory", color: "bg-blue-50 border-blue-200", textColor: "text-blue-700" },
    { label: "Low Stock", value: lowStockItems.length, href: "/inventory?lowStock=true", color: "bg-amber-50 border-amber-200", textColor: "text-amber-700" },
    { label: "Customers", value: totalCustomers, href: "/customers", color: "bg-green-50 border-green-200", textColor: "text-green-700" },
    { label: "Active Orders", value: pendingOrders, href: "/orders", color: "bg-purple-50 border-purple-200", textColor: "text-purple-700" },
    { label: "Pending POs", value: pendingPOs, href: "/purchase-orders", color: "bg-rose-50 border-rose-200", textColor: "text-rose-700" },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Dashboard</h2>
        <p className="text-sm text-slate-500 mt-0.5">Overview of your business</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map(({ label, value, href, color, textColor }) => (
          <Link
            key={label}
            href={href}
            className={`border rounded-xl p-4 ${color} hover:shadow-md transition-shadow`}
          >
            <p className="text-xs font-medium text-slate-600 mb-1">{label}</p>
            <p className={`text-3xl font-bold ${textColor}`}>{value}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert */}
        {lowStockItems.length > 0 && (
          <div className="bg-white rounded-xl border border-amber-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 text-sm">⚠️ Low Stock Alerts</h3>
              <Link href="/inventory?lowStock=true" className="text-xs text-blue-600 hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y divide-slate-50">
              {lowStockItems.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  href={`/inventory/${p.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-400">{p.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-amber-600">{p.stockQty}</p>
                    <p className="text-xs text-slate-400">min {p.reorderLevel}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Recent Orders */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 text-sm">Recent Orders</h3>
            <Link href="/orders" className="text-xs text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {recentOrders.length === 0 && (
              <p className="px-5 py-6 text-sm text-slate-400 text-center">No orders yet</p>
            )}
            {recentOrders.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{o.orderNumber}</p>
                  <p className="text-xs text-slate-400">{o.customer?.name ?? "No customer"}</p>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[o.status]}`}>
                    {o.status}
                  </span>
                  <p className="text-xs text-slate-500">{formatCurrency(Number(o.total))}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
