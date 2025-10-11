import React, { useEffect, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

type Props = {
  initialContent?: string;
  isMarkdown?: boolean;
  onChangeHtml?: (html: string) => void;
  className?: string;
};

export default function RichEditor({
  initialContent = '',
  isMarkdown = true,
  onChangeHtml,
  className,
}: Props) {

 
const initialHtml = useMemo(() => {
  const html = isMarkdown
    ? (marked.parse(initialContent || '', { async: false }) as string)
    : (initialContent || '');

  return DOMPurify.sanitize(html);
}, [initialContent, isMarkdown]);


  const editor = useEditor({
    content: initialHtml || '<p></p>',
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] }, 
      }),
      Underline, 
    ],
    onUpdate({ editor }) {
      const html = editor.getHTML();
      onChangeHtml?.(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(initialHtml, { emitUpdate: false }); // không trigger onUpdate ngay
  }, [editor, initialHtml]);

  useEffect(() => {
    return () => {
      editor?.destroy();
    };
  }, [editor]);

  const Toolbar = () => (
    <div className="mb-2 flex flex-wrap items-center gap-1 rounded-md border bg-white/75 border-gray-200 backdrop-blur px-2 py-2
                    dark:bg-zinc-900/75 dark:border-zinc-800">
      <div className="flex items-center gap-1 pr-2 mr-2 border-r border-gray-200 dark:border-zinc-800">
        <button
          onClick={() => editor?.chain().focus().toggleBold().run()}
          title="Bold (Ctrl/Cmd + B)"
          className="px-2 py-1 rounded border bg-white hover:bg-gray-50 border-gray-300
                     dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:border-zinc-700">
          <span className="font-bold">B</span>
        </button>
        <button
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          title="Italic (Ctrl/Cmd + I)"
          className="px-2 py-1 rounded border bg-white hover:bg-gray-50 border-gray-300
                     dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:border-zinc-700">
          <span className="italic">I</span>
        </button>
        <button
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          title="Underline (Ctrl/Cmd + U)"
          className="px-2 py-1 rounded border bg-white hover:bg-gray-50 border-gray-300
                     dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:border-zinc-700">
          <span className="underline underline-offset-2">U</span>
        </button>
        <button
          onClick={() => editor?.chain().focus().toggleCode().run()}
          className="px-2 py-1 rounded border bg-white hover:bg-gray-50 border-gray-300 font-mono
                     dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:border-zinc-700">
          `code`
        </button>
      </div>
    </div>
  );

  return (
    <div className={className}>
      <Toolbar />
      <div className="w-full min-h-[calc(100vh-220px)] border rounded p-2
                      bg-white text-gray-900 dark:bg-zinc-900 dark:text-zinc-100
                      border-gray-200 dark:border-zinc-800">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
