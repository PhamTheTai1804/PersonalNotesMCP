import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { Note } from '../models/Note.js';
import { summarizeText } from '../services/AI.js';

// Khởi tạo MCP server
export const mcpServer = new McpServer({ name: 'personal-notes-mcp', version: '1.0.0' });

/* ==========================================================================
   Types + Helpers (giữ literal type cho content)
   ========================================================================== */

// Kiểu content khớp union của SDK (tối giản: text và resource-text/blob)
type MCPText = { type: 'text'; text: string; _meta?: Record<string, unknown> };
type MCPResourceText = {
  type: 'resource';
  resource: { uri: string; text: string; mimeType?: string; _meta?: Record<string, unknown> };
};
type MCPResourceBlob = {
  type: 'resource';
  resource: { uri: string; blob: string; mimeType?: string; _meta?: Record<string, unknown> };
};
type MCPContent = MCPText | MCPResourceText | MCPResourceBlob;

// Helpers giữ literal
const asText = (text: string): MCPText => ({ type: 'text', text });
const asResourceText = (uri: string, text: string, mimeType?: string): MCPResourceText => ({
  type: 'resource',
  resource: { uri, text, mimeType },
});
// Nếu sau muốn đẩy blob:
const asResourceBlob = (uri: string, blobBase64: string, mimeType?: string): MCPResourceBlob => ({
  type: 'resource',
  resource: { uri, blob: blobBase64, mimeType },
});

// Preview nội dung
function previewText(s?: string, n = 300): string {
  if (!s) return '';
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n) + '…' : t;
}

/* ==========================================================================
   Resources
   ========================================================================== */

mcpServer.registerResource(
  'note',
  new ResourceTemplate('note://{id}', { list: undefined }),
  { title: 'Note Resource', description: 'Load note content by ID' },
  async (uri, { id }) => {
    const note = await Note.findById(id);
    if (!note || note.deletedAt) {
      return { contents: [{ uri: uri.href, text: 'NOT_FOUND' }] };
    }
    const body = [
      `# ${note.title}`,
      '',
      note.content || '',
      '',
      `Tags: ${note.tags?.join(', ') || ''}`,
      `Updated: ${note.updatedAt?.toISOString?.() ?? ''}`,
    ].join('\n');
    return { contents: [{ uri: uri.href, text: body }] };
  }
);

mcpServer.registerResource(
  'notes-list',
  new ResourceTemplate('notes://list', { list: undefined }),
  { title: 'Notes List', description: 'List latest notes' },
  async (uri) => {
    const notes = await Note.find({ deletedAt: null }).sort({ updatedAt: -1 }).limit(50);
    const body = notes.map(n => `- [${n._id}] ${n.title}`).join('\n');
    return { contents: [{ uri: uri.href, text: body }] };
  }
);

/* ==========================================================================
   Tools
   ========================================================================== */

// Tạo note
mcpServer.registerTool(
  'note_create',
  {
    title: 'Create Note',
    description: 'Create a new note',
    inputSchema: {
      title: z.string(),
      content: z.string().optional(),
      tags: z.array(z.string()).optional(),
      notebook: z.string().optional(),
    },
  },
  async ({ title, content, tags, notebook }, _extra) => {
    try {
      const note = await Note.create({
        title,
        content: content ?? '',
        tags: tags ?? [],
        notebook,
      });
      const id = note._id.toString();
      const contentArr: MCPContent[] = [
        asText(`Created note "${note.title}"`),
        asResourceText(`note://${id}`, note.title),
      ];
      return { structuredContent: { id, title: note.title }, content: contentArr };
    } catch (err) {
      console.error('[MCP] note_create error:', err);
      return { isError: true, content: [asText('ERROR: note_create failed')] };
    }
  }
);

// Đọc 1 note theo id
mcpServer.registerTool(
  'note_read',
  {
    title: 'Read Note',
    description: 'Read one note by id (full content)',
    inputSchema: { id: z.string() },
  },
  async ({ id }, _extra) => {
    try {
      const note = await Note.findById(id);
      if (!note || note.deletedAt) {
        return { isError: true, content: [asText('NOT_FOUND')] };
      }
      const md = [
        `# ${note.title}`,
        '',
        note.content || '',
        '',
        `Tags: ${note.tags?.join(', ') || ''}`,
        `Updated: ${note.updatedAt?.toISOString?.() ?? ''}`,
      ].join('\n');
      const contentArr: MCPContent[] = [
        asText(md),
        asResourceText(`note://${note._id.toString()}`, note.title),
      ];
      return {
        structuredContent: { id: note._id.toString(), title: note.title },
        content: contentArr,
      };
    } catch (err) {
      console.error('[MCP] note_read error:', err);
      return { isError: true, content: [asText('ERROR: note_read failed')] };
    }
  }
);

// Cập nhật note
mcpServer.registerTool(
  'note_update',
  {
    title: 'Update Note',
    description: 'Update title/content/tags of a note',
    inputSchema: {
      id: z.string(),
      title: z.string().optional(),
      content: z.string().optional(),
      tags: z.array(z.string()).optional(),
      pinned: z.boolean().optional(),
      archived: z.boolean().optional(),
      notebook: z.string().optional(),
    },
  },
  async ({ id, ...data }, _extra) => {
    try {
      const note = await Note.findByIdAndUpdate(id, data, { new: true });
      if (!note) return { isError: true, content: [asText('NOT_FOUND')] };
      const contentArr: MCPContent[] = [
        asText(`Updated note "${note.title}"`),
        asResourceText(`note://${note._id.toString()}`, note.title),
      ];
      return {
        structuredContent: { id: note._id.toString(), updated: true },
        content: contentArr,
      };
    } catch (err) {
      console.error('[MCP] note_update error:', err);
      return { isError: true, content: [asText('ERROR: note_update failed')] };
    }
  }
);

// Danh sách note + preview
mcpServer.registerTool(
  'note_list',
  {
    title: 'List Notes',
    description: 'List latest notes with optional filters',
    inputSchema: {
      q: z.string().optional(),
      notebook: z.string().optional(),
      tag: z.string().optional(),
      archived: z.boolean().optional(),
      pinned: z.boolean().optional()
    }
  },
  async ({ q, notebook, tag, archived, pinned }) => {
    const filter: any = { deletedAt: null };
    if (archived !== undefined) filter.archived = archived;
    if (pinned !== undefined) filter.pinned = pinned;
    if (notebook) filter.notebook = notebook;
    if (tag) filter.tags = { $in: [tag] };
    if (q) filter.$or = [{ title: { $regex: q, $options: 'i' } }, { content: { $regex: q, $options: 'i' } }];
    const notes = await Note.find(filter).sort({ updatedAt: -1 }).limit(100);
    const items = notes.map(n => ({ id: n._id.toString(), title: n.title }));
    return { content: [{ type: 'text', text: JSON.stringify(items) }] };
  }
);

// Tìm kiếm + preview + URI
mcpServer.registerTool(
  'note_search',
  {
    title: 'Search Notes',
    description: 'Search notes by keyword',
    inputSchema: { q: z.string() }
  },
  async ({ q }) => {
    const notes = await Note.find({
      deletedAt: null,
      $or: [{ title: { $regex: q, $options: 'i' } }, { content: { $regex: q, $options: 'i' } }]
    }).limit(50);
    const items = notes.map(n => ({ id: n._id.toString(), title: n.title }));
    return { content: [{ type: 'text', text: JSON.stringify(items) }] };
  }
);

// Tóm tắt bằng AI
mcpServer.registerTool(
  'note_summarize',
  {
    title: 'Summarize a note',
    description: 'Generate and store a concise summary for a note',
    inputSchema: {
      id: z.string(),
      language: z.string().optional(), // 'vi' | 'en'
      maxWords: z.number().optional(),
    },
  },
  async ({ id, language = 'vi', maxWords = 60 }, _extra) => {
    try {
      const note = await Note.findById(id);
      if (!note || note.deletedAt) {
        return { isError: true, content: [asText('NOT_FOUND')] };
      }
      const text = await summarizeText({
        title: note.title,
        content: note.content || '',
        language,
        maxWords,
      });
      note.summary = text;
      note.summaryUpdatedAt = new Date();
      await note.save();

      const contentArr: MCPContent[] = [
        asText(`Summarized: "${note.title}"`),
        asResourceText(`note://${note._id.toString()}`, note.title),
      ];
      return { structuredContent: { id: note._id.toString(), summary: text }, content: contentArr };
    } catch (err) {
      console.error('[MCP] note_summarize error:', err);
      return { isError: true, content: [asText('ERROR: note_summarize failed')] };
    }
  }
);
