const express = require('express');
const authenticate = require('../middleware/auth');
const {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  togglePin,
  toggleArchive,
} = require('../controllers/noteController');

const router = express.Router();

// All routes below require a valid JWT access token
router.use(authenticate);

router.route('/')
  .get(getNotes)
  .post(createNote);

router.route('/:id')
  .get(getNoteById)
  .put(updateNote)
  .delete(deleteNote);

router.patch('/:id/pin', togglePin);
router.patch('/:id/archive', toggleArchive);

module.exports = router;
