import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  BudgetWorkspace,
  CurrencyCode,
  FamilyMember,
} from '../types/budget';

interface TeamAndSyncModalProps {
  isOpen: boolean;
  workspace: BudgetWorkspace;
  syncStatus: 'local' | 'connecting' | 'synced' | 'error';
  syncError?: string | null;
  onClose: () => void;
  onUpdateSettings: (patch: {
    title: string;
    weddingDate: string;
    currency: CurrencyCode;
    members: FamilyMember[];
  }) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportFullExcel: () => void;
  onExportBudgetExcel: () => void;
  onExportGuestExcel: () => void;
  onLoadSample: () => void;
  onStartFresh: () => void;
  onLockPasscode?: () => void;
}

export const TeamAndSyncModal: React.FC<TeamAndSyncModalProps> = ({
  isOpen,
  workspace,
  syncStatus,
  syncError,
  onClose,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onExportFullExcel,
  onExportBudgetExcel,
  onExportGuestExcel,
  onLoadSample,
  onStartFresh,
  onLockPasscode,
}) => {
  const [title, setTitle] = useState(workspace.title);
  const [weddingDate, setWeddingDate] = useState(workspace.weddingDate);
  const [currency, setCurrency] = useState<CurrencyCode>(workspace.currency);
  const [members, setMembers] = useState<FamilyMember[]>(workspace.members);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(workspace.title);
    setWeddingDate(workspace.weddingDate);
    setCurrency(workspace.currency);
    setMembers(workspace.members);
  }, [isOpen, workspace]);

  if (!isOpen) return null;

  const handleMemberChange = (
    index: number,
    field: 'name' | 'role',
    value: string
  ) => {
    setMembers((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
  };

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      title: title.trim() || "Saumya's Wedding Manager",
      weddingDate,
      currency,
      members: members.map((m, idx) => ({
        ...m,
        name: m.name.trim() || `Person ${idx + 1}`,
        role: m.role.trim() || 'Family',
      })),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-xs sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-100 bg-stone-50/70 shrink-0">
          <h3 className="text-lg font-bold text-stone-900 font-display">
            Wedding Settings, 4-Person Team & Free Cloud Sync
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-7">
          {/* General + 4 People */}
          <form onSubmit={handleSaveGeneral} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Wedding Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20"
                >
                  <option value="INR">₹ INR (Rupees)</option>
                  <option value="USD">$ USD (Dollars)</option>
                  <option value="EUR">€ EUR (Euros)</option>
                  <option value="GBP">£ GBP (Pounds)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
                Wedding Date (Optional, for countdown)
              </label>
              <input
                type="date"
                value={weddingDate}
                onChange={(e) => setWeddingDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/20"
              />
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-600 mb-2.5">
                <Users className="w-4 h-4 text-rose-700" />
                4 Family Members Using This Tracker
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {members.map((member, idx) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50/50"
                  >
                    <span
                      className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: member.color }}
                    >
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={member.name}
                      onChange={(e) =>
                        handleMemberChange(idx, 'name', e.target.value)
                      }
                      placeholder="Name"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={member.role}
                      onChange={(e) =>
                        handleMemberChange(idx, 'role', e.target.value)
                      }
                      placeholder="Role"
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-600"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-sm font-semibold bg-rose-800 text-white hover:bg-rose-900 cursor-pointer"
              >
                Save Team & Wedding Settings
              </button>
            </div>
          </form>

          {/* Free 4-Person Cloud Sync */}
          <div className="pt-6 border-t border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {syncStatus === 'synced' ? (
                  <Cloud className="w-4 h-4 text-emerald-600" />
                ) : (
                  <CloudOff className="w-4 h-4 text-stone-500" />
                )}
                <h4 className="text-sm font-bold text-stone-900">
                  Free 4-Person Live Cloud Sync (Optional — Supabase)
                </h4>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-100 text-emerald-800'
                    : syncStatus === 'error'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-stone-100 text-stone-600'
                }`}
              >
                {syncStatus === 'synced'
                  ? 'Live Synced'
                  : syncStatus === 'connecting'
                    ? 'Connecting...'
                    : syncStatus === 'error'
                      ? 'Sync Error'
                      : 'Local Browser Mode'}
              </span>
            </div>

            <p className="text-xs text-stone-500 leading-relaxed">
              Protected by your secret <strong>Family Passcode</strong>. Direct database listing is disabled; only devices with the passcode can read or update data.
            </p>

            {onLockPasscode && (
              <div>
                <button
                  type="button"
                  onClick={onLockPasscode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Lock / Switch Family Passcode
                </button>
              </div>
            )}

            {syncError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {syncError}
              </div>
            )}
          </div>

          {/* Export / Import / Reset */}
          <div className="pt-6 border-t border-stone-200 space-y-3">
            <h4 className="text-sm font-bold text-stone-900">
              Backup, Export & Data Management
            </h4>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON Backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON Backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportJson(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={onExportFullExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Export Complete Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={onExportBudgetExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Budget Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={onExportGuestExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Guest List Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Load Sample Data
              </button>
              <button
                type="button"
                onClick={onStartFresh}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Start Fresh (Empty)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
