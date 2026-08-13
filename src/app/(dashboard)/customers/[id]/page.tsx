import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { notFound } from "next/navigation";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { VehicleSection } from "@/components/customers/VehicleSection";
import { ActivitySection } from "@/components/customers/ActivitySection";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import Link from "next/link";

const statusColors: Record<string, string> = {
  LEAD: "bg-yellow-100 text-yellow-700",
  CUSTOMER: "bg-green-100 text-green-700",
  INACTIVE: "bg-slate-100 text-slate-500",
};

const orderStatusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  CONFIRMED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const tenantId = await getTenantId();
  const { id } = await params;

  const customer = await prisma.customer.findFirst({
    where: { id, tenantId },
    include: {
      vehicles: { orderBy: { year: "desc" } },
      activity: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { user: { select: { name: true } } },
      },
      salesOrders: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, orderNumber: true, status: true, total: true, createdAt: true },
      },
    },
  });

  if (!customer) notFound();

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link href="/customers" className="text-slate-400 hover:text-slate-600 text-sm">← Customers</Link>
            <span className="text-slate-300">/</span>
            <h2 className="text-xl font-semibold text-slate-900">{customer.name}</h2>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[customer.status]}`}>{customer.status}</span>
          </div>
          <div className="flex gap-4 mt-1 text-xs text-slate-500">
            {customer.email && <span>✉ {customer.email}</span>}
            {customer.phone && <span>📞 {customer.phone}</span>}
          </div>
        </div>
        <Link href={`/orders/new?customerId=${customer.id}`} className="bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          + New Order
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <CustomerForm
            customerId={customer.id}
            defaultValues={{
              name: customer.name,
              email: customer.email ?? "",
              phone: customer.phone ?? "",
              address: customer.address ?? "",
              notes: customer.notes ?? "",
              status: customer.status,
            }}
          />

          <VehicleSection customerId={customer.id} vehicles={customer.vehicles} />

          {/* Order History */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 text-sm">Order History</h3>
              <span className="text-xs text-slate-400">{customer.salesOrders.length} orders</span>
            </div>
            <div className="divide-y divide-slate-50">
              {customer.salesOrders.length === 0 && (
                <p className="px-5 py-6 text-sm text-slate-400 text-center">No orders yet</p>
              )}
              {customer.salesOrders.map((o) => (
                <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{o.orderNumber}</p>
                    <p className="text-xs text-slate-400">{formatDate(o.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${orderStatusColors[o.status]}`}>{o.status}</span>
                    <span className="text-sm font-medium text-slate-700">{formatCurrency(Number(o.total))}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div>
          <ActivitySection customerId={customer.id} activities={customer.activity} />
        </div>
      </div>
    </div>
  );
}
