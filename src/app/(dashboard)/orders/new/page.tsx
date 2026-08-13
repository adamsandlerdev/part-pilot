import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { SalesOrderForm } from "@/components/orders/SalesOrderForm";

interface SearchParams { customerId?: string }

export default async function NewOrderPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const tenantId = await getTenantId();
  const sp = await searchParams;

  const [customers, parts] = await Promise.all([
    prisma.customer.findMany({
      where: { tenantId },
      include: { vehicles: { select: { id: true, make: true, model: true, year: true, registration: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.part.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, sku: true, name: true, sellingPrice: true, stockQty: true },
      orderBy: { name: "asc" },
    }).then((parts) => parts.map((p) => ({ ...p, sellingPrice: Number(p.sellingPrice) }))),
  ]);

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">New Sales Order</h2>
        <p className="text-sm text-slate-500">Create a new sales order</p>
      </div>
      <SalesOrderForm customers={customers} parts={parts} defaultCustomerId={sp.customerId} />
    </div>
  );
}
