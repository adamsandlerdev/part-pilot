"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  registration?: string | null;
  vin?: string | null;
  mileage?: number | null;
  notes?: string | null;
}

interface Props {
  customerId: string;
  vehicles: Vehicle[];
}

export function VehicleSection({ customerId, vehicles }: Props) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ make: "", model: "", year: "", registration: "", vin: "", mileage: "", notes: "" });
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

    const res = await fetch(`/api/customers/${customerId}/vehicles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        year: parseInt(form.year),
        mileage: form.mileage ? parseInt(form.mileage) : null,
      }),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to add vehicle");
      setLoading(false);
      return;
    }

    setAdding(false);
    setForm({ make: "", model: "", year: "", registration: "", vin: "", mileage: "", notes: "" });
    router.refresh();
  }

  const inputClass = "w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelClass = "block text-xs font-medium text-slate-600 mb-1";

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-slate-800 text-sm">Vehicles ({vehicles.length})</h3>
        <button
          onClick={() => setAdding((v) => !v)}
          className="text-xs text-blue-600 hover:underline font-medium"
        >
          {adding ? "Cancel" : "+ Add Vehicle"}
        </button>
      </div>

      {adding && (
        <form onSubmit={handleSubmit} className="px-5 py-4 border-b border-slate-100 space-y-3">
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Make *</label>
              <input type="text" className={inputClass} value={form.make} onChange={set("make")} required placeholder="Ford" />
            </div>
            <div>
              <label className={labelClass}>Model *</label>
              <input type="text" className={inputClass} value={form.model} onChange={set("model")} required placeholder="Focus" />
            </div>
            <div>
              <label className={labelClass}>Year *</label>
              <input type="number" className={inputClass} value={form.year} onChange={set("year")} required placeholder="2020" min="1900" max="2026" />
            </div>
            <div>
              <label className={labelClass}>Registration</label>
              <input type="text" className={inputClass} value={form.registration} onChange={set("registration")} placeholder="AB12 CDE" />
            </div>
            <div>
              <label className={labelClass}>VIN</label>
              <input type="text" className={inputClass} value={form.vin} onChange={set("vin")} placeholder="WVWZZZ1JZ3W386752" />
            </div>
            <div>
              <label className={labelClass}>Mileage</label>
              <input type="number" className={inputClass} value={form.mileage} onChange={set("mileage")} placeholder="45000" min="0" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Notes</label>
            <input type="text" className={inputClass} value={form.notes} onChange={set("notes")} placeholder="Any notes..." />
          </div>
          <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            {loading ? "Adding..." : "Add Vehicle"}
          </button>
        </form>
      )}

      <div className="divide-y divide-slate-50">
        {vehicles.length === 0 && !adding && (
          <p className="px-5 py-6 text-sm text-slate-400 text-center">No vehicles added yet</p>
        )}
        {vehicles.map((v) => (
          <div key={v.id} className="px-5 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-800">{v.year} {v.make} {v.model}</p>
              <div className="flex gap-3 text-xs text-slate-400 mt-0.5">
                {v.registration && <span>Reg: {v.registration}</span>}
                {v.vin && <span>VIN: {v.vin}</span>}
                {v.mileage && <span>{v.mileage.toLocaleString()} mi</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
