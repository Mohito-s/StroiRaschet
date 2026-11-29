import {
  THERMAL_MATERIALS,
  RUSSIAN_CITIES_CLIMATE,
  calculateRequiredThermalResistance,
  type ThermalMaterial
} from '../../data/engineeringNorms';

export type BaseWallMaterial =
  | 'gazobeton_d400'
  | 'gazobeton_d500'
  | 'ceramic_brick_solid'
  | 'ceramic_brick_hollow'
  | 'silicate_brick'
  | 'timber_pine'
  | 'reinforced_concrete';

export type InsulationMaterial =
  | 'mineral_wool'
  | 'expanded_polystyrene'
  | 'extruded_polystyrene'
  | 'pir_board';

export interface ThermalCalcInput {
  cityId?: string;
  customGsop?: number;
  baseMaterial: BaseWallMaterial;
  baseThicknessMm: number;
  insulationMaterial: InsulationMaterial;
  wallAreaM2?: number;
}

export interface ThermalCalcResult {
  gsop: number;
  requiredR: number; // Нормативное R_req по СП 50.13330, (м²·°C)/Вт
  baseR: number; // Приведенное сопротивление базовой стены без утепления, (м²·°C)/Вт
  isBaseSufficient: boolean;
  exactInsulationThicknessMm: number;
  recommendedThicknessMm: number;
  finalR: number; // Итоговое сопротивление с рекомендуемым утеплителем
  annualHeatLossBeforeKWhM2: number;
  annualHeatLossAfterKWhM2: number;
  energySavingPercent: number;
  totalAnnualSavingsKWh?: number;
  condensationRisk: 'low' | 'medium' | 'high';
  recommendations: string[];
}

/**
 * Теплотехнический расчет наружных ограждающих конструкций
 * по СП 50.13330.2012 («Тепловая защита зданий») и СП 131.13330.2020.
 */
export function calculateThermalInsulation(input: ThermalCalcInput): ThermalCalcResult {
  let gsop = 4551; // Москва по умолчанию
  if (typeof input.customGsop === 'number' && !isNaN(input.customGsop) && input.customGsop > 0) {
    gsop = input.customGsop;
  } else if (input.cityId && RUSSIAN_CITIES_CLIMATE[input.cityId]) {
    gsop = RUSSIAN_CITIES_CLIMATE[input.cityId].GSOP;
  }

  const requiredR = calculateRequiredThermalResistance(gsop);

  const baseMat: ThermalMaterial = THERMAL_MATERIALS[input.baseMaterial] || THERMAL_MATERIALS.ceramic_brick_solid;
  const insMat: ThermalMaterial = THERMAL_MATERIALS[input.insulationMaterial] || THERMAL_MATERIALS.mineral_wool;

  // Сопротивления теплоотдаче поверхностей (СП 50.13330 Табл. 4 и 6)
  const R_si = 0.115; // 1 / 8.7 (внутренняя поверхность)
  const R_se = 0.043; // 1 / 23 (наружная поверхность)
  const boundaryR = R_si + R_se; // 0.158

  // Термическое сопротивление однородного слоя стены: R = d / lambda
  const dBaseMeters = input.baseThicknessMm / 1000;
  const baseThermalR = boundaryR + dBaseMeters / baseMat.lambdaB;

  // Коэффициент теплотехнической однородности r (СП 50.13330 п. 5.4, табл. Е.1)
  const rUniformity = 0.85;
  const baseReducedR = Math.round(baseThermalR * rUniformity * 100) / 100;

  const isBaseSufficient = baseReducedR >= requiredR;

  let exactThicknessMm = 0;
  let recommendedThicknessMm = 0;
  let finalR = baseReducedR;

  if (!isBaseSufficient) {
    // Требуемый дефицит термического сопротивления: delta_R = R_req / r - R_base
    const deltaR = Math.max(0, requiredR / rUniformity - baseThermalR);
    // Толщина утеплителя: d_ins = delta_R * lambda_ins
    const exactMeters = deltaR * insMat.lambdaB;
    exactThicknessMm = Math.round(exactMeters * 1000);

    // Округление вверх до стандартных плитных кратностей (50, 100, 150, 200, 250 мм)
    recommendedThicknessMm = Math.max(50, Math.ceil(exactThicknessMm / 50) * 50);

    const fullThermalR = boundaryR + dBaseMeters / baseMat.lambdaB + (recommendedThicknessMm / 1000) / insMat.lambdaB;
    finalR = Math.round(fullThermalR * rUniformity * 100) / 100;
  }

  // Расчет годовых теплопотерь через 1 м² стены: Q = (GSOP * 24) / (R * 1000) [кВт·ч/м²]
  const heatLossBefore = Math.round(((gsop * 24) / (baseReducedR * 1000)) * 10) / 10;
  const heatLossAfter = Math.round(((gsop * 24) / (finalR * 1000)) * 10) / 10;

  const savingRatio = heatLossBefore > 0 ? (heatLossBefore - heatLossAfter) / heatLossBefore : 0;
  const energySavingPercent = Math.min(95, Math.max(0, Math.round(savingRatio * 100)));

  let totalAnnualSavingsKWh: number | undefined;
  if (input.wallAreaM2 && input.wallAreaM2 > 0) {
    totalAnnualSavingsKWh = Math.round((heatLossBefore - heatLossAfter) * input.wallAreaM2);
  }

  // Оценка риска влагонакопления (точки росы)
  let condensationRisk: ThermalCalcResult['condensationRisk'] = 'low';
  const recommendations: string[] = [];

  if (isBaseSufficient) {
    recommendations.push(`Стена из ${baseMat.name} толщиной ${input.baseThicknessMm} мм удовлетворяет базовым нормам СП 50.13330 (R = ${baseReducedR} ≥ ${requiredR} м²·°C/Вт) без обязательного дополнительного утепления.`);
  } else {
    recommendations.push(`Для соблюдения норм СП 50.13330 требуется утеплитель ${insMat.name} расчетной толщиной не менее ${exactThicknessMm} мм. Рекомендуется стандартная плита толщиной ${recommendedThicknessMm} мм.`);
    recommendations.push(`Утепление снизит теплопотери через фасад на ${energySavingPercent}%, экономя ${Math.round(heatLossBefore - heatLossAfter)} кВт·ч тепла с каждого м² стены за отопительный сезон.`);
  }

  // Предостережения по материалам (паропроницаемость)
  if (['expanded_polystyrene', 'extruded_polystyrene'].includes(input.insulationMaterial) &&
      ['gazobeton_d400', 'gazobeton_d500'].includes(input.baseMaterial)) {
    condensationRisk = 'high';
    recommendations.push('Внимание: Монтаж пенополистирола (XPS/EPS) на газобетон снаружи блокирует выход пара из жилья. Для газобетона СП рекомендует исключительно паропроницаемую минеральную вату либо расчет сопротивления паропроницанию по п. 8.1 СП 50.13330.');
  }

  return {
    gsop,
    requiredR,
    baseR: baseReducedR,
    isBaseSufficient,
    exactInsulationThicknessMm: exactThicknessMm,
    recommendedThicknessMm: recommendedThicknessMm,
    finalR,
    annualHeatLossBeforeKWhM2: heatLossBefore,
    annualHeatLossAfterKWhM2: heatLossAfter,
    energySavingPercent,
    totalAnnualSavingsKWh,
    condensationRisk,
    recommendations
  };
}
