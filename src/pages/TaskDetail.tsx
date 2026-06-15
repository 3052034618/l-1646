import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import {
  ArrowLeft,
  RefreshCw,
  Play,
  Download,
  FileText,
  AlertTriangle,
  Gauge,
  Activity,
  MapPin,
  Calendar,
  User,
  Settings,
  Cpu,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
  Lightbulb,
} from 'lucide-react';
import { MainLayout } from '../components/layout/MainLayout';
import { StatusBadge, AlgorithmBadge, AlertBadge } from '../components/common/StatusBadges';
import { taskApi } from '../api/endpoints';
import {
  SimulationTask,
  EchoSignalData,
  InversionResult,
  AlertRecord,
  ApprovalRecord,
  TaskStatus,
  InversionAlgorithm,
} from '../../shared/types';

const timelineSteps = [
  { status: TaskStatus.PENDING_VALIDATION, label: '待校验', icon: CheckCircle2 },
  { status: TaskStatus.PARSING, label: '参数解析', icon: Settings },
  { status: TaskStatus.SIMULATING, label: '回波模拟', icon: Activity },
  { status: TaskStatus.NOISE_LOADING, label: '噪声加载', icon: Gauge },
  { status: TaskStatus.PREPROCESSING, label: '信号预处理', icon: RefreshCw },
  { status: TaskStatus.INVERTING, label: '反演计算', icon: Cpu },
  { status: TaskStatus.COMPLETED, label: '完成', icon: CheckCircle2 },
];

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<SimulationTask | null>(null);
  const [signal, setSignal] = useState<EchoSignalData | null>(null);
  const [inversion, setInversion] = useState<InversionResult | null>(null);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('signal');
  const [showAlgorithmModal, setShowAlgorithmModal] = useState(false);
  const [polling, setPolling] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [taskData, signalData, inversionData, alertsData, approvalsData] = await Promise.all([
        taskApi.get(id),
        taskApi.getSignal(id).catch(() => null),
        taskApi.getInversion(id).catch(() => null),
        taskApi.getAlerts(id).catch(() => []),
        taskApi.getApprovals(id).catch(() => []),
      ]);
      setTask(taskData);
      setSignal(signalData);
      setInversion(inversionData);
      setAlerts(alertsData);
      setApprovals(approvalsData);
    } catch (error) {
      console.error('Failed to load task data:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (task && [TaskStatus.SIMULATING, TaskStatus.INVERTING, TaskStatus.PARSING,
                TaskStatus.NOISE_LOADING, TaskStatus.PREPROCESSING].includes(task.status)) {
      setPolling(true);
      const timer = setInterval(() => {
        loadData();
      }, 2000);
      return () => clearInterval(timer);
    } else {
      setPolling(false);
    }
  }, [task?.status, loadData]);

  const getCurrentStepIndex = () => {
    if (!task) return 0;
    const idx = timelineSteps.findIndex(s => s.status === task.status);
    if (idx >= 0) return idx;
    if (task.status === TaskStatus.ERROR || task.status === TaskStatus.ROLLBACK) {
      return timelineSteps.length - 1;
    }
    return 0;
  };

  const handleRetry = async (algorithm?: InversionAlgorithm) => {
    if (!id) return;
    await taskApi.retry(id, algorithm);
    loadData();
    setShowAlgorithmModal(false);
  };

  const handleAdjustAlgorithm = async (algorithm: InversionAlgorithm) => {
    if (!id) return;
    await taskApi.adjustAlgorithm(id, algorithm, 'Manual adjustment');
    loadData();
    setShowAlgorithmModal(false);
  };

  const signalChartOption = signal ? {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 25, 41, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff', fontSize: 12 },
    },
    legend: {
      data: ['原始回波信号', '距离平方校正信号', '信噪比'],
      textStyle: { color: 'rgba(255,255,255,0.6)', fontSize: 11 },
      top: 0,
    },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: signal.range.map(r => r.toFixed(2)),
      name: '距离 (km)',
      nameTextStyle: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
    },
    yAxis: [
      {
        type: 'log',
        name: '信号强度',
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
      },
      {
        type: 'value',
        name: 'SNR',
        position: 'right',
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '原始回波信号',
        type: 'line',
        data: signal.rawSignal,
        smooth: true,
        lineStyle: { width: 1.5, color: '#00D4AA' },
        itemStyle: { color: '#00D4AA' },
        showSymbol: false,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(0, 212, 170, 0.3)' },
              { offset: 1, color: 'rgba(0, 212, 170, 0)' },
            ],
          },
        },
      },
      {
        name: '距离平方校正信号',
        type: 'line',
        data: signal.rangeCorrected,
        smooth: true,
        lineStyle: { width: 1.5, color: '#FF9F43' },
        itemStyle: { color: '#FF9F43' },
        showSymbol: false,
      },
      {
        name: '信噪比',
        type: 'line',
        yAxisIndex: 1,
        data: signal.snr,
        smooth: true,
        lineStyle: { width: 1.5, color: '#26C281', type: 'dashed' },
        itemStyle: { color: '#26C281' },
        showSymbol: false,
        markLine: {
          silent: true,
          lineStyle: { color: '#FF5252', type: 'dashed' },
          data: [{ yAxis: 1, label: { formatter: '检测阈值', color: '#FF5252', fontSize: 10 } }],
        },
      },
    ],
  } : {};

  const extinctionChartOption = inversion ? {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 25, 41, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff', fontSize: 12 },
    },
    legend: {
      data: ['消光系数', '后向散射比'],
      textStyle: { color: 'rgba(255,255,255,0.6)', fontSize: 11 },
      top: 0,
    },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '15%', containLabel: true },
    xAxis: [
      {
        type: 'value',
        name: '消光系数 (1/km)',
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
      },
      {
        type: 'value',
        name: '后向散射比',
        position: 'top',
        axisLine: { show: false },
        axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
        splitLine: { show: false },
      },
    ],
    yAxis: {
      type: 'category',
      data: inversion.height.map(h => h.toFixed(1)),
      name: '高度 (km)',
      inverse: true,
      nameTextStyle: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 10 },
    },
    series: [
      {
        name: '消光系数',
        type: 'bar',
        data: inversion.extinction,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: 'rgba(0, 212, 170, 0.2)' },
              { offset: 1, color: 'rgba(0, 212, 170, 0.8)' },
            ],
          },
          borderRadius: [0, 4, 4, 0],
        },
        barWidth: 8,
      },
      {
        name: '后向散射比',
        type: 'line',
        xAxisIndex: 1,
        data: inversion.backscatterRatio,
        smooth: true,
        lineStyle: { width: 2, color: '#FF9F43' },
        itemStyle: { color: '#FF9F43' },
        showSymbol: false,
      },
    ],
  } : {};

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-10 h-10 border-2 border-techcyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-white/50">加载任务数据...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!task) {
    return (
      <MainLayout>
        <div className="p-6">
          <p className="text-white/50">任务不存在</p>
        </div>
      </MainLayout>
    );
  }

  const currentStepIdx = getCurrentStepIndex();

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mb-6">
          <button
            onClick={() => navigate('/tasks')}
            className="flex items-center gap-2 text-white/60 hover:text-white mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回任务列表
          </button>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-white font-display">{task.name}</h1>
                <StatusBadge status={task.status} />
              </div>
              <div className="flex items-center gap-4 text-sm text-white/50">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {task.regionName}
                </span>
                <span className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  {task.creatorName}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(task.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {task.status === TaskStatus.ERROR && (
                <button onClick={() => handleRetry()} className="btn-secondary flex items-center gap-2">
                  <RefreshCw className="w-4 h-4" />
                  重试
                </button>
              )}
              {(task.status === TaskStatus.COMPLETED || task.status === TaskStatus.INVERTING) && (
                <button
                  onClick={() => setShowAlgorithmModal(true)}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Settings className="w-4 h-4" />
                  调整算法
                </button>
              )}
              <button className="btn-primary flex items-center gap-2">
                <Download className="w-4 h-4" />
                导出数据
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <div className="glass-card p-5">
              <h3 className="section-title text-base mb-4">处理进度</h3>
              <div className="space-y-0">
                {timelineSteps.map((step, idx) => {
                  const isCompleted = idx < currentStepIdx ||
                    (idx === currentStepIdx && task.status === TaskStatus.COMPLETED);
                  const isCurrent = idx === currentStepIdx &&
                    task.status !== TaskStatus.COMPLETED &&
                    task.status !== TaskStatus.ERROR &&
                    task.status !== TaskStatus.ROLLBACK;
                  const isError = (task.status === TaskStatus.ERROR || task.status === TaskStatus.ROLLBACK) &&
                    idx === timelineSteps.length - 1;

                  return (
                    <div key={step.status} className="flex items-start gap-3 pb-4 relative">
                      {idx < timelineSteps.length - 1 && (
                        <div className={`absolute left-[11px] top-6 w-0.5 h-full ${
                          isCompleted ? 'bg-techcyan-500' : 'bg-white/10'
                        }`} />
                      )}
                      <div className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isError ? 'bg-danger-500 text-white' :
                        isCurrent ? 'bg-techcyan-500 text-deepspace-900 animate-pulse' :
                        isCompleted ? 'bg-success-500 text-white' :
                        'bg-white/10 text-white/30'
                      }`}>
                        {isError ? <XCircle className="w-4 h-4" /> :
                         isCompleted ? <CheckCircle2 className="w-4 h-4" /> :
                         isCurrent ? <Clock className="w-4 h-4" /> :
                         <step.icon className="w-3.5 h-3.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${
                          isError ? 'text-danger-400' :
                          isCompleted || isCurrent ? 'text-white' : 'text-white/40'
                        }`}>
                          {step.label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-white/50">整体进度</span>
                  <span className="text-techcyan-400 font-mono font-semibold">{task.progress}%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-techcyan-400 to-techcyan-600 rounded-full transition-all duration-500"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>
              </div>

              {polling && (
                <p className="text-xs text-techcyan-400/70 flex items-center gap-1.5 mt-3">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  实时更新中...
                </p>
              )}
            </div>

            <div className="glass-card p-5">
              <h3 className="section-title text-base mb-4">基本参数</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-white/50">算法</span>
                  <AlgorithmBadge algorithm={task.algorithm} />
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-white/50">波长</span>
                  <span className="text-sm text-white/90 font-mono">{task.laserParams.wavelength} nm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-white/50">脉冲能量</span>
                  <span className="text-sm text-white/90 font-mono">{task.laserParams.pulseEnergy} mJ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-white/50">望远镜口径</span>
                  <span className="text-sm text-white/90 font-mono">{task.laserParams.telescopeDiameter} mm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-white/50">垂直分辨率</span>
                  <span className="text-sm text-white/90 font-mono">{task.laserParams.verticalResolution} m</span>
                </div>
              </div>
            </div>

            {inversion && (
              <div className="glass-card p-5">
                <h3 className="section-title text-base mb-4">反演结果摘要</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-white/50 mb-1">气溶胶光学厚度 (AOD)</p>
                    <p className="text-2xl font-bold text-techcyan-400 font-display">
                      {inversion.aod.toFixed(4)}
                    </p>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-white/50">收敛状态</span>
                    <span className={inversion.convergence ? 'text-success-400' : 'text-warning-400'}>
                      {inversion.convergence ? '已收敛' : '未收敛'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-white/50">迭代次数</span>
                    <span className="text-sm text-white/90 font-mono">{inversion.convergenceIterations}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-white/50">平均残差</span>
                    <span className="text-sm text-white/90 font-mono">
                      {inversion.residuals ? (inversion.residuals.reduce((a, b) => a + b, 0) / inversion.residuals.length * 100).toFixed(2) + '%' : '-'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {alerts.length > 0 && (
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="section-title text-base mb-0 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-warning-400" />
                    预警记录
                  </h3>
                  <span className="text-xs text-white/40">{alerts.length} 条</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                  {alerts.map((alert) => (
                    <div key={alert.id} className="p-2.5 rounded-lg bg-white/5 text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertBadge level={alert.level} />
                        {alert.resolved && (
                          <span className="text-xs text-success-400">已处理</span>
                        )}
                      </div>
                      <p className="text-white/70 text-xs">{alert.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="glass-card p-5">
              <div className="flex items-center gap-1 mb-4 p-1 bg-white/5 rounded-lg w-fit">
                {[
                  { key: 'signal', label: '回波信号', icon: Activity },
                  { key: 'extinction', label: '消光廓线', icon: Gauge },
                  { key: 'aod', label: 'AOD分析', icon: FileText },
                  { key: 'approvals', label: '审批流程', icon: CheckCircle2 },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === tab.key
                        ? 'bg-techcyan-500/20 text-techcyan-400'
                        : 'text-white/60 hover:text-white/80'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'signal' && signal && (
                <div>
                  <h4 className="text-sm font-medium text-white/80 mb-3">回波信号时序图</h4>
                  <div className="h-80">
                    <ReactECharts option={signalChartOption} style={{ height: '100%' }} />
                  </div>
                  <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/10">
                    <div>
                      <p className="text-xs text-white/50 mb-1">最大信噪比</p>
                      <p className="text-lg font-semibold text-techcyan-400 font-mono">
                        {Math.max(...signal.snr).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/50 mb-1">平均信噪比</p>
                      <p className="text-lg font-semibold text-white/90 font-mono">
                        {(signal.snr.reduce((a, b) => a + b, 0) / signal.snr.length).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/50 mb-1">探测高度</p>
                      <p className="text-lg font-semibold text-white/90 font-mono">
                        {Math.max(...signal.range).toFixed(1)} km
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'extinction' && inversion && (
                <div>
                  <h4 className="text-sm font-medium text-white/80 mb-3">消光系数与后向散射比廓线</h4>
                  <div className="h-96">
                    <ReactECharts option={extinctionChartOption} style={{ height: '100%' }} />
                  </div>
                </div>
              )}

              {activeTab === 'aod' && inversion && (
                <div className="py-8">
                  <div className="max-w-md mx-auto text-center">
                    <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-techcyan-500/20 to-techcyan-600/10 flex items-center justify-center border border-techcyan-500/30">
                      <p className="text-3xl font-bold text-techcyan-400 font-display">
                        {inversion.aod.toFixed(3)}
                      </p>
                    </div>
                    <h4 className="text-lg font-semibold text-white mb-2">气溶胶光学厚度 (AOD)</h4>
                    <p className="text-sm text-white/50 mb-6">
                      基于 {inversion.algorithm === 'fernald' ? 'Fernald' : inversion.algorithm === 'klett' ? 'Klett' : '最优估计'} 法反演计算
                    </p>

                    <div className="grid grid-cols-2 gap-4 text-left">
                      <div className="p-4 rounded-xl bg-white/5">
                        <p className="text-xs text-white/50 mb-1">550nm AOD等级</p>
                        <p className="text-lg font-semibold text-warning-400">
                          {inversion.aod < 0.1 ? '清洁' : inversion.aod < 0.3 ? '较清洁' : inversion.aod < 0.5 ? '轻度污染' : '中度污染'}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-white/5">
                        <p className="text-xs text-white/50 mb-1">边界层高度</p>
                        <p className="text-lg font-semibold text-techcyan-400 font-mono">~1.5 km</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'approvals' && (
                <div className="py-4">
                  <h4 className="text-sm font-medium text-white/80 mb-4">两级审批流程</h4>
                  <div className="space-y-4">
                    {approvals.map((approval, idx) => (
                      <div key={approval.id} className="p-4 rounded-xl bg-white/5 border border-white/10">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              approval.status === 'approved' ? 'bg-success-500/20 text-success-400' :
                              approval.status === 'rejected' ? 'bg-danger-500/20 text-danger-400' :
                              'bg-warning-500/20 text-warning-400'
                            }`}>
                              {approval.status === 'approved' ? <CheckCircle2 className="w-5 h-5" /> :
                               approval.status === 'rejected' ? <XCircle className="w-5 h-5" /> :
                               <Clock className="w-5 h-5" />}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-white">
                                第{idx + 1}级 - {idx === 0 ? '数据处理员' : '项目负责人'}
                              </p>
                              <p className="text-xs text-white/50">
                                {approval.approverName || '待审批'} · {approval.status === 'approved' ? '已通过' : approval.status === 'rejected' ? '已驳回' : '待处理'}
                              </p>
                            </div>
                          </div>
                          <span className={`status-badge ${
                            approval.status === 'approved' ? 'status-completed' :
                            approval.status === 'rejected' ? 'status-error' :
                            'status-pending'
                          }`}>
                            {approval.status === 'approved' ? '已通过' :
                             approval.status === 'rejected' ? '已驳回' : '待审批'}
                          </span>
                        </div>
                        {approval.comments && (
                          <div className="mt-3 pt-3 border-t border-white/10">
                            <p className="text-xs text-white/50 mb-1">审批意见</p>
                            <p className="text-sm text-white/70">{approval.comments}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showAlgorithmModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-card p-6 w-full max-w-lg mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">调整反演算法</h3>
            <p className="text-sm text-white/50 mb-4">选择不同的反演算法重新计算，系统会记录调整日志</p>

            <div className="space-y-3 mb-6">
              {[
                { value: InversionAlgorithm.FERNALD, label: 'Fernald法', desc: '快速、经典，适合高信噪比' },
                { value: InversionAlgorithm.KLETT, label: 'Klett法', desc: '稳定可靠，中等数据质量表现好' },
                { value: InversionAlgorithm.OPTIMAL_ESTIMATION, label: '最优估计法', desc: '引入先验约束，适合低信噪比' },
              ].map((algo) => (
                <button
                  key={algo.value}
                  onClick={() => handleAdjustAlgorithm(algo.value)}
                  className={`w-full p-4 rounded-xl border text-left transition-all ${
                    task.algorithm === algo.value
                      ? 'border-techcyan-500 bg-techcyan-500/10'
                      : 'border-white/10 hover:border-white/20 bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-white">{algo.label}</p>
                    {task.algorithm === algo.value && (
                      <span className="text-xs text-techcyan-400">当前</span>
                    )}
                  </div>
                  <p className="text-xs text-white/50 mt-1">{algo.desc}</p>
                </button>
              ))}
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowAlgorithmModal(false)}
                className="btn-secondary"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
