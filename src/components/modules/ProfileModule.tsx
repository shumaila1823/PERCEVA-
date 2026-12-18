import React, { useEffect, useState } from 'react';
import { Download, LogIn, LogOut, Trash2, User } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import {
  clearAllUserData,
  listContacts,
  listHistory,
  listMemories,
  removeHistoryEntry,
} from '../../services/firestoreService';
import { HistoryEntry } from '../../types/perceva';

export const ProfileModule: React.FC = () => {
  const { user, signingIn, authError, signInWithGoogle, signOut } = useAuth();
  const { prefs, announce } = useAccessibility();

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [memoryCount, setMemoryCount] = useState(0);
  const [contactCount, setContactCount] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadSummary = async () => {
    try {
      const [h, m, c] = await Promise.all([
        listHistory(user?.uid || null),
        listMemories(user?.uid || null),
        listContacts(user?.uid || null),
      ]);
      setHistory(h);
      setMemoryCount(m.length);
      setContactCount(c.length);
    } catch {
      setStatusMsg('Some account records could not be loaded right now.');
    }
  };

  useEffect(() => {
    void loadSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleExport = async () => {
    try {
      const [h, m, c] = await Promise.all([
        listHistory(user?.uid || null),
        listMemories(user?.uid || null),
        listContacts(user?.uid || null),
      ]);
      const payload = { exportedAt: new Date().toISOString(), preferences: prefs, memories: m, history: h, contacts: c };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'perceva-personal-data.json';
      a.click();
      URL.revokeObjectURL(url);
      announce('Your personal PERCEVA data export has started.');
    } catch {
      setStatusMsg('Could not export data right now.');
    }
  };

  const handleClearAll = async () => {
    try {
      await clearAllUserData(user?.uid || null);
      setHistory([]);
      setMemoryCount(0);
      setContactCount(0);
      setConfirmClear(false);
      setStatusMsg('All saved memories, contacts, and history summaries have been deleted.');
      announce('All saved personal data cleared.');
    } catch {
      setStatusMsg('Could not clear all records. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">Profile &amp; Personal Data</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Account, history, and privacy controls</h2>
      </div>

      {/* Account Card */}
      <section className="perceva-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-14 w-14 rounded-full bg-[#164B38] border border-[#A7F3C5]/25 flex items-center justify-center shrink-0">
            <User className="h-7 w-7 text-[#A7F3C5]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-xl font-semibold text-[#F7FAF8] truncate">
              {user ? user.displayName || 'PERCEVA Member' : 'Guest Mode'}
            </p>
            <p className="text-sm text-[#A6B1AB] truncate">
              {user ? user.email : 'Using local browser storage. Sign in with Google to sync privately across devices.'}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#A7F3C5]/30 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 cursor-pointer min-h-[44px]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] disabled:opacity-50 cursor-pointer min-h-[44px]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
        </div>
      </section>

      {authError && (
        <div role="alert" className="rounded-2xl border border-amber-400/40 bg-amber-950/50 p-4 text-sm text-amber-100">
          {authError}
        </div>
      )}

      {statusMsg && (
        <p role="status" className="text-sm text-[#A7F3C5]">
          {statusMsg}
        </p>
      )}

      {/* Personal Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="perceva-surface rounded-2xl p-5">
          <p className="text-xs text-[#A6B1AB]">Saved Memory Notes</p>
          <p className="font-display text-3xl font-semibold text-[#F7FAF8] tabular-nums mt-1">{memoryCount}</p>
        </div>
        <div className="perceva-surface rounded-2xl p-5">
          <p className="text-xs text-[#A6B1AB]">History Summaries</p>
          <p className="font-display text-3xl font-semibold text-[#F7FAF8] tabular-nums mt-1">{history.length}</p>
        </div>
        <div className="perceva-surface rounded-2xl p-5">
          <p className="text-xs text-[#A6B1AB]">Emergency Contacts</p>
          <p className="font-display text-3xl font-semibold text-[#F7FAF8] tabular-nums mt-1">{contactCount}</p>
        </div>
      </div>

      {/* History List */}
      <section className="perceva-surface rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Recent Analysis Summaries</h3>
        {history.length === 0 ? (
          <p className="text-sm text-[#A6B1AB]">
            {prefs.saveHistory
              ? 'No history entries saved yet.'
              : 'History saving is currently turned off. You can enable it in Accessibility Settings.'}
          </p>
        ) : (
          <ul className="divide-y divide-[#A7F3C5]/12">
            {history.map((entry) => (
              <li key={entry.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-[#A7F3C5] capitalize tabular-nums">
                    {entry.module} · {new Date(entry.createdAt).toLocaleString()}
                  </p>
                  <p className="text-base font-medium text-[#F7FAF8]">{entry.title}</p>
                  <p className="text-sm text-[#A6B1AB] leading-relaxed">{entry.summary}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete history entry ${entry.title}`}
                  onClick={() =>
                    void removeHistoryEntry(user?.uid || null, entry.id).then(() =>
                      setHistory((prev) => prev.filter((x) => x.id !== entry.id))
                    )
                  }
                  className="p-2 rounded-lg border border-amber-400/25 text-amber-200 hover:bg-amber-950/50 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Data Controls */}
      <section className="perceva-surface rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">Your Data, Your Control</h3>
          <p className="text-sm text-[#A6B1AB]">Download a JSON copy of your notes and preferences or erase everything.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#A7F3C5]/28 text-[#F7FAF8] text-sm font-medium hover:bg-white/5 cursor-pointer min-h-[44px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Data
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-400/45 text-amber-200 text-sm font-medium hover:bg-amber-950/50 cursor-pointer min-h-[44px]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete All Saved Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleClearAll()}
                className="px-4 py-2.5 rounded-xl bg-amber-500 text-[#0B1914] text-sm font-semibold hover:bg-amber-400 cursor-pointer min-h-[44px]"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-4 py-2.5 rounded-xl border border-white/20 text-sm text-[#A6B1AB] cursor-pointer min-h-[44px]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
