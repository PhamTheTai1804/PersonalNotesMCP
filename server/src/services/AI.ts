const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? 'llama3.2'; 

const MAX_INPUT = 4000;

function safeTruncate(s: string, n: number) {
  if (!s) return '';
  return s.length <= n ? s : s.slice(0, n) + '…';
}

function localFallback(title: string, content: string, lang = 'vi') {
  const base = (content || '').replace(/\s+/g, ' ').trim();
  if (!base) return lang === 'vi' ? `Ghi chú “${title}” chưa có nội dung.` : `Note "${title}" has no content.`;
  return lang === 'vi' ? `Tóm tắt: ${safeTruncate(base, 200)}` : `Summary: ${safeTruncate(base, 200)}`;
}

export async function summarizeText(opts: {
  title: string;
  content: string;
  language?: string;  
  maxWords?: number;   
}): Promise<string> {
  const { title, content, language = 'vi', maxWords = 10 } = opts;
  const text = `${title}\n\n${content || ''}`.trim();
  if (!text) return localFallback(title, content, language);

  const input = safeTruncate(text, MAX_INPUT);
  const prompt =
    language === 'vi'
      ? `Đây là một bản note của tôi, tôi đã note gì trong đó vậy, tóm tắt tối đa (≤ ${maxWords} từ) bằng tiếng Việt, không tiêu đề, không emoji:\n\n${input}`
      : `Summarize concisely (≤ ${maxWords} words) the following content in ${language}, no title, no emojis:\n\n${input}`;

  try {
    const r = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
        options: { temperature: 0.2 },
      }),
    });

    const data = await r.json(); 
    const out = (data?.response || '').trim();
    return out || localFallback(title, content, language);
  } catch (e) {
    console.error('[AI] summarize via Ollama failed', e);
    return localFallback(title, content, language);
  }
}
