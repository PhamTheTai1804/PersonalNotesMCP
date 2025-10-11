import { Schema, model, Types } from 'mongoose';

export interface INote {
  _id: Types.ObjectId;
  title: string;
  content: string;
  tags: string[];
  notebook?: string;
  pinned: boolean;
  archived: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  summary?: string;
  summaryUpdatedAt?: Date | null;
}

const noteSchema = new Schema<INote>(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, default: '' },
    tags: { type: [String], default: [] },
    notebook: { type: String },
    pinned: { type: Boolean, default: false, index: true },
    archived: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null, index: true },
    summary: { type: String, default: '' },
    summaryUpdatedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

noteSchema.index({ updatedAt: -1 });
noteSchema.index({ title: 'text', content: 'text' }, { name: 'text_search', default_language: 'none' });
noteSchema.set('toJSON', {
  virtuals: false,
  versionKey: false,
  transform: (_doc, ret: any) => {
    ret._id = ret._id?.toString();
    ret.createdAt = ret.createdAt?.toISOString();
    ret.updatedAt = ret.updatedAt?.toISOString();
    ret.deletedAt = ret.deletedAt ? new Date(ret.deletedAt).toISOString() : null;
    ret.summaryUpdatedAt = ret.summaryUpdatedAt ? new Date(ret.summaryUpdatedAt).toISOString() : null;
    return ret;
  },
});

export const Note = model<INote>('Note', noteSchema);