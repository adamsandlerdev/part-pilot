import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { InventoryActions } from "./InventoryActions";

interface SearchParams {
  search?: string;
  category?: string;
  lowStock?: string;
  page?: string;
}

export default async function InventoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const tenantId = await getTenantId();
  const sp = await searchParams;
  const search = sp.search || "";
  const category = sp.category || "";
  const lowStock = sp.lowStock === "true";
  const page = parseInt(sp.page || "1");
  const pageSize = 20;

  const where = {
    tenantId,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { sku: { contains: search, mode: "insensitive" as const } },
      ],
    }),
    ...(category && { category }),
  };

  let [parts, total] = await Promise.all([
    prisma.part.findMany({
      where,
      include: { supplier: { select: { name: true } } },
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.part.count({ where }),
  ]);

  if (lowStock) {
    parts = parts.filter((p) => p.stockQty <= p.reorderLevel);
  }

  const categories = await prisma.part.findMany({
    where: { tenantId },
    distinct: ["category"],
    select: { category: true },
  });

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Inventory</h2>
          <p className="text-sm text-slate-500">{total} parts total</p>
        </div>
        <Link
          href="/inventory/new"
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Add Part
        </Link>
      </div>

      <InventoryActions
        categories={categories.map((c) => c.category).filter(Boolean) as string[]}
        defaultSearch={search}
        defaultCategory={category}
        defaultLowStock={lowStock}
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-medium text-slate-600">SKU</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Name</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Category</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600 hidden lg:table-cell">Brand</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Stock</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600 hidden sm:table-cell">Price</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {parts.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-400">
                  No parts found.{" "}
                  <Link href="/inventory/new" className="text-blue-600 hover:underline">
                    Add your first part
                  </Link>
                </td>
              </tr>
            )}
            {parts.map((p) => {
              const isLow = p.stockQty <= p.reorderLevel;
              return (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{p.name}</div>
                    {p.supplier && (
                      <div className="text-xs text-slate-400">{p.supplier.name}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{p.category || "—"}</td>
                  <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{p.brand || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`font-semibold ${isLow ? "text-amber-600" : "text-slate-800"}`}>
                      {p.stockQty}
                    </span>
                    {isLow && (
                      <span className="ml-1 text-xs text-amber-500">⚠</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700 hidden sm:table-cell">
                    {formatCurrency(Number(p.sellingPrice))}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                      {p.isActive ? "Active" : "Archived"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/inventory/${p.id}`} className="text-blue-600 hover:underline text-xs font-medium">
                      View
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {total > pageSize && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>Page {page} of {Math.ceil(total / pageSize)}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`/inventory?page=${page - 1}&search=${search}&category=${category}`} className="px-3 py-1 border rounded hover:bg-slate-100">
                Previous
              </Link>
            )}
            {page < Math.ceil(total / pageSize) && (
              <Link href={`/inventory?page=${page + 1}&search=${search}&category=${category}`} className="px-3 py-1 border rounded hover:bg-slate-100">
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
