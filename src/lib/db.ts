import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'dream.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');
  initSchema(_db);
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      xiake_user_id INTEGER UNIQUE NOT NULL,
      nickname TEXT DEFAULT '',
      avatar TEXT DEFAULT '',
      access_token TEXT DEFAULT '',
      refresh_token TEXT DEFAULT '',
      token_expires_at INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS dream_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      dream_text TEXT NOT NULL,
      full_report TEXT NOT NULL,
      unlocked INTEGER DEFAULT 0,
      unlock_order_no TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      unlocked_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_dream_records_user ON dream_records(user_id, created_at DESC);
  `);
}

export interface DbUser {
  id: number;
  xiake_user_id: number;
  nickname: string;
  avatar: string;
  access_token: string;
  refresh_token: string;
  token_expires_at: number;
}

export interface DbDreamRecord {
  id: number;
  user_id: number;
  dream_text: string;
  full_report: string;
  unlocked: number;
  unlock_order_no: string;
  created_at: string;
  unlocked_at: string | null;
}

// 用户操作
export function upsertUser(xiakeUserId: number, data: { nickname?: string; avatar?: string; access_token?: string; refresh_token?: string; token_expires_at?: number }): DbUser {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE xiake_user_id = ?').get(xiakeUserId) as DbUser | undefined;

  if (existing) {
    db.prepare(`UPDATE users SET 
      nickname = COALESCE(?, nickname),
      avatar = COALESCE(?, avatar),
      access_token = COALESCE(?, access_token),
      refresh_token = COALESCE(?, refresh_token),
      token_expires_at = COALESCE(?, token_expires_at),
      updated_at = CURRENT_TIMESTAMP
      WHERE xiake_user_id = ?`).run(
      data.nickname ?? null, data.avatar ?? null,
      data.access_token ?? null, data.refresh_token ?? null,
      data.token_expires_at ?? null, xiakeUserId
    );
    return db.prepare('SELECT * FROM users WHERE xiake_user_id = ?').get(xiakeUserId) as DbUser;
  } else {
    db.prepare(`INSERT INTO users (xiake_user_id, nickname, avatar, access_token, refresh_token, token_expires_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(
      xiakeUserId,
      data.nickname || '', data.avatar || '',
      data.access_token || '', data.refresh_token || '',
      data.token_expires_at || 0
    );
    return db.prepare('SELECT * FROM users WHERE xiake_user_id = ?').get(xiakeUserId) as DbUser;
  }
}

export function getUserById(id: number): DbUser | undefined {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as DbUser | undefined;
}

// 梦境记录操作
export function createDreamRecord(userId: number, dreamText: string, fullReport: string): DbDreamRecord {
  const db = getDb();
  const result = db.prepare(`INSERT INTO dream_records (user_id, dream_text, full_report) VALUES (?, ?, ?)`)
    .run(userId, dreamText, fullReport);
  return db.prepare('SELECT * FROM dream_records WHERE id = ?').get(result.lastInsertRowid) as DbDreamRecord;
}

export function unlockDreamRecord(recordId: number, userId: number, orderNo: string): boolean {
  const db = getDb();
  const record = db.prepare('SELECT * FROM dream_records WHERE id = ? AND user_id = ?').get(recordId, userId) as DbDreamRecord | undefined;
  if (!record || record.unlocked) return false;

  db.prepare('UPDATE dream_records SET unlocked = 1, unlock_order_no = ?, unlocked_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(orderNo, recordId);
  return true;
}

export function getUnlockedCount(userId: number): number {
  const row = getDb().prepare('SELECT COUNT(*) as cnt FROM dream_records WHERE user_id = ? AND unlocked = 0').get(userId) as { cnt: number };
  return row.cnt;
}

export function getLatestUnlocked(userId: number): DbDreamRecord | undefined {
  return getDb().prepare('SELECT * FROM dream_records WHERE user_id = ? AND unlocked = 0 ORDER BY created_at DESC LIMIT 1').get(userId) as DbDreamRecord | undefined;
}

export function getRecordsByUser(userId: number, limit = 20, offset = 0): DbDreamRecord[] {
  return getDb().prepare('SELECT * FROM dream_records WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
    .all(userId, limit, offset) as DbDreamRecord[];
}

export function getRecordById(recordId: number, userId: number): DbDreamRecord | undefined {
  return getDb().prepare('SELECT * FROM dream_records WHERE id = ? AND user_id = ?').get(recordId, userId) as DbDreamRecord | undefined;
}
