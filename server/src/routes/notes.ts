import express from 'express';
import { isValidObjectId } from 'mongoose';
import { Note } from '../models/Note.js';
import { summarizeText } from '../services/AI.js';

export const notesRouter = express.Router();
notesRouter.use(express.json());

function toBool(v: any) {
  if (v === undefined || v === null) return undefined;
  if (typeof v === 'boolean') return v;
  const s = String(v).toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(s)) return true;
  if (['false', '0', 'no', 'n'].includes(s)) return false;
  return undefined;
}

type AllowedSort = 'updatedAt' | 'createdAt' | 'title';
const isAllowedSort = (s: unknown): s is AllowedSort =>
  typeof s === 'string' && (s === 'updatedAt' || s === 'createdAt' || s === 'title');

/** GET /api/notes */
notesRouter.get('/', async (req, res, next) => {
  try {
    const {
      q,
      notebook,
      pinned,
      archived,
      deleted,
      sort = 'updatedAt', 
      order = 'desc',     
      limit = '100',
      page = '1',
      tag,                
      tags,               
    } = req.query as Record<string, any>;

    const filter: any = {};

    const deletedFlag = toBool(deleted);
    if (deletedFlag === true) {
      filter.deletedAt = { $ne: null };
    } else {
      filter.deletedAt = null;
    }

    const archivedFlag = toBool(archived);
    if (archivedFlag !== undefined) filter.archived = archivedFlag;

    const pinnedFlag = toBool(pinned);
    if (pinnedFlag !== undefined) filter.pinned = pinnedFlag;

    if (notebook) filter.notebook = notebook;

    let tagList: string[] = [];
    if (Array.isArray(tags)) {
      tagList = (tags as string[]).map(s => s.trim()).filter(Boolean);
    } else if (typeof tags === 'string' && tags.length) {
      tagList = tags.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (tag) tagList.push(String(tag));
    tagList = Array.from(new Set(tagList));
    if (tagList.length) {
      filter.tags = { $in: tagList };
    }

    const hasQuery = typeof q === 'string' && q.trim().length > 0;
    const projection: any = {};
    const sortObj: Record<string, any> = {};

    if (hasQuery) {
      filter.$text = { $search: q.trim() };
      projection.score = { $meta: 'textScore' };
      sortObj.score = { $meta: 'textScore' };
    }

    const sortField: AllowedSort = isAllowedSort(sort) ? sort : 'updatedAt';
    const sortDir: 1 | -1 = order === 'asc' ? 1 : -1;

    // để mấy ghi chú được ghim lên trước
    sortObj.pinned = -1;
    sortObj[sortField] = sortDir;

    const limitNum = Math.max(1, Math.min(500, parseInt(String(limit), 10) || 100));
    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const skip = (pageNum - 1) * limitNum;

    let query = Note.find(filter, projection)
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum);

    if (sortField === 'title') {
      query = query.collation({ locale: 'vi', strength: 1 });
    }

    const notes = await query.lean();

    res.json(notes.map(n => Note.hydrate(n).toJSON()));
  } catch (e) {
    next(e);
  }
});

/** GET /api/notes/:id */
notesRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });
    const note = await Note.findById(id).lean();
    if (!note || note.deletedAt) return res.status(404).json({ message: 'NOT_FOUND' });
    res.json(Note.hydrate(note).toJSON());
  } catch (e) {
    next(e);
  }
});

/** POST /api/notes */
notesRouter.post('/', async (req, res, next) => {
  try {
    const { title, content = '', tags = [], notebook } = req.body || {};
    if (!title || typeof title !== 'string')
      return res.status(400).json({ message: 'TITLE_REQUIRED' });

    const note = await Note.create({ title, content, tags, notebook });
    res.status(201).json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** PUT /api/notes/:id */
notesRouter.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });

    const allowed = ['title', 'content', 'tags', 'notebook', 'pinned', 'archived', 'deletedAt', 'summary'] as const;
    const data: Record<string, any> = {};
    for (const key of allowed) if (key in req.body) data[key] = req.body[key];

    if ('content' in data) {
      data.summary = '';
      data.summaryUpdatedAt = null;
    }

    const note = await Note.findByIdAndUpdate(id, data, { new: true });
    if (!note) return res.status(404).json({ message: 'NOT_FOUND' });
    res.json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** POST /api/notes/:id/pin */
notesRouter.post('/:id/pin', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });
    const note = await Note.findByIdAndUpdate(id, { pinned: true }, { new: true });
    if (!note) return res.status(404).json({ message: 'NOT_FOUND' });
    res.json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** POST /api/notes/:id/unpin */
notesRouter.post('/:id/unpin', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });
    const note = await Note.findByIdAndUpdate(id, { pinned: false }, { new: true });
    if (!note) return res.status(404).json({ message: 'NOT_FOUND' });
    res.json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** POST /api/notes/:id/archive */
notesRouter.post('/:id/archive', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });
    const note = await Note.findByIdAndUpdate(id, { archived: true }, { new: true });
    if (!note) return res.status(404).json({ message: 'NOT_FOUND' });
    res.json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** POST /api/notes/:id/unarchive */
notesRouter.post('/:id/unarchive', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });
    const note = await Note.findByIdAndUpdate(id, { archived: false }, { new: true });
    if (!note) return res.status(404).json({ message: 'NOT_FOUND' });
    res.json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** DELETE (soft) /api/notes/:id */
notesRouter.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });
    const note = await Note.findByIdAndUpdate(id, { deletedAt: new Date() }, { new: true });
    if (!note) return res.status(404).json({ message: 'NOT_FOUND' });
    res.json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** POST /api/notes/:id/summary */
notesRouter.post('/:id/summary', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { language = 'vi', maxWords = 60 } = req.body || {};
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'INVALID_ID' });

    const note = await Note.findById(id);
    if (!note || note.deletedAt) return res.status(404).json({ message: 'NOT_FOUND' });

    const text = await summarizeText({
      title: note.title,
      content: note.content || '',
      language,
      maxWords,
    });

    note.summary = text;
    note.summaryUpdatedAt = new Date();
    await note.save();

    res.json(note.toJSON());
  } catch (e) {
    next(e);
  }
});

/** POST /api/notes/summaries */
notesRouter.post('/summaries', async (req, res, next) => {
  try {
    const { ids = [], language = 'vi', maxWords = 60, force = false } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) return res.json({});

    const notes = await Note.find({ _id: { $in: ids }, deletedAt: null }).lean();

    const map: Record<string, string> = {};
    const toSummarize = notes.filter(n => force || !n.summary || !n.summaryUpdatedAt);

    for (const n of toSummarize) {
      try {
        const text = await summarizeText({
          title: n.title,
          content: n.content || '',
          language,
          maxWords,
        });
        await Note.findByIdAndUpdate(n._id, { summary: text, summaryUpdatedAt: new Date() });
        map[n._id.toString()] = text;
      } catch (err) {
        console.error('[AI] summarize one failed', n._id, err);
      }
    }

    for (const n of notes) {
      const id = n._id.toString();
      if (!map[id]) map[id] = n.summary || '';
    }

    res.json(map);
  } catch (e) {
    next(e);
  }
});

export default notesRouter;