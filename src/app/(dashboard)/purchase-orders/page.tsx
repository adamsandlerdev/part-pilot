import { prisma } from "@/lib/prisma";
import { getTenantId } from "@/lib/tenant";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/utils";
import { SearchBar } from "@/components/SearchBar";
import { StatusFilter } from "@/components/StatusFilter";

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  ORDERED: "bg-blue-100 text-blue-700",
  RECEIVED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

interface SearchParams { search?: string; status?: string; page?: string }

export default async function PurchaseOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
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
        { orderNumber: { contains: search, mode: "insensitive" as const } },
        { supplier: { name: { contains: search, mode: "insensitive" as const } } },
      ],
    }),
    ...(status && { status: status as "DRAFT" | "ORDERED" | "RECEIVED" | "CANCELLED" }),
  };

  const [orders, total] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where,
      include: {
        supplier: { select: { name: true } },
        user: { select: { name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.purchaseOrder.count({ where }),
  ]);

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Purchase Orders</h2>
          <p className="text-sm text-slate-500">{total} purchase orders</p>
        </div>
        <Link href="/purchase-orders/new" className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          + New PO
        </Link>
      </div>

      <div className="flex gap-3 flex-wrap">
        <SearchBar placeholder="Search by PO number or supplier..." />
        <StatusFilter
          options={[
            { value: "DRAFT", label: "Draft" },
            { value: "ORDERED", label: "Ordered" },
            { value: "RECEIVED", label: "Received" },
            { value: "CANCELLED", label: "Cancelled" },
          ]}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left px-4 py-3 font-medium text-slate-600">PO #</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Supplier</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Items</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Total</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600 hidden lg:table-cell">Date</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 text-slate-400">
                  No purchase orders found.{" "}
                  <Link href="/purchase-orders/new" className="text-blue-600 hover:underline">Create one</Link>
                </td>
              </tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">{o.orderNumber}</td>
                <td className="px-4 py-3 text-slate-700">{o.supplier?.name || <span className="text-slate-400">No supplier</span>}</td>
                <td className="px-4 py-3 text-center text-slate-500 hidden md:table-cell">{o._count.items}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatCurrency(Number(o.total))}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[o.status]}`}>{o.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-400 text-xs hidden lg:table-cell">{formatDate(o.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/purchase-orders/${o.id}`} className="text-blue-600 hover:underline text-xs font-medium">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
