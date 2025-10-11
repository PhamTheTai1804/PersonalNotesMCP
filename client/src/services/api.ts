import axios from 'axios';

export const api = axios.create({
  baseURL: '/api'
});

export type Note = {
  _id: string;
  title: string;
  content: string;
  tags: string[];
  notebook?: string;
  pinned: boolean;
  archived: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  summary?: string;
  summaryUpdatedAt?: string | null;
};

export type ListNotesParams = {
  q?: string;
  tags?: string[];
  notebook?: string;
  pinned?: boolean;
  archived?: boolean;
  deleted?: boolean;
   sort?: 'updatedAt' | 'createdAt' | 'title';
  order?: 'asc' | 'desc';
  limit?: number;
  page?: number;
  tag?: string; 
};

export async function listNotes(params?: ListNotesParams) {
  const res = await api.get<Note[]>('/notes', { params });
  return res.data;
}
export async function getNote(id: string) {
  const res = await api.get<Note>(`/notes/${id}`);
  return res.data;
}
export async function createNote(payload: Partial<Note> & { title: string }) {
  const res = await api.post<Note>('/notes', payload);
  return res.data;
}
export async function updateNote(id: string, payload: Partial<Note>) {
  const res = await api.put<Note>(`/notes/${id}`, payload);
  return res.data;
}
export async function archiveNote(id: string, archive: boolean) {
  const path = archive ? `/notes/${id}/archive` : `/notes/${id}/unarchive`;
  const res = await api.post<Note>(path);
  return res.data;
}
export async function pinNote(id: string, pin: boolean) {
  const path = pin ? `/notes/${id}/pin` : `/notes/${id}/unpin`;
  const res = await api.post<Note>(path);
  return res.data;
}
export async function generateSummary(id: string, opts?: { language?: string; maxWords?: number }) {
  const res = await api.post<Note>(`/notes/${id}/summary`, opts ?? {});
  return res.data;
}

export async function getSummaries(ids: string[], opts?: { language?: string; maxWords?: number; force?: boolean }) {
  const res = await api.post<Record<string, string>>(`/notes/summaries`, {
    ids,
    ...(opts ?? {}),
  });
  return res.data;
}

export async function deleteNote(id: string) {
  const res = await api.delete<Note>(`/notes/${id}`);
  return res.data;
}
