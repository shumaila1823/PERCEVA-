import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, FIELD_LIMITS, isValidPhone, sanitizeId } from '../lib/validation';
import {
  AccessibilityPreferences,
  DEFAULT_PREFERENCES,
  EmergencyContact,
  HistoryEntry,
  MemoryItem,
} from '../types/perceva';

const GUEST_KEYS = {
  prefs: 'perceva_guest_prefs',
  memories: 'perceva_guest_memories',
  history: 'perceva_guest_history',
  contacts: 'perceva_guest_contacts',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function loadGuestPreferences(): AccessibilityPreferences {
  return { ...DEFAULT_PREFERENCES, ...readLocal<Partial<AccessibilityPreferences>>(GUEST_KEYS.prefs, {}) };
}

export function saveGuestPreferences(prefs: AccessibilityPreferences): void {
  writeLocal(GUEST_KEYS.prefs, prefs);
}

// --- User Profile & Preferences ---
export async function loadUserPreferences(
  userId: string,
  displayName: string,
  email: string
): Promise<AccessibilityPreferences> {
  const path = `users/${userId}`;
  try {
    const ref = doc(db, 'users', userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const initial: AccessibilityPreferences = loadGuestPreferences();
      await setDoc(ref, {
        userId,
        displayName: clampString(displayName, FIELD_LIMITS.displayName),
        email: clampString(email, FIELD_LIMITS.email),
        ...initial,
        voiceURI: clampString(initial.voiceURI, FIELD_LIMITS.voiceURI),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return initial;
    }
    const d = snap.data();
    return {
      language: d.language === 'ur' ? 'ur' : 'en',
      speechRate: typeof d.speechRate === 'number' ? d.speechRate : 1.0,
      speechVolume: typeof d.speechVolume === 'number' ? d.speechVolume : 1.0,
      voiceURI: typeof d.voiceURI === 'string' ? d.voiceURI : '',
      highContrast: Boolean(d.highContrast),
      largeText: Boolean(d.largeText),
      reducedMotion: Boolean(d.reducedMotion),
      haptics: d.haptics !== false,
      voiceFirst: Boolean(d.voiceFirst),
      saveHistory: Boolean(d.saveHistory),
      preferredCamera: d.preferredCamera === 'user' ? 'user' : 'environment',
      defaultCurrency: d.defaultCurrency || 'PKR',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserPreferences(
  userId: string,
  displayName: string,
  prefs: AccessibilityPreferences
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      displayName: clampString(displayName, FIELD_LIMITS.displayName),
      language: prefs.language,
      speechRate: Math.min(2, Math.max(0.5, prefs.speechRate)),
      speechVolume: Math.min(1, Math.max(0, prefs.speechVolume)),
      voiceURI: clampString(prefs.voiceURI, FIELD_LIMITS.voiceURI),
      highContrast: Boolean(prefs.highContrast),
      largeText: Boolean(prefs.largeText),
      reducedMotion: Boolean(prefs.reducedMotion),
      haptics: Boolean(prefs.haptics),
      voiceFirst: Boolean(prefs.voiceFirst),
      saveHistory: Boolean(prefs.saveHistory),
      preferredCamera: prefs.preferredCamera,
      defaultCurrency: prefs.defaultCurrency,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Saved Memories ---
export async function listMemories(userId: string | null): Promise<MemoryItem[]> {
  if (!userId) {
    return readLocal<MemoryItem[]>(GUEST_KEYS.memories, []);
  }
  const path = `users/${userId}/memories`;
  try {
    const q = query(
      collection(db, 'users', userId, 'memories'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId),
          label: String(d.label),
          description: String(d.description),
          category: d.category as MemoryItem['category'],
          locationNote: String(d.locationNote || ''),
          createdAt: toIso(d.createdAt),
          updatedAt: toIso(d.updatedAt),
        };
      })
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveMemory(
  userId: string | null,
  input: { label: string; description: string; category: MemoryItem['category']; locationNote: string },
  existingId?: string
): Promise<MemoryItem> {
  const now = new Date().toISOString();
  const label = clampString(input.label, FIELD_LIMITS.memoryLabel);
  const description = clampString(input.description, FIELD_LIMITS.memoryDescription);
  const locationNote = clampString(input.locationNote, FIELD_LIMITS.locationNote);
  if (!label || !description) {
    throw new Error('Both a label and description are required.');
  }

  const id = sanitizeId(existingId || `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

  if (!userId) {
    const list = readLocal<MemoryItem[]>(GUEST_KEYS.memories, []);
    const existing = list.find((m) => m.id === id);
    const item: MemoryItem = {
      id,
      userId: 'guest',
      label,
      description,
      category: input.category,
      locationNote,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    const next = existing ? list.map((m) => (m.id === id ? item : m)) : [item, ...list];
    writeLocal(GUEST_KEYS.memories, next);
    return item;
  }

  const path = `users/${userId}/memories/${id}`;
  try {
    const ref = doc(db, 'users', userId, 'memories', id);
    if (existingId) {
      await updateDoc(ref, {
        label,
        description,
        category: input.category,
        locationNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId,
        label,
        description,
        category: input.category,
        locationNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, userId, label, description, category: input.category, locationNote, createdAt: now, updatedAt: now };
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeMemory(userId: string | null, id: string): Promise<void> {
  if (!userId) {
    const list = readLocal<MemoryItem[]>(GUEST_KEYS.memories, []);
    writeLocal(GUEST_KEYS.memories, list.filter((m) => m.id !== id));
    return;
  }
  const path = `users/${userId}/memories/${id}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'memories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- History Entries (text summaries only; raw images are never stored) ---
export async function listHistory(userId: string | null): Promise<HistoryEntry[]> {
  if (!userId) {
    return readLocal<HistoryEntry[]>(GUEST_KEYS.history, []);
  }
  const path = `users/${userId}/history`;
  try {
    const q = query(
      collection(db, 'users', userId, 'history'),
      where('userId', '==', userId),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId),
          module: d.module as HistoryEntry['module'],
          title: String(d.title),
          summary: String(d.summary),
          language: (d.language === 'ur' ? 'ur' : 'en') as HistoryEntry['language'],
          createdAt: toIso(d.createdAt),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addHistoryEntry(
  userId: string | null,
  entry: Omit<HistoryEntry, 'id' | 'userId' | 'createdAt'>
): Promise<HistoryEntry> {
  const now = new Date().toISOString();
  const id = sanitizeId(`hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const title = clampString(entry.title, FIELD_LIMITS.historyTitle) || 'Activity';
  const summary = clampString(entry.summary, FIELD_LIMITS.historySummary) || '';

  if (!userId) {
    const item: HistoryEntry = { id, userId: 'guest', module: entry.module, title, summary, language: entry.language, createdAt: now };
    const list = readLocal<HistoryEntry[]>(GUEST_KEYS.history, []);
    writeLocal(GUEST_KEYS.history, [item, ...list].slice(0, 60));
    return item;
  }

  const path = `users/${userId}/history/${id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'history', id), {
      userId,
      module: entry.module,
      title,
      summary,
      language: entry.language,
      createdAt: serverTimestamp(),
    });
    return { id, userId, module: entry.module, title, summary, language: entry.language, createdAt: now };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeHistoryEntry(userId: string | null, id: string): Promise<void> {
  if (!userId) {
    const list = readLocal<HistoryEntry[]>(GUEST_KEYS.history, []);
    writeLocal(GUEST_KEYS.history, list.filter((h) => h.id !== id));
    return;
  }
  const path = `users/${userId}/history/${id}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'history', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Emergency Contacts ---
export async function listContacts(userId: string | null): Promise<EmergencyContact[]> {
  if (!userId) {
    return readLocal<EmergencyContact[]>(GUEST_KEYS.contacts, []);
  }
  const path = `users/${userId}/contacts`;
  try {
    const q = query(
      collection(db, 'users', userId, 'contacts'),
      where('userId', '==', userId),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId),
          name: String(d.name),
          relationship: String(d.relationship || ''),
          phone: String(d.phone),
          email: String(d.email || ''),
          createdAt: toIso(d.createdAt),
          updatedAt: toIso(d.updatedAt),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveContact(
  userId: string | null,
  input: { name: string; relationship: string; phone: string; email: string }
): Promise<EmergencyContact> {
  const name = clampString(input.name, FIELD_LIMITS.contactName);
  const relationship = clampString(input.relationship, FIELD_LIMITS.contactRelationship);
  const phone = clampString(input.phone, FIELD_LIMITS.contactPhone);
  const email = clampString(input.email, FIELD_LIMITS.email);

  if (!name) throw new Error('Contact name is required.');
  if (!isValidPhone(phone)) throw new Error('Please enter a valid phone number (digits, +, spaces, hyphens, or parentheses).');

  const now = new Date().toISOString();
  const id = sanitizeId(`cnt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);

  if (!userId) {
    const item: EmergencyContact = { id, userId: 'guest', name, relationship, phone, email, createdAt: now, updatedAt: now };
    const list = readLocal<EmergencyContact[]>(GUEST_KEYS.contacts, []);
    writeLocal(GUEST_KEYS.contacts, [item, ...list]);
    return item;
  }

  const path = `users/${userId}/contacts/${id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'contacts', id), {
      userId,
      name,
      relationship,
      phone,
      email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, userId, name, relationship, phone, email, createdAt: now, updatedAt: now };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeContact(userId: string | null, id: string): Promise<void> {
  if (!userId) {
    const list = readLocal<EmergencyContact[]>(GUEST_KEYS.contacts, []);
    writeLocal(GUEST_KEYS.contacts, list.filter((c) => c.id !== id));
    return;
  }
  const path = `users/${userId}/contacts/${id}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'contacts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearAllUserData(userId: string | null): Promise<void> {
  if (!userId) {
    Object.values(GUEST_KEYS).forEach((k) => localStorage.removeItem(k));
    return;
  }
  const [memories, history, contacts] = await Promise.all([
    listMemories(userId),
    listHistory(userId),
    listContacts(userId),
  ]);
  await Promise.all([
    ...memories.map((m) => removeMemory(userId, m.id)),
    ...history.map((h) => removeHistoryEntry(userId, h.id)),
    ...contacts.map((c) => removeContact(userId, c.id)),
  ]);
}
