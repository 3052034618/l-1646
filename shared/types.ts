export enum TaskStatus {
  PENDING_VALIDATION = 'pending_validation',
  PARSING = 'parsing',
  SIMULATING = 'simulating',
  NOISE_LOADING = 'noise_loading',
  PREPROCESSING = 'preprocessing',
  INVERTING = 'inverting',
  COMPLETED = 'completed',
  ERROR = 'error',
  ROLLBACK = 'rollback',
}

export enum AlertLevel {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

export enum InversionAlgorithm {
  FERNALD = 'fernald',
  KLETT = 'klett',
  OPTIMAL_ESTIMATION = 'optimal_estimation',
}

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum UserRole {
  LIDAR_SCIENTIST = 'lidar_scientist',
  DATA_PROCESSOR = 'data_processor',
  PROJECT_MANAGER = 'project_manager',
  CHIEF_SCIENTIST = 'chief_scientist',
}

export interface LaserParams {
  wavelength: number;
  pulseEnergy: number;
  telescopeDiameter: number;
  verticalResolution: number;
}

export interface ProfilePoint {
  height: number;
  value: number;
}

export interface SimulationTask {
  id: string;
  name: string;
  regionCode: string;
  regionName: string;
  description: string;
  status: TaskStatus;
  algorithm: InversionAlgorithm;
  laserParams: LaserParams;
  createdBy: string;
  creatorName: string;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface EchoSignalData {
  range: number[];
  rawSignal: number[];
  rangeCorrected: number[];
  snr: number[];
  attenuationCoefficient: number[];
}

export interface InversionResult {
  taskId: string;
  height: number[];
  extinction: number[];
  backscatter: number[];
  backscatterRatio: number[];
  aod: number;
  algorithm: InversionAlgorithm;
  residuals: number[];
  convergence: boolean;
  convergenceIterations: number;
}

export interface AlertRecord {
  id: string;
  taskId: string;
  level: AlertLevel;
  type: string;
  message: string;
  resolved: boolean;
  resolvedBy?: string;
  resolvedByName?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface ApprovalRecord {
  id: string;
  taskId: string;
  level: number;
  status: ApprovalStatus;
  approverId?: string;
  approverName?: string;
  comments?: string;
  createdAt: string;
}

export interface AlgorithmLog {
  id: string;
  taskId: string;
  fromAlgorithm: InversionAlgorithm;
  toAlgorithm: InversionAlgorithm;
  reason: string;
  adjustedBy: string;
  adjustedByName: string;
  createdAt: string;
}

export interface Region {
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  paused: boolean;
  consecutiveDeviationCount: number;
  lastDeviationAt: string | null;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
}

export interface SystemStats {
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  avgSnr: number;
  convergenceCount: number;
  convergenceRate: number;
  activeAlerts: number;
  pendingApprovals: number;
  trends: {
    dates: string[];
    taskCounts: number[];
    completionRates: number[];
    avgSnrs: number[];
  };
}

export interface Recommendation {
  smoothingWindow: number;
  constraints: {
    minExtinction: number;
    maxExtinction: number;
    lidarRatio: number;
  };
  similarCases: {
    taskId: string;
    taskName: string;
    region: string;
    wavelength: number;
    aod: number;
    algorithm: string;
  }[];
}
