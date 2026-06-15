import { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  Activity,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Zap,
  TrendingUp,
  Clock,
  Database,
  MapPin,
  Play,
  Pause,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { StatCard } from '../components/common/StatCard';
import { monitorApi } from '../api/endpoints';
import { SystemStats, Region } from '../../shared/types';

export default function MonitorPage() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'regions' | 'database'>('overview');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, regionsData] = await Promise.all([
        monitorApi.getStats(7),
        monitorApi.getRegions(),
      ]);
      setStats(statsData);
      setRegions(regionsData);
    } catch (error) {
      console.error('Failed to load monitor data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResumeRegion = async (code: string) => {
    try {
      await monitorApi.resumeRegion(code);
      loadData();
    } catch (error) {
      console.error('Failed to resume region:', error);
    }
  };

  const handlePauseRegion = async (code: string) => {
    try {
      await monitorApi.pauseRegion(code);
      loadData();
    } catch (error) {
      console.error('Failed to pause region:', error);
    }
  };

  const trendChartOption = stats ? {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 25, 41, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff', fontSize: 12 },
    },
    legend: {
      data: ['任务数量', '完成率', '平均SNR'],
      textStyle: { color: 'rgba(255,255,255,0.6)', fontSize: 11 },
      top: 0,
    },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: stats.trends.dates.map(d => d.slice(5)),
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
    },
    yAxis: [
      {
        type: 'value',
        name: '任务数',
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
      },
      {
        type: 'value',
        name: '完成率/SNR',
        max: 100,
        position: 'right',
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, formatter: '{value}%' },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '任务数量',
        type: 'bar',
        data: stats.trends.taskCounts,
        itemStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(0, 212, 170, 0.6)' },
            { offset: 1, color: 'rgba(0, 212, 170, 0.1)' },
          ]},
          borderRadius: [4, 4, 0, 0],
        },
      },
      {
        name: '完成率',
        type: 'line',
        yAxisIndex: 1,
        data: stats.trends.completionRates.map(r => (r * 100).toFixed(1)),
        smooth: true,
        lineStyle: { color: '#26C281', width: 2 },
        itemStyle: { color: '#26C281' },
        areaStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(38, 194, 129, 0.2)' },
            { offset: 1, color: 'rgba(38, 194, 129, 0)' },
          ]},
        },
      },
      {
        name: '平均SNR',
        type: 'line',
        yAxisIndex: 1,
        data: stats.trends.avgSnrs.map(s => (s * 8).toFixed(1)),
        smooth: true,
        lineStyle: { color: '#FF9F43', width: 2 },
        itemStyle: { color: '#FF9F43' },
      },
    ],
  } : {};

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white font-display mb-1">数据监控</h1>
          <p className="text-white/50 text-sm">监控系统运行状态、地区异常及大气成分数据库</p>
        </div>

        <div className="glass-card mb-4">
          <div className="flex border-b border-white/10">
            {[
              { key: 'overview', label: '总览', icon: BarChart3 },
              { key: 'regions', label: '地区监控', icon: MapPin },
              { key: 'database', label: '成分数据库', icon: Database },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-techcyan-500 text-techcyan-400'
                    : 'border-transparent text-white/60 hover:text-white/80'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard
                title="总任务数"
                value={stats?.totalTasks || 0}
                icon={<Activity className="w-5 h-5" />}
                trend={{ value: 12.5, isUp: true }}
                color="cyan"
              />
              <StatCard
                title="完成率"
                value={stats ? `${(stats.completionRate * 100).toFixed(1)}%` : '0%'}
                icon={<CheckCircle2 className="w-5 h-5" />}
                trend={{ value: 3.2, isUp: true }}
                color="green"
              />
              <StatCard
                title="平均信噪比"
                value={stats ? stats.avgSnr.toFixed(2) : '0'}
                icon={<Gauge className="w-5 h-5" />}
                trend={{ value: 5.8, isUp: true }}
                color="orange"
              />
              <StatCard
                title="活跃预警"
                value={stats?.activeAlerts || 0}
                icon={<AlertTriangle className="w-5 h-5" />}
                color="red"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 glass-card p-5">
                <h3 className="section-title text-base mb-4">性能趋势（近7天）</h3>
                <div className="h-72">
                  {!loading && stats && (
                    <ReactECharts option={trendChartOption} style={{ height: '100%' }} />
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="glass-card p-5">
                  <h3 className="section-title text-base mb-4">算法成功率</h3>
                  <div className="space-y-3">
                    {[
                      { name: 'Fernald法', rate: 94.5, count: 128 },
                      { name: 'Klett法', rate: 91.2, count: 86 },
                      { name: '最优估计法', rate: 87.3, count: 42 },
                    ].map((algo) => (
                      <div key={algo.name}>
                        <div className="flex items-center justify-between text-sm mb-1.5">
                          <span className="text-white/80">{algo.name}</span>
                          <span className="text-techcyan-400 font-mono">{algo.rate}%</span>
                        </div>
                        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-techcyan-400 to-techcyan-600 rounded-full"
                            style={{ width: `${algo.rate}%` }}
                          />
                        </div>
                        <p className="text-xs text-white/40 mt-1">{algo.count} 次运行</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card p-5">
                  <h3 className="section-title text-base mb-4">今日统计</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-techcyan-400" />
                        <span className="text-sm text-white/70">今日完成</span>
                      </div>
                      <span className="text-lg font-semibold text-white font-mono">12</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-success-400" />
                        <span className="text-sm text-white/70">收敛任务</span>
                      </div>
                      <span className="text-lg font-semibold text-white font-mono">10</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-warning-400" />
                        <span className="text-sm text-white/70">平均耗时</span>
                      </div>
                      <span className="text-lg font-semibold text-white font-mono">4.2s</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'regions' && (
          <div className="glass-card p-5">
            <h3 className="section-title text-base mb-4">地区异常监控</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {regions.map((region) => (
                <div
                  key={region.code}
                  className={`p-4 rounded-xl border transition-all ${
                    region.paused
                      ? 'bg-danger-500/5 border-danger-500/30'
                      : region.consecutiveDeviationCount > 0
                        ? 'bg-warning-500/5 border-warning-500/30'
                        : 'bg-white/5 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="text-base font-medium text-white">{region.name}</h4>
                      <p className="text-xs text-white/50">
                        {region.latitude?.toFixed(2)}°N, {region.longitude?.toFixed(2)}°E
                      </p>
                    </div>
                    <span className={`status-badge text-xs ${
                      region.paused ? 'status-error' :
                      region.consecutiveDeviationCount > 0 ? 'status-pending' :
                      'status-completed'
                    }`}>
                      {region.paused ? '已暂停' :
                       region.consecutiveDeviationCount > 0 ? `${region.consecutiveDeviationCount}次偏差` :
                       '正常'}
                    </span>
                  </div>

                  {region.paused && (
                    <p className="text-xs text-danger-400 mb-3">
                      连续3次AOD偏差超过0.05，已自动暂停
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    {region.paused ? (
                      <button
                        onClick={() => handleResumeRegion(region.code)}
                        className="flex-1 px-3 py-1.5 text-sm bg-success-500/20 text-success-400 rounded-lg hover:bg-success-500/30 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5" />
                        恢复
                      </button>
                    ) : (
                      <button
                        onClick={() => handlePauseRegion(region.code)}
                        className="flex-1 px-3 py-1.5 text-sm bg-warning-500/20 text-warning-400 rounded-lg hover:bg-warning-500/30 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Pause className="w-3.5 h-3.5" />
                        暂停
                      </button>
                    )}
                    <button className="px-3 py-1.5 text-sm text-white/60 hover:text-white bg-white/5 rounded-lg hover:bg-white/10 transition-colors">
                      详情
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'database' && (
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title text-base mb-0">大气成分数据库</h3>
              <div className="flex items-center gap-2">
                <input type="date" className="input-field py-2 text-sm w-40" />
                <button className="btn-primary text-sm py-2">导出</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left border-b border-white/10">
                    <th className="pb-3 text-xs font-medium text-white/50 uppercase">任务名称</th>
                    <th className="pb-3 text-xs font-medium text-white/50 uppercase">地区</th>
                    <th className="pb-3 text-xs font-medium text-white/50 uppercase">算法</th>
                    <th className="pb-3 text-xs font-medium text-white/50 uppercase">波长</th>
                    <th className="pb-3 text-xs font-medium text-white/50 uppercase">AOD</th>
                    <th className="pb-3 text-xs font-medium text-white/50 uppercase">SNR</th>
                    <th className="pb-3 text-xs font-medium text-white/50 uppercase">创建时间</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: '北京春季观测-001', region: '北京', algo: 'Fernald', wl: 532, aod: 0.423, snr: 12.5, time: '2024-03-15 10:30' },
                    { name: '上海气溶胶监测-023', region: '上海', algo: 'Klett', wl: 532, aod: 0.356, snr: 15.2, time: '2024-03-15 09:45' },
                    { name: '广州背景站-008', region: '广州', algo: '最优估计', wl: 355, aod: 0.512, snr: 8.7, time: '2024-03-14 16:20' },
                    { name: '成都盆地观测-015', region: '成都', algo: 'Fernald', wl: 532, aod: 0.678, snr: 9.3, time: '2024-03-14 14:00' },
                    { name: '西安沙尘监测-003', region: '西安', algo: 'Klett', wl: 1064, aod: 0.234, snr: 18.6, time: '2024-03-14 11:15' },
                  ].map((item, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3 text-sm text-white/90">{item.name}</td>
                      <td className="py-3 text-sm text-white/70">{item.region}</td>
                      <td className="py-3 text-sm text-white/70">{item.algo}</td>
                      <td className="py-3 text-sm text-white/70 font-mono">{item.wl} nm</td>
                      <td className="py-3 text-sm text-techcyan-400 font-mono font-medium">{item.aod.toFixed(3)}</td>
                      <td className="py-3 text-sm text-white/70 font-mono">{item.snr.toFixed(1)}</td>
                      <td className="py-3 text-sm text-white/50">{item.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
