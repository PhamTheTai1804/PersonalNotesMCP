import { useNotes } from '../store/notes';
import { motion } from 'framer-motion';
import { useEffect } from 'react';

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

  return (
    <div
      className="
        w-80 border-r bg-white text-gray-900 border-gray-200
        dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800
        flex flex-col
      "
      style={{ scrollbarGutter: 'stable' }}
    >
      <div
        className="
          flex-1 min-h-0 overflow-y-auto overscroll-contain
        "
      >
        {notes.map((n) => {
          const isActive = activeId === n._id;

          return (
            <motion.div
              layout
              key={n._id}
              aria-selected={isActive}
              className={`
                px-3 py-2 border-b transition-colors
                hover:bg-gray-50 dark:hover:bg-zinc-800
                border-gray-200 dark:border-zinc-800
                ${isActive ? 'bg-gray-200 text-gray-900 dark:bg-zinc-700 dark:text-zinc-100' : ''}
              `}
            >
              <div className="flex items-start gap-2">
                {/* Chọn note */}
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