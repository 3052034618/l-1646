import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  ListTodo,
  FileCheck,
  Database,
  ChevronRight,
  Bell,
  TrendingUp,
  Gauge,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge, AlertBadge } from '../components/common/StatusBadges';
import { monitorApi } from '../api/endpoints';
import { SystemStats, AlertRecord, SimulationTask } from '../../shared/types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [recentTasks, setRecentTasks] = useState<SimulationTask[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, tasksData] = await Promise.all([
        monitorApi.getStats(7),
        fetch('/api/tasks?pageSize=5').then(r => r.json()),
      ]);
      setStats(statsData);
      setRecentTasks(tasksData.items || []);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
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
      data: ['任务数', '完成率', '平均SNR'],
      textStyle: { color: 'rgba(255,255,255,0.6)', fontSize: 11 },
      top: 0,
      right: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true,
    },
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
        position: 'left',
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
      },
      {
        type: 'value',
        name: '完成率/SNR',
        position: 'right',
        max: 100,
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10, formatter: '{value}%' },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '任务数',
        type: 'bar',
        data: stats.trends.taskCounts,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(0, 212, 170, 0.6)' },
              { offset: 1, color: 'rgba(0, 212, 170, 0.1)' },
            ],
          },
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
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(38, 194, 129, 0.2)' },
              { offset: 1, color: 'rgba(38, 194, 129, 0)' },
            ],
          },
        },
      },
      {
        name: '平均SNR',
        type: 'line',
        yAxisIndex: 1,
        data: stats.trends.avgSnrs.map(s => (s * 5).toFixed(1)),
        smooth: true,
        lineStyle: { color: '#FF9F43', width: 2 },
        itemStyle: { color: '#FF9F43' },
      },
    ],
  } : {};

  const quickActions = [
    { label: '创建模拟', icon: Plus, path: '/tasks/create', color: 'cyan' },
    { label: '我的任务', icon: ListTodo, path: '/tasks', color: 'green' },
    { label: '待我审批', icon: FileCheck, path: '/approval', color: 'orange' },
    { label: '成分数据库', icon: Database, path: '/monitor/database', color: 'cyan' },
  ];

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white font-display mb-1">工作台</h1>
          <p className="text-white/50 text-sm">欢迎回来，查看您的模拟任务与系统状态</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="今日任务"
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
            trend={{ value: 1, isUp: false }}
            color="red"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="glass-card p-5 h-full">
              <div className="flex items-center justify-between mb-4">
                <h2 className="section-title mb-0">性能趋势</h2>
                <div className="flex gap-1">
                  {['7天', '30天', '90天'].map((period, i) => (
                    <button
                      key={period}
                      className={`px-3 py-1 text-xs rounded-md transition-colors ${
                        i === 0
                          ? 'bg-techcyan-500/20 text-techcyan-400'
                          : 'text-white/50 hover:text-white/80 hover:bg-white/5'
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-72">
                {!loading && stats && (
                  <ReactECharts option={trendChartOption} style={{ height: '100%' }} />
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-card p-5">
              <h2 className="section-title mb-4">快捷操作</h2>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => navigate(action.path)}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-techcyan-500/30 transition-all duration-200 group"
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      action.color === 'cyan' ? 'bg-techcyan-500/15 text-techcyan-400' :
                      action.color === 'green' ? 'bg-success-500/15 text-success-400' :
                      'bg-warning-500/15 text-warning-400'
                    } group-hover:scale-110 transition-transform`}>
                      <action.icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm text-white/80 font-medium">{action.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="section-title mb-0 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-warning-400" />
                  实时预警
                </h2>
                <button className="text-xs text-techcyan-400 hover:text-techcyan-300">
                  查看全部
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                {[
                  { level: 'warning', message: '北京地区任务信噪比较低，请复核', time: '5分钟前' },
                  { level: 'warning', message: '检测到上海地区衰减系数突变', time: '12分钟前' },
                  { level: 'info', message: '成都地区模拟任务已完成', time: '28分钟前' },
                  { level: 'critical', message: '广州地区连续3次AOD偏差超限', time: '1小时前' },
                ].map((alert, i) => (
                  <div key={i} className="flex items-start gap-3 p-2.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                    <AlertBadge level={alert.level as any} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white/80 truncate">{alert.message}</p>
                      <p className="text-xs text-white/40 mt-0.5">{alert.time}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-white/30 flex-shrink-0 mt-0.5" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title mb-0">最近任务</h2>
            <button
              onClick={() => navigate('/tasks')}
              className="text-sm text-techcyan-400 hover:text-techcyan-300 flex items-center gap-1"
            >
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left border-b border-white/10">
                  <th className="pb-3 text-xs font-medium text-white/50 uppercase tracking-wider">任务名称</th>
                  <th className="pb-3 text-xs font-medium text-white/50 uppercase tracking-wider">地区</th>
                  <th className="pb-3 text-xs font-medium text-white/50 uppercase tracking-wider">状态</th>
                  <th className="pb-3 text-xs font-medium text-white/50 uppercase tracking-wider">进度</th>
                  <th className="pb-3 text-xs font-medium text-white/50 uppercase tracking-wider">创建人</th>
                  <th className="pb-3 text-xs font-medium text-white/50 uppercase tracking-wider">创建时间</th>
                </tr>
              </thead>
              <tbody>
                {recentTasks.length > 0 ? recentTasks.map((task) => (
                  <tr
                    key={task.id}
                    onClick={() => navigate(`/tasks/${task.id}`)}
                    className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <td className="py-3">
                      <span className="text-sm text-white/90 font-medium">{task.name}</span>
                    </td>
                    <td className="py-3">
                      <span className="text-sm text-white/70">{task.regionName}</span>
                    </td>
                    <td className="py-3">
                      <StatusBadge status={task.status} />
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-techcyan-400 to-techcyan-600 rounded-full transition-all"
                            style={{ width: `${task.progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-white/50">{task.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <span className="text-sm text-white/70">{task.creatorName}</span>
                    </td>
                    <td className="py-3">
                      <span className="text-sm text-white/50">
                        {new Date(task.createdAt).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-white/40">
                      暂无任务数据
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
