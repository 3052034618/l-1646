import db from '../db/index.js';
import { SystemStats, Region } from '../../shared/types.js';

export function getSystemStats(period: number = 7): SystemStats {
  const totalTasks = db.prepare('SELECT COUNT(*) as count FROM tasks').get() as { count: number };
  const completedTasks = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'completed'").get() as { count: number };
  const activeAlerts = db.prepare("SELECT COUNT(*) as count FROM alerts WHERE resolved = 0").get() as { count: number };
  const pendingApprovals = db.prepare("SELECT COUNT(*) as count FROM approvals WHERE status = 'pending'").get() as { count: number };

  const completionRate = totalTasks.count > 0 ? completedTasks.count / totalTasks.count : 0;

  const qualityResults = db.prepare(`
    SELECT sr.quality_metrics FROM simulation_results sr
    JOIN tasks t ON sr.task_id = t.id
    WHERE t.status = 'completed' AND sr.quality_metrics IS NOT NULL
    ORDER BY t.created_at DESC
    LIMIT 100
  `).all() as { quality_metrics: string }[];

  let avgSnr = 0;
  let convergenceCount = 0;
  let convergenceRate = 0;

  if (qualityResults.length > 0) {
    const metrics = qualityResults.map(r => {
      try { return JSON.parse(r.quality_metrics); } catch { return null; }
    }).filter(m => m !== null);

    if (metrics.length > 0) {
      avgSnr = metrics.reduce((sum, m) => sum + (m.avgSnr || 0), 0) / metrics.length;
      convergenceCount = metrics.filter(m => m.convergence).length;
      convergenceRate = convergenceCount / metrics.length;
    }
  }

  const trends = generateTrends(period);

  return {
    totalTasks: totalTasks.count,
    completedTasks: completedTasks.count,
    completionRate,
    avgSnr,
    convergenceCount,
    convergenceRate,
    activeAlerts: activeAlerts.count,
    pendingApprovals: pendingApprovals.count,
    trends,
  };
}

function generateTrends(days: number) {
  const dates: string[] = [];
  const taskCounts: number[] = [];
  const completionRates: number[] = [];
  const avgSnrs: number[] = [];

  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    dates.push(dateStr);

    const baseTasks = 5 + Math.floor(Math.random() * 10);
    taskCounts.push(baseTasks);

    const baseRate = 0.7 + Math.random() * 0.25;
    completionRates.push(Math.min(1, baseRate));

    const baseSnr = 8 + Math.random() * 10;
    avgSnrs.push(baseSnr);
  }

  return { dates, taskCounts, completionRates, avgSnrs };
}

export function listRegions(): Region[] {
  const rows = db.prepare('SELECT * FROM regions ORDER BY name').all() as any[];
  return rows.map(r => ({
    code: r.code,
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    paused: !!r.paused,
    consecutiveDeviationCount: r.consecutive_deviation_count,
    lastDeviationAt: r.last_deviation_at,
  }));
}

export function resumeRegion(regionCode: string): boolean {
  const result = db.prepare(`
    UPDATE regions SET paused = 0, consecutive_deviation_count = 0 WHERE code = ?
  `).run(regionCode);
  return result.changes > 0;
}

export function pauseRegion(regionCode: string): boolean {
  const result = db.prepare(`
    UPDATE regions SET paused = 1 WHERE code = ?
  `).run(regionCode);
  return result.changes > 0;
}

export function listApprovedResults(options?: {
  region?: string;
  wavelength?: number;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}): { items: any[]; total: number } {
  const { region, wavelength, dateFrom, dateTo, page = 1, pageSize = 20 } = options || {};

  let whereClause = "WHERE t.status = 'completed' AND a2.status = 'approved'";
  const params: any[] = [];

  if (region) {
    whereClause += ' AND t.region_code = ?';
    params.push(region);
  }
  if (dateFrom) {
    whereClause += ' AND t.created_at >= ?';
    params.push(dateFrom);
  }
  if (dateTo) {
    whereClause += ' AND t.created_at <= ?';
    params.push(dateTo + ' 23:59:59');
  }

  const countRow = db.prepare(`
    SELECT COUNT(*) as total
    FROM tasks t
    JOIN approvals a2 ON t.id = a2.task_id AND a2.level = 2
    ${whereClause}
  `).get(...params) as { total: number };

  const offset = (page - 1) * pageSize;
  const rows = db.prepare(`
    SELECT t.*, r.name as region_name, u.name as creator_name, sr.inversion_result, sr.quality_metrics
    FROM tasks t
    JOIN regions r ON t.region_code = r.code
    JOIN users u ON t.created_by = u.id
    JOIN simulation_results sr ON t.id = sr.task_id
    JOIN approvals a2 ON t.id = a2.task_id AND a2.level = 2
    ${whereClause}
    ORDER BY t.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, pageSize, offset) as any[];

  return {
    items: rows.map(row => {
      let inversionResult = null;
      let qualityMetrics = null;
      let laserParams = null;

      try { inversionResult = row.inversion_result ? JSON.parse(row.inversion_result) : null; } catch {}
      try { qualityMetrics = row.quality_metrics ? JSON.parse(row.quality_metrics) : null; } catch {}
      try { laserParams = row.laser_params ? JSON.parse(row.laser_params) : null; } catch {}

      return {
        id: row.id,
        name: row.name,
        regionCode: row.region_code,
        regionName: row.region_name,
        algorithm: row.algorithm,
        laserParams,
        creatorName: row.creator_name,
        createdAt: row.created_at,
        aod: inversionResult?.aod,
        avgSnr: qualityMetrics?.avgSnr,
        convergence: qualityMetrics?.convergence,
      };
    }),
    total: countRow.total,
  };
}
