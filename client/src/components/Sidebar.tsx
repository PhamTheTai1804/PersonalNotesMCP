import { useNotes } from '../store/notes';

export default function Sidebar() {
  const { newNote, loadNotes } = useNotes();

  return (
    <aside
      className="
        w-64 border-r p-3 flex flex-col gap-2
        bg-white text-gray-900 border-gray-200
        dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800
      "
    >
      <button
        onClick={newNote}
        className="
          px-3 py-2 rounded border transition-colors
          bg-white text-gray-900 hover:bg-gray-50 border-gray-300
          dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 dark:border-zinc-700
        "
      >
        New note
      </button>

      <div className="mt-4">
        <h3 className="font-semibold text-gray-700 dark:text-zinc-200">Filters</h3>

        <div className="flex flex-col gap-1 mt-2">
          <button
            onClick={() => loadNotes({})}
            className="
              text-left px-2 py-1 rounded transition-colors
              hover:bg-gray-100 dark:hover:bg-zinc-800
            "
          >
            All
          </button>

          <button
            onClick={() => loadNotes({ pinned: true })}
            className="
              text-left px-2 py-1 rounded transition-colors
              hover:bg-gray-100 dark:hover:bg-zinc-800
            "
          >
            Pinned
          </button>

          <button
            onClick={() => loadNotes({ archived: true })}
            className="
              text-left px-2 py-1 rounded transition-colors
              hover:bg-gray-100 dark:hover:bg-zinc-800
            "
          >
            Archived
          </button>
        </div>
      </div>
    </aside>
  );
}
