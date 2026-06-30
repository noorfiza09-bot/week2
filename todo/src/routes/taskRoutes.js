const express = require("express");
const router = express.Router();
const {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  patchTask,
  deleteTask,
  deleteCompletedTasks,
  getStats,
} = require("../controllers/taskController");
const { createTaskRules, updateTaskRules, validate } = require("../middleware/validate");

// ─── STATS & BULK ──────────────────────────────────────────────────────────────
// NOTE: These must come BEFORE /:id routes to avoid "stats" being parsed as an ID

router.get("/stats", getStats);                    // GET    /api/tasks/stats
router.delete("/completed", deleteCompletedTasks); // DELETE /api/tasks/completed

// ─── CRUD ROUTES ───────────────────────────────────────────────────────────────

router.get("/", getAllTasks);                                              // GET    /api/tasks
router.post("/", createTaskRules, validate, createTask);                   // POST   /api/tasks
router.get("/:id", getTaskById);                                           // GET    /api/tasks/:id
router.put("/:id", updateTaskRules, validate, updateTask);                 // PUT    /api/tasks/:id
router.patch("/:id", updateTaskRules, validate, patchTask);                // PATCH  /api/tasks/:id
router.delete("/:id", deleteTask);                                         // DELETE /api/tasks/:id

module.exports = router;
