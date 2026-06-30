const Task = require("../models/Task");

// ─── GET ALL TASKS ─────────────────────────────────────────────────────────────
// GET /api/tasks
// Supports: ?completed=true/false  ?priority=low/medium/high  ?page=1  ?limit=10
const getAllTasks = async (req, res) => {
  try {
    const { completed, priority, page = 1, limit = 10, sort = "-createdAt" } = req.query;

    // Build filter object dynamically
    const filter = {};
    if (completed !== undefined) filter.completed = completed === "true";
    if (priority) filter.priority = priority;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [tasks, total] = await Promise.all([
      Task.find(filter).sort(sort).skip(skip).limit(parseInt(limit)),
      Task.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: tasks.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      data: tasks,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error while fetching tasks",
      error: error.message,
    });
  }
};

// ─── GET SINGLE TASK ───────────────────────────────────────────────────────────
// GET /api/tasks/:id
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task with ID '${req.params.id}' not found`,
      });
    }

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    // Invalid ObjectId format
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID format",
      });
    }
    res.status(500).json({
      success: false,
      message: "Server error while fetching task",
      error: error.message,
    });
  }
};

// ─── CREATE TASK ───────────────────────────────────────────────────────────────
// POST /api/tasks
const createTask = async (req, res) => {
  try {
    const { title, description, priority, dueDate, tags } = req.body;

    const task = await Task.create({
      title,
      description,
      priority,
      dueDate,
      tags,
    });

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: messages,
      });
    }
    res.status(500).json({
      success: false,
      message: "Server error while creating task",
      error: error.message,
    });
  }
};

// ─── UPDATE TASK ───────────────────────────────────────────────────────────────
// PUT /api/tasks/:id  (full update — replace fields provided)
const updateTask = async (req, res) => {
  try {
    const { title, description, completed, priority, dueDate, tags } = req.body;

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { title, description, completed, priority, dueDate, tags },
      {
        new: true,          // return updated document
        runValidators: true, // run schema validators on update
        omitUndefined: true, // don't overwrite fields not in body
      }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task with ID '${req.params.id}' not found`,
      });
    }

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: task,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid task ID format" });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: "Validation error", errors: messages });
    }
    res.status(500).json({
      success: false,
      message: "Server error while updating task",
      error: error.message,
    });
  }
};

// ─── PATCH TASK (partial update) ───────────────────────────────────────────────
// PATCH /api/tasks/:id  (e.g., just toggle completed)
const patchTask = async (req, res) => {
  try {
    // Only update fields that are explicitly sent
    const updates = {};
    const allowed = ["title", "description", "completed", "priority", "dueDate", "tags"];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: "No valid fields provided for update" });
    }

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task with ID '${req.params.id}' not found`,
      });
    }

    res.status(200).json({
      success: true,
      message: "Task patched successfully",
      data: task,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid task ID format" });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: "Validation error", errors: messages });
    }
    res.status(500).json({
      success: false,
      message: "Server error while patching task",
      error: error.message,
    });
  }
};

// ─── DELETE TASK ───────────────────────────────────────────────────────────────
// DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: `Task with ID '${req.params.id}' not found`,
      });
    }

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      data: task,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, message: "Invalid task ID format" });
    }
    res.status(500).json({
      success: false,
      message: "Server error while deleting task",
      error: error.message,
    });
  }
};

// ─── DELETE ALL COMPLETED TASKS ────────────────────────────────────────────────
// DELETE /api/tasks/completed
const deleteCompletedTasks = async (req, res) => {
  try {
    const result = await Task.deleteMany({ completed: true });
    res.status(200).json({
      success: true,
      message: `Deleted ${result.deletedCount} completed task(s)`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error while deleting completed tasks",
      error: error.message,
    });
  }
};

// ─── GET STATS ─────────────────────────────────────────────────────────────────
// GET /api/tasks/stats
const getStats = async (req, res) => {
  try {
    const [total, completed, byPriority] = await Promise.all([
      Task.countDocuments(),
      Task.countDocuments({ completed: true }),
      Task.aggregate([
        { $group: { _id: "$priority", count: { $sum: 1 } } },
      ]),
    ]);

    const priorityMap = {};
    byPriority.forEach((p) => (priorityMap[p._id] = p.count));

    res.status(200).json({
      success: true,
      data: {
        total,
        completed,
        pending: total - completed,
        byPriority: {
          low: priorityMap.low || 0,
          medium: priorityMap.medium || 0,
          high: priorityMap.high || 0,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error while fetching stats",
      error: error.message,
    });
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  patchTask,
  deleteTask,
  deleteCompletedTasks,
  getStats,
};
