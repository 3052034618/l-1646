import { Router } from 'express';
import {
  createTask,
  getTask,
  listTasks,
  getEchoSignal,
  getInversionResult,
  listAlerts,
  resolveAlert,
  retryTask,
  adjustAlgorithm,
} from '../services/task-service.js';
import { listApprovals, getTaskApprovals, submitForApproval } from '../services/approval-service.js';
import { InversionAlgorithm, TaskStatus } from '../../shared/types.js';

const router = Router();

router.get('/', (req, res) => {
  const { status, region, createdBy, page = '1', pageSize = '20' } = req.query;

  const result = listTasks({
    status: status as TaskStatus | undefined,
    region: region as string | undefined,
    createdBy: createdBy as string | undefined,
    page: parseInt(page as string),
    pageSize: parseInt(pageSize as string),
  });

  res.json(result);
});

router.post('/', (req, res) => {
  try {
    const { name, regionCode, description, laserParams, algorithm, createdBy } = req.body;

    const task = createTask({
      name,
      regionCode,
      description,
      laserParams,
      algorithm: algorithm || InversionAlgorithm.FERNALD,
      createdBy: createdBy || 'u001',
    });

    res.json({ taskId: task.id, task });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create task' });
  }
});

router.get('/:id', (req, res) => {
  const task = getTask(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json(task);
});

router.get('/:id/signal', (req, res) => {
  const signal = getEchoSignal(req.params.id);
  if (!signal) {
    return res.status(404).json({ error: 'Signal data not found' });
  }
  res.json(signal);
});

router.get('/:id/inversion', (req, res) => {
  const result = getInversionResult(req.params.id);
  if (!result) {
    return res.status(404).json({ error: 'Inversion result not found' });
  }
  res.json(result);
});

router.get('/:id/alerts', (req, res) => {
  const alerts = listAlerts(req.params.id);
  res.json(alerts);
});

router.post('/:id/alerts/:alertId/resolve', (req, res) => {
  const { userId } = req.body;
  const success = resolveAlert(req.params.alertId, userId || 'u001');
  res.json({ success });
});

router.post('/:id/algorithm', (req, res) => {
  const { algorithm, reason, userId } = req.body;
  const success = adjustAlgorithm(
    req.params.id,
    algorithm as InversionAlgorithm,
    reason || 'Manual adjustment',
    userId || 'u001'
  );
  res.json({ success });
});

router.post('/:id/retry', (req, res) => {
  const { algorithm } = req.body;
  const success = retryTask(req.params.id, algorithm as InversionAlgorithm | undefined);
  res.json({ success });
});

router.get('/:id/approvals', (req, res) => {
  const approvals = getTaskApprovals(req.params.id);
  res.json(approvals);
});

router.post('/:id/submit', (req, res) => {
  const success = submitForApproval(req.params.id);
  res.json({ success });
});

export default router;
