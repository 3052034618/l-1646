import { useState, useEffect } from 'react';
import ReactECharts from 'echarts-for-react';
import {
  BarChart3,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Gauge,
  Zap,
  TrendingUp,
  Calendar,
  Target,
  Clock,
  Award,
  AlertOctagon,
  Database,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { monitorApi } from '../api/endpoints';
import { SystemStats } from '../../shared/types';

export default function SystemDashboardPage() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [period, setPeriod] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await monitorApi.getStats(period);
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const completionTrendOption = stats ? {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 25, 41, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff', fontSize: 12 },
    },
    grid: { left: '3%', right: '3%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: stats.trends.dates.map(d => d.slice(5)),
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      max: 100,
      axisLine: { show: false },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, formatter: '{value}%' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    series: [
      {
        name: '完成率',
        type: 'line',
        data: stats.trends.completionRates.map(r => (r * 100).toFixed(1)),
        smooth: true,
        lineStyle: { width: 3, color: '#00D4AA' },
        itemStyle: { color: '#00D4AA' },
        areaStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(0, 212, 170, 0.3)' },
            { offset: 1, color: 'rgba(0, 212, 170, 0)' },
          ]},
        },
      },
    ],
  } : {};

  const snrTrendOption = stats ? {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 25, 41, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff', fontSize: 12 },
    },
    grid: { left: '3%', right: '3%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'category',
      data: stats.trends.dates.map(d => d.slice(5)),
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
    },
    series: [
      {
        name: '平均SNR',
        type: 'bar',
        data: stats.trends.avgSnrs,
        itemStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
            { offset: 0, color: 'rgba(255, 159, 67, 0.8)' },
            { offset: 1, color: 'rgba(255, 159, 67, 0.2)' },
          ]},
          borderRadius: [4, 4, 0, 0],
        },
        barWidth: 20,
      },
    ],
  } : {};

  const algorithmPieOption = {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(10, 25, 41, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff', fontSize: 12 },
    },
    series: [
      {
        type: 'pie',
        radius: ['55%', '75%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#0A1929',
          borderWidth: 2,
        },
        label: { show: false },
        data: [
          { value: 128, name: 'Fernald法', itemStyle: { color: '#00D4AA' } },
          { value: 86, name: 'Klett法', itemStyle: { color: '#FF9F43' } },
          { value: 42, name: '最优估计法', itemStyle: { color: '#a855f7' } },
        ],
      },
    ],
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white font-display mb-1">系统看板</h1>
            <p className="text-white/50 text-sm">全系统运行状态与性能指标综合看板</p>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-white/50" />
            {[7, 30, 90].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  period === p
                    ? 'bg-techcyan-500/20 text-techcyan-400'
                    : 'text-white/60 hover:bg-white/10'
                }`}
              >
                {p}天
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="glass-card p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-techcyan-500/10 rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-5 h-5 text-techcyan-400" />
                <span className="text-sm text-white/60">总任务数</span>
              </div>
              <p className="text-4xl font-bold text-white font-display">{stats?.totalTasks || 0}</p>
              <p className="text-xs text-success-400 mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                较上周 +12.5%
              </p>
            </div>
          </div>

          <div className="glass-card p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-success-500/10 rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-5 h-5 text-success-400" />
                <span className="text-sm text-white/60">完成率</span>
              </div>
              <p className="text-4xl font-bold text-white font-display">
                {stats ? `${(stats.completionRate * 100).toFixed(1)}%` : '0%'}
              </p>
              <p className="text-xs text-success-400 mt-2 flex items-center gap-1">
                <Award className="w-3 h-3" />
                优秀
              </p>
            </div>
          </div>

          <div className="glass-card p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-warning-500/10 rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Gauge className="w-5 h-5 text-warning-400" />
                <span className="text-sm text-white/60">平均信噪比</span>
              </div>
              <p className="text-4xl font-bold text-white font-display">
                {stats ? stats.avgSnr.toFixed(1) : '0'}
              </p>
              <p className="text-xs text-white/40 mt-2">
                目标值: 10.0
              </p>
            </div>
          </div>

          <div className="glass-card p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-danger-500/10 rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-danger-400" />
                <span className="text-sm text-white/60">活跃预警</span>
              </div>
              <p className="text-4xl font-bold text-white font-display">
                {stats?.activeAlerts || 0}
              </p>
              <p className="text-xs text-danger-400 mt-2 flex items-center gap-1">
                <AlertOctagon className="w-3 h-3" />
                需关注
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2 glass-card p-5">
            <h3 className="section-title text-base mb-4">完成率趋势</h3>
            <div className="h-64">
              {!loading && stats && (
                <ReactECharts option={completionTrendOption} style={{ height: '100%' }} />
              )}
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="section-title text-base mb-4">算法使用分布</h3>
            <div className="h-64">
              <ReactECharts option={algorithmPieOption} style={{ height: '100%' }} />
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[
                { label: 'Fernald', color: 'bg-techcyan-500' },
                { label: 'Klett', color: 'bg-warning-500' },
                { label: '最优估计', color: 'bg-purple-500' },
              ].map((item) => (
                <div key={item.label} className="text-center">
                  <div className={`w-3 h-3 ${item.color} rounded-full mx-auto mb-1`} />
                  <p className="text-xs text-white/60">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="glass-card p-5">
            <h3 className="section-title text-base mb-4">平均信噪比趋势</h3>
            <div className="h-56">
              {!loading && stats && (
                <ReactECharts option={snrTrendOption} style={{ height: '100%' }} />
              )}
            </div>
          </div>

          <div className="glass-card p-5">
            <h3 className="section-title text-base mb-4">系统性能指标</h3>
            <div className="space-y-4">
              {[
                { label: '日均模拟任务', value: '15.2', unit: '个', icon: Zap, color: 'text-techcyan-400' },
                { label: '反演成功率', value: '92.3', unit: '%', icon: Target, color: 'text-success-400' },
                { label: '平均处理时长', value: '4.2', unit: '秒', icon: Clock, color: 'text-warning-400' },
                { label: '数据入库量', value: '128', unit: '条', icon: Database, color: 'text-blue-400' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center ${item.color}`}>
                      <item.icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm text-white/80">{item.label}</span>
                  </div>
                  <span className={`text-xl font-bold font-mono ${item.color}`}>
                    {item.value}
                    <span className="text-sm font-normal text-white/40 ml-1">{item.unit}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="section-title text-base mb-4">每日自动统计报告</h3>
          <div className="p-4 rounded-xl bg-gradient-to-r from-techcyan-500/10 to-blue-500/5 border border-techcyan-500/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/80 font-medium">
                  {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })} 日报
                </p>
                <p className="text-xs text-white/50 mt-1">
                  系统每日凌晨自动生成前一天的综合统计报告
                </p>
              </div>
              <button className="btn-primary text-sm">
                下载报告
              </button>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
