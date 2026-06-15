import db from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import {
  ApprovalRecord,
  ApprovalStatus,
  TaskStatus,
} from '../../shared/types.js';

export function listApprovals(options?: {
  status?: ApprovalStatus;
  approverId?: string;
  level?: number;
}): ApprovalRecord[] {
  const { status, approverId, level } = options || {};

  let whereClause = 'WHERE 1=1';
  const params: any[] = [];

  if (status) {
    whereClause += ' AND a.status = ?';
    params.push(status);
  }
  if (approverId) {
    whereClause += ' AND a.approver_id = ?';
    params.push(approverId);
  }
  if (level !== undefined) {
    whereClause += ' AND a.level = ?';
    params.push(level);
  }

  const rows = db.prepare(`
    SELECT a.*, u.name as approver_name, t.name as task_name, t.region_code
    FROM approvals a
    JOIN tasks t ON a.task_id = t.id
    LEFT JOIN users u ON a.approver_id = u.id
    ${whereClause}
    ORDER BY a.created_at DESC
  `).all(...params) as any[];

  return rows.map(row => ({
    id: row.id,
    taskId: row.task_id,
    taskName: row.task_name,
    regionCode: row.region_code,
    level: row.level,
    status: row.status as ApprovalStatus,
    approverId: row.approver_id,
    approverName: row.approver_name,
    comments: row.comments,
    createdAt: row.created_at,
  }));
}

export function getApproval(approvalId: string): (ApprovalRecord & { taskName: string; regionCode: string }) | null {
  const row = db.prepare(`
    SELECT a.*, u.name as approver_name, t.name as task_name, t.region_code
    FROM approvals a
    JOIN tasks t ON a.task_id = t.id
    LEFT JOIN users u ON a.approver_id = u.id
    WHERE a.id = ?
  `).get(approvalId) as any;

  if (!row) return null;

  return {
    id: row.id,
    taskId: row.task_id,
    taskName: row.task_name,
    regionCode: row.region_code,
    level: row.level,
    status: row.status as ApprovalStatus,
    approverId: row.approver_id,
    approverName: row.approver_name,
    comments: row.comments,
    createdAt: row.created_at,
  };
}

export function getTaskApprovals(taskId: string): ApprovalRecord[] {
  const rows = db.prepare(`
    SELECT a.*, u.name as approver_name
    FROM approvals a
    LEFT JOIN users u ON a.approver_id = u.id
    WHERE a.task_id = ?
    ORDER BY a.level ASC
  `).all(taskId) as any[];

  return rows.map(row => ({
    id: row.id,
    taskId: row.task_id,
    level: row.level,
    status: row.status as ApprovalStatus,
    approverId: row.approver_id,
    approverName: row.approver_name,
    comments: row.comments,
    createdAt: row.created_at,
  }));
}

export function processApproval(
  approvalId: string,
  approverId: string,
  status: ApprovalStatus,
  comments?: string
): boolean {
  const approval = getApproval(approvalId);
  if (!approval) return false;
  if (approval.status !== ApprovalStatus.PENDING) return false;

  db.prepare(`
    UPDATE approvals
    SET status = ?, approver_id = ?, comments = ?, created_at = datetime('now')
    WHERE id = ?
  `).run(status, approverId, comments || '', approvalId);

  if (status === ApprovalStatus.REJECTED) {
    db.prepare(`
      UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?
    `).run(TaskStatus.ROLLBACK, approval.taskId);

    rejectHigherLevelApprovals(approval.taskId, approval.level);
    return true;
  }

  if (approval.level === 1) {
    const level2Approval = db.prepare(`
      SELECT * FROM approvals WHERE task_id = ? AND level = 2
    `).get(approval.taskId);

    if (level2Approval) {
      db.prepare(`
        UPDATE approvals SET status = 'pending' WHERE id = ?
      `).run(level2Approval.id);
    }
  }

  if (approval.level === 2) {
    const level1Approval = db.prepare(`
      SELECT * FROM approvals WHERE task_id = ? AND level = 1
    `).get(approval.taskId);

    if (level1Approval && level1Approval.status === 'approved') {
      db.prepare(`
        UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?
      `).run(TaskStatus.COMPLETED, approval.taskId);
    }
  }

  return true;
}

function rejectHigherLevelApprovals(taskId: string, currentLevel: number) {
  db.prepare(`
    UPDATE approvals SET status = 'rejected' WHERE task_id = ? AND level > ?
  `).run(taskId, currentLevel);
}

export function submitForApproval(taskId: string): boolean {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as any;
  if (!task) return false;

  const level1Approval = db.prepare(`
    SELECT * FROM approvals WHERE task_id = ? AND level = 1
  `).get(taskId);

  if (level1Approval) {
    db.prepare(`
      UPDATE approvals SET status = 'pending' WHERE id = ?
    `).run(level1Approval.id);
  }

  return true;
}
