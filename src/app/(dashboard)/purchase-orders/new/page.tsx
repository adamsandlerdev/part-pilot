import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { PurchaseOrderForm } from "@/components/purchase-orders/PurchaseOrderForm";

interface SearchParams { supplierId?: string }

export default async function NewPurchaseOrderPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const tenantId = await getTenantId();
  const sp = await searchParams;

  const [suppliers, parts] = await Promise.all([
    prisma.supplier.findMany({ where: { tenantId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.part.findMany({
      where: { tenantId },
      select: { id: true, sku: true, name: true, costPrice: true, stockQty: true },
      orderBy: { name: "asc" },
    }).then((parts) => parts.map((p) => ({ ...p, costPrice: Number(p.costPrice) }))),
  ]);

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">New Purchase Order</h2>
        <p className="text-sm text-slate-500">Order stock from a supplier</p>
      </div>
      <PurchaseOrderForm suppliers={suppliers} parts={parts} defaultSupplierId={sp.supplierId} />
    </div>
  );
}
