import { TaskStatus, AlertLevel, ApprovalStatus, InversionAlgorithm } from '../../../shared/types';

interface StatusBadgeProps {
  status: TaskStatus;
}

const statusConfig: Record<TaskStatus, { label: string; className: string }> = {
  [TaskStatus.PENDING_VALIDATION]: { label: '待校验', className: 'status-pending' },
  [TaskStatus.PARSING]: { label: '参数解析中', className: 'status-running' },
  [TaskStatus.SIMULATING]: { label: '回波模拟中', className: 'status-running' },
  [TaskStatus.NOISE_LOADING]: { label: '噪声加载中', className: 'status-running' },
  [TaskStatus.PREPROCESSING]: { label: '信号预处理中', className: 'status-running' },
  [TaskStatus.INVERTING]: { label: '反演计算中', className: 'status-running' },
  [TaskStatus.COMPLETED]: { label: '已完成', className: 'status-completed' },
  [TaskStatus.ERROR]: { label: '错误', className: 'status-error' },
  [TaskStatus.ROLLBACK]: { label: '异常回退', className: 'status-error' },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, className: 'status-pending' };
  return (
    <span className={`status-badge ${config.className}`}>
      {status === TaskStatus.SIMULATING ||
       status === TaskStatus.INVERTING ||
       status === TaskStatus.PARSING ||
       status === TaskStatus.NOISE_LOADING ||
       status === TaskStatus.PREPROCESSING ? (
        <span className="w-1.5 h-1.5 bg-current rounded-full mr-1.5 animate-pulse" />
      ) : null}
      {config.label}
    </span>
  );
}

interface AlertBadgeProps {
  level: AlertLevel;
}

const alertConfig: Record<AlertLevel, { label: string; className: string; icon: string }> = {
  [AlertLevel.INFO]: { label: '提示', className: 'bg-blue-500/20 text-blue-400 border border-blue-500/30', icon: 'ℹ' },
  [AlertLevel.WARNING]: { label: '警告', className: 'status-pending', icon: '⚠' },
  [AlertLevel.CRITICAL]: { label: '严重', className: 'status-error', icon: '🚨' },
};

export function AlertBadge({ level }: AlertBadgeProps) {
  const config = alertConfig[level];
  return (
    <span className={`status-badge ${config.className}`}>
      <span className="mr-1">{config.icon}</span>
      {config.label}
    </span>
  );
}

interface ApprovalBadgeProps {
  status: ApprovalStatus;
}

const approvalConfig: Record<ApprovalStatus, { label: string; className: string }> = {
  [ApprovalStatus.PENDING]: { label: '待审批', className: 'status-pending' },
  [ApprovalStatus.APPROVED]: { label: '已通过', className: 'status-completed' },
  [ApprovalStatus.REJECTED]: { label: '已驳回', className: 'status-error' },
};

export function ApprovalBadge({ status }: ApprovalBadgeProps) {
  const config = approvalConfig[status];
  return <span className={`status-badge ${config.className}`}>{config.label}</span>;
}

interface AlgorithmBadgeProps {
  algorithm: InversionAlgorithm;
}

const algorithmLabels: Record<InversionAlgorithm, string> = {
  [InversionAlgorithm.FERNALD]: 'Fernald法',
  [InversionAlgorithm.KLETT]: 'Klett法',
  [InversionAlgorithm.OPTIMAL_ESTIMATION]: '最优估计法',
};

export function AlgorithmBadge({ algorithm }: AlgorithmBadgeProps) {
  return (
    <span className="status-badge bg-techcyan-500/10 text-techcyan-400 border border-techcyan-500/30">
      {algorithmLabels[algorithm]}
    </span>
  );
}
