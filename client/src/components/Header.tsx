import { useNotes } from '../store/notes';
import { useEffect } from 'react';
import DarkModeToggle from './DarkmodeToggle';


export default function Header() {
  const { query, setQuery, loadNotes } = useNotes();

  return (
    <header className="p-3 border-b flex gap-3 items-center
                       bg-white text-gray-900 dark:bg-zinc-900 dark:text-zinc-100">
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyUp={e => (e.key === 'Enter' ? loadNotes({ q: query }) : null)}
        placeholder="Search notes…"
        className="border rounded px-3 py-2 w-full
                   bg-white dark:bg-zinc-800 dark:text-zinc-100
                   border-gray-200 dark:border-zinc-700"
      />
      <DarkModeToggle />
    </header>
  );
}
