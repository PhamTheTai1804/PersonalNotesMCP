import { useNotes } from '../store/notes';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';

/**
 * Editor:
 * - Toolbar: B/I/Filltext + Pin(ghim note) + Archive(lưu trữ) + Auto-save toggle / Save now (khi OFF).
 * - Hỗ trợ Auto-save chỉ chạy khi autoSaveEnabled = true.
 * - Chỉ save khi nội dung thực sự thay đổi.
 * - Hỗ trợ phím tắt Ctrl + S để lưu (khi Auto-save tắt), Ctrl+B để in đậm, Ctrl+I để in nghiêng.
 */

export default function Editor() {
  const {
    active,
    saveActive,
    togglePin,
    toggleArchive,
    autoSaveEnabled,
    toggleAutoSave,
  } = useNotes();

  const [title, setTitle] = useState(active?.title || '');
  const [content, setContent] = useState(active?.content || '');

  const justLoadedRef = useRef<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [saving, setSaving] = useState<boolean>(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | undefined>(undefined);

  const [fillColor, setFillColor] = useState<string>('#ef4444');

  useEffect(() => {
    setTitle(active?.title || '');
    setContent(active?.content || '');
    justLoadedRef.current = true;
    setSaving(false);
  }, [active?._id]);

  useEffect(() => {
    if (!autoSaveEnabled) return;
    if (!active?._id) return;

    if (justLoadedRef.current) {
      justLoadedRef.current = false;
      return;
    }

    // Không save nếu chưa khác nội dung gốc
    if (title === active.title && content === active.content) {
      return;
    }

    setSaving(true);
    const timer = setTimeout(async () => {
      try {
        await saveActive({ title, content });
        setLastSavedAt(Date.now());
      } finally {
        setSaving(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [title, content, active?._id, autoSaveEnabled, saveActive, active?.title, active?.content]);

  /* Phím tắt */
  useEffect(() => {
    const onKeydown = (e: KeyboardEvent) => {
      const isSaveCombo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's';

      // Lưu
      if (isSaveCombo) {
        e.preventDefault();
        if (!active?._id) return;
        if (!autoSaveEnabled) {
          setSaving(true);
          Promise.resolve(saveActive({ title, content }))
            .then(() => setLastSavedAt(Date.now()))
            .finally(() => setSaving(false));
        }
        return;
      }

      // In đậm, in nghiêng
      const taFocused = document.activeElement === textareaRef.current;
      if (!taFocused) return;

      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 'b') {
          e.preventDefault();
          handleBold();
        } else if (key === 'i') {
          e.preventDefault();
          handleItalic();
        }
      }
    };

    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, [autoSaveEnabled, active?._id, title, content, saveActive]);

  if (!active) {
    return (
      <div className="flex-1 p-6">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded border border-dashed p-6 text-gray-500 dark:text-gray-400
                     bg-white dark:bg-zinc-900"
        >
          Chưa chọn ghi chú nào. Hãy bấm <b>New note</b> ở sidebar hoặc chọn một ghi chú bên trái.
        </motion.div>
      </div>
    );
  }

  const renderSaveStatus = () => {
    if (saving) return <span className="text-amber-600">Đang lưu…</span>;
    if (lastSavedAt)
      return (
        <span className="text-gray-500 dark:text-gray-400">
          Đã lưu lúc {new Date(lastSavedAt).toLocaleTimeString()}
        </span>
      );
    return <span className="text-gray-400"></span>;
  };
  const sanitizeFilename = (name: string) => {
    const safe = (name ?? '').trim().replace(/[\\/:*?"<>|]/g, '_');
    return safe.length ? safe : 'Untitled';
  };

  const handleExportTxt = () => {
    const baseName = sanitizeFilename(title || active?.title || 'Untitled');
    const filename = `${baseName}.txt`;

  
    const data = content ?? '';

    const blob = new Blob([data], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  };

  const formatSelection = (startToken: string, endToken?: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const s = ta.selectionStart ?? 0;
    const e = ta.selectionEnd ?? 0;
    const val = content;

    const _endToken = endToken ?? startToken;

    const before = val.slice(0, s);
    const selected = val.slice(s, e);
    const after = val.slice(e);

    const hasStart =
      s >= startToken.length &&
      val.slice(s - startToken.length, s) === startToken;
    const hasEnd =
      val.slice(e, e + _endToken.length) === _endToken;

    if (hasStart && hasEnd) {
      const newBefore = val.slice(0, s - startToken.length);
      const newAfter = val.slice(e + _endToken.length);
      const newContent = newBefore + selected + newAfter;
      const newSelStart = s - startToken.length;
      const newSelEnd = newSelStart + selected.length;
      setContent(newContent);
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(newSelStart, newSelEnd);
      });
      return;
    }

    if (!selected.length) {
      const insertion = startToken + _endToken;
      const newContent = before + insertion + after;
      const newCaret = s + startToken.length;
      setContent(newContent);
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(newCaret, newCaret);
      });
      return;
    }

    const wrapped = startToken + selected + _endToken;
    const newContent = before + wrapped + after;
    const newSelStart = s + startToken.length;
    const newSelEnd = newSelStart + selected.length;
    setContent(newContent);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(newSelStart, newSelEnd);
    });
  };

  const handleBold = () => formatSelection('**');
  const handleItalic = () => formatSelection('*');

  // Filltext: tô màu chữ bằng <span style="color: ...">...</span>
  const handleFillText = () => {
    const open = `<span style="color:${fillColor}">`;
    const close = `</span>`;
    formatSelection(open, close);
  };

  return (
    <div className="flex-1 p-4">
      {/* Toolbar */}
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mb-3 flex flex-wrap items-center gap-2"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleBold}
              title="Bold (Ctrl + B)"
              className="inline-flex h-8 w-10 flex-shrink-0 items-center justify-center rounded border border-gray-300 bg-white px-2 text-sm font-bold text-gray-800 hover:bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              B
            </button>
            <button
              type="button"
              onClick={handleItalic}
              title="Italic (Ctrl + I)"
              className="inline-flex h-8 w-10 flex-shrink-0 items-center justify-center rounded border border-gray-300 bg-white px-2 text-sm text-gray-800 hover:bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <span className="italic">I</span>
            </button>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={handleFillText}
                title="Tô màu chữ (Filltext)"
                className="inline-flex h-8 w-20 flex-shrink-0 items-center justify-center gap-2 rounded border border-gray-300 bg-white px-2 text-sm text-gray-800 hover:bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
              >
                Fill
                <span
                  aria-hidden
                  className="inline-block h-3 w-3 rounded"
                  style={{ backgroundColor: fillColor }}
                />
              </button>
              <input
                type="color"
                value={fillColor}
                onChange={(e) => setFillColor(e.target.value)}
                title="Chọn màu chữ"
                className="h-8 w-8 flex-shrink-0 cursor-pointer rounded border border-gray-300 bg-white p-0 dark:bg-zinc-900 dark:border-zinc-700"
              />
            </div>
          </div>

          <button
            onClick={togglePin}
            aria-pressed={!!active.pinned}
            className="inline-flex h-8 w-24 flex-shrink-0 items-center justify-center rounded border transition-colors
                       focus:outline-none focus:ring-2 focus:ring-offset-1
                       bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200
                       dark:bg-rose-900/40 dark:text-rose-100 dark:hover:bg-rose-900/60 dark:border-rose-800 whitespace-nowrap"
            title={active.pinned ? 'Bỏ ghim' : 'Ghim ghi chú'}
          >
            {active.pinned ? 'Unpin' : 'Pin'}
          </button>

          <button
            onClick={toggleArchive}
            aria-pressed={!!active.archived}
            className="inline-flex h-8 w-28 flex-shrink-0 items-center justify-center rounded border transition-colors
                       focus:outline-none focus:ring-2 focus:ring-offset-1
                       bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200
                       dark:bg-amber-900/40 dark:text-amber-100 dark:hover:bg-amber-900/60 dark:border-amber-800 whitespace-nowrap"
            title={active.archived ? 'Bỏ lưu trữ' : 'Lưu trữ'}
          >
            {active.archived ? 'Unarchive' : 'Archive'}
          </button>

          <button
            onClick={toggleAutoSave}
            className={`inline-flex h-8 w-40 flex-shrink-0 items-center justify-center rounded border transition-colors
              focus:outline-none focus:ring-2 focus:ring-offset-1 whitespace-nowrap
              ${
                autoSaveEnabled
                  ? 'bg-green-50 text-green-700 hover:bg-green-100 border-green-200 ' +
                    'dark:bg-emerald-900/40 dark:text-emerald-100 dark:hover:bg-emerald-900/60 dark:border-emerald-800'
                  : 'bg-red-50 text-red-700 hover:bg-red-100 border-red-200 ' +
                    'dark:bg-red-900/40 dark:text-red-100 dark:hover:bg-red-900/60 dark:border-red-800'
              }`}
            title={autoSaveEnabled ? 'Tắt auto-save' : 'Bật auto-save'}
          >
            {autoSaveEnabled ? 'Auto-save: ON' : 'Auto-save: OFF'}
          </button>

          {/* Save now bật nếu Auto-saveOFF */}
          {!autoSaveEnabled && (
            <button
              onClick={() => {
                if (!active?._id || saving) return;
                setSaving(true);
                Promise.resolve(saveActive({ title, content }))
                  .then(() => setLastSavedAt(Date.now()))
                  .finally(() => setSaving(false));
              }}
              className={`inline-flex h-8 w-28 flex-shrink-0 items-center justify-center rounded border transition-colors
                ${
                  saving
                    ? 'bg-blue-300 text-white cursor-not-allowed border-blue-300'
                    : 'bg-blue-600 text-white hover:bg-blue-700 border-blue-700'
                }
                focus:outline-none focus:ring-2 focus:ring-offset-1 whitespace-nowrap`}
              title="Lưu ngay (Ctrl + S)"
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Save now'}
            </button>
          )}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <span className="text-sm">{renderSaveStatus()}</span>
          <span
            className="text-sm rounded bg-gray-100 px-2 py-1
                       text-gray-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            Trạng thái: {active.pinned ? '📌 Pinned' : ''}
            {active.archived ? '🗄️ Archived' : ''}
          </span>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Cột soạn thảo */}
        <motion.div
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col"
        >
          <input
            className="w-full text-2xl font-semibold mb-3 outline-none border-b
                       border-transparent focus:border-gray-300
                       bg-transparent text-gray-900 dark:text-white"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
          />

          <textarea
            ref={textareaRef}
            className="w-full h-[calc(100vh-260px)] border rounded p-3 outline-none
                       bg-white text-gray-900 dark:bg-zinc-900 dark:text-zinc-100
                       border-gray-200 dark:border-zinc-800"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write in Markdown..."
          />
        </motion.div>

        {/* Cột preview*/}
        <motion.div
          initial={{ opacity: 0, x: 6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col"
        >
          <div
            className="w-full text-2xl font-semibold mb-3
                       bg-transparent text-gray-900 dark:text-white select-none"
          >
            Preview
          </div>

          <div
            className="h-[calc(100vh-260px)] border rounded p-3 overflow-auto
                       bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-800"
          >
            <div className="prose max-w-none dark:prose-invert">
              <ReactMarkdown rehypePlugins={[rehypeRaw]}>
                {content}
              </ReactMarkdown>
            </div>                       
          </div>
          <div className="mt-2 flex items-center justify-end">
            <button
              type="button"
              onClick={handleExportTxt}
              title="Xuất ghi chú thành .txt"
              className="inline-flex h-8 items-center justify-center rounded border px-3
                        bg-purple-600 text-white border-purple-700 hover:bg-purple-700
                        focus:outline-none focus:ring-2 focus:ring-offset-1
                        dark:bg-purple-700 dark:hover:bg-purple-800 dark:border-purple-800"
            >
              Export
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}