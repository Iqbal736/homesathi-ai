"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShoppingBasket,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { GroceryCategory, PantryStaple } from "@/lib/types";

interface PantryRefillPanelProps {
  staples: PantryStaple[];
  onRestockStaple: (id: string) => void;
  onAddStaple: (item: Omit<PantryStaple, "id" | "lastRestockedIso">) => void;
  onDeleteStaple: (id: string) => void;
  onAddToGrocery: (
    items: { name: string; quantity: string; category: GroceryCategory }[]
  ) => void;
}

export function getStapleStatus(staple: PantryStaple) {
  const ms = Date.now() - new Date(staple.lastRestockedIso).getTime();
  const daysElapsed = Math.max(0, Math.floor(ms / 86400000));
  const daysLeft = staple.cycleDays - daysElapsed;
  const dueSoon = daysLeft <= 2;
  return { daysElapsed, daysLeft, dueSoon };
}

export function PantryRefillPanel({
  staples,
  onRestockStaple,
  onAddStaple,
  onDeleteStaple,
  onAddToGrocery,
}: PantryRefillPanelProps) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1 pack");
  const [cycleDays, setCycleDays] = useState("15");
  const [category, setCategory] = useState<GroceryCategory>("Pantry & Spices");
  const [isPerishable, setIsPerishable] = useState(false);

  const sorted = [...staples].sort(
    (a, b) => getStapleStatus(a).daysLeft - getStapleStatus(b).daysLeft
  );

  const dueCount = sorted.filter((s) => getStapleStatus(s).dueSoon).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const days = Math.max(1, Number(cycleDays) || 15);
    if (!name.trim()) return;
    onAddStaple({
      name: name.trim(),
      quantity: quantity.trim() || "1",
      category,
      cycleDays: days,
      isPerishable,
    });
    setName("");
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#26201B]">
              Smart Staple Refill &amp; Freshness Tracker
            </h2>
            <p className="text-xs text-[#6E6054]">
              Never run out of Atta, Gas, Milk, or Dal unexpectedly —{" "}
              <span className="font-bold text-terracotta-600">
                {dueCount} item(s) due soon
              </span>
              .
            </p>
          </div>
        </div>

        {/* Add recurring staple */}
        <form
          onSubmit={handleAdd}
          className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-3 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Add staple (e.g., Cooking Oil, Curd, Atta 5kg)..."
              className="flex-1 min-w-0 bg-white border border-[#E2D2BD] rounded-xl px-3.5 py-2.5 text-base sm:text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shrink-0"
            >
              <Plus className="w-4 h-4" /> Track Staple
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-center">
            <input
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Qty (e.g., 5 kg)"
              className="bg-white border border-[#E2D2BD] rounded-xl px-3 py-2 text-xs"
            />
            <div className="flex items-center gap-1.5 bg-white border border-[#E2D2BD] rounded-xl px-3 py-2 text-xs">
              <span className="text-[#6E6054] shrink-0">Every</span>
              <input
                type="number"
                min="1"
                value={cycleDays}
                onChange={(e) => setCycleDays(e.target.value)}
                className="w-12 font-bold text-[#26201B] focus:outline-none"
              />
              <span className="text-[#6E6054]">days</span>
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GroceryCategory)}
              className="bg-white border border-[#E2D2BD] rounded-xl px-2.5 py-2 text-xs font-semibold"
            >
              <option value="Pantry & Spices">Pantry &amp; Spices</option>
              <option value="Dairy">Dairy</option>
              <option value="Produce">Produce</option>
              <option value="Household">Household</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#4A3E35] cursor-pointer px-1">
              <input
                type="checkbox"
                checked={isPerishable}
                onChange={(e) => setIsPerishable(e.target.checked)}
                className="accent-terracotta-500"
              />
              Fresh / Expiry
            </label>
          </div>
        </form>

        {/* Staples list */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sorted.map((item) => {
            const { daysLeft, dueSoon } = getStapleStatus(item);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 ${
                  dueSoon
                    ? "bg-saffron-50 border-saffron-400/60"
                    : "bg-cream-50/70 border-[#EDE0CE]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {dueSoon ? (
                        <AlertTriangle className="w-4 h-4 text-saffron-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-sage-600 shrink-0" />
                      )}
                      <h3 className="font-bold text-sm text-[#26201B]">
                        {item.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[#6E6054] mt-1">
                      {item.quantity} •{" "}
                      {daysLeft <= 0
                        ? item.isPerishable
                          ? "Check freshness / replace today!"
                          : "Likely running low — refill due!"
                        : `${daysLeft} day(s) left (cycle: ${item.cycleDays}d)`}
                    </p>
                  </div>
                  <button
                    onClick={() => onDeleteStaple(item.id)}
                    className="p-1 text-[#9A8A7B] hover:text-red-600"
                    aria-label="Delete staple"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      onAddToGrocery([
                        {
                          name: item.name,
                          quantity: item.quantity,
                          category: item.category,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-sage-50 border border-[#E2D2BD] text-xs font-bold text-sage-700 transition"
                  >
                    <ShoppingBasket className="w-3.5 h-3.5" /> + Grocery
                  </button>
                  <button
                    onClick={() => onRestockStaple(item.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Restocked Today
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
