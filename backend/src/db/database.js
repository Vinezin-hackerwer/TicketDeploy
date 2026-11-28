import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DB_PATH || path.resolve(__dirname, '../../tickets.db');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(dbPath);

// Enable foreign keys and WAL mode for better concurrency and integrity
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      name TEXT NOT NULL,\n      username TEXT UNIQUE NOT NULL,\n      password_hash TEXT NOT NULL,\n      role TEXT NOT NULL CHECK(role IN ('admin', 'tecnico', 'usuario')),\n      active INTEGER NOT NULL DEFAULT 1,\n      must_change_password INTEGER NOT NULL DEFAULT 1,\n      created_at DATETIME DEFAULT CURRENT_TIMESTAMP\n    );\n\n    CREATE TABLE IF NOT EXISTS tickets (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      title TEXT NOT NULL,\n      description TEXT NOT NULL,\n      category TEXT NOT NULL,\n      priority TEXT NOT NULL CHECK(priority IN ('baixa', 'media', 'alta')),\n      status TEXT NOT NULL CHECK(status IN ('aberto', 'em_andamento', 'aguardando_usuario', 'resolvido', 'concluido')),\n      created_by INTEGER NOT NULL REFERENCES users(id),\n      assigned_to INTEGER REFERENCES users(id),\n      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,\n      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,\n      closed_at DATETIME\n    );\n\n    CREATE TABLE IF NOT EXISTS ticket_comments (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,\n      user_id INTEGER NOT NULL REFERENCES users(id),\n      message TEXT NOT NULL,\n      created_at DATETIME DEFAULT CURRENT_TIMESTAMP\n    );\n\n    CREATE TABLE IF NOT EXISTS notifications (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      user_id INTEGER NOT NULL REFERENCES users(id),\n      type TEXT NOT NULL CHECK(type IN ('ticket_reply', 'password_reset_request', 'new_ticket', 'ticket_assigned')),\n      message TEXT NOT NULL,\n      ticket_id INTEGER REFERENCES tickets(id) ON DELETE CASCADE,\n      related_user_id INTEGER REFERENCES users(id),\n      read INTEGER NOT NULL DEFAULT 0,\n      created_at DATETIME DEFAULT CURRENT_TIMESTAMP\n    );\n\n    CREATE TABLE IF NOT EXISTS sessions (\n      id INTEGER PRIMARY KEY AUTOINCREMENT,\n      user_id INTEGER NOT NULL REFERENCES users(id),\n      token_id TEXT UNIQUE NOT NULL,\n      expires_at DATETIME NOT NULL,\n      revoked INTEGER NOT NULL DEFAULT 0\n    );\n\n    CREATE INDEX IF NOT EXISTS idx_tickets_assigned ON tickets(assigned_to);\n    CREATE INDEX IF NOT EXISTS idx_tickets_created_by ON tickets(created_by);\n    CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);\n    CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, read);\n    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_id);\n  `);

  // Seed Initial Admin
  const adminUsername = process.env.INITIAL_ADMIN_USERNAME || 'admin';
  const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get(adminUsername);

  if (!existingAdmin) {
    const adminName = process.env.INITIAL_ADMIN_NAME || 'Administrador do Sistema';
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || 'admin1234';
    const passwordHash = bcrypt.hashSync(adminPassword, 10);

    db.prepare(`
      INSERT INTO users (name, username, password_hash, role, active, must_change_password)
      VALUES (?, ?, ?, 'admin', 1, 1)
    `).run(adminName, adminUsername, passwordHash);

    console.log(`[Database] Initial admin created: username="${adminUsername}" (must_change_password=1)`);
  }
}
