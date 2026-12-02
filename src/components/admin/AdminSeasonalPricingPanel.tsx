import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Power,
  CalendarRange,
  Check,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  formatBDT,
  ROOM_CATEGORIES,
  type RoomCategory,
} from '../../config/resortConfig';
import {
  deleteSeasonalPricingAdmin,
  saveSeasonalPricingAdmin,
  type SeasonalPricingRule,
} from '../../services/adminService';
import { getTodayDateString } from '../../services/bookingService';

interface AdminSeasonalPricingPanelProps {
  rules: SeasonalPricingRule[];
  onRefresh: () => Promise<void>;
}

function createEmptyRule(): SeasonalPricingRule {
  const today = getTodayDateString();
  const nextWeek = new Date(`${today}T00:00:00Z`);
  nextWeek.setUTCDate(nextWeek.getUTCDate() + 7);
  return {
    id: `season-${Date.now().toString(36)}`,
    name: '',
    roomCategory: 'All',
    startDate: today,
    endDate: nextWeek.toISOString().slice(0, 10),
    adjustmentType: 'percentage',
    value: 20,
    isActive: true,
  };
}

export function AdminSeasonalPricingPanel({
  rules,
  onRefresh,
}: AdminSeasonalPricingPanelProps) {
  const [editingRule, setEditingRule] = useState<SeasonalPricingRule | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule) return;
    setError(null);
    setNotice(null);

    if (!editingRule.name.trim()) {
      setError('Please enter a holiday or season name (e.g., Eid Holiday Peak).');
      return;
    }
    if (!editingRule.startDate || !editingRule.endDate || editingRule.endDate < editingRule.startDate) {
      setError('End date must be on or after the start date.');
      return;
    }
    if (editingRule.adjustmentType === 'fixed_price' && editingRule.value < 500) {
      setError('Fixed nightly rate must be at least ৳500.');
      return;
    }
    if (
      editingRule.adjustmentType === 'percentage' &&
      (editingRule.value < -50 || editingRule.value > 300)
    ) {
      setError('Percentage adjustment must be between -50% and +300%.');
      return;
    }

    setSaving(true);
    try {
      await saveSeasonalPricingAdmin(editingRule);
      await onRefresh();
      setNotice(
        isNew
          ? `Added seasonal rule "${editingRule.name}".`
          : `Updated seasonal rule "${editingRule.name}".`
      );
      setEditingRule(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save seasonal pricing rule.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (rule: SeasonalPricingRule) => {
    setBusyId(rule.id);
    setError(null);
    try {
      await saveSeasonalPricingAdmin({ ...rule, isActive: !rule.isActive });
      await onRefresh();
      setNotice(`"${rule.name}" is now ${!rule.isActive ? 'active' : 'paused'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle rule.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rule: SeasonalPricingRule) => {
    setBusyId(rule.id);
    setError(null);
    try {
      await deleteSeasonalPricingAdmin(rule.id);
      setConfirmDeleteId(null);
      await onRefresh();
      setNotice(`Deleted seasonal rule "${rule.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete seasonal rule.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0A2240]">
            Seasonal &amp; Holiday Pricing Rules ({rules.length})
          </h2>
          <p className="text-xs text-slate-500">
            Active rules automatically adjust nightly rates and total stay quotes for matching
            dates. Category-specific rules override &quot;All Categories&quot; rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingRule(createEmptyRule());
            setIsNew(true);
            setError(null);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5B922] px-4 py-2 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Seasonal Rate</span>
        </button>
      </div>

      {error && !editingRule && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Rules List */}
      {rules.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <CalendarRange className="mx-auto h-8 w-8 text-slate-400" />
          <p className="font-semibold text-[#0A2240]">No Seasonal Pricing Rules Configured</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create peak season, weekend, or holiday pricing (e.g., +25% during Eid holidays or a
            fixed winter rate for Sea View Suites).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rules.map((rule) => {
            const busy = busyId === rule.id;
            return (
              <article
                key={rule.id}
                className={`rounded-xl border bg-white p-5 space-y-3 ${
                  rule.isActive ? 'border-slate-200' : 'border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#9A6A04]">
                      {rule.roomCategory === 'All' ? 'All Room Categories' : rule.roomCategory}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#0A2240]">
                      {rule.name}
                    </h3>
                  </div>
                  <span
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      rule.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {rule.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-[#FAFBFD] px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-slate-600 tabular-nums">
                    {rule.startDate} → {rule.endDate}
                  </span>
                  <span className="text-sm font-bold text-[#0A2240] tabular-nums">
                    {rule.adjustmentType === 'fixed_price'
                      ? `${formatBDT(rule.value)} / night`
                      : `${rule.value >= 0 ? '+' : ''}${rule.value}% on base price`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRule({ ...rule });
                      setIsNew(false);
                      setError(null);
                    }}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0A2240] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggle(rule)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                    <span>{rule.isActive ? 'Pause' : 'Activate'}</span>
                  </button>
                  {confirmDeleteId === rule.id ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(rule)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirm</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(rule.id)}
                      aria-label={`Delete ${rule.name}`}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Rule Modal */}
      {editingRule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="season-editor-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06162B]/65 sm:items-center sm:p-4"
          onClick={() => setEditingRule(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3
                id="season-editor-title"
                className="font-display text-xl font-semibold text-[#0A2240]"
              >
                {isNew ? 'Create Seasonal Rate' : `Edit ${editingRule.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                aria-label="Close modal"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="p-5 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                  Season / Holiday Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editingRule.name}
                  onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })}
                  placeholder="e.g., Winter Peak Season or Eid Holidays"
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                  Applies To Room Category
                </label>
                <select
                  value={editingRule.roomCategory}
                  onChange={(e) =>
                    setEditingRule({
                      ...editingRule,
                      roomCategory: e.target.value as 'All' | RoomCategory,
                    })
                  }
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                >
                  <option value="All">All Room Categories</option>
                  {ROOM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={editingRule.startDate}
                    onChange={(e) =>
                      setEditingRule({ ...editingRule, startDate: e.target.value })
                    }
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    End Date *
                  </label>
                  <input
                    type="date"
                    required
                    min={editingRule.startDate}
                    value={editingRule.endDate}
                    onChange={(e) => setEditingRule({ ...editingRule, endDate: e.target.value })}
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    Pricing Adjustment Type
                  </label>
                  <select
                    value={editingRule.adjustmentType}
                    onChange={(e) => {
                      const nextType = e.target.value as 'fixed_price' | 'percentage';
                      setEditingRule({
                        ...editingRule,
                        adjustmentType: nextType,
                        value: nextType === 'fixed_price' ? 4500 : 20,
                      });
                    }}
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240]"
                  >
                    <option value="percentage">Percentage (% Change)</option>
                    <option value="fixed_price">Fixed Nightly Price (৳)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                    {editingRule.adjustmentType === 'fixed_price'
                      ? 'Fixed Price (BDT ৳)'
                      : 'Percentage (+/- %)'}
                  </label>
                  <input
                    type="number"
                    required
                    value={editingRule.value}
                    onChange={(e) =>
                      setEditingRule({ ...editingRule, value: Number(e.target.value) })
                    }
                    className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3 text-sm text-[#0A2240] tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-[#0A2240] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingRule.isActive}
                  onChange={(e) =>
                    setEditingRule({ ...editingRule, isActive: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0A2240]"
                />
                <span>Rule Active Immediately</span>
              </label>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingRule(null)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5B922] px-5 py-2 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Save Rule</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
