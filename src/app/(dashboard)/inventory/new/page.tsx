import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import { PartForm } from "@/components/inventory/PartForm";

export default async function NewPartPage() {
  const tenantId = await getTenantId();
  const suppliers = await prisma.supplier.findMany({
    where: { tenantId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Add Part</h2>
        <p className="text-sm text-slate-500">Add a new part to your inventory</p>
      </div>
      <PartForm suppliers={suppliers} />
    </div>
  );
}
