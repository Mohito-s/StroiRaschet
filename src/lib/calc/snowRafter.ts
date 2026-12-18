import { SNOW_REGIONS_SP20, getSnowSlopeFactorMu, type SnowRegionNorm } from '../../data/engineeringNorms';

export type SnowRegion = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII';
export type RoofingType = 'metallocherepica' | 'profnastil' | 'gibkaya_cherepica' | 'natural_tile';

export interface SnowRafterInput {
  region: SnowRegion;
  roofSlopeDeg: number;
  rafterLengthM: number;
  rafterStepM: number;
  rafterWidthMm: number;
  rafterHeightMm: number;
  roofingType: RoofingType;
  hasInsulation: boolean;
}

export interface SnowRafterResult {
  groundSnowLoadKgM2: number;
  slopeFactorMu: number;
  roofDeadWeightKgM2: number;
  totalDesignLoadKgM2: number;
  rafterLinearLoadKgM: number;
  bendingMomentKgM: number;
  sectionModulusCm3: number;
  actualStressKgCm2: number;
  maxAllowableStressKgCm2: number;
  strengthUtilizationPercent: number;
  isSafe: boolean;
  maxAllowableStepM: number;
}

const ROOFING_WEIGHTS_KGM2: Record<RoofingType, number> = {
  metallocherepica: 15,
  profnastil: 15,
  gibkaya_cherepica: 25,
  natural_tile: 50
};

/**
 * Расчет снеговой нагрузки на покрытие и несущей способности стропил
 * по СП 20.13330.2016 («Нагрузки и воздействия») и СП 64.13330.2017 («Деревянные конструкции»).
 */
export function calculateSnowRafter(input: SnowRafterInput): SnowRafterResult {
  const regionData: SnowRegionNorm = SNOW_REGIONS_SP20[input.region] || SNOW_REGIONS_SP20.III;
  const groundSnowKgM2 = regionData.designSgKgM2; // Расчетное с gamma_f = 1.4
  const mu = getSnowSlopeFactorMu(input.roofSlopeDeg);

  let deadWeight = ROOFING_WEIGHTS_KGM2[input.roofingType] || 15;
  if (input.hasInsulation) {
    deadWeight += 15; // Минвата + пароизоляция + внутренняя обшивка
  }

  // Расчетная нагрузка на 1 м² проекции кровли
  const snowOnRoof = groundSnowKgM2 * mu;
  const totalVerticalLoad = snowOnRoof + deadWeight;

  // Нагрузка нормальная к скату (перпендикулярная стропильной балке)
  const rad = (input.roofSlopeDeg * Math.PI) / 180;
  const cosAlpha = Math.cos(rad);
  const totalDesignLoadNormalKgM2 = totalVerticalLoad * cosAlpha;

  // Погонная нагрузка на 1 стропило: q = q_norm * step
  const linearLoadKgM = totalDesignLoadNormalKgM2 * input.rafterStepM;

  // Изгибающий момент: M = q * L^2 / 8
  const bendingMomentKgM = (linearLoadKgM * Math.pow(input.rafterLengthM, 2)) / 8;

  // Момент сопротивления прямоугольного сечения W = b * h^2 / 6 (перевод мм в см)
  const bCm = Math.max(0.1, input.rafterWidthMm / 10);
  const hCm = Math.max(0.1, input.rafterHeightMm / 10);
  const sectionModulusCm3 = (bCm * Math.pow(hCm, 2)) / 6;

  // Расчетное напряжение: sigma = M * 100 / W (кгс/см²)
  const actualStressKgCm2 = sectionModulusCm3 > 0 ? (bendingMomentKgM * 100) / sectionModulusCm3 : 0;

  // Расчетное сопротивление сосны/ели 2 сорта изгибу по СП 64.13330.2017: 130 кгс/см²
  const maxAllowableStressKgCm2 = 130;

  const strengthUtilizationPercent = Math.round((actualStressKgCm2 / maxAllowableStressKgCm2) * 100);
  const isSafe = actualStressKgCm2 <= maxAllowableStressKgCm2;

  // Максимально допустимый шаг стропил по пределу прочности
  let maxAllowableStepM = 0;
  if (totalDesignLoadNormalKgM2 > 0 && input.rafterLengthM > 0) {
    maxAllowableStepM = (8 * maxAllowableStressKgCm2 * sectionModulusCm3) / (100 * totalDesignLoadNormalKgM2 * Math.pow(input.rafterLengthM, 2));
    maxAllowableStepM = Math.max(0.1, Math.min(2.0, Math.round(maxAllowableStepM * 100) / 100));
  }

  return {
    groundSnowLoadKgM2: groundSnowKgM2,
    slopeFactorMu: Math.round(mu * 100) / 100,
    roofDeadWeightKgM2: deadWeight,
    totalDesignLoadKgM2: Math.round(totalDesignLoadNormalKgM2 * 10) / 10,
    rafterLinearLoadKgM: Math.round(linearLoadKgM * 10) / 10,
    bendingMomentKgM: Math.round(bendingMomentKgM * 10) / 10,
    sectionModulusCm3: Math.round(sectionModulusCm3 * 10) / 10,
    actualStressKgCm2: Math.round(actualStressKgCm2 * 10) / 10,
    maxAllowableStressKgCm2,
    strengthUtilizationPercent,
    isSafe,
    maxAllowableStepM
  };
}
