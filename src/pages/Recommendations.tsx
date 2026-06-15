import { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  Lightbulb,
  Settings,
  Gauge,
  Target,
  ChevronRight,
  Sparkles,
  TrendingUp,
  FileText,
  MapPin,
  Activity,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { recommendationApi, taskApi } from '../api/endpoints';
import { LaserParams, Recommendation, InversionAlgorithm } from '../../shared/types';

export default function RecommendationsPage() {
  const [laserParams, setLaserParams] = useState<LaserParams>({
    wavelength: 532,
    pulseEnergy: 100,
    telescopeDiameter: 200,
    verticalResolution: 30,
  });
  const [region, setRegion] = useState('beijing');
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [optimalAlgorithm, setOptimalAlgorithm] = useState<{
    algorithm: InversionAlgorithm;
    reason: string;
  } | null>(null);

  const getRecommendations = async () => {
    setLoading(true);
    try {
      const [rec, algo] = await Promise.all([
        recommendationApi.get(laserParams, region),
        recommendationApi.getOptimalAlgorithm('medium', 'fair'),
      ]);
      setRecommendation(rec);
      setOptimalAlgorithm(algo as any);
    } catch (error) {
      console.error('Failed to get recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getRecommendations();
  }, []);

  const applyRecommendation = () => {
    if (recommendation) {
      alert(`已应用推荐配置：平滑窗口 ${recommendation.smoothingWindow} 点，激光雷达比 ${recommendation.constraints.lidarRatio} sr`);
    }
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white font-display mb-1">智能推荐</h1>
          <p className="text-white/50 text-sm">基于历史模拟数据，智能推荐最优反演参数与算法配置</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <div className="glass-card p-5">
              <h3 className="section-title text-base mb-4 flex items-center gap-2">
                <Settings className="w-4 h-4 text-techcyan-400" />
                参数配置
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-white/70 mb-1.5">模拟地区</label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="input-field"
                  >
                    <option value="beijing">北京</option>
                    <option value="shanghai">上海</option>
                    <option value="guangzhou">广州</option>
                    <option value="chengdu">成都</option>
                    <option value="xian">西安</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-1.5">波长 (nm)</label>
                  <input
                    type="range"
                    min="200"
                    max="2000"
                    value={laserParams.wavelength}
                    onChange={(e) => setLaserParams(p => ({ ...p, wavelength: Number(e.target.value) }))}
                    className="w-full accent-techcyan-500"
                  />
                  <div className="flex justify-between text-xs text-white/40 mt-1">
                    <span>200</span>
                    <span className="text-techcyan-400 font-mono font-medium">{laserParams.wavelength} nm</span>
                    <span>2000</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-1.5">脉冲能量 (mJ)</label>
                  <input
                    type="range"
                    min="1"
                    max="500"
                    value={laserParams.pulseEnergy}
                    onChange={(e) => setLaserParams(p => ({ ...p, pulseEnergy: Number(e.target.value) }))}
                    className="w-full accent-techcyan-500"
                  />
                  <div className="flex justify-between text-xs text-white/40 mt-1">
                    <span>1</span>
                    <span className="text-techcyan-400 font-mono font-medium">{laserParams.pulseEnergy} mJ</span>
                    <span>500</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-1.5">望远镜口径 (mm)</label>
                  <input
                    type="range"
                    min="50"
                    max="1000"
                    step="10"
                    value={laserParams.telescopeDiameter}
                    onChange={(e) => setLaserParams(p => ({ ...p, telescopeDiameter: Number(e.target.value) }))}
                    className="w-full accent-techcyan-500"
                  />
                  <div className="flex justify-between text-xs text-white/40 mt-1">
                    <span>50</span>
                    <span className="text-techcyan-400 font-mono font-medium">{laserParams.telescopeDiameter} mm</span>
                    <span>1000</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-white/70 mb-1.5">垂直分辨率 (m)</label>
                  <input
                    type="range"
                    min="5"
                    max="200"
                    step="5"
                    value={laserParams.verticalResolution}
                    onChange={(e) => setLaserParams(p => ({ ...p, verticalResolution: Number(e.target.value) }))}
                    className="w-full accent-techcyan-500"
                  />
                  <div className="flex justify-between text-xs text-white/40 mt-1">
                    <span>5</span>
                    <span className="text-techcyan-400 font-mono font-medium">{laserParams.verticalResolution} m</span>
                    <span>200</span>
                  </div>
                </div>

                <button
                  onClick={getRecommendations}
                  disabled={loading}
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-deepspace-900 border-t-transparent rounded-full animate-spin" />
                      分析中...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      获取推荐
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {recommendation && (
              <>
                <div className="glass-card p-6 bg-gradient-to-br from-techcyan-500/10 to-blue-500/5 border-techcyan-500/20">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-techcyan-400 to-techcyan-600 flex items-center justify-center shadow-glow-cyan">
                        <Lightbulb className="w-6 h-6 text-deepspace-900" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">智能推荐配置</h3>
                        <p className="text-sm text-white/50">基于历史数据的最优参数建议</p>
                      </div>
                    </div>
                    <button
                      onClick={applyRecommendation}
                      className="px-4 py-2 bg-techcyan-500 text-deepspace-900 text-sm font-medium rounded-lg hover:bg-techcyan-400 transition-colors flex items-center gap-1.5"
                    >
                      <Target className="w-4 h-4" />
                      应用推荐
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 rounded-xl bg-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <Gauge className="w-4 h-4 text-techcyan-400" />
                        <span className="text-xs text-white/50">平滑窗口</span>
                      </div>
                      <p className="text-2xl font-bold text-white font-display">
                        {recommendation.smoothingWindow}
                        <span className="text-sm font-normal text-white/50 ml-1">点</span>
                      </p>
                      <p className="text-xs text-white/40 mt-1">
                        {laserParams.wavelength > 600 ? '长波长建议较大窗口' : '短波长可使用较小窗口'}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4 text-warning-400" />
                        <span className="text-xs text-white/50">激光雷达比</span>
                      </div>
                      <p className="text-2xl font-bold text-white font-display">
                        {recommendation.constraints.lidarRatio}
                        <span className="text-sm font-normal text-white/50 ml-1">sr</span>
                      </p>
                      <p className="text-xs text-white/40 mt-1">
                        基于地区历史数据统计
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-white/5">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-4 h-4 text-success-400" />
                        <span className="text-xs text-white/50">消光范围</span>
                      </div>
                      <p className="text-lg font-bold text-white font-mono">
                        {recommendation.constraints.minExtinction.toExponential(1)}
                        <span className="text-white/30 mx-1">-</span>
                        {recommendation.constraints.maxExtinction}
                      </p>
                      <p className="text-xs text-white/40 mt-1">
                        物理约束范围 (1/km)
                      </p>
                    </div>
                  </div>
                </div>

                {optimalAlgorithm && (
                  <div className="glass-card p-5">
                    <h3 className="section-title text-base mb-4">推荐反演算法</h3>
                    <div className="p-4 rounded-xl bg-success-500/5 border border-success-500/20">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-success-500/20 flex items-center justify-center">
                          <Activity className="w-5 h-5 text-success-400" />
                        </div>
                        <div>
                          <p className="text-base font-semibold text-white">
                            {optimalAlgorithm.algorithm === 'fernald' ? 'Fernald法' :
                             optimalAlgorithm.algorithm === 'klett' ? 'Klett法' : '最优估计法'}
                          </p>
                          <p className="text-sm text-success-400">推荐使用</p>
                        </div>
                      </div>
                      <p className="text-sm text-white/60 mt-3">{optimalAlgorithm.reason}</p>
                    </div>
                  </div>
                )}

                <div className="glass-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="section-title text-base mb-0 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-techcyan-400" />
                      相似历史案例
                    </h3>
                    <span className="text-xs text-white/40">
                      {recommendation.similarCases.length} 个相似案例
                    </span>
                  </div>

                  <div className="space-y-2">
                    {recommendation.similarCases.map((task, idx) => (
                      <div
                        key={task.taskId}
                        className="flex items-center gap-4 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-full bg-techcyan-500/10 flex items-center justify-center text-techcyan-400 text-sm font-semibold">
                          #{idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{task.taskName}</p>
                          <div className="flex items-center gap-3 text-xs text-white/50">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {task.region}
                            </span>
                            <span className="font-mono">{task.wavelength}nm</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-techcyan-400 font-mono">
                            AOD {task.aod.toFixed(3)}
                          </p>
                          <p className="text-xs text-white/40">{task.algorithm}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/30" />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
