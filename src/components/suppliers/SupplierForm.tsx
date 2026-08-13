"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  defaultValues?: Record<string, unknown>;
  supplierId?: string;
}

export function SupplierForm({ defaultValues, supplierId }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: (defaultValues?.name as string) || "",
    contactName: (defaultValues?.contactName as string) || "",
    email: (defaultValues?.email as string) || "",
    phone: (defaultValues?.phone as string) || "",
    address: (defaultValues?.address as string) || "",
    notes: (defaultValues?.notes as string) || "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(field: string) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const url = supplierId ? `/api/suppliers/${supplierId}` : "/api/suppliers";
    const method = supplierId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, email: form.email || undefined }),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to save supplier");
      setLoading(false);
      return;
    }

    const saved = await res.json();
    router.push(`/suppliers/${supplierId || saved.id}`);
    router.refresh();
  }

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      <div>
        <label className={labelClass}>Company Name *</label>
        <input type="text" className={inputClass} value={form.name} onChange={set("name")} required placeholder="Euro Car Parts Ltd" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Contact Person</label>
          <input type="text" className={inputClass} value={form.contactName} onChange={set("contactName")} placeholder="Jane Doe" />
        </div>
        <div>
          <label className={labelClass}>Phone</label>
          <input type="tel" className={inputClass} value={form.phone} onChange={set("phone")} placeholder="+44 800 000000" />
        </div>
        <div>
          <label className={labelClass}>Email</label>
          <input type="email" className={inputClass} value={form.email} onChange={set("email")} placeholder="orders@supplier.com" />
        </div>
      </div>
      <div>
        <label className={labelClass}>Address</label>
        <input type="text" className={inputClass} value={form.address} onChange={set("address")} placeholder="456 Trade Pk, Birmingham" />
      </div>
      <div>
        <label className={labelClass}>Notes</label>
        <textarea className={inputClass} rows={3} value={form.notes} onChange={set("notes")} placeholder="Payment terms, lead times, etc." />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          {loading ? "Saving..." : supplierId ? "Update Supplier" : "Add Supplier"}
        </button>
        <button type="button" onClick={() => router.back()} className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}
