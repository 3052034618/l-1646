import db from '../db/index.js';
import bcrypt from 'bcryptjs';
import { User, UserRole } from '../../shared/types.js';

export function authenticate(username: string, password: string): { user: User; token: string } | null {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
  if (!user) return null;

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) return null;

  const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');

  return {
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role as UserRole,
    },
    token,
  };
}

export function getUserById(userId: string): User | null {
  const user = db.prepare('SELECT id, username, name, role FROM users WHERE id = ?').get(userId) as any;
  if (!user) return null;
  return { ...user, role: user.role as UserRole };
}

export function listUsers(): User[] {
  const rows = db.prepare('SELECT id, username, name, role FROM users ORDER BY name').all() as any[];
  return rows.map(u => ({ ...u, role: u.role as UserRole }));
}

export function verifyToken(token: string): User | null {
  try {
    const decoded = Buffer.from(token, 'base64').toString();
    const [userId] = decoded.split(':');
    return getUserById(userId);
  } catch {
    return null;
  }
}
