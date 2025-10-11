import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import NoteList from '../components/NoteList';
import Editor from '../components/Editor';
import { useEffect } from 'react';
import { useNotes } from '../store/notes';

export default function Home() {
  const { loadNotes } = useNotes();

  useEffect(()=>{ loadNotes({}); }, []);

return (
  <div className="h-screen flex flex-col bg-white text-gray-900 dark:bg-zinc-900 dark:text-zinc-100 overflow-hidden">
    <Header />

    <div className="flex flex-1 min-h-0 overflow-hidden">
      <Sidebar />
      <NoteList />
      <Editor />
    </div>
  </div>
);
}