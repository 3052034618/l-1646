import { Router } from 'express';
import { getRecommendations, getOptimalAlgorithm } from '../services/recommendation-service.js';
import { LaserParams } from '../../shared/types.js';

const router = Router();

router.get('/', (req, res) => {
  const { wavelength = '532', pulseEnergy = '100', telescopeDiameter = '200', verticalResolution = '30', region } = req.query;

  const laserParams: LaserParams = {
    wavelength: parseFloat(wavelength as string),
    pulseEnergy: parseFloat(pulseEnergy as string),
    telescopeDiameter: parseFloat(telescopeDiameter as string),
    verticalResolution: parseFloat(verticalResolution as string),
  };

  const recommendations = getRecommendations(laserParams, region as string | undefined);
  res.json(recommendations);
});

router.post('/optimal-algorithm', (req, res) => {
  const { snrLevel, dataQuality } = req.body;
  const result = getOptimalAlgorithm(snrLevel || 'medium', dataQuality || 'fair');
  res.json(result);
});

export default router;
