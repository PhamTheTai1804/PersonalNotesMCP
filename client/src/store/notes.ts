import { create } from 'zustand';
import type { Note, ListNotesParams } from '../services/api';
import {
  listNotes,
  getNote,
  createNote,
  updateNote,
  pinNote,
  archiveNote,
  getSummaries,
} from '../services/api';

type NotesState = {
  notes: Note[];
  activeId?: string;
  active?: Note;
  loading: boolean;

  query: string;
  setQuery: (q: string) => void;

  autoSaveEnabled: boolean;
  setAutoSaveEnabled: (value: boolean) => void;
  toggleAutoSave: () => void;

  prefetchingSummaries: boolean;
  ensureSummariesFor: (ids: string[], opts?: { force?: boolean }) => Promise<void>;

  loadNotes: (params?: ListNotesParams) => Promise<void>;
  select: (id: string) => Promise<void>;
  newNote: () => Promise<void>;
  saveActive: (payload: Partial<Note>) => Promise<void>;
  togglePin: () => Promise<void>;
  toggleArchive: () => Promise<void>;
};

function getInitialAutoSave(): boolean {
  try {
    if (typeof window === 'undefined') return true;
    const raw = window.localStorage.getItem('notes:autoSave');
    return raw ? JSON.parse(raw) : true;
  } catch {
    return true;
  }
}

export const useNotes = create<NotesState>((set, get) => ({
  notes: [],
  activeId: undefined,
  active: undefined,
  loading: false,

  query: '',
  setQuery: (q) => set({ query: q }),

  autoSaveEnabled: getInitialAutoSave(),
  setAutoSaveEnabled: (value: boolean) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('notes:autoSave', JSON.stringify(value));
      }
    } catch {}
    set({ autoSaveEnabled: value });
  },
  toggleAutoSave: () => {
    const next = !get().autoSaveEnabled;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('notes:autoSave', JSON.stringify(next));
      }
    } catch {}
    set({ autoSaveEnabled: next });
  },

  prefetchingSummaries: false,
  ensureSummariesFor: async (ids, opts) => {
    if (!ids?.length) return;
    if (get().prefetchingSummaries) return;
    set({ prefetchingSummaries: true });
    try {
      const map = await getSummaries(ids, { language: 'vi', maxWords: 60, force: opts?.force ?? false });
      if (map) {
        set({
          notes: get().notes.map((n) => (map[n._id] ? { ...n, summary: map[n._id] } : n)),
        });
        const { activeId, active } = get();
        if (activeId && active && map[activeId]) {
          set({ active: { ...active, summary: map[activeId] } });
        }
      }
    } finally {
      set({ prefetchingSummaries: false });
    }
  },

  loadNotes: async (params) => {
    set({ loading: true });
    const items = await listNotes(params);
    set({ notes: items, loading: false });

    if (!get().activeId && items[0]?._id) {
      await get().select(items[0]._id);
    }

    const missing = get()
      .notes
      .filter(n => !n.summary || n.summary.length < 10)
      .slice(0, 20)
      .map(n => n._id);

    if (missing.length) {
      await get().ensureSummariesFor(missing);
    }
  },

  select: async (id) => {
    set({ activeId: id });
    const note = await getNote(id);
    set({ active: note });

    if (!note.summary || note.summary.length < 10) {
      get().ensureSummariesFor([id]);
    }
  },

  newNote: async () => {
    const note = await createNote({ title: 'Untitled' });
    set({ notes: [note, ...get().notes] });
    await get().select(note._id);
  },

  saveActive: async (payload) => {
    const id = get().activeId;
    if (!id) return;
    const updated = await updateNote(id, payload);
    set({
      active: updated,
      notes: get().notes.map((n) => (n._id === id ? updated : n)),
    });

    if ('content' in payload) {
      get().ensureSummariesFor([id], { force: true });
    }
  },

  togglePin: async () => {
    const note = get().active;
    if (!note) return;
    const updated = await pinNote(note._id, !note.pinned);
    set({
      active: updated,
      notes: get().notes.map((n) => (n._id === note._id ? updated : n)),
    });
  },

  toggleArchive: async () => {
    const note = get().active;
    if (!note) return;
    const updated = await archiveNote(note._id, !note.archived);
    set({
      active: updated,
      notes: get().notes.map((n) => (n._id === note._id ? updated : n)),
    });
  },
}));