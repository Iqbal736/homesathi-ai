"use client";

import {
  Check,
  Clock,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { ExpenseEntry, RoutineItem } from "@/lib/types";

interface RoutineHubProps {
  routines: RoutineItem[];
  onToggleRoutine: (id: string) => void;
  onAddRoutine: (item: Omit<RoutineItem, "id" | "done">) => void;
  onDeleteRoutine: (id: string) => void;
  onResetRoutines: () => void;
  expenses: ExpenseEntry[];
  currencySymbol: string;
  onAddExpense: (entry: Omit<ExpenseEntry, "id" | "date">) => void;
  onDeleteExpense: (id: string) => void;
  onAskAiRoutine: (prompt: string) => void;
}

export function RoutineHub({
  routines,
  onToggleRoutine,
  onAddRoutine,
  onDeleteRoutine,
  onResetRoutines,
  expenses,
  currencySymbol,
  onAddExpense,
  onDeleteExpense,
  onAskAiRoutine,
}: RoutineHubProps) {
  const [slotFilter, setSlotFilter] = useState<
    "all" | "morning" | "afternoon" | "evening" | "night"
  >("all");
  const [newTitle, setNewTitle] = useState("");
  const [newSlot, setNewSlot] = useState<RoutineItem["timeSlot"]>("morning");
  const [newTime, setNewTime] = useState("8:00 AM");
  const [newAssignee, setNewAssignee] = useState<RoutineItem["assignee"]>("Me");
  const [routineError, setRoutineError] = useState<string | null>(null);

  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCat, setExpCat] = useState<ExpenseEntry["category"]>("Groceries");
  const [expenseError, setExpenseError] = useState<string | null>(null);

  const completedCount = routines.filter((r) => r.done).length;
  const pct =
    routines.length > 0 ? Math.round((completedCount / routines.length) * 100) : 0;

  const filteredRoutines =
    slotFilter === "all"
      ? routines
      : routines.filter((r) => r.timeSlot === slotFilter);

  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleAddRoutineForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setRoutineError("Please type a routine task name first.");
      return;
    }
    setRoutineError(null);
    onAddRoutine({
      title: newTitle.trim(),
      timeSlot: newSlot,
      timeLabel: newTime.trim() || "Anytime",
      assignee: newAssignee,
      durationMin: 15,
    });
    if (slotFilter !== "all" && slotFilter !== newSlot) {
      setSlotFilter(newSlot);
    }
    setNewTitle("");
  };

  const handleAddExpenseForm = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmount);
    if (!expTitle.trim()) {
      setExpenseError("Please enter an expense name (e.g., Milk, Sabzi).");
      return;
    }
    if (Number.isNaN(num) || num <= 0) {
      setExpenseError("Please enter a valid amount greater than 0.");
      return;
    }
    setExpenseError(null);
    onAddExpense({
      title: expTitle.trim(),
      amount: num,
      category: expCat,
    });
    setExpTitle("");
    setExpAmount("");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Routine Planner (2 cols) */}
      <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E8DAC6] p-5 md:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#26201B]">
              Daily Family Routine & Chore Flow
            </h2>
            <p className="text-xs text-[#6E6054]">
              {completedCount} of {routines.length} tasks done today ({pct}%)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() =>
                onAskAiRoutine(
                  "Create a balanced, stress-free morning and evening family routine where kids also share 2 small chores."
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-semibold transition"
            >
              <Sparkles className="w-3.5 h-3.5" /> AI Optimize Day
            </button>
            <button
              onClick={onResetRoutines}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-xs font-semibold text-[#4A3E35] transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> New Day Reset
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 w-full bg-cream-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-sage-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Time Slot Filter */}
        <div className="flex flex-wrap gap-1.5">
          {(["all", "morning", "afternoon", "evening", "night"] as const).map(
            (slot) => (
              <button
                key={slot}
                onClick={() => setSlotFilter(slot)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                  slotFilter === slot
                    ? "bg-[#26201B] text-white"
                    : "bg-cream-50 border border-[#E6D7C3] text-[#4A3E35] hover:bg-cream-100"
                }`}
              >
                {slot}
              </button>
            )
          )}
        </div>

        {/* Add Task Form */}
        <form
          onSubmit={handleAddRoutineForm}
          className="bg-cream-50/70 border border-[#EDE0CE] rounded-2xl p-3 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (routineError) setRoutineError(null);
              }}
              placeholder="Add routine task (e.g., Boil milk & soak almonds)..."
              className="flex-1 min-w-0 bg-white border border-[#E2D2BD] rounded-xl px-3.5 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500/30"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-terracotta-500 hover:bg-terracotta-600 text-white rounded-xl text-xs font-bold shrink-0 shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Add Task
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={newSlot}
              onChange={(e) =>
                setNewSlot(e.target.value as RoutineItem["timeSlot"])
              }
              aria-label="Time of day"
              className="bg-white border border-[#E2D2BD] rounded-xl px-2.5 py-2 text-xs font-semibold"
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
            <input
              type="text"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              placeholder="Time (e.g. 8:00 AM)"
              aria-label="Task time"
              className="bg-white border border-[#E2D2BD] rounded-xl px-3 py-2 text-xs"
            />
            <select
              value={newAssignee}
              onChange={(e) =>
                setNewAssignee(e.target.value as RoutineItem["assignee"])
              }
              aria-label="Assigned person"
              className="bg-white border border-[#E2D2BD] rounded-xl px-2.5 py-2 text-xs font-semibold"
            >
              <option value="Me">Me</option>
              <option value="Kids">Kids</option>
              <option value="Partner">Partner</option>
              <option value="Family">Family</option>
            </select>
          </div>

          {routineError && (
            <p className="text-xs text-red-600 font-medium">{routineError}</p>
          )}
        </form>

        {/* Task List */}
        {filteredRoutines.length === 0 ? (
          <p className="text-xs text-[#7A6B5D] bg-cream-50 border border-[#EDE0CE] rounded-2xl p-4 text-center">
            No tasks in {slotFilter} yet. Add one above!
          </p>
        ) : (
        <ul className="space-y-2">
          {filteredRoutines.map((item) => (
            <li
              key={item.id}
              className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
                item.done
                  ? "bg-sage-50/50 border-sage-200"
                  : "bg-cream-50/60 border-[#EDE0CE]"
              }`}
            >
              <button
                onClick={() => onToggleRoutine(item.id)}
                className="flex items-center gap-3 text-left flex-1 min-w-0"
              >
                <span
                  className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                    item.done
                      ? "bg-sage-600 border-sage-600 text-white"
                      : "bg-white border-[#C9B79C]"
                  }`}
                >
                  {item.done && <Check className="w-4 h-4" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      item.done
                        ? "line-through text-[#8B7D70]"
                        : "text-[#26201B]"
                    }`}
                  >
                    {item.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#6E6054]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {item.timeLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#E6D7C3] font-semibold">
                      {item.assignee}
                    </span>
                    <span className="capitalize text-terracotta-600 font-semibold">
                      {item.timeSlot}
                    </span>
                  </div>
                </div>
              </button>

              <button
                onClick={() => onDeleteRoutine(item.id)}
                className="p-1.5 text-[#9A8A7B] hover:text-red-600 shrink-0"
                aria-label="Delete routine item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
        )}
      </div>

      {/* Household Budget Quick Log */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-saffron-100 text-saffron-600">
                <Wallet className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-bold text-sm text-[#26201B]">
                  Home Expense Quick-Log
                </h3>
                <p className="text-xs text-[#6E6054]">Track daily household spends</p>
              </div>
            </div>
          </div>

          <div className="bg-cream-100 border border-[#EDE0CE] rounded-2xl p-4">
            <p className="text-xs text-[#6E6054] font-semibold">
              Logged Total
            </p>
            <p className="text-2xl font-display font-bold text-[#26201B] mt-0.5">
              {currencySymbol}
              {totalExpense.toLocaleString()}
            </p>
          </div>

          <form onSubmit={handleAddExpenseForm} className="space-y-2">
            <input
              type="text"
              value={expTitle}
              onChange={(e) => {
                setExpTitle(e.target.value);
                if (expenseError) setExpenseError(null);
              }}
              placeholder="Expense (e.g., Milk, Sabzi, Gas)"
              className="w-full bg-cream-50 border border-[#E2D2BD] rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="1"
                value={expAmount}
                onChange={(e) => {
                  setExpAmount(e.target.value);
                  if (expenseError) setExpenseError(null);
                }}
                placeholder={`Amount (${currencySymbol})`}
                className="bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2.5 text-sm"
              />
              <select
                value={expCat}
                onChange={(e) =>
                  setExpCat(e.target.value as ExpenseEntry["category"])
                }
                className="bg-cream-50 border border-[#E2D2BD] rounded-xl px-2.5 py-2.5 text-xs font-semibold"
              >
                <option value="Groceries">Groceries</option>
                <option value="Dairy & Fresh">Dairy & Fresh</option>
                <option value="Kids & School">Kids & School</option>
                <option value="Utilities">Utilities</option>
                <option value="Home Care">Home Care</option>
              </select>
            </div>
            {expenseError && (
              <p className="text-xs text-red-600 font-medium">{expenseError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold transition"
            >
              + Log Household Expense
            </button>
          </form>

          <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {expenses.map((exp) => (
              <li
                key={exp.id}
                className="flex items-center justify-between gap-2 bg-cream-50 border border-[#EFE3D2] rounded-xl px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#26201B] truncate">
                    {exp.title}
                  </p>
                  <p className="text-[11px] text-[#7A6B5D]">
                    {exp.category} • {exp.date}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold text-terracotta-700">
                    {currencySymbol}
                    {exp.amount}
                  </span>
                  <button
                    onClick={() => onDeleteExpense(exp.id)}
                    className="text-[#9A8A7B] hover:text-red-600"
                    aria-label="Remove expense"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
