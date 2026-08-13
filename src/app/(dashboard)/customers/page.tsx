import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";
import { StatusFilter } from "@/components/StatusFilter";

const statusColors: Record<string, string> = {
  LEAD: "bg-yellow-100 text-yellow-700",
  CUSTOMER: "bg-green-100 text-green-700",
  INACTIVE: "bg-slate-100 text-slate-500",
};

interface SearchParams { search?: string; status?: string; page?: string }

export default async function CustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const tenantId = await getTenantId();
  const sp = await searchParams;
  const search = sp.search || "";
  const status = sp.status || "";
  const page = parseInt(sp.page || "1");
  const pageSize = 20;

  const where = {
    tenantId,
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { email: { contains: search, mode: "insensitive" as const } },
        { phone: { contains: search, mode: "insensitive" as const } },
      ],
    }),
    ...(status && { status: status as "LEAD" | "CUSTOMER" | "INACTIVE" }),
  };

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      include: {
        _count: { select: { vehicles: true, salesOrders: true } },
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.customer.count({ where }),
  ]);

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Customers</h2>
          <p className="text-sm text-slate-500">{total} customers</p>
        </div>
        <Link href="/customers/new" className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          + Add Customer
        </Link>
      </div>

      <div className="flex gap-3 flex-wrap">
        <SearchBar placeholder="Search by name, email or phone..." />
        <StatusFilter
          options={[
            { value: "LEAD", label: "Lead" },
            { value: "CUSTOMER", label: "Customer" },
            { value: "INACTIVE", label: "Inactive" },
          ]}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-medium text-slate-600">Name</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600 hidden sm:table-cell">Contact</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Vehicles</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Orders</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-12 text-slate-400">
                  No customers found.{" "}
                  <Link href="/customers/new" className="text-blue-600 hover:underline">Add your first</Link>
                </td>
              </tr>
            )}
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                <td className="px-4 py-3 text-slate-500 hidden sm:table-cell">
                  <div className="text-xs">{c.email || "—"}</div>
                  <div className="text-xs">{c.phone || "—"}</div>
                </td>
                <td className="px-4 py-3 text-center text-slate-700 hidden md:table-cell">{c._count.vehicles}</td>
                <td className="px-4 py-3 text-center text-slate-700 hidden md:table-cell">{c._count.salesOrders}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[c.status]}`}>{c.status}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/customers/${c.id}`} className="text-blue-600 hover:underline text-xs font-medium">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
