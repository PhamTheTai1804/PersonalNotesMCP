import { useNotes } from '../store/notes';
import { motion } from 'framer-motion';
import { useEffect, MouseEvent } from 'react';

function previewText(s?: string, n = 120) {
  if (!s) return '';
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n) + '…' : t;
}

export default function NoteList() {
  const {
    notes,
    activeId,
    select,
    togglePin,
    toggleArchive,
    active,
    ensureSummariesFor,
    deleteById, 
  } = useNotes();

  useEffect(() => {
    const need = notes.filter(n => !n.summary || n.summary.length < 10).slice(0, 20).map(n => n._id);
    if (need.length) ensureSummariesFor(need);
  }, [notes, ensureSummariesFor]);

  const onPin = async (id: string, _pinned: boolean) => {
    if (active?._id === id) return togglePin();
    await select(id);
    await togglePin();
  };

  const onArchive = async (id: string, _archived: boolean) => {
    if (active?._id === id) return toggleArchive();
    await select(id);
    await toggleArchive();
  };

  const onDelete = async (id: string) => {
    const ok = window.confirm('Bạn có chắc muốn xóa ghi chú này?');
    if (!ok) return;
    await deleteById(id);
  };

  const onDeleteIconClick = async (e: MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    await onDelete(id);
  };

  return (
    <div
      className="
        w-80 border-r bg-white text-gray-900 border-gray-200
        dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800
        flex flex-col
      "
      style={{ scrollbarGutter: 'stable' }}
    >
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {notes.map((n) => {
          const isActive = activeId === n._id;

          return (
            <motion.div
              layout
              key={n._id}
              aria-selected={isActive}
              className={`
                group relative
                px-3 py-2 border-b transition-colors
                hover:bg-gray-50 dark:hover:bg-zinc-800
                border-gray-200 dark:border-zinc-800
                ${isActive ? 'bg-gray-200 text-gray-900 dark:bg-zinc-700 dark:text-zinc-100' : ''}
              `}
            >
              <button
                aria-label="Xóa ghi chú"
                title="Delete"
                onClick={(e) => onDeleteIconClick(e, n._id)}
                className={`
                  absolute bottom-2 right-2
                  inline-flex items-center justify-center
                  h-6 w-6 rounded-full border transition
                  opacity-0 group-hover:opacity-100
                  bg-red-50 text-red-700 hover:bg-red-100 border-red-200
                  dark:bg-red-900/30 dark:text-red-100 dark:hover:bg-red-900/50 dark:border-red-800
                `}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-4 w-4"
                >
                  <path d="M9 3h6a1 1 0 0 1 1 1v1h4a1 1 0 1 1 0 2h-1v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7H4a1 1 0 1 1 0-2h4V4a1 1 0 0 1 1-1Zm1 3h4V5h-4v1Zm-2 2v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8H8Zm3 3a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1Zm4 0a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1Z" />
                </svg>
              </button>

              <div className="flex items-start gap-2">
                <button
                  onClick={() => select(n._id)}
                  className="text-left flex-1 min-w-0"
                  title={n.summary}
                >
                  <div className="font-medium truncate">
                    {n.pinned ? '📌 ' : ''}
                    {n.title}
                  </div>

                  <div className="mt-0.5 text-xs text-gray-600 dark:text-zinc-400">
                    {n.summary
                      ? <span className="line-clamp-2">{n.summary}</span>
                      : <span className="opacity-70 italic">{previewText(n.content)}</span>}
                  </div>

                  <div className="mt-1 text-[11px] text-gray-500 dark:text-zinc-400 truncate">
                    {new Date(n.updatedAt).toLocaleString()}
                    {n.archived ? (
                      <span className="ml-1 text-amber-700 dark:text-amber-300">(archived)</span>
                    ) : null}
                  </div>
                </button>

                <div className="ml-2 flex gap-1 shrink-0">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    className="
                      text-xs px-2 py-1 rounded border transition-colors
                      bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200
                      dark:bg-rose-900/40 dark:text-rose-100 dark:hover:bg-rose-900/60 dark:border-rose-800
                    "
                    onClick={() => onPin(n._id, n.pinned)}
                    title={n.pinned ? 'Unpin' : 'Pin'}
                  >
                    {n.pinned ? 'Unpin' : 'Pin'}
                  </motion.button>

                  <button
                    className="
                      text-xs px-2 py-1 rounded border transition-colors
                      bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200
                      dark:bg-amber-900/40 dark:text-amber-100 dark:hover:bg-amber-900/60 dark:border-amber-800
                    "
                    onClick={() => onArchive(n._id, n.archived)}
                    title={n.archived ? 'Unarchive' : 'Archive'}
                  >
                    {n.archived ? 'Unarch.' : 'Arch.'}
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}