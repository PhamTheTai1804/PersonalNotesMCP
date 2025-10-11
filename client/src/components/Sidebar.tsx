import { useNotes } from '../store/notes';

export default function Sidebar() {
  const { newNote, loadNotes, setFilters, filters } = useNotes();

  const applyAll = async () => {
    setFilters({ pinned: undefined, archived: undefined, deleted: undefined });
    await loadNotes();
  };
  const applyPinned = async () => {
    setFilters({ pinned: true, archived: undefined, deleted: undefined });
    await loadNotes();
  };
  const applyArchived = async () => {
    setFilters({ archived: true, pinned: undefined, deleted: undefined });
    await loadNotes();
  };

  //Sort
  const onSortChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sort = e.target.value as 'updatedAt' | 'createdAt' | 'title';
    setFilters({ sort });
    await loadNotes();
  };
  const onOrderChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const order = e.target.value as 'asc' | 'desc';
    setFilters({ order });
    await loadNotes();
  };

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
          flex items-center gap-2
          px-3 py-2 rounded border transition-colors
          bg-green-600 text-white hover:bg-green-700 border-green-700
          dark:bg-green-700 dark:hover:bg-green-800 dark:border-green-800
          font-medium
        "
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          className="w-5 h-5"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        New Note
      </button>

      {/* Filters */}
      <div className="mt-4">
        <h3 className="font-semibold text-gray-700 dark:text-zinc-200">Filters</h3>

        <div className="flex flex-col gap-1 mt-2">
          <button
            onClick={applyAll}
            className="text-left px-2 py-1 rounded transition-colors hover:bg-gray-100 dark:hover:bg-zinc-800"
          >
            All
          </button>

          <button
            onClick={applyPinned}
            className="text-left px-2 py-1 rounded transition-colors hover:bg-gray-100 dark:hover:bg-zinc-800"
          >
            Pinned
          </button>

          <button
            onClick={applyArchived}
            className="text-left px-2 py-1 rounded transition-colors hover:bg-gray-100 dark:hover:bg-zinc-800"
          >
            Archived
          </button>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="font-semibold text-gray-700 dark:text-zinc-200">Sort</h3>

        <div className="mt-2 flex flex-col gap-2">
          <label className="text-sm">
            Sort by
            <select
              value={filters.sort ?? 'updatedAt'}
              onChange={onSortChange}
              className="
                mt-1 w-full px-2 py-1 border rounded
                bg-white text-gray-900 border-gray-300
                dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700
              "
            >
              <option value="updatedAt">Updated date</option>
              <option value="createdAt">Created date</option>
              <option value="title">Title</option>
            </select>
          </label>

          <label className="text-sm">
            Order
            <select
              value={filters.order ?? 'desc'}
              onChange={onOrderChange}
              className="
                mt-1 w-full px-2 py-1 border rounded
                bg-white text-gray-900 border-gray-300
                dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700
              "
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </label>
        </div>
      </div>
    </aside>
  );
}