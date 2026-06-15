import db from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import {
  TaskStatus,
  InversionAlgorithm,
  AlertLevel,
  SimulationTask,
  EchoSignalData,
  InversionResult,
  AlertRecord,
  LaserParams,
  ProfilePoint,
} from '../../shared/types.js';
import {
  simulateLidarEcho,
  fernaldInversion,
  klettInversion,
  optimalEstimationInversion,
  generateMolecularProfile,
  generateAerosolProfile,
  checkSnrThreshold,
  detectAttenuationJump,
} from './physics-engine.js';

interface TaskCreateOptions {
  name: string;
  regionCode: string;
  description?: string;
  laserParams: LaserParams;
  algorithm: InversionAlgorithm;
  molecularProfile?: ProfilePoint[];
  aerosolProfile?: ProfilePoint[];
  createdBy: string;
}

export function createTask(options: TaskCreateOptions): SimulationTask {
  const { name, regionCode, description, laserParams, algorithm, createdBy } = options;

  const region = db.prepare('SELECT * FROM regions WHERE code = ?').get(regionCode) as any;
  if (!region) {
    throw new Error('Region not found');
  }

  if (region.paused) {
    throw new Error('Region is paused due to abnormal data');
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(createdBy) as any;
  if (!user) {
    throw new Error('User not found');
  }

  const taskId = uuidv4();

  const molecularProfile = options.molecularProfile || generateMolecularProfile(20, 0.03);
  const aerosolProfile = options.aerosolProfile || generateAerosolProfile(20, 0.03, 'urban');

  const insertTask = db.prepare(`
    INSERT INTO tasks (id, name, region_code, description, status, algorithm, laser_params, 
                       molecular_profile, aerosol_profile, created_by, progress)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);

  insertTask.run(
    taskId,
    name,
    regionCode,
    description || '',
    TaskStatus.PENDING_VALIDATION,
    algorithm,
    JSON.stringify(laserParams),
    JSON.stringify(molecularProfile),
    JSON.stringify(aerosolProfile),
    createdBy
  );

  const insertResult = db.prepare(`
    INSERT INTO simulation_results (id, task_id) VALUES (?, ?)
  `);
  insertResult.run(uuidv4(), taskId);

  createApprovalRecords(taskId);

  setTimeout(() => {
    processTask(taskId).catch(console.error);
  }, 500);

  return getTask(taskId)!;
}

function createApprovalRecords(taskId: string) {
  const insert = db.prepare(`
    INSERT INTO approvals (id, task_id, level, status) VALUES (?, ?, ?, 'pending')
  `);
  insert.run(uuidv4(), taskId, 1);
  insert.run(uuidv4(), taskId, 2);
}

export async function processTask(taskId: string): Promise<void> {
  try {
    updateTaskStatus(taskId, TaskStatus.PARSING, 10);
    await delay(800);

    const task = getTaskFull(taskId);
    if (!task) return;

    updateTaskStatus(taskId, TaskStatus.SIMULATING, 25);
    await delay(1000);

    const laserParams = JSON.parse(task.laser_params) as LaserParams;
    const molecularProfile = JSON.parse(task.molecular_profile) as ProfilePoint[];
    const aerosolProfile = JSON.parse(task.aerosol_profile) as ProfilePoint[];

    const echoSignal = simulateLidarEcho(laserParams, molecularProfile, aerosolProfile, {
      noiseLevel: 0.05,
      multipleScattering: true,
    });

    updateTaskStatus(taskId, TaskStatus.NOISE_LOADING, 45);
    await delay(600);

    updateTaskStatus(taskId, TaskStatus.PREPROCESSING, 55);
    await delay(600);

    updateTaskStatus(taskId, TaskStatus.INVERTING, 70);
    await delay(1000);

    let inversionResult: Omit<InversionResult, 'taskId'>;
    switch (task.algorithm) {
      case InversionAlgorithm.KLETT:
        inversionResult = klettInversion(echoSignal, laserParams.wavelength);
        break;
      case InversionAlgorithm.OPTIMAL_ESTIMATION:
        inversionResult = optimalEstimationInversion(echoSignal, laserParams.wavelength);
        break;
      default:
        inversionResult = fernaldInversion(echoSignal, laserParams.wavelength);
    }

    const snrOk = checkSnrThreshold(echoSignal.snr, 1.0);
    const jumps = detectAttenuationJump(echoSignal.attenuationCoefficient, 0.3);

    if (!snrOk) {
      createAlert(taskId, AlertLevel.WARNING, 'snr_low',
        '信噪比较低，可能影响反演精度，建议复核');
    }

    if (jumps.length > 0) {
      createAlert(taskId, AlertLevel.WARNING, 'attenuation_jump',
        `检测到${jumps.length}处衰减系数突变，请检查数据合理性`);
    }

    const qualityMetrics = {
      avgSnr: echoSignal.snr.reduce((a, b) => a + b, 0) / echoSignal.snr.length,
      maxSnr: Math.max(...echoSignal.snr),
      convergence: inversionResult.convergence,
      convergenceIterations: inversionResult.convergenceIterations,
      avgResidual: inversionResult.residuals.reduce((a, b) => a + b, 0) / inversionResult.residuals.length,
    };

    db.prepare(`
      UPDATE simulation_results
      SET echo_signal = ?, inversion_result = ?, quality_metrics = ?, completed_at = datetime('now')
      WHERE task_id = ?
    `).run(
      JSON.stringify(echoSignal),
      JSON.stringify({ ...inversionResult, taskId }),
      JSON.stringify(qualityMetrics),
      taskId
    );

    updateTaskStatus(taskId, TaskStatus.COMPLETED, 100);

    checkRegionDeviation(task.region_code, inversionResult.aod);

  } catch (error) {
    console.error('Task processing error:', error);
    updateTaskStatus(taskId, TaskStatus.ERROR, 0);

    createAlert(taskId, AlertLevel.CRITICAL, 'processing_error',
      `任务处理失败: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export function retryTask(taskId: string, newAlgorithm?: InversionAlgorithm): boolean {
  const task = getTaskFull(taskId);
  if (!task) return false;

  if (newAlgorithm && newAlgorithm !== task.algorithm) {
    logAlgorithmChange(taskId, task.algorithm, newAlgorithm, 'User requested algorithm change', task.created_by);

    db.prepare('UPDATE tasks SET algorithm = ? WHERE id = ?').run(newAlgorithm, taskId);
  }

  updateTaskStatus(taskId, TaskStatus.PARSING, 10);

  setTimeout(() => {
    processTask(taskId).catch(console.error);
  }, 300);

  return true;
}

function logAlgorithmChange(
  taskId: string,
  from: string,
  to: string,
  reason: string,
  userId: string
) {
  db.prepare(`
    INSERT INTO algorithm_logs (id, task_id, from_algorithm, to_algorithm, reason, adjusted_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), taskId, from, to, reason, userId);
}

export function adjustAlgorithm(
  taskId: string,
  newAlgorithm: InversionAlgorithm,
  reason: string,
  userId: string
): boolean {
  const task = getTaskFull(taskId);
  if (!task) return false;

  logAlgorithmChange(taskId, task.algorithm, newAlgorithm, reason, userId);

  db.prepare('UPDATE tasks SET algorithm = ?, status = ?, progress = ? WHERE id = ?')
    .run(newAlgorithm, TaskStatus.INVERTING, 65, taskId);

  setTimeout(() => {
    processTaskWithAlgorithm(taskId, newAlgorithm).catch(console.error);
  }, 500);

  return true;
}

async function processTaskWithAlgorithm(taskId: string, algorithm: InversionAlgorithm): Promise<void> {
  try {
    const task = getTaskFull(taskId);
    if (!task) return;

    const result = db.prepare('SELECT * FROM simulation_results WHERE task_id = ?').get(taskId) as any;
    if (!result || !result.echo_signal) {
      await processTask(taskId);
      return;
    }

    const echoSignal = JSON.parse(result.echo_signal) as EchoSignalData;
    const laserParams = JSON.parse(task.laser_params) as LaserParams;

    let inversionResult: Omit<InversionResult, 'taskId'>;
    switch (algorithm) {
      case InversionAlgorithm.KLETT:
        inversionResult = klettInversion(echoSignal, laserParams.wavelength);
        break;
      case InversionAlgorithm.OPTIMAL_ESTIMATION:
        inversionResult = optimalEstimationInversion(echoSignal, laserParams.wavelength);
        break;
      default:
        inversionResult = fernaldInversion(echoSignal, laserParams.wavelength);
    }

    const qualityMetrics = {
      avgSnr: echoSignal.snr.reduce((a, b) => a + b, 0) / echoSignal.snr.length,
      maxSnr: Math.max(...echoSignal.snr),
      convergence: inversionResult.convergence,
      convergenceIterations: inversionResult.convergenceIterations,
      avgResidual: inversionResult.residuals.reduce((a, b) => a + b, 0) / inversionResult.residuals.length,
    };

    db.prepare(`
      UPDATE simulation_results
      SET inversion_result = ?, quality_metrics = ?
      WHERE task_id = ?
    `).run(
      JSON.stringify({ ...inversionResult, taskId }),
      JSON.stringify(qualityMetrics),
      taskId
    );

    updateTaskStatus(taskId, TaskStatus.COMPLETED, 100);

  } catch (error) {
    console.error('Algorithm adjustment error:', error);
    updateTaskStatus(taskId, TaskStatus.ERROR, 0);
  }
}

function updateTaskStatus(taskId: string, status: TaskStatus, progress: number) {
  db.prepare(`
    UPDATE tasks SET status = ?, progress = ?, updated_at = datetime('now') WHERE id = ?
  `).run(status, progress, taskId);
}

function getTaskFull(taskId: string): any {
  return db.prepare(`
    SELECT t.*, r.name as region_name, u.name as creator_name
    FROM tasks t
    JOIN regions r ON t.region_code = r.code
    JOIN users u ON t.created_by = u.id
    WHERE t.id = ?
  `).get(taskId);
}

export function getTask(taskId: string): SimulationTask | null {
  const row = getTaskFull(taskId);
  if (!row) return null;
  return mapTaskRow(row);
}

export function listTasks(options?: {
  status?: TaskStatus;
  region?: string;
  createdBy?: string;
  page?: number;
  pageSize?: number;
}): { items: SimulationTask[]; total: number } {
  const { status, region, createdBy, page = 1, pageSize = 20 } = options || {};

  let whereClause = 'WHERE 1=1';
  const params: any[] = [];

  if (status) {
    whereClause += ' AND t.status = ?';
    params.push(status);
  }
  if (region) {
    whereClause += ' AND t.region_code = ?';
    params.push(region);
  }
  if (createdBy) {
    whereClause += ' AND t.created_by = ?';
    params.push(createdBy);
  }

  const countRow = db.prepare(`
    SELECT COUNT(*) as total FROM tasks t ${whereClause}
  `).get(...params) as { total: number };

  const offset = (page - 1) * pageSize;
  const rows = db.prepare(`
    SELECT t.*, r.name as region_name, u.name as creator_name
    FROM tasks t
    JOIN regions r ON t.region_code = r.code
    JOIN users u ON t.created_by = u.id
    ${whereClause}
    ORDER BY t.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, pageSize, offset) as any[];

  return {
    items: rows.map(mapTaskRow),
    total: countRow.total,
  };
}

function mapTaskRow(row: any): SimulationTask {
  return {
    id: row.id,
    name: row.name,
    regionCode: row.region_code,
    regionName: row.region_name,
    description: row.description,
    status: row.status as TaskStatus,
    algorithm: row.algorithm as InversionAlgorithm,
    laserParams: JSON.parse(row.laser_params),
    createdBy: row.created_by,
    creatorName: row.creator_name,
    progress: row.progress,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getEchoSignal(taskId: string): EchoSignalData | null {
  const row = db.prepare('SELECT echo_signal FROM simulation_results WHERE task_id = ?').get(taskId) as any;
  if (!row || !row.echo_signal) return null;
  return JSON.parse(row.echo_signal);
}

export function getInversionResult(taskId: string): InversionResult | null {
  const row = db.prepare('SELECT inversion_result FROM simulation_results WHERE task_id = ?').get(taskId) as any;
  if (!row || !row.inversion_result) return null;
  return JSON.parse(row.inversion_result);
}

function createAlert(taskId: string, level: AlertLevel, type: string, message: string) {
  db.prepare(`
    INSERT INTO alerts (id, task_id, level, type, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(uuidv4(), taskId, level, type, message);
}

export function listAlerts(taskId?: string, resolved?: boolean): AlertRecord[] {
  let whereClause = 'WHERE 1=1';
  const params: any[] = [];

  if (taskId) {
    whereClause += ' AND task_id = ?';
    params.push(taskId);
  }
  if (resolved !== undefined) {
    whereClause += ' AND resolved = ?';
    params.push(resolved ? 1 : 0);
  }

  const rows = db.prepare(`
    SELECT a.*, u.name as resolved_by_name
    FROM alerts a
    LEFT JOIN users u ON a.resolved_by = u.id
    ${whereClause}
    ORDER BY a.created_at DESC
  `).all(...params) as any[];

  return rows.map(row => ({
    id: row.id,
    taskId: row.task_id,
    level: row.level as AlertLevel,
    type: row.type,
    message: row.message,
    resolved: !!row.resolved,
    resolvedBy: row.resolved_by,
    resolvedByName: row.resolved_by_name,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
  }));
}

export function resolveAlert(alertId: string, userId: string): boolean {
  const result = db.prepare(`
    UPDATE alerts SET resolved = 1, resolved_by = ?, resolved_at = datetime('now') WHERE id = ?
  `).run(userId, alertId);
  return result.changes > 0;
}

function checkRegionDeviation(regionCode: string, aod: number) {
  const region = db.prepare('SELECT * FROM regions WHERE code = ?').get(regionCode) as any;
  if (!region) return;

  const recentTasks = db.prepare(`
    SELECT sr.inversion_result
    FROM tasks t
    JOIN simulation_results sr ON t.id = sr.task_id
    WHERE t.region_code = ? AND t.status = 'completed' AND sr.inversion_result IS NOT NULL
    ORDER BY t.created_at DESC
    LIMIT 5
  `).all(regionCode) as any[];

  if (recentTasks.length < 3) return;

  const recentAods = recentTasks
    .map(t => {
      try { return JSON.parse(t.inversion_result).aod; } catch { return null; }
    })
    .filter(v => v !== null)
    .slice(0, 3);

  if (recentAods.length < 3) return;

  const avgAod = recentAods.reduce((a: number, b: number) => a + b, 0) / recentAods.length;
  const deviation = Math.abs(aod - avgAod);

  if (deviation > 0.05) {
    const newCount = region.consecutive_deviation_count + 1;

    if (newCount >= 3) {
      db.prepare(`
        UPDATE regions SET paused = 1, consecutive_deviation_count = ?, last_deviation_at = datetime('now')
        WHERE code = ?
      `).run(newCount, regionCode);

      createAlert(
        regionCode + '_region',
        AlertLevel.CRITICAL,
        'region_deviation',
        `${region.name}地区连续3次AOD偏差超过0.05，已自动暂停该地区新任务`
      );
    } else {
      db.prepare(`
        UPDATE regions SET consecutive_deviation_count = ?, last_deviation_at = datetime('now')
        WHERE code = ?
      `).run(newCount, regionCode);
    }
  } else {
    db.prepare(`
      UPDATE regions SET consecutive_deviation_count = 0 WHERE code = ?
    `).run(regionCode);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
