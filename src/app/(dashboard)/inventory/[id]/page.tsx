import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { notFound } from "next/navigation";
import { PartForm } from "@/components/inventory/PartForm";
import { StockAdjustWidget } from "@/components/inventory/StockAdjustWidget";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import Link from "next/link";

const movementColors: Record<string, string> = {
  PURCHASE: "text-green-600",
  SALE: "text-red-600",
  ADJUSTMENT_IN: "text-blue-600",
  ADJUSTMENT_OUT: "text-orange-600",
  SALE_CANCEL: "text-green-500",
  RETURN_IN: "text-teal-600",
  RETURN_OUT: "text-pink-600",
};

export default async function PartDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const tenantId = await getTenantId();
  const { id } = await params;

  const [part, suppliers] = await Promise.all([
    prisma.part.findFirst({
      where: { id, tenantId },
      include: {
        supplier: { select: { id: true, name: true } },
        stockMovements: {
          orderBy: { createdAt: "desc" },
          take: 30,
          include: { user: { select: { name: true } } },
        },
      },
    }),
    prisma.supplier.findMany({
      where: { tenantId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!part) notFound();

  const isLow = part.stockQty <= part.reorderLevel;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link href="/inventory" className="text-slate-400 hover:text-slate-600 text-sm">← Inventory</Link>
            <span className="text-slate-300">/</span>
            <h2 className="text-xl font-semibold text-slate-900">{part.name}</h2>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{part.sku}</span>
            {isLow && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">⚠ Low Stock</span>}
            {!part.isActive && <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">Archived</span>}
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-slate-900">{part.stockQty}</p>
          <p className="text-xs text-slate-500">in stock (min {part.reorderLevel})</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info cards */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="font-semibold text-sm text-slate-700">Pricing</h3>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cost</span>
              <span className="font-medium">{formatCurrency(Number(part.costPrice))}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Selling</span>
              <span className="font-semibold text-green-700">{formatCurrency(Number(part.sellingPrice))}</span>
            </div>
          </div>

          <StockAdjustWidget partId={part.id} currentStock={part.stockQty} />
        </div>

        {/* Edit form */}
        <div className="lg:col-span-2">
          <PartForm
            suppliers={suppliers}
            partId={part.id}
            defaultValues={{
              sku: part.sku,
              name: part.name,
              description: part.description ?? "",
              category: part.category ?? "",
              brand: part.brand ?? "",
              unit: part.unit,
              costPrice: Number(part.costPrice),
              sellingPrice: Number(part.sellingPrice),
              stockQty: part.stockQty,
              reorderLevel: part.reorderLevel,
              location: part.location ?? "",
              supplierId: part.supplierId ?? "",
              compatibleVehicles: part.compatibleVehicles ?? "",
              isActive: part.isActive,
            }}
          />
        </div>
      </div>

      {/* Stock History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800 text-sm">Stock History</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="text-left px-4 py-2.5 font-medium text-slate-600 text-xs">Date</th>
              <th className="text-left px-4 py-2.5 font-medium text-slate-600 text-xs">Type</th>
              <th className="text-right px-4 py-2.5 font-medium text-slate-600 text-xs">Qty</th>
              <th className="text-right px-4 py-2.5 font-medium text-slate-600 text-xs">Before</th>
              <th className="text-right px-4 py-2.5 font-medium text-slate-600 text-xs">After</th>
              <th className="text-left px-4 py-2.5 font-medium text-slate-600 text-xs hidden md:table-cell">Note</th>
              <th className="text-left px-4 py-2.5 font-medium text-slate-600 text-xs hidden lg:table-cell">By</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {part.stockMovements.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-slate-400 text-xs">No stock movements yet</td></tr>
            )}
            {part.stockMovements.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 text-xs text-slate-500">{formatDateTime(m.createdAt)}</td>
                <td className="px-4 py-2.5">
                  <span className={`text-xs font-medium ${movementColors[m.type] || "text-slate-600"}`}>
                    {m.type.replace("_", " ")}
                  </span>
                </td>
                <td className={`px-4 py-2.5 text-right text-xs font-mono font-semibold ${m.qty > 0 ? "text-green-600" : "text-red-600"}`}>
                  {m.qty > 0 ? "+" : ""}{m.qty}
                </td>
                <td className="px-4 py-2.5 text-right text-xs text-slate-500">{m.qtyBefore}</td>
                <td className="px-4 py-2.5 text-right text-xs text-slate-700 font-medium">{m.qtyAfter}</td>
                <td className="px-4 py-2.5 text-xs text-slate-500 hidden md:table-cell max-w-xs truncate">{m.note || "—"}</td>
                <td className="px-4 py-2.5 text-xs text-slate-500 hidden lg:table-cell">{m.user.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
