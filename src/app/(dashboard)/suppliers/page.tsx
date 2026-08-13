import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";

interface SearchParams { search?: string; page?: string }

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const tenantId = await getTenantId();
  const sp = await searchParams;
  const search = sp.search || "";
  const page = parseInt(sp.page || "1");
  const pageSize = 20;

  const where = {
    tenantId,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { contactName: { contains: search, mode: "insensitive" as const } },
      ],
    }),
  };

  const [suppliers, total] = await Promise.all([
    prisma.supplier.findMany({
      where,
      include: { _count: { select: { parts: true, purchaseOrders: true } } },
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.supplier.count({ where }),
  ]);

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Suppliers</h2>
          <p className="text-sm text-slate-500">{total} suppliers</p>
        </div>
        <Link href="/suppliers/new" className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          + Add Supplier
        </Link>
      </div>

      <SearchBar placeholder="Search by name or contact..." />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-medium text-slate-600">Company</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600 hidden sm:table-cell">Contact</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Email</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600">Parts</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600">POs</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {suppliers.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-12 text-slate-400">
                  No suppliers found.{" "}
                  <Link href="/suppliers/new" className="text-blue-600 hover:underline">Add your first</Link>
                </td>
              </tr>
            )}
            {suppliers.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">{s.contactName || "—"}</td>
                <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{s.email || "—"}</td>
                <td className="px-4 py-3 text-center text-slate-700">{s._count.parts}</td>
                <td className="px-4 py-3 text-center text-slate-700">{s._count.purchaseOrders}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/suppliers/${s.id}`} className="text-blue-600 hover:underline text-xs font-medium">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
