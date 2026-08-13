import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import Link from "next/link";
import { OrderActions } from "@/components/orders/OrderActions";

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  CONFIRMED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const tenantId = await getTenantId();
  const { id } = await params;

  const order = await prisma.salesOrder.findFirst({
    where: { id, tenantId },
    include: {
      customer: true,
      user: { select: { name: true } },
      items: {
        include: { part: { select: { id: true, sku: true, name: true, sellingPrice: true, stockQty: true } } },
      },
    },
  });

  if (!order) notFound();

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link href="/orders" className="text-slate-400 hover:text-slate-600 text-sm">← Orders</Link>
            <span className="text-slate-300">/</span>
            <h2 className="text-xl font-semibold text-slate-900 font-mono">{order.orderNumber}</h2>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${statusColors[order.status]}`}>{order.status}</span>
          </div>
          <div className="flex gap-4 mt-1 text-xs text-slate-500">
            <span>Created by {order.user.name} on {formatDate(order.createdAt)}</span>
            {order.confirmedAt && <span>· Confirmed {formatDate(order.confirmedAt)}</span>}
            {order.completedAt && <span>· Completed {formatDate(order.completedAt)}</span>}
            {order.cancelledAt && <span>· Cancelled {formatDate(order.cancelledAt)}</span>}
          </div>
        </div>
        <OrderActions orderId={order.id} status={order.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Customer */}
          {order.customer && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-semibold text-slate-700 text-sm mb-2">Customer</h3>
              <Link href={`/customers/${order.customer.id}`} className="text-blue-600 hover:underline font-medium">
                {order.customer.name}
              </Link>
              <div className="text-xs text-slate-400 mt-1">
                {order.customer.email && <span>{order.customer.email}</span>}
                {order.customer.phone && <span> · {order.customer.phone}</span>}
              </div>
            </div>
          )}

          {/* Items */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-700 text-sm">Order Items</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-2.5 font-medium text-slate-600 text-xs">Part</th>
                  <th className="text-right px-5 py-2.5 font-medium text-slate-600 text-xs">Qty</th>
                  <th className="text-right px-5 py-2.5 font-medium text-slate-600 text-xs hidden sm:table-cell">Unit Price</th>
                  <th className="text-right px-5 py-2.5 font-medium text-slate-600 text-xs hidden sm:table-cell">Disc%</th>
                  <th className="text-right px-5 py-2.5 font-medium text-slate-600 text-xs">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3">
                      <Link href={`/inventory/${item.part.id}`} className="font-medium text-slate-800 hover:text-blue-600">{item.part.name}</Link>
                      <p className="text-xs text-slate-400 font-mono">{item.part.sku}</p>
                    </td>
                    <td className="px-5 py-3 text-right text-slate-700">{item.qty}</td>
                    <td className="px-5 py-3 text-right text-slate-600 hidden sm:table-cell">{formatCurrency(Number(item.unitPrice))}</td>
                    <td className="px-5 py-3 text-right text-slate-600 hidden sm:table-cell">{Number(item.discount) > 0 ? `${item.discount}%` : "—"}</td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-800">{formatCurrency(Number(item.lineTotal))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {order.notes && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-semibold text-slate-700 text-sm mb-1">Notes</h3>
              <p className="text-sm text-slate-600">{order.notes}</p>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-semibold text-slate-700 text-sm mb-4">Order Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span><span>{formatCurrency(Number(order.subtotal))}</span>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Discount</span><span>-{Number(order.discount)}%</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Tax</span><span>{formatCurrency(Number(order.tax))}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-lg pt-2 border-t border-slate-200">
                <span>Total</span><span>{formatCurrency(Number(order.total))}</span>
              </div>
            </div>
          </div>

          {order.status === "DRAFT" && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-xs text-amber-700">
                This order is a <strong>Draft</strong>. Confirm it to deduct stock and process the sale.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
