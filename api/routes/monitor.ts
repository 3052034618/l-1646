import { Router } from 'express';
import { getSystemStats, listRegions, resumeRegion, pauseRegion, listApprovedResults } from '../services/monitor-service.js';

const router = Router();

router.get('/stats', (req, res) => {
  const { period = '7' } = req.query;
  const stats = getSystemStats(parseInt(period as string));
  res.json(stats);
});

router.get('/regions', (req, res) => {
  const regions = listRegions();
  res.json(regions);
});

router.post('/regions/:code/resume', (req, res) => {
  const success = resumeRegion(req.params.code);
  res.json({ success });
});

router.post('/regions/:code/pause', (req, res) => {
  const success = pauseRegion(req.params.code);
  res.json({ success });
});

router.get('/database', (req, res) => {
  const { region, wavelength, dateFrom, dateTo, page = '1', pageSize = '20' } = req.query;

  const result = listApprovedResults({
    region: region as string | undefined,
    wavelength: wavelength ? parseFloat(wavelength as string) : undefined,
    dateFrom: dateFrom as string | undefined,
    dateTo: dateTo as string | undefined,
    page: parseInt(page as string),
    pageSize: parseInt(pageSize as string),
  });

  res.json(result);
});

export default router;
