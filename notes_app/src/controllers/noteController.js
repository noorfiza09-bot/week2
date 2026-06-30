const Note = require('../models/Note');

// GET /api/notes
// Supports query params: ?archived=true|false&search=keyword&sortBy=updated_at&order=DESC
async function getNotes(req, res, next) {
  try {
    const { archived, search, sortBy, order } = req.query;

    const options = {
      search,
      sortBy,
      order,
    };
    if (archived !== undefined) {
      options.archived = archived === 'true';
    }

    const notes = Note.findAllByUser(req.user.id, options);
    res.json({ success: true, count: notes.length, data: notes });
  } catch (err) {
    next(err);
  }
}

// GET /api/notes/:id
async function getNoteById(req, res, next) {
  try {
    const note = Note.findByIdAndUser(req.params.id, req.user.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }
    res.json({ success: true, data: note });
  } catch (err) {
    next(err);
  }
}

// POST /api/notes
async function createNote(req, res, next) {
  try {
    const { title, content, tags, isPinned } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required.' });
    }

    if (tags !== undefined && !Array.isArray(tags)) {
      return res.status(400).json({ success: false, message: 'Tags must be an array.' });
    }

    const note = Note.create({
      userId: req.user.id,
      title: title.trim(),
      content,
      tags,
      isPinned,
    });

    res.status(201).json({ success: true, message: 'Note created.', data: note });
  } catch (err) {
    next(err);
  }
}

// PUT /api/notes/:id  (full or partial update)
async function updateNote(req, res, next) {
  try {
    const { title, content, tags, isPinned, isArchived } = req.body;

    if (title !== undefined && !title.trim()) {
      return res.status(400).json({ success: false, message: 'Title cannot be empty.' });
    }

    if (tags !== undefined && !Array.isArray(tags)) {
      return res.status(400).json({ success: false, message: 'Tags must be an array.' });
    }

    const updated = Note.update(req.params.id, req.user.id, {
      title: title !== undefined ? title.trim() : undefined,
      content,
      tags,
      isPinned,
      isArchived,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }

    res.json({ success: true, message: 'Note updated.', data: updated });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/notes/:id
async function deleteNote(req, res, next) {
  try {
    const deleted = Note.delete(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }
    res.json({ success: true, message: 'Note deleted.' });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/notes/:id/pin
async function togglePin(req, res, next) {
  try {
    const note = Note.findByIdAndUser(req.params.id, req.user.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }
    const updated = Note.update(req.params.id, req.user.id, { isPinned: !note.is_pinned });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/notes/:id/archive
async function toggleArchive(req, res, next) {
  try {
    const note = Note.findByIdAndUser(req.params.id, req.user.id);
    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found.' });
    }
    const updated = Note.update(req.params.id, req.user.id, { isArchived: !note.is_archived });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  togglePin,
  toggleArchive,
};
