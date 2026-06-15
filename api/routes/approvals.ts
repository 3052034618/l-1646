import { Router } from 'express';
import { listApprovals, getApproval, processApproval } from '../services/approval-service.js';
import { ApprovalStatus } from '../../shared/types.js';

const router = Router();

router.get('/pending', (req, res) => {
  const { approverId } = req.query;
  const approvals = listApprovals({
    status: ApprovalStatus.PENDING,
    approverId: approverId as string | undefined,
  });
  res.json(approvals);
});

router.get('/mine', (req, res) => {
  const { approverId } = req.query;
  const approvals = listApprovals({
    approverId: approverId as string | undefined,
  });
  res.json(approvals);
});

router.get('/:id', (req, res) => {
  const approval = getApproval(req.params.id);
  if (!approval) {
    return res.status(404).json({ error: 'Approval not found' });
  }
  res.json(approval);
});

router.post('/:id', (req, res) => {
  const { status, comments, approverId } = req.body;
  const success = processApproval(
    req.params.id,
    approverId || 'u002',
    status as ApprovalStatus,
    comments
  );
  res.json({ success });
});

export default router;
