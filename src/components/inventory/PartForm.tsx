"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Supplier { id: string; name: string }

interface Props {
  suppliers: Supplier[];
  defaultValues?: Record<string, unknown>;
  partId?: string;
}

const CATEGORIES = ["Brakes", "Engine", "Electrical", "Suspension", "Filters", "Exhaust", "Transmission", "Cooling", "Steering", "Tyres", "Body", "Lighting", "Other"];

export function PartForm({ suppliers, defaultValues, partId }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    sku: (defaultValues?.sku as string) || "",
    name: (defaultValues?.name as string) || "",
    description: (defaultValues?.description as string) || "",
    category: (defaultValues?.category as string) || "",
    brand: (defaultValues?.brand as string) || "",
    unit: (defaultValues?.unit as string) || "each",
    costPrice: String(defaultValues?.costPrice || ""),
    sellingPrice: String(defaultValues?.sellingPrice || ""),
    stockQty: String(defaultValues?.stockQty ?? (partId ? "" : "0")),
    reorderLevel: String(defaultValues?.reorderLevel ?? "5"),
    location: (defaultValues?.location as string) || "",
    supplierId: (defaultValues?.supplierId as string) || "",
    compatibleVehicles: (defaultValues?.compatibleVehicles as string) || "",
    isActive: defaultValues?.isActive !== false,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(field: string) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((f) => ({ ...f, [field]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const payload = {
      ...form,
      costPrice: parseFloat(form.costPrice) || 0,
      sellingPrice: parseFloat(form.sellingPrice) || 0,
      stockQty: parseInt(form.stockQty) || 0,
      reorderLevel: parseInt(form.reorderLevel) || 5,
      supplierId: form.supplierId || null,
    };

    const url = partId ? `/api/inventory/${partId}` : "/api/inventory";
    const method = partId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to save part");
      setLoading(false);
      return;
    }

    const saved = await res.json();
    router.push(`/inventory/${saved.id}`);
    router.refresh();
  }

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>SKU / Part Number *</label>
          <input type="text" className={inputClass} value={form.sku} onChange={set("sku")} required placeholder="e.g. BR-1234" />
        </div>
        <div>
          <label className={labelClass}>Name *</label>
          <input type="text" className={inputClass} value={form.name} onChange={set("name")} required placeholder="e.g. Front Brake Pad Set" />
        </div>
        <div>
          <label className={labelClass}>Category</label>
          <select className={inputClass} value={form.category} onChange={set("category")}>
            <option value="">Select category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Brand</label>
          <input type="text" className={inputClass} value={form.brand} onChange={set("brand")} placeholder="e.g. Bosch" />
        </div>
        <div>
          <label className={labelClass}>Cost Price (£) *</label>
          <input type="number" step="0.01" min="0" className={inputClass} value={form.costPrice} onChange={set("costPrice")} required placeholder="0.00" />
        </div>
        <div>
          <label className={labelClass}>Selling Price (£) *</label>
          <input type="number" step="0.01" min="0" className={inputClass} value={form.sellingPrice} onChange={set("sellingPrice")} required placeholder="0.00" />
        </div>
        {!partId && (
          <div>
            <label className={labelClass}>Initial Stock Qty</label>
            <input type="number" min="0" className={inputClass} value={form.stockQty} onChange={set("stockQty")} />
          </div>
        )}
        <div>
          <label className={labelClass}>Reorder Level</label>
          <input type="number" min="0" className={inputClass} value={form.reorderLevel} onChange={set("reorderLevel")} />
        </div>
        <div>
          <label className={labelClass}>Location / Bin</label>
          <input type="text" className={inputClass} value={form.location} onChange={set("location")} placeholder="e.g. A-12" />
        </div>
        <div>
          <label className={labelClass}>Unit</label>
          <input type="text" className={inputClass} value={form.unit} onChange={set("unit")} placeholder="each" />
        </div>
        <div>
          <label className={labelClass}>Supplier</label>
          <select className={inputClass} value={form.supplierId} onChange={set("supplierId")}>
            <option value="">No supplier</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className={labelClass}>Compatible Vehicles</label>
        <input type="text" className={inputClass} value={form.compatibleVehicles} onChange={set("compatibleVehicles")} placeholder="e.g. Ford Focus 2015-2020, VW Golf Mk7" />
      </div>

      <div>
        <label className={labelClass}>Description</label>
        <textarea className={inputClass} rows={3} value={form.description} onChange={set("description")} placeholder="Optional description..." />
      </div>

      {partId && (
        <div className="flex items-center gap-2">
          <input type="checkbox" id="isActive" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} className="rounded" />
          <label htmlFor="isActive" className="text-sm text-slate-700">Active (uncheck to archive)</label>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          {loading ? "Saving..." : partId ? "Update Part" : "Add Part"}
        </button>
        <button type="button" onClick={() => router.back()} className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}
