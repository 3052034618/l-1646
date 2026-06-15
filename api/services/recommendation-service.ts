import db from '../db/index.js';
import { LaserParams, Recommendation, InversionAlgorithm } from '../../shared/types.js';

export function getRecommendations(
  laserParams: LaserParams,
  regionCode?: string
): Recommendation {
  const { wavelength } = laserParams;

  let similarCases: any[] = [];

  if (regionCode) {
    similarCases = db.prepare(`
      SELECT t.id, t.name, r.name as region_name, t.laser_params, sr.inversion_result
      FROM tasks t
      JOIN regions r ON t.region_code = r.code
      JOIN simulation_results sr ON t.id = sr.task_id
      WHERE t.status = 'completed' AND t.region_code = ? AND sr.inversion_result IS NOT NULL
      ORDER BY t.created_at DESC
      LIMIT 10
    `).all(regionCode) as any[];
  }

  if (similarCases.length < 5) {
    const additionalCases = db.prepare(`
      SELECT t.id, t.name, r.name as region_name, t.laser_params, sr.inversion_result
      FROM tasks t
      JOIN regions r ON t.region_code = r.code
      JOIN simulation_results sr ON t.id = sr.task_id
      WHERE t.status = 'completed' AND sr.inversion_result IS NOT NULL
      ORDER BY t.created_at DESC
      LIMIT 10
    `).all() as any[];

    for (const c of additionalCases) {
      if (!similarCases.find(s => s.id === c.id)) {
        similarCases.push(c);
      }
    }
  }

  const cases = similarCases
    .map(c => {
      try {
        const params = JSON.parse(c.laser_params);
        const result = JSON.parse(c.inversion_result);
        const wlDiff = Math.abs(params.wavelength - wavelength);
        return {
          taskId: c.id,
          taskName: c.name,
          region: c.region_name,
          wavelength: params.wavelength,
          aod: result.aod || 0,
          algorithm: result.algorithm || c.algorithm,
          similarity: Math.max(0, 1 - wlDiff / 500),
        };
      } catch {
        return null;
      }
    })
    .filter(c => c !== null)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  const avgSmoothingWindow = cases.length > 0
    ? Math.round(cases.reduce((sum, c) => {
      const w = c.wavelength > 600 ? 7 : c.wavelength > 400 ? 5 : 3;
      return sum + w;
    }, 0) / cases.length)
    : (wavelength > 600 ? 7 : 5);

  const minExtinction = 1e-6;
  const maxExtinction = 5.0;
  const lidarRatio = wavelength > 600 ? 55 : wavelength > 400 ? 50 : 45;

  return {
    smoothingWindow: avgSmoothingWindow,
    constraints: {
      minExtinction,
      maxExtinction,
      lidarRatio,
    },
    similarCases: cases.map(c => ({
      taskId: c.taskId,
      taskName: c.taskName,
      region: c.region,
      wavelength: c.wavelength,
      aod: c.aod,
      algorithm: c.algorithm,
    })),
  };
}

export function getOptimalAlgorithm(
  snrLevel: 'low' | 'medium' | 'high',
  dataQuality: 'poor' | 'fair' | 'good'
): { algorithm: InversionAlgorithm; reason: string } {
  if (snrLevel === 'high' && dataQuality === 'good') {
    return {
      algorithm: InversionAlgorithm.FERNALD,
      reason: '高信噪比+高质量数据：Fernald法精度高、计算快',
    };
  }

  if (snrLevel === 'medium' && dataQuality !== 'poor') {
    return {
      algorithm: InversionAlgorithm.KLETT,
      reason: '中等数据质量：Klett法稳定性更好',
    };
  }

  return {
    algorithm: InversionAlgorithm.OPTIMAL_ESTIMATION,
    reason: '低信噪比数据：最优估计法可引入先验约束，结果更可靠',
  };
}
