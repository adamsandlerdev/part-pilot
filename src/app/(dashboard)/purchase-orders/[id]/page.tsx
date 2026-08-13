import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { notFound } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import { POActions } from "@/components/purchase-orders/POActions";

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  ORDERED: "bg-blue-100 text-blue-700",
  RECEIVED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function PODetailPage({ params }: { params: Promise<{ id: string }> }) {
  const tenantId = await getTenantId();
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

  if (!order) notFound();

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link href="/purchase-orders" className="text-slate-400 hover:text-slate-600 text-sm">← Purchase Orders</Link>
            <span className="text-slate-300">/</span>
            <h2 className="text-xl font-semibold text-slate-900 font-mono">{order.orderNumber}</h2>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${statusColors[order.status]}`}>{order.status}</span>
          </div>
          <div className="flex gap-4 mt-1 text-xs text-slate-500">
            <span>Created by {order.user.name} on {formatDate(order.createdAt)}</span>
            {order.orderedAt && <span>· Ordered {formatDate(order.orderedAt)}</span>}
            {order.receivedAt && <span>· Received {formatDate(order.receivedAt)}</span>}
            {order.cancelledAt && <span>· Cancelled {formatDate(order.cancelledAt)}</span>}
          </div>
        </div>
        <POActions poId={order.id} status={order.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {order.supplier && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-semibold text-slate-700 text-sm mb-2">Supplier</h3>
              <Link href={`/suppliers/${order.supplier.id}`} className="text-blue-600 hover:underline font-medium">
                {order.supplier.name}
              </Link>
              <div className="text-xs text-slate-400 mt-1">
                {order.supplier.email && <span>{order.supplier.email}</span>}
                {order.supplier.phone && <span> · {order.supplier.phone}</span>}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-700 text-sm">Items</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-2.5 font-medium text-slate-600 text-xs">Part</th>
                  <th className="text-right px-5 py-2.5 font-medium text-slate-600 text-xs">Qty</th>
                  <th className="text-right px-5 py-2.5 font-medium text-slate-600 text-xs hidden sm:table-cell">Unit Cost</th>
                  <th className="text-right px-5 py-2.5 font-medium text-slate-600 text-xs hidden sm:table-cell">In Stock</th>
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
                    <td className="px-5 py-3 text-right text-slate-600 hidden sm:table-cell">{formatCurrency(Number(item.unitCost))}</td>
                    <td className="px-5 py-3 text-right text-slate-500 hidden sm:table-cell">{item.part.stockQty}</td>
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

        <div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-semibold text-slate-700 text-sm mb-4">Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span><span>{formatCurrency(Number(order.subtotal))}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax</span><span>{formatCurrency(Number(order.tax))}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-lg pt-2 border-t border-slate-200">
                <span>Total</span><span>{formatCurrency(Number(order.total))}</span>
              </div>
            </div>
          </div>

          {order.status === "ORDERED" && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-xs text-blue-700">
                Mark as <strong>Received</strong> when the shipment arrives to automatically increase stock levels.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
