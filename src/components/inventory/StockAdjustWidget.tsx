"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  partId: string;
  currentStock: number;
}

export function StockAdjustWidget({ partId, currentStock }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const qtyNum = parseInt(qty);
    if (!qtyNum) { setError("Enter a non-zero quantity"); return; }
    if (!note.trim()) { setError("Reason is required"); return; }

    setLoading(true);
    const res = await fetch(`/api/inventory/${partId}/stock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qty: qtyNum, note: note.trim() }),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to adjust stock");
      setLoading(false);
      return;
    }

    setOpen(false);
    setQty("");
    setNote("");
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-lg transition-colors border border-slate-200"
      >
        Adjust Stock
      </button>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
      <h3 className="font-semibold text-sm text-slate-700">Adjust Stock</h3>
      <p className="text-xs text-slate-400">Current: {currentStock} units. Use negative to reduce.</p>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Quantity (+ or -)</label>
          <input
            type="number"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="+10 or -5"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Reason *</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g. Damaged stock removed"
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors">
            {loading ? "..." : "Apply"}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="flex-1 border border-slate-300 text-slate-600 text-sm py-2 rounded-lg hover:bg-slate-50 transition-colors">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
