import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { notFound } from "next/navigation";
import { SupplierForm } from "@/components/suppliers/SupplierForm";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";

const poStatusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  ORDERED: "bg-blue-100 text-blue-700",
  RECEIVED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function SupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const tenantId = await getTenantId();
  const { id } = await params;

  const supplier = await prisma.supplier.findFirst({
    where: { id, tenantId },
    include: {
      parts: { where: { isActive: true }, select: { id: true, sku: true, name: true, stockQty: true, sellingPrice: true } },
      purchaseOrders: {
        orderBy: { createdAt: "desc" },
        take: 15,
        select: { id: true, orderNumber: true, status: true, total: true, createdAt: true },
      },
    },
  });

  if (!supplier) notFound();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-3">
          <Link href="/suppliers" className="text-slate-400 hover:text-slate-600 text-sm">← Suppliers</Link>
          <span className="text-slate-300">/</span>
          <h2 className="text-xl font-semibold text-slate-900">{supplier.name}</h2>
        </div>
        <div className="flex gap-4 mt-1 text-xs text-slate-500">
          {supplier.email && <span>✉ {supplier.email}</span>}
          {supplier.phone && <span>📞 {supplier.phone}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SupplierForm
          supplierId={supplier.id}
          defaultValues={{
            name: supplier.name,
            contactName: supplier.contactName ?? "",
            email: supplier.email ?? "",
            phone: supplier.phone ?? "",
            address: supplier.address ?? "",
            notes: supplier.notes ?? "",
          }}
        />

        <div className="space-y-4">
          {/* Parts */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 text-sm">Parts ({supplier.parts.length})</h3>
              <Link href={`/inventory?supplierId=${supplier.id}`} className="text-xs text-blue-600 hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-slate-50">
              {supplier.parts.slice(0, 8).map((p) => (
                <Link key={p.id} href={`/inventory/${p.id}`} className="flex items-center justify-between px-5 py-2.5 hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{p.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-600">{p.stockQty} in stock</p>
                    <p className="text-xs text-slate-400">{formatCurrency(Number(p.sellingPrice))}</p>
                  </div>
                </Link>
              ))}
              {supplier.parts.length === 0 && <p className="px-5 py-4 text-sm text-slate-400 text-center">No parts linked</p>}
            </div>
          </div>

          {/* PO History */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800 text-sm">Purchase Orders</h3>
              <Link href={`/purchase-orders/new?supplierId=${supplier.id}`} className="text-xs text-blue-600 hover:underline">+ New PO</Link>
            </div>
            <div className="divide-y divide-slate-50">
              {supplier.purchaseOrders.map((po) => (
                <Link key={po.id} href={`/purchase-orders/${po.id}`} className="flex items-center justify-between px-5 py-2.5 hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{po.orderNumber}</p>
                    <p className="text-xs text-slate-400">{formatDate(po.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${poStatusColors[po.status]}`}>{po.status}</span>
                    <span className="text-xs text-slate-600">{formatCurrency(Number(po.total))}</span>
                  </div>
                </Link>
              ))}
              {supplier.purchaseOrders.length === 0 && <p className="px-5 py-4 text-sm text-slate-400 text-center">No purchase orders yet</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
