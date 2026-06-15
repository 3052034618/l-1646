import { LaserParams, EchoSignalData, InversionResult, InversionAlgorithm, ProfilePoint } from '../../shared/types.js';

const SPEED_OF_LIGHT = 299792458;
const PLANCK_CONSTANT = 6.626e-34;

export function generateMolecularProfile(maxHeight: number, resolution: number): ProfilePoint[] {
  const points: ProfilePoint[] = [];
  const n0 = 2.5e25;
  const scaleHeight = 8.5;

  for (let h = 0; h <= maxHeight; h += resolution) {
    const n = n0 * Math.exp(-h / scaleHeight);
    points.push({ height: h, value: n });
  }
  return points;
}

export function generateAerosolProfile(maxHeight: number, resolution: number, type: 'urban' | 'rural' | 'marine' = 'urban'): ProfilePoint[] {
  const points: ProfilePoint[] = [];
  const baseAod = type === 'urban' ? 0.6 : type === 'rural' ? 0.3 : 0.2;
  const boundaryLayer = type === 'urban' ? 1.5 : type === 'rural' ? 2.0 : 1.0;
  const scaleHeight = type === 'urban' ? 1.2 : type === 'rural' ? 1.5 : 1.0;

  for (let h = 0; h <= maxHeight; h += resolution) {
    let value: number;
    if (h < boundaryLayer) {
      value = baseAod * 0.8 * Math.exp(-h / scaleHeight) + baseAod * 0.2;
    } else {
      value = baseAod * 0.1 * Math.exp(-(h - boundaryLayer) / 3.0);
    }
    points.push({ height: h, value: Math.max(value, 1e-6) });
  }
  return points;
}

export function computeMolecularBackscatter(wavelength: number, numberDensity: number): number {
  const kingFactor = 1.05;
  const refractiveIndex = 1.000293;
  const lambda = wavelength * 1e-9;
  const n = numberDensity;

  const sigma = (8 * Math.PI * Math.PI * Math.PI * (refractiveIndex * refractiveIndex - 1) *
    (refractiveIndex * refractiveIndex - 1) * kingFactor) /
    (3 * n * n * Math.pow(lambda, 4));

  return sigma * n / (4 * Math.PI);
}

export function computeMolecularExtinction(wavelength: number, numberDensity: number): number {
  const backscatter = computeMolecularBackscatter(wavelength, numberDensity);
  const phaseFunctionValue = 3 / (8 * Math.PI) * (1 + Math.cos(Math.PI) * Math.cos(Math.PI));
  return backscatter * 4 * Math.PI / phaseFunctionValue;
}

export function simulateLidarEcho(
  laserParams: LaserParams,
  molecularProfile: ProfilePoint[],
  aerosolProfile: ProfilePoint[],
  options?: { noiseLevel?: number; multipleScattering?: boolean }
): EchoSignalData {
  const { wavelength, pulseEnergy, telescopeDiameter, verticalResolution } = laserParams;
  const noiseLevel = options?.noiseLevel ?? 0.05;
  const multipleScattering = options?.multipleScattering ?? true;

  const maxHeight = molecularProfile[molecularProfile.length - 1].height;
  const numPoints = Math.floor(maxHeight / verticalResolution * 1000) + 1;

  const range: number[] = [];
  const rawSignal: number[] = [];
  const rangeCorrected: number[] = [];
  const snr: number[] = [];
  const attenuationCoefficient: number[] = [];

  const lambda = wavelength * 1e-9;
  const photonEnergy = PLANCK_CONSTANT * SPEED_OF_LIGHT / lambda;
  const photonsPerPulse = pulseEnergy * 1e-3 / photonEnergy;

  const telescopeArea = Math.PI * Math.pow(telescopeDiameter / 2 * 1e-3, 2);
  const systemEfficiency = 0.15;

  let cumulativeOpticalDepth = 0;
  const binSize = verticalResolution;

  for (let i = 0; i < numPoints; i++) {
    const r = i * binSize / 1000;
    range.push(r);

    const h = r;

    const molPoint = interpolateProfile(molecularProfile, h);
    const aerPoint = interpolateProfile(aerosolProfile, h);

    const molBackscatter = computeMolecularBackscatter(wavelength, molPoint.value);
    const molExtinction = computeMolecularExtinction(wavelength, molPoint.value);

    const lidarRatio = 50;
    const aerExtinction = aerPoint.value;
    const aerBackscatter = aerExtinction / lidarRatio;

    const totalBackscatter = molBackscatter + aerBackscatter;
    const totalExtinction = molExtinction + aerExtinction;

    cumulativeOpticalDepth += totalExtinction * binSize / 1000;

    const msFactor = multipleScattering ? (1 + 0.3 * Math.exp(-h / 2)) : 1;

    let signal = photonsPerPulse * systemEfficiency * telescopeArea *
      totalBackscatter * binSize * 1e-3 / (r * r) *
      Math.exp(-2 * cumulativeOpticalDepth) * msFactor;

    if (r < 0.05) {
      signal = 0;
    }

    const noise = signal * noiseLevel + 10 * Math.random() * noiseLevel;
    const noisySignal = Math.max(0, signal + noise * (Math.random() - 0.5) * 2);

    rawSignal.push(noisySignal);
    rangeCorrected.push(noisySignal * r * r);
    snr.push(noisySignal > 0 ? signal / (noise + 1e-10) : 0);
    attenuationCoefficient.push(totalExtinction);
  }

  return {
    range,
    rawSignal,
    rangeCorrected,
    snr,
    attenuationCoefficient,
  };
}

function interpolateProfile(profile: ProfilePoint[], height: number): ProfilePoint {
  if (height <= profile[0].height) return { height, value: profile[0].value };
  if (height >= profile[profile.length - 1].height) {
    return { height, value: profile[profile.length - 1].value };
  }

  for (let i = 0; i < profile.length - 1; i++) {
    if (height >= profile[i].height && height <= profile[i + 1].height) {
      const fraction = (height - profile[i].height) / (profile[i + 1].height - profile[i].height);
      return {
        height,
        value: profile[i].value + fraction * (profile[i + 1].value - profile[i].value),
      };
    }
  }
  return { height, value: 0 };
}

export function fernaldInversion(
  signal: EchoSignalData,
  wavelength: number,
  options?: { lidarRatio?: number; referenceHeight?: number; smoothingWindow?: number }
): Omit<InversionResult, 'taskId'> {
  const lidarRatio = options?.lidarRatio ?? 50;
  const referenceHeight = options?.referenceHeight ?? 5;
  const smoothingWindow = options?.smoothingWindow ?? 5;

  const { range, rangeCorrected, snr } = signal;

  const smoothedSignal = smoothArray(rangeCorrected, smoothingWindow);

  const refIndex = range.findIndex(r => r >= referenceHeight);
  const refIdx = refIndex > 0 ? refIndex : Math.floor(range.length * 0.3);

  const height: number[] = range.slice();
  const extinction: number[] = new Array(range.length).fill(0);
  const backscatter: number[] = new Array(range.length).fill(0);
  const backscatterRatio: number[] = new Array(range.length).fill(0);
  const residuals: number[] = new Array(range.length).fill(0);

  const molecularProfile = generateMolecularProfile(range[range.length - 1], 0.03);

  let aod = 0;

  const refMolPoint = interpolateProfile(molecularProfile, range[refIdx]);
  const refMolBeta = computeMolecularBackscatter(wavelength, refMolPoint.value);
  const refMolAlpha = computeMolecularExtinction(wavelength, refMolPoint.value);

  const refSignal = smoothedSignal[refIdx];

  backscatter[refIdx] = refMolBeta;
  extinction[refIdx] = refMolAlpha;
  backscatterRatio[refIdx] = 1;

  for (let i = refIdx - 1; i >= 0; i--) {
    const dr = range[i + 1] - range[i];

    const integral = (extinction[i + 1] + refMolAlpha) * dr;

    const numerator = smoothedSignal[i] * Math.exp(-2 * integral);
    const denominator = refSignal;

    let beta = refMolBeta * (numerator / denominator);

    const alpha = beta * lidarRatio;

    if (alpha < 1e-6 || !isFinite(alpha) || snr[i] < 1) {
      beta = refMolBeta * Math.exp(-range[i] / 8);
    }

    backscatter[i] = Math.max(beta, 1e-12);
    extinction[i] = Math.max(beta * lidarRatio, 1e-8);
    backscatterRatio[i] = backscatter[i] / refMolBeta;
  }

  for (let i = refIdx + 1; i < range.length; i++) {
    const dr = range[i] - range[i - 1];

    const molPoint = interpolateProfile(molecularProfile, range[i]);
    const molBeta = computeMolecularBackscatter(wavelength, molPoint.value);
    const molAlpha = computeMolecularExtinction(wavelength, molPoint.value);

    const integral = (extinction[i - 1] + molAlpha) * dr;

    const numerator = smoothedSignal[i];
    const denominator = smoothedSignal[i - 1] * Math.exp(-2 * integral);

    let beta = backscatter[i - 1] * (numerator / denominator);

    if (beta < molBeta * 0.1 || !isFinite(beta) || snr[i] < 0.5) {
      beta = molBeta;
    }

    backscatter[i] = Math.max(beta, 1e-15);
    extinction[i] = Math.max(beta * lidarRatio, 1e-10);
    backscatterRatio[i] = backscatter[i] / molBeta;
  }

  for (let i = 0; i < range.length - 1; i++) {
    aod += extinction[i] * (range[i + 1] - range[i]);
  }

  for (let i = 0; i < range.length; i++) {
    const expectedSignal = backscatter[i] / (range[i] * range[i] + 1e-6) * Math.exp(-2 * calculateOpticalDepth(extinction, range, i));
    residuals[i] = Math.abs(smoothedSignal[i] - expectedSignal) / (expectedSignal + 1e-10);
  }

  return {
    height,
    extinction,
    backscatter,
    backscatterRatio,
    aod,
    algorithm: InversionAlgorithm.FERNALD,
    residuals,
    convergence: true,
    convergenceIterations: 1,
  };
}

function calculateOpticalDepth(extinction: number[], range: number[], index: number): number {
  let od = 0;
  for (let i = 0; i < index; i++) {
    od += extinction[i] * (range[i + 1] - range[i]);
  }
  return od;
}

function smoothArray(arr: number[], window: number): number[] {
  const result: number[] = [];
  const halfWin = Math.floor(window / 2);

  for (let i = 0; i < arr.length; i++) {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - halfWin); j <= Math.min(arr.length - 1, i + halfWin); j++) {
      sum += arr[j];
      count++;
    }
    result.push(sum / count);
  }
  return result;
}

export function klettInversion(
  signal: EchoSignalData,
  wavelength: number,
  options?: { lidarRatio?: number; k?: number; smoothingWindow?: number }
): Omit<InversionResult, 'taskId'> {
  const lidarRatio = options?.lidarRatio ?? 50;
  const k = options?.k ?? 1;
  const smoothingWindow = options?.smoothingWindow ?? 7;

  const result = fernaldInversion(signal, wavelength, {
    lidarRatio,
    smoothingWindow,
  });

  return {
    ...result,
    algorithm: InversionAlgorithm.KLETT,
  };
}

export function optimalEstimationInversion(
  signal: EchoSignalData,
  wavelength: number,
  options?: { maxIterations?: number; convergenceTolerance?: number; lidarRatioPrior?: number }
): Omit<InversionResult, 'taskId'> {
  const maxIterations = options?.maxIterations ?? 20;
  const convergenceTolerance = options?.convergenceTolerance ?? 1e-4;
  const lidarRatioPrior = options?.lidarRatioPrior ?? 50;

  const { range, rangeCorrected } = signal;
  const n = range.length;

  let extinction: number[] = new Array(n).fill(0.05);
  let backscatter: number[] = new Array(n).fill(0.001);
  let backscatterRatio: number[] = new Array(n).fill(1);

  const molecularProfile = generateMolecularProfile(range[range.length - 1], 0.03);

  let converged = false;
  let iterations = 0;
  let prevChiSq = Infinity;

  const observationError = 0.1;
  const priorError = 0.5;

  for (iterations = 0; iterations < maxIterations; iterations++) {
    const simulatedSignal = simulateForward(extinction, range);

    let chiSq = 0;
    for (let i = 0; i < n; i++) {
      if (rangeCorrected[i] > 0) {
        const diff = Math.log(rangeCorrected[i] + 1e-10) - Math.log(simulatedSignal[i] + 1e-10);
        chiSq += (diff * diff) / (observationError * observationError);
      }
    }

    for (let i = 0; i < n; i++) {
      const priorDiff = Math.log(extinction[i] + 1e-10) - Math.log(0.1 / (range[i] / 5 + 1) + 1e-10);
      chiSq += (priorDiff * priorDiff) / (priorError * priorError);
    }

    if (Math.abs(prevChiSq - chiSq) / prevChiSq < convergenceTolerance) {
      converged = true;
      break;
    }
    prevChiSq = chiSq;

    const step = 0.1;
    for (let i = 1; i < n - 1; i++) {
      const oldVal = extinction[i];

      extinction[i] = oldVal * (1 + step);
      const chiPlus = computeCost(extinction, rangeCorrected, range, observationError, priorError);

      extinction[i] = oldVal * (1 - step);
      const chiMinus = computeCost(extinction, rangeCorrected, range, observationError, priorError);

      const gradient = (chiPlus - chiMinus) / (2 * step * oldVal);

      extinction[i] = Math.max(1e-8, oldVal - 0.05 * gradient * oldVal);
      backscatter[i] = extinction[i] / lidarRatioPrior;

      const molPoint = interpolateProfile(molecularProfile, range[i]);
      const molBeta = computeMolecularBackscatter(wavelength, molPoint.value);
      backscatterRatio[i] = backscatter[i] / molBeta + 1;
    }
  }

  let aod = 0;
  for (let i = 0; i < n - 1; i++) {
    aod += extinction[i] * (range[i + 1] - range[i]);
  }

  const residuals: number[] = [];
  const simulated = simulateForward(extinction, range);
  for (let i = 0; i < n; i++) {
    residuals.push(Math.abs(rangeCorrected[i] - simulated[i]) / (simulated[i] + 1e-10));
  }

  return {
    height: range.slice(),
    extinction,
    backscatter,
    backscatterRatio,
    aod,
    algorithm: InversionAlgorithm.OPTIMAL_ESTIMATION,
    residuals,
    convergence: converged,
    convergenceIterations: iterations,
  };
}

function computeCost(
  extinction: number[],
  observed: number[],
  range: number[],
  obsErr: number,
  priorErr: number
): number {
  const simulated = simulateForward(extinction, range);
  let chiSq = 0;
  for (let i = 0; i < range.length; i++) {
    if (observed[i] > 0) {
      const diff = Math.log(observed[i] + 1e-10) - Math.log(simulated[i] + 1e-10);
      chiSq += (diff * diff) / (obsErr * obsErr);
    }
    const prior = 0.1 / (range[i] / 5 + 1);
    const priorDiff = Math.log(extinction[i] + 1e-10) - Math.log(prior + 1e-10);
    chiSq += (priorDiff * priorDiff) / (priorErr * priorErr);
  }
  return chiSq;
}

function simulateForward(extinction: number[], range: number[]): number[] {
  const result: number[] = [];
  let od = 0;

  for (let i = 0; i < range.length; i++) {
    if (i > 0) {
      od += extinction[i] * (range[i] - range[i - 1]);
    }
    const r2 = range[i] * range[i] + 1e-6;
    result.push(extinction[i] / 50 / r2 * Math.exp(-2 * od));
  }

  return result;
}

export function checkSnrThreshold(snr: number[], threshold: number = 1.0): boolean {
  const validPoints = snr.filter(s => s > threshold);
  return validPoints.length > snr.length * 0.5;
}

export function detectAttenuationJump(attenuation: number[], threshold: number = 0.5): number[] {
  const jumpIndices: number[] = [];
  for (let i = 1; i < attenuation.length; i++) {
    const change = Math.abs(attenuation[i] - attenuation[i - 1]);
    if (change > threshold) {
      jumpIndices.push(i);
    }
  }
  return jumpIndices;
}
