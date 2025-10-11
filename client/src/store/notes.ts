// client/src/store/notes.ts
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
  deleteNote,
} from '../services/api';

type NotesState = {
  notes: Note[];
  activeId?: string;
  active?: Note;
  loading: boolean;

  query: string;
  setQuery: (q: string) => void;

  // NEW: giữ trạng thái bộ lọc hiện tại
  filters: Partial<ListNotesParams>;
  setFilters: (f: Partial<ListNotesParams>) => void;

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
  deleteById: (id: string) => Promise<void>;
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

  // NEW: khởi tạo filters rỗng
  filters: {},
  setFilters: (f) => {
    // Nếu muốn loại trừ pinned/archived lẫn nhau, có thể xử lý thêm ở đây.
    const next = { ...get().filters, ...f };
    set({ filters: next });
  },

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
    try {
      // Hợp nhất filters hiện tại + params mới + query hiện tại
      const base = get().filters ?? {};
      const qFromParams = params && 'q' in params ? params.q : undefined;
      const q = qFromParams ?? get().query;

      const effective: ListNotesParams = {
        ...base,
        ...(params ?? {}),
        ...(q ? { q } : {}),
      };

      const items = await listNotes(effective);
      set({ notes: items });

      // Nếu chưa có activeId, chọn item đầu tiên
      if (!get().activeId && items[0]?._id) {
        await get().select(items[0]._id);
      }

      // Prefetch summaries cho những note còn thiếu
      const missing = items
        .filter(n => !n.summary || n.summary.length < 10)
        .slice(0, 20)
        .map(n => n._id);

      if (missing.length) {
        await get().ensureSummariesFor(missing);
      }
    } catch (e) {
      console.error('loadNotes error', e);
    } finally {
      set({ loading: false });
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
  
deleteById: async (id) => {
    try {
      // Gọi API xóa mềm
      await deleteNote(id);

      // Lấy danh sách hiện tại trước khi xóa để chọn "hàng xóm" làm active
      const prev = get().notes;
      const next = prev.filter(n => n._id !== id);

      set({ notes: next });

      // Nếu đang xem note vừa xóa → chọn hàng xóm
      if (get().activeId === id) {
        const idx = prev.findIndex(n => n._id === id);
        const neighbor = next[idx] || next[idx - 1]; // ưu tiên phần tử cùng vị trí, nếu không có thì chọn phần tử trước đó

        if (neighbor?._id) {
          await get().select(neighbor._id);
        } else {
          set({ activeId: undefined, active: undefined });
        }
      }
    } catch (e) {
      console.error('deleteById error', e);
      // Optional: hiển thị toast lỗi hoặc rollback
    }
  },
}));