# 📝 To-Do List REST API

A full-featured REST API built with **Node.js**, **Express**, and **MongoDB**.

---

## 📁 Project Structure

```
todo-api/
├── src/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── controllers/
│   │   └── taskController.js  # All business logic
│   ├── middleware/
│   │   ├── validate.js        # Request validation rules
│   │   └── errorHandler.js    # 404 & global error handler
│   ├── models/
│   │   └── Task.js            # Mongoose schema
│   ├── routes/
│   │   └── taskRoutes.js      # Route definitions
│   ├── app.js                 # Express app setup
│   └── server.js              # Entry point
├── .env                       # Environment variables
├── .env.example               # Template for .env
├── package.json
└── README.md
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js v16+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

### Steps

```bash
# 1. Clone or extract the project
cd todo-api

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and set your MONGODB_URI

# 4. Start development server (with auto-reload)
npm run dev

# OR start production server
npm start
```

Server runs at: **http://localhost:3000**

---

## 🗄️ Task Schema

| Field         | Type     | Required | Default    | Notes                          |
|---------------|----------|----------|------------|--------------------------------|
| `_id`         | ObjectId | Auto     | —          | MongoDB auto-generated ID      |
| `title`       | String   | ✅ Yes   | —          | Max 200 characters             |
| `description` | String   | No       | `""`       | Max 1000 characters            |
| `completed`   | Boolean  | No       | `false`    | Task status                    |
| `priority`    | String   | No       | `"medium"` | `"low"`, `"medium"`, `"high"` |
| `dueDate`     | Date     | No       | `null`     | ISO 8601 format                |
| `tags`        | [String] | No       | `[]`       | Array of tag strings           |
| `createdAt`   | Date     | Auto     | —          | Mongoose timestamp             |
| `updatedAt`   | Date     | Auto     | —          | Mongoose timestamp             |

---

## 🔌 API Endpoints

| Method   | Endpoint                 | Description                   |
|----------|--------------------------|-------------------------------|
| `GET`    | `/api/tasks`             | Get all tasks (with filters)  |
| `POST`   | `/api/tasks`             | Create a new task             |
| `GET`    | `/api/tasks/stats`       | Get task statistics           |
| `GET`    | `/api/tasks/:id`         | Get a single task             |
| `PUT`    | `/api/tasks/:id`         | Full update of a task         |
| `PATCH`  | `/api/tasks/:id`         | Partial update of a task      |
| `DELETE` | `/api/tasks/:id`         | Delete a single task          |
| `DELETE` | `/api/tasks/completed`   | Delete all completed tasks    |

### Query Parameters for GET /api/tasks

| Param       | Type    | Example                   | Description                     |
|-------------|---------|---------------------------|---------------------------------|
| `completed` | Boolean | `?completed=true`         | Filter by completion status     |
| `priority`  | String  | `?priority=high`          | Filter by priority level        |
| `page`      | Number  | `?page=2`                 | Pagination page (default: 1)    |
| `limit`     | Number  | `?limit=5`                | Items per page (default: 10)    |
| `sort`      | String  | `?sort=-createdAt`        | Sort field (- = descending)     |

---

## 📬 Postman Testing Guide

### Step 1 — Import Setup
1. Open Postman
2. Create a new Collection named **"To-Do API"**
3. Add a Collection Variable: `baseUrl` = `http://localhost:3000`

---

### ✅ Request 1 — Health Check
- **Method:** `GET`
- **URL:** `{{baseUrl}}/`
- **Expected:** `200 OK` with API info

---

### ✅ Request 2 — Create a Task (POST)
- **Method:** `POST`
- **URL:** `{{baseUrl}}/api/tasks`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread, butter",
  "priority": "high",
  "dueDate": "2024-12-31",
  "tags": ["shopping", "personal"]
}
```
- **Expected:** `201 Created`

---

### ✅ Request 3 — Create Another Task
- **Body:**
```json
{
  "title": "Finish project report",
  "priority": "high",
  "dueDate": "2024-12-25"
}
```

---

### ✅ Request 4 — Get All Tasks (GET)
- **Method:** `GET`
- **URL:** `{{baseUrl}}/api/tasks`
- **Expected:** `200 OK` with array of tasks

### With Filters:
- All high priority: `{{baseUrl}}/api/tasks?priority=high`
- All pending: `{{baseUrl}}/api/tasks?completed=false`
- Paginated: `{{baseUrl}}/api/tasks?page=1&limit=5`

---

### ✅ Request 5 — Get Single Task (GET)
- **Method:** `GET`
- **URL:** `{{baseUrl}}/api/tasks/<PASTE_TASK_ID_HERE>`
- **Expected:** `200 OK` with single task object

---

### ✅ Request 6 — Full Update (PUT)
- **Method:** `PUT`
- **URL:** `{{baseUrl}}/api/tasks/<TASK_ID>`
- **Body:**
```json
{
  "title": "Buy groceries - UPDATED",
  "description": "Full updated description",
  "completed": false,
  "priority": "medium",
  "tags": ["shopping"]
}
```
- **Expected:** `200 OK` with updated task

---

### ✅ Request 7 — Partial Update / Toggle Complete (PATCH)
- **Method:** `PATCH`
- **URL:** `{{baseUrl}}/api/tasks/<TASK_ID>`
- **Body:**
```json
{
  "completed": true
}
```
- **Expected:** `200 OK` — only `completed` field changes

---

### ✅ Request 8 — Get Stats (GET)
- **Method:** `GET`
- **URL:** `{{baseUrl}}/api/tasks/stats`
- **Expected:** `200 OK` with counts by status and priority

---

### ✅ Request 9 — Delete a Task (DELETE)
- **Method:** `DELETE`
- **URL:** `{{baseUrl}}/api/tasks/<TASK_ID>`
- **Expected:** `200 OK` with deleted task

---

### ✅ Request 10 — Delete All Completed Tasks (DELETE)
- **Method:** `DELETE`
- **URL:** `{{baseUrl}}/api/tasks/completed`
- **Expected:** `200 OK` with count of deleted tasks

---

## 🚫 Validation Error Examples

### Missing title (POST):
```json
// Body: {}
// Response: 400 Bad Request
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "title", "message": "Title is required" }]
}
```

### Invalid priority (POST):
```json
// Body: { "title": "Test", "priority": "urgent" }
// Response: 400 Bad Request
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "priority", "message": "Priority must be low, medium, or high" }]
}
```

### Invalid ID (GET /:id):
```json
// Response: 400 Bad Request
{ "success": false, "message": "Invalid task ID format" }
```

### Not Found (GET /:id):
```json
// Response: 404 Not Found
{ "success": false, "message": "Task with ID '...' not found" }
```

---

## 📦 Dependencies

| Package             | Purpose                          |
|---------------------|----------------------------------|
| `express`           | Web framework                    |
| `mongoose`          | MongoDB ODM                      |
| `dotenv`            | Environment variable loader      |
| `express-validator` | Request body validation          |
| `cors`              | Cross-Origin Resource Sharing    |
| `morgan`            | HTTP request logging             |
| `nodemon`           | Auto-reload in development       |
