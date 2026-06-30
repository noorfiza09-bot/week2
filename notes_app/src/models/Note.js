const db = require('../config/db');

const Note = {
  create({ userId, title, content, tags = [], isPinned = false }) {
    return db.insertNote({ userId, title, content, tags, isPinned });
  },

  findAllByUser(userId, options = {}) {
    return db.findNotesByUser(userId, options);
  },

  findByIdAndUser(id, userId) {
    return db.findNoteByIdAndUser(id, userId);
  },

  update(id, userId, fields) {
    const existing = db.findNoteByIdAndUser(id, userId);
    if (!existing) return null;

    const patch = {};
    if (fields.title !== undefined) patch.title = fields.title;
    if (fields.content !== undefined) patch.content = fields.content;
    if (fields.tags !== undefined) patch.tags = fields.tags;
    if (fields.isPinned !== undefined) patch.is_pinned = !!fields.isPinned;
    if (fields.isArchived !== undefined) patch.is_archived = !!fields.isArchived;

    return db.updateNote(id, userId, patch);
  },

  delete(id, userId) {
    return db.deleteNote(id, userId);
  },
};

module.exports = Note;
