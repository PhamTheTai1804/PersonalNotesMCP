import { useEffect, useState } from 'react';

export default function DarkModeToggle() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const html = document.documentElement;
    if (isDark) {
      html.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      html.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(v => !v)}
      className="inline-flex items-center gap-2 rounded border px-3 py-1
                 bg-white text-gray-900 hover:bg-gray-50
                 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700
                 transition-colors"
      title="Chuyển chế độ sáng/tối"
    >
      <span className="text-sm font-medium">{isDark ? 'Light' : 'Dark'}</span>
      <span className="inline-block w-4 h-4 rounded-full
                       bg-gray-900 dark:bg-yellow-300" />
    </button>
  );
}
