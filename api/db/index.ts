import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'lidar-simulator.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('lidar_scientist', 'data_processor', 'project_manager', 'chief_scientist')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS regions (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      paused INTEGER DEFAULT 0,
      consecutive_deviation_count INTEGER DEFAULT 0,
      last_deviation_at DATETIME
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      region_code TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'pending_validation'
        CHECK (status IN ('pending_validation', 'parsing', 'simulating', 'noise_loading', 'preprocessing', 'inverting', 'completed', 'error', 'rollback')),
      algorithm TEXT NOT NULL DEFAULT 'fernald'
        CHECK (algorithm IN ('fernald', 'klett', 'optimal_estimation')),
      laser_params TEXT NOT NULL,
      molecular_profile TEXT,
      aerosol_profile TEXT,
      created_by TEXT NOT NULL,
      progress REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (region_code) REFERENCES regions(code),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS simulation_results (
      id TEXT PRIMARY KEY,
      task_id TEXT UNIQUE NOT NULL,
      echo_signal TEXT,
      inversion_result TEXT,
      quality_metrics TEXT,
      completed_at DATETIME,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'critical')),
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      resolved INTEGER DEFAULT 0,
      resolved_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (resolved_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS approvals (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      level INTEGER NOT NULL CHECK (level IN (1, 2)),
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
      approver_id TEXT,
      comments TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (approver_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS algorithm_logs (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      from_algorithm TEXT NOT NULL,
      to_algorithm TEXT NOT NULL,
      reason TEXT NOT NULL,
      adjusted_by TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (adjusted_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS export_records (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      format TEXT NOT NULL,
      export_type TEXT NOT NULL,
      filters TEXT,
      file_path TEXT NOT NULL,
      exported_by TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (exported_by) REFERENCES users(id)
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const passwordHash = bcrypt.hashSync('123456', 10);

    const insertUser = db.prepare(`
      INSERT INTO users (id, username, password_hash, name, role) VALUES (?, ?, ?, ?, ?)
    `);

    insertUser.run('u001', 'scientist1', passwordHash, '张研究员', 'lidar_scientist');
    insertUser.run('u002', 'processor1', passwordHash, '李处理员', 'data_processor');
    insertUser.run('u003', 'manager1', passwordHash, '王主任', 'project_manager');
    insertUser.run('u004', 'chief1', passwordHash, '陈首席', 'chief_scientist');
  }

  const regionCount = db.prepare('SELECT COUNT(*) as count FROM regions').get() as { count: number };
  if (regionCount.count === 0) {
    const insertRegion = db.prepare(`
      INSERT INTO regions (code, name, latitude, longitude) VALUES (?, ?, ?, ?)
    `);

    insertRegion.run('beijing', '北京', 39.9042, 116.4074);
    insertRegion.run('shanghai', '上海', 31.2304, 121.4737);
    insertRegion.run('guangzhou', '广州', 23.1291, 113.2644);
    insertRegion.run('chengdu', '成都', 30.5728, 104.0668);
    insertRegion.run('xian', '西安', 34.3416, 108.9398);
  }

  console.log('Database initialized successfully');
}

export default db;
