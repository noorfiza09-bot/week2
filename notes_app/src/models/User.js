const db = require('../config/db');

function toPublic(row) {
  if (!row) return null;
  const { password, ...publicUser } = row;
  return publicUser;
}

const User = {
  create({ name, email, hashedPassword }) {
    const row = db.insertUser({ name, email, password: hashedPassword });
    return toPublic(row);
  },

  findByEmail(email) {
    return db.findUserByEmail(email);
  },

  findById(id) {
    return toPublic(db.findUserById(id));
  },

  findByIdWithPassword(id) {
    return db.findUserById(id);
  },
};

module.exports = User;
