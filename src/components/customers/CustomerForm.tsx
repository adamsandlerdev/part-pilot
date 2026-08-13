"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  defaultValues?: Record<string, unknown>;
  customerId?: string;
}

export function CustomerForm({ defaultValues, customerId }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: (defaultValues?.name as string) || "",
    email: (defaultValues?.email as string) || "",
    phone: (defaultValues?.phone as string) || "",
    address: (defaultValues?.address as string) || "",
    notes: (defaultValues?.notes as string) || "",
    status: (defaultValues?.status as string) || "LEAD",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(field: string) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const url = customerId ? `/api/customers/${customerId}` : "/api/customers";
    const method = customerId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, email: form.email || undefined }),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to save customer");
      setLoading(false);
      return;
    }

    const saved = await res.json();
    router.push(`/customers/${customerId || saved.id}`);
    router.refresh();
  }

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      <div>
        <label className={labelClass}>Name *</label>
        <input type="text" className={inputClass} value={form.name} onChange={set("name")} required placeholder="John Smith" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Email</label>
          <input type="email" className={inputClass} value={form.email} onChange={set("email")} placeholder="john@example.com" />
        </div>
        <div>
          <label className={labelClass}>Phone</label>
          <input type="tel" className={inputClass} value={form.phone} onChange={set("phone")} placeholder="+44 7700 900000" />
        </div>
      </div>
      <div>
        <label className={labelClass}>Status</label>
        <select className={inputClass} value={form.status} onChange={set("status")}>
          <option value="LEAD">Lead</option>
          <option value="CUSTOMER">Customer</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
      <div>
        <label className={labelClass}>Address</label>
        <input type="text" className={inputClass} value={form.address} onChange={set("address")} placeholder="123 Main St, London" />
      </div>
      <div>
        <label className={labelClass}>Notes</label>
        <textarea className={inputClass} rows={3} value={form.notes} onChange={set("notes")} placeholder="Any notes about this customer..." />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          {loading ? "Saving..." : customerId ? "Update Customer" : "Add Customer"}
        </button>
        <button type="button" onClick={() => router.back()} className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}
