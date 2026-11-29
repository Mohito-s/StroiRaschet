import {
  SOIL_FROST_COEFFICIENTS,
  BUILDING_THERMAL_KH,
  RUSSIAN_CITIES_CLIMATE,
  calculateFrostDepthMeters,
  type SoilFrostCoefficient
} from '../../data/engineeringNorms';

export type SoilType = 'clay_loam' | 'sandy_loam' | 'sand_medium_coarse' | 'coarse_gravel';
export type ThermalMode = 'unheated' | 'insulated_floor' | 'slab_ground' | 'basement';

export interface FrostDepthInput {
  cityId?: string;
  customMt?: number;
  soilType: SoilType;
  thermalMode: ThermalMode;
  hasInsulatedSkirt?: boolean;
}

export interface FrostDepthResult {
  normativeFrostDepthM: number;
  designFrostDepthM: number;
  recommendedFoundationDepthM: number;
  soilD0: number;
  soilName: string;
  thermalKh: number;
  thermalModeLabel: string;
  frostHeavingRisk: 'непучинистый' | 'слабопучинистый' | 'среднепучинистый' | 'сильнопучинистый';
  recommendations: string[];
}

/**
 * Расчет глубины сезонного промерзания грунта по СП 22.13330.2016 (п. 5.5) и СП 131.13330.2020.
 */
export function calculateFrostDepth(input: FrostDepthInput): FrostDepthResult {
  let Mt = 23.0; // По умолчанию Москва
  if (typeof input.customMt === 'number' && !isNaN(input.customMt) && input.customMt >= 0) {
    Mt = input.customMt;
  } else if (input.cityId && RUSSIAN_CITIES_CLIMATE[input.cityId]) {
    Mt = RUSSIAN_CITIES_CLIMATE[input.cityId].Mt;
  }

  const soilData: SoilFrostCoefficient = SOIL_FROST_COEFFICIENTS[input.soilType] || SOIL_FROST_COEFFICIENTS.clay_loam;
  const d0 = soilData.d0;

  const thermalData = BUILDING_THERMAL_KH[input.thermalMode] || BUILDING_THERMAL_KH.unheated;
  let kh = thermalData.kh;

  // Если используется утепленная отмостка XPS (ГОСТ Р 56707-2015), влияние промерзания у фундамента дополнительно снижается
  if (input.hasInsulatedSkirt) {
    kh = Math.max(0.3, kh * 0.7);
  }

  const { d_fn, d_f } = calculateFrostDepthMeters(d0, Mt, kh);

  // Определение степени пучинистости грунта по СП 22.13330 (Приложение Б)
  let frostHeavingRisk: FrostDepthResult['frostHeavingRisk'] = 'среднепучинистый';
  if (input.soilType === 'coarse_gravel') {
    frostHeavingRisk = 'непучинистый';
  } else if (input.soilType === 'sand_medium_coarse') {
    frostHeavingRisk = 'слабопучинистый';
  } else if (input.soilType === 'sandy_loam') {
    frostHeavingRisk = 'среднепучинистый';
  } else if (input.soilType === 'clay_loam') {
    frostHeavingRisk = 'сильнопучинистый';
  }

  // Рекомендуемая глубина заложения подошвы фундамента (СП 22.13330 п. 5.5.4)
  let recommendedFoundationDepthM = 0;
  if (frostHeavingRisk === 'непучинистый') {
    recommendedFoundationDepthM = 0.5; // Конструктивный минимум
  } else if (frostHeavingRisk === 'слабопучинистый') {
    recommendedFoundationDepthM = Math.max(0.6, Math.round((d_f * 0.8) * 100) / 100);
  } else {
    // Для средне- и сильнопучинистых грунтов глубина заложения подошвы заглубленного фундамента должна быть не менее расчетной глубины промерзания плюс 0.15–0.2 м
    recommendedFoundationDepthM = Math.round((d_f + 0.15) * 100) / 100;
  }

  const recommendations: string[] = [];
  if (frostHeavingRisk === 'сильнопучинистый' || frostHeavingRisk === 'среднепучинистый') {
    recommendations.push('Грунт подвержен морозному пучению. Рекомендуется песчано-гравийная подушка толщиной не менее 200–300 мм с послойной трамбовкой.');
    recommendations.push('Обязательно устройство кольцевого дренажа фундамента и утепленной отмостки из плит экструдированного пенополистирола (XPS) шириной не менее глубины промерзания.');
  } else {
    recommendations.push('Грунт обладает низкой пучинистостью. Возможно применение мелкозаглубленных фундаментов (МЗЛФ или УШП) при условии отвода поверхностных вод.');
  }

  if (input.hasInsulatedSkirt) {
    recommendations.push('Утепленная отмостка снижает расчетную глубину промерзания у цоколя на 30–50%, предохраняя подошву от касательных сил пучения.');
  }

  return {
    normativeFrostDepthM: d_fn,
    designFrostDepthM: d_f,
    recommendedFoundationDepthM,
    soilD0: d0,
    soilName: soilData.name,
    thermalKh: Math.round(kh * 100) / 100,
    thermalModeLabel: thermalData.label,
    frostHeavingRisk,
    recommendations
  };
}
