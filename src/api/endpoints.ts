import api from './index';
import {
  User,
  TaskStatus,
  InversionAlgorithm,
  SimulationTask,
  EchoSignalData,
  InversionResult,
  AlertRecord,
  ApprovalRecord,
  ApprovalStatus,
  SystemStats,
  Region,
  Recommendation,
  LaserParams,
} from '../../shared/types';

export interface LoginResponse {
  user: User;
  token: string;
}

export const authApi = {
  login: (username: string, password: string): Promise<LoginResponse> =>
    api.post('/auth/login', { username, password }).then(r => r.data),

  verify: (): Promise<{ user: User }> =>
    api.post('/auth/verify').then(r => r.data),
};

export interface TaskListParams {
  status?: TaskStatus;
  region?: string;
  createdBy?: string;
  page?: number;
  pageSize?: number;
}

export interface TaskListResponse {
  items: SimulationTask[];
  total: number;
  page: number;
  pageSize: number;
}

export const taskApi = {
  list: (params?: TaskListParams): Promise<TaskListResponse> =>
    api.get('/tasks', { params }).then(r => r.data),

  get: (id: string): Promise<SimulationTask> =>
    api.get(`/tasks/${id}`).then(r => r.data),

  create: (data: {
    name: string;
    regionCode: string;
    description?: string;
    laserParams: LaserParams;
    algorithm: InversionAlgorithm;
  }): Promise<{ taskId: string; task: SimulationTask }> =>
    api.post('/tasks', data).then(r => r.data),

  getSignal: (id: string): Promise<EchoSignalData> =>
    api.get(`/tasks/${id}/signal`).then(r => r.data),

  getInversion: (id: string): Promise<InversionResult> =>
    api.get(`/tasks/${id}/inversion`).then(r => r.data),

  getAlerts: (id: string): Promise<AlertRecord[]> =>
    api.get(`/tasks/${id}/alerts`).then(r => r.data),

  resolveAlert: (taskId: string, alertId: string): Promise<{ success: boolean }> =>
    api.post(`/tasks/${taskId}/alerts/${alertId}/resolve`).then(r => r.data),

  adjustAlgorithm: (id: string, algorithm: InversionAlgorithm, reason: string): Promise<{ success: boolean }> =>
    api.post(`/tasks/${id}/algorithm`, { algorithm, reason }).then(r => r.data),

  retry: (id: string, algorithm?: InversionAlgorithm): Promise<{ success: boolean }> =>
    api.post(`/tasks/${id}/retry`, { algorithm }).then(r => r.data),

  getApprovals: (id: string): Promise<ApprovalRecord[]> =>
    api.get(`/tasks/${id}/approvals`).then(r => r.data),

  submitForApproval: (id: string): Promise<{ success: boolean }> =>
    api.post(`/tasks/${id}/submit`).then(r => r.data),
};

export const approvalApi = {
  pending: (approverId?: string): Promise<ApprovalRecord[]> =>
    api.get('/approvals/pending', { params: { approverId } }).then(r => r.data),

  mine: (approverId?: string): Promise<ApprovalRecord[]> =>
    api.get('/approvals/mine', { params: { approverId } }).then(r => r.data),

  get: (id: string): Promise<ApprovalRecord> =>
    api.get(`/approvals/${id}`).then(r => r.data),

  process: (id: string, status: ApprovalStatus, comments?: string): Promise<{ success: boolean }> =>
    api.post(`/approvals/${id}`, { status, comments }).then(r => r.data),
};

export const monitorApi = {
  getStats: (period?: number): Promise<SystemStats> =>
    api.get('/monitor/stats', { params: { period } }).then(r => r.data),

  getRegions: (): Promise<Region[]> =>
    api.get('/monitor/regions').then(r => r.data),

  resumeRegion: (code: string): Promise<{ success: boolean }> =>
    api.post(`/monitor/regions/${code}/resume`).then(r => r.data),

  pauseRegion: (code: string): Promise<{ success: boolean }> =>
    api.post(`/monitor/regions/${code}/pause`).then(r => r.data),

  getDatabase: (params?: {
    region?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ items: any[]; total: number }> =>
    api.get('/monitor/database', { params }).then(r => r.data),
};

export const recommendationApi = {
  get: (laserParams: LaserParams, region?: string): Promise<Recommendation> =>
    api.get('/recommendations', { params: { ...laserParams, region } }).then(r => r.data),

  getOptimalAlgorithm: (snrLevel: 'low' | 'medium' | 'high', dataQuality: 'poor' | 'fair' | 'good'):
    Promise<{ algorithm: InversionAlgorithm; reason: string }> =>
    api.post('/recommendations/optimal-algorithm', { snrLevel, dataQuality }).then(r => r.data),
};
