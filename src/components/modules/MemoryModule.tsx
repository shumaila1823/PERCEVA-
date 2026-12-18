import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Search, Trash2, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useAuth } from '../../hooks/useAuth';
import { listMemories, removeMemory, saveMemory } from '../../services/firestoreService';
import { MemoryItem } from '../../types/perceva';

export const MemoryModule: React.FC = () => {
  const { speak, announce } = useAccessibility();
  const { user } = useAuth();

  const [items, setItems] = useState<MemoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | MemoryItem['category']>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MemoryItem['category']>('object');
  const [locationNote, setLocationNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await listMemories(user?.uid || null);
      setItems(list);
    } catch {
      setError('Could not load saved memories right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const saved = await saveMemory(
        user?.uid || null,
        { label, description, category, locationNote },
        editingId || undefined
      );
      setItems((prev) =>
        editingId ? prev.map((m) => (m.id === editingId ? saved : m)) : [saved, ...prev]
      );
      setEditingId(null);
      setLabel('');
      setDescription('');
      setLocationNote('');
      setCategory('object');
      announce(editingId ? 'Memory updated.' : 'Memory saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this note.');
    }
  };

  const startEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setLabel(item.label);
    setDescription(item.description);
    setCategory(item.category);
    setLocationNote(item.locationNote);
  };

  const handleDelete = async (id: string) => {
    try {
      await removeMemory(user?.uid || null, id);
      setItems((prev) => prev.filter((m) => m.id !== id));
      announce('Memory deleted.');
    } catch {
      setError('Could not delete this memory.');
    }
  };

  const filtered = items.filter((item) => {
    const matchesCat = filter === 'all' || item.category === filter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.locationNote.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-[#A7F3C5] font-medium">PERCEVA Memory · Personal Notes</p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold">Saved object and location notes</h2>
        <p className="text-sm sm:text-base text-[#A6B1AB] max-w-3xl">
          Store text-only reminders such as where your laptop, keys, or documents are kept. {user ? 'Synced privately to your Google account.' : 'Stored locally in Guest Mode.'} Raw camera images are never saved.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="perceva-surface rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#F7FAF8]">
          {editingId ? 'Edit Memory Note' : 'Add a Memory Note'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-sm">
            <span className="text-[#A6B1AB] block">Label</span>
            <input
              type="text"
              required
              maxLength={120}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., Laptop, House keys, Blue folder"
              className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-[#A6B1AB] block">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MemoryItem['category'])}
              className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
            >
              <option value="object">Object</option>
              <option value="location">Location</option>
              <option value="document">Document</option>
              <option value="personal">Personal</option>
            </select>
          </label>
        </div>

        <label className="space-y-1.5 text-sm block">
          <span className="text-[#A6B1AB] block">Description</span>
          <textarea
            required
            maxLength={1000}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., My black laptop is on the wooden desk beside the lamp."
            className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8]"
          />
        </label>

        <label className="space-y-1.5 text-sm block">
          <span className="text-[#A6B1AB] block">Location note (optional)</span>
          <input
            type="text"
            maxLength={240}
            value={locationNote}
            onChange={(e) => setLocationNote(e.target.value)}
            placeholder="e.g., Study room, top right drawer"
            className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/22 px-3.5 py-2.5 text-[#F7FAF8] min-h-[44px]"
          />
        </label>

        {error && (
          <p role="alert" className="text-sm text-amber-200">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#18A874] text-[#0B1914] text-sm font-semibold hover:bg-[#28C58B] cursor-pointer min-h-[44px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Save Changes' : 'Save Memory'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setLabel('');
                setDescription('');
                setLocationNote('');
              }}
              className="px-4 py-2.5 rounded-xl border border-white/20 text-sm text-[#A6B1AB] hover:text-[#F7FAF8] cursor-pointer min-h-[44px]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="perceva-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-[#A6B1AB] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <label htmlFor="memory-search" className="sr-only">
              Search saved memories
            </label>
            <input
              id="memory-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full rounded-xl bg-[#0B1914] border border-[#A7F3C5]/20 pl-10 pr-4 py-2.5 text-sm text-[#F7FAF8] min-h-[44px]"
            />
          </div>

          <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#0B1914] border border-[#A7F3C5]/15">
            {(['all', 'object', 'location', 'document', 'personal'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  filter === cat ? 'bg-[#164B38] text-[#F7FAF8]' : 'text-[#A6B1AB] hover:text-[#F7FAF8]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#A6B1AB]">Loading saved notes...</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-[#A6B1AB]">No saved memory notes match your view.</p>
        ) : (
          <ul className="divide-y divide-[#A7F3C5]/12">
            {filtered.map((item) => (
              <li key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[#A7F3C5] capitalize">
                    {item.category}
                    {item.locationNote ? ` · ${item.locationNote}` : ''}
                  </p>
                  <p className="font-display text-lg font-semibold text-[#F7FAF8]">{item.label}</p>
                  <p className="text-sm text-[#A6B1AB] leading-relaxed">{item.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => speak(`${item.label}. ${item.description}${item.locationNote ? `. Location: ${item.locationNote}` : ''}`)}
                    aria-label={`Read ${item.label} aloud`}
                    className="p-2.5 rounded-xl border border-[#A7F3C5]/20 text-[#A7F3C5] hover:bg-[#164B38] cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={`Edit ${item.label}`}
                    className="p-2.5 rounded-xl border border-white/15 text-[#F7FAF8] hover:bg-white/5 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                  >
                    <Edit2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    aria-label={`Delete ${item.label}`}
                    className="p-2.5 rounded-xl border border-amber-400/30 text-amber-200 hover:bg-amber-950/50 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
