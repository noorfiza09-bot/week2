const fs = require('fs');
const path = require('path');

const dbPath = process.env.DB_PATH
  ? process.env.DB_PATH.replace(/\.db$/, '.json')
  : './data/notes.json';
const resolvedPath = path.resolve(dbPath);

const dir = path.dirname(resolvedPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

function defaultData() {
  return {
    users: [],
    notes: [],
    refresh_tokens: [],
    _seq: { users: 0, notes: 0, refresh_tokens: 0 },
  };
}

function load() {
  if (!fs.existsSync(resolvedPath)) {
    const initial = defaultData();
    fs.writeFileSync(resolvedPath, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const raw = fs.readFileSync(resolvedPath, 'utf-8');
    const parsed = JSON.parse(raw || '{}');
    return { ...defaultData(), ...parsed };
  } catch (err) {
    const initial = defaultData();
    fs.writeFileSync(resolvedPath, JSON.stringify(initial, null, 2));
    return initial;
  }
}

let data = load();

function persist() {
  fs.writeFileSync(resolvedPath, JSON.stringify(data, null, 2));
}

function nextId(table) {
  data._seq[table] = (data._seq[table] || 0) + 1;
  return data._seq[table];
}

function nowISO() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

module.exports = {
  // --- users ---
  insertUser({ name, email, password }) {
    const row = {
      id: nextId('users'),
      name,
      email,
      password,
      created_at: nowISO(),
    };
    data.users.push(row);
    persist();
    return row;
  },
  findUserByEmail(email) {
    return data.users.find((u) => u.email === email) || null;
  },
  findUserById(id) {
    return data.users.find((u) => u.id === Number(id)) || null;
  },

  // --- notes ---
  insertNote({ userId, title, content, tags, isPinned }) {
    const row = {
      id: nextId('notes'),
      user_id: Number(userId),
      title,
      content: content || '',
      tags: tags || [],
      is_pinned: !!isPinned,
      is_archived: false,
      created_at: nowISO(),
      updated_at: nowISO(),
    };
    data.notes.push(row);
    persist();
    return row;
  },
  findNotesByUser(userId, { archived, search, sortBy = 'updated_at', order = 'DESC' } = {}) {
    let rows = data.notes.filter((n) => n.user_id === Number(userId));

    if (archived !== undefined) {
      rows = rows.filter((n) => n.is_archived === !!archived);
    }

    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          (n.content || '').toLowerCase().includes(q)
      );
    }

    const allowedSort = ['created_at', 'updated_at', 'title'];
    const sortCol = allowedSort.includes(sortBy) ? sortBy : 'updated_at';
    const dir = (order || '').toUpperCase() === 'ASC' ? 1 : -1;

    rows = [...rows].sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      if (a[sortCol] < b[sortCol]) return -1 * dir;
      if (a[sortCol] > b[sortCol]) return 1 * dir;
      return 0;
    });

    return rows;
  },
  findNoteByIdAndUser(id, userId) {
    return (
      data.notes.find(
        (n) => n.id === Number(id) && n.user_id === Number(userId)
      ) || null
    );
  },
  updateNote(id, userId, fields) {
    const note = module.exports.findNoteByIdAndUser(id, userId);
    if (!note) return null;
    Object.assign(note, fields, { updated_at: nowISO() });
    persist();
    return note;
  },
  deleteNote(id, userId) {
    const idx = data.notes.findIndex(
      (n) => n.id === Number(id) && n.user_id === Number(userId)
    );
    if (idx === -1) return false;
    data.notes.splice(idx, 1);
    persist();
    return true;
  },

  // --- refresh tokens ---
  insertRefreshToken({ userId, token, expiresAt }) {
    const row = {
      id: nextId('refresh_tokens'),
      user_id: Number(userId),
      token,
      expires_at: expiresAt,
      created_at: nowISO(),
    };
    data.refresh_tokens.push(row);
    persist();
    return row;
  },
  findRefreshToken(token) {
    return data.refresh_tokens.find((t) => t.token === token) || null;
  },
  deleteRefreshToken(token) {
    const idx = data.refresh_tokens.findIndex((t) => t.token === token);
    if (idx === -1) return false;
    data.refresh_tokens.splice(idx, 1);
    persist();
    return true;
  },
};
