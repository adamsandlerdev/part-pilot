"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatCurrency } from "@/lib/utils";

interface Supplier { id: string; name: string }
interface Part { id: string; sku: string; name: string; costPrice: number | string; stockQty: number }
interface POItem { partId: string; qty: number; unitCost: number }

interface Props {
  suppliers: Supplier[];
  parts: Part[];
  defaultSupplierId?: string;
}

export function PurchaseOrderForm({ suppliers, parts, defaultSupplierId }: Props) {
  const router = useRouter();
  const [supplierId, setSupplierId] = useState(defaultSupplierId || "");
  const [notes, setNotes] = useState("");
  const [tax, setTax] = useState(0);
  const [items, setItems] = useState<POItem[]>([]);
  const [partSearch, setPartSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const partsMap = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);

  const filteredParts = parts.filter(
    (p) =>
      !items.some((i) => i.partId === p.id) &&
      (p.name.toLowerCase().includes(partSearch.toLowerCase()) ||
        p.sku.toLowerCase().includes(partSearch.toLowerCase()))
  );

  function addItem(partId: string) {
    const part = partsMap.get(partId);
    if (!part) return;
    setItems((prev) => [...prev, { partId, qty: 1, unitCost: Number(part.costPrice) }]);
    setPartSearch("");
  }

  function updateItem(index: number, field: keyof POItem, value: number) {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitCost, 0);
  const taxAmount = subtotal * (tax / 100);
  const total = subtotal + taxAmount;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) { setError("Add at least one item"); return; }
    setError("");
    setLoading(true);

    const res = await fetch("/api/purchase-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ supplierId: supplierId || null, notes, tax, items }),
    });

    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed to create purchase order");
      setLoading(false);
      return;
    }

    const saved = await res.json();
    router.push(`/purchase-orders/${saved.id}`);
    router.refresh();
  }

  const inputClass = "px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="font-semibold text-slate-800 text-sm">Supplier</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Supplier</label>
            <select className={`w-full ${inputClass}`} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">No supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
          <textarea className={`w-full ${inputClass}`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="PO notes..." />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="font-semibold text-slate-800 text-sm">Items</h3>

        <div className="relative">
          <input
            type="text"
            value={partSearch}
            onChange={(e) => setPartSearch(e.target.value)}
            className={`w-full ${inputClass}`}
            placeholder="Search parts to add..."
          />
          {partSearch && filteredParts.length > 0 && (
            <div className="absolute z-10 top-full mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {filteredParts.slice(0, 10).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addItem(p.id)}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium text-slate-800">{p.name}</span>
                      <span className="text-xs text-slate-400 ml-2 font-mono">{p.sku}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Cost: {formatCurrency(Number(p.costPrice))}</p>
                      <p className="text-xs text-slate-400">{p.stockQty} in stock</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {items.length === 0 && <p className="text-sm text-slate-400 text-center py-4">Search and add parts above</p>}

        {items.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left py-2 font-medium text-slate-600 text-xs">Part</th>
                <th className="text-right py-2 font-medium text-slate-600 text-xs w-20">Qty</th>
                <th className="text-right py-2 font-medium text-slate-600 text-xs w-28">Unit Cost</th>
                <th className="text-right py-2 font-medium text-slate-600 text-xs w-24">Total</th>
                <th className="py-2 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {items.map((item, idx) => {
                const part = partsMap.get(item.partId);
                return (
                  <tr key={item.partId}>
                    <td className="py-2">
                      <p className="font-medium text-slate-800">{part?.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{part?.sku}</p>
                    </td>
                    <td className="py-2">
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => updateItem(idx, "qty", parseInt(e.target.value) || 1)}
                        className="w-16 text-right px-2 py-1 border border-slate-300 rounded text-sm ml-auto block"
                      />
                    </td>
                    <td className="py-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitCost}
                        onChange={(e) => updateItem(idx, "unitCost", parseFloat(e.target.value) || 0)}
                        className="w-24 text-right px-2 py-1 border border-slate-300 rounded text-sm ml-auto block"
                      />
                    </td>
                    <td className="py-2 text-right font-semibold text-slate-800">{formatCurrency(item.qty * item.unitCost)}</td>
                    <td className="py-2">
                      <button type="button" onClick={() => removeItem(idx)} className="text-slate-400 hover:text-red-500 transition-colors ml-2">✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {items.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="max-w-xs ml-auto space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span><span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span>Tax (%)</span>
              <input
                type="number"
                min="0"
                value={tax}
                onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                className="w-16 text-right px-2 py-1 border border-slate-300 rounded text-sm"
              />
            </div>
            <div className="flex justify-between font-bold text-slate-900 text-base pt-2 border-t border-slate-200">
              <span>Total</span><span>{formatCurrency(total)}</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          {loading ? "Creating..." : "Create Draft PO"}
        </button>
        <button type="button" onClick={() => router.back()} className="border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}
