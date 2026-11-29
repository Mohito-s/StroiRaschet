import {
  CABLE_CURRENT_RATINGS_PUE,
  calculateCircuitCurrent,
  calculateVoltageDropPercent,
  type CablePermissibleCurrent
} from '../../data/engineeringNorms';

export interface CableCalcInput {
  powerWatts: number;
  voltage: 230 | 400;
  lengthMeters: number;
  cosPhi?: number;
  metal: 'copper' | 'aluminum';
  installation: 'closed' | 'open';
}

export interface CableCalcResult {
  currentAmps: number;
  recommendedSectionMm2: number;
  permissibleCurrentAmps: number;
  voltageDropPercent: number;
  voltageDropVolts: number;
  isDropAcceptable: boolean;
  recommendedBreakerAmps: number;
  cableLabelRecommendation: string;
  limitingFactor: 'current' | 'voltage_drop';
  recommendations: string[];
}

/**
 * Подбор сечения силового электрического кабеля по нагреву (ПУЭ-7 табл. 1.3.4, 1.3.5)
 * и допустимому падению напряжения (ГОСТ 31996-2012, СП 256.1325800.2016).
 */
export function calculateCableSection(input: CableCalcInput): CableCalcResult {
  const cosPhi = input.cosPhi || 0.95;
  const currentAmps = calculateCircuitCurrent(input.powerWatts, input.voltage, cosPhi);
  const roundedCurrent = Math.round(currentAmps * 10) / 10;

  // Фильтруем линейку допустимых сечений
  const ratings = [...CABLE_CURRENT_RATINGS_PUE];

  let selectedRating: CablePermissibleCurrent | null = null;
  let selectedDrop = 0;
  let limitingFactor: 'current' | 'voltage_drop' = 'current';

  for (let i = 0; i < ratings.length; i++) {
    const candidate = ratings[i];

    // Допустимый ток для выбранного металла и типа прокладки
    let allowableA = 0;
    if (input.metal === 'copper') {
      allowableA = input.installation === 'closed' ? candidate.copperClosedAirA : candidate.copperOpenAirA;
    } else {
      allowableA = input.installation === 'closed' ? candidate.aluminumClosedAirA : candidate.aluminumOpenAirA;
    }

    if (allowableA <= 0) continue; // Например, алюминий сечением 1.5 мм² запрещен в РФ

    // Проверка 1: Токовая нагрузка по нагреву кабель должен выдерживать ток нагрузки (allowableA >= currentAmps)
    // и номинал защитного автомата должен соответствовать расчетному току (с учетом округления и неотключающего тока расцепителя 1.13*Iном)
    if (allowableA >= currentAmps && candidate.recommendedBreakerA >= roundedCurrent - 0.1) {
      // Проверка 2: Падение напряжения
      const drop = calculateVoltageDropPercent(currentAmps, input.lengthMeters, candidate.sectionMm2, input.metal, input.voltage);

      if (drop <= 5.0) {
        selectedRating = candidate;
        selectedDrop = drop;
        break;
      } else {
        // Лимитирует падение напряжения: нужно сечение большего калибра
        limitingFactor = 'voltage_drop';
      }
    }
  }

  // Если длина слишком велика или нагрузка превысила 16 мм², берем максимальный доступный или экстраполируем
  if (!selectedRating) {
    selectedRating = ratings[ratings.length - 1];
    selectedDrop = calculateVoltageDropPercent(currentAmps, input.lengthMeters, selectedRating.sectionMm2, input.metal, input.voltage);
  }

  let allowableCurrent = 0;
  if (input.metal === 'copper') {
    allowableCurrent = input.installation === 'closed' ? selectedRating.copperClosedAirA : selectedRating.copperOpenAirA;
  } else {
    allowableCurrent = input.installation === 'closed' ? selectedRating.aluminumClosedAirA : selectedRating.aluminumOpenAirA;
  }

  const voltageDropVolts = Math.round(((selectedDrop / 100) * input.voltage) * 10) / 10;
  const isDropAcceptable = selectedDrop <= 5.0;

  // Формирование маркировки кабеля (ГОСТ 31996-2012)
  const coreCount = input.voltage === 400 ? 5 : 3; // 3P+N+PE или 1P+N+PE
  const metalPrefix = input.metal === 'copper' ? 'ВВГнг(А)-LS' : 'АВВГнг(А)-LS';
  const cableLabelRecommendation = `${metalPrefix} ${coreCount}×${selectedRating.sectionMm2}`;

  const recommendations: string[] = [];
  recommendations.push(`Расчетный ток нагрузки составляет ${roundedCurrent} А при коэффициенте мощности cos φ = ${cosPhi}.`);
  if (limitingFactor === 'voltage_drop') {
    recommendations.push(`Сечение ${selectedRating.sectionMm2} мм² выбрано с запасом из-за значительной длины трассы (${input.lengthMeters} м), чтобы ограничить падение напряжения до ${Math.round(selectedDrop * 10) / 10}% (норма СП ≤ 5.0%).`);
  } else {
    recommendations.push(`Сечение ${selectedRating.sectionMm2} мм² обеспечивает длительно допустимый ток до ${allowableCurrent} А с достаточным тепловым запасом.`);
  }

  recommendations.push(`Рекомендуемый номинал вводного автоматического выключателя: ${selectedRating.recommendedBreakerA} А (кривая B или C) для защиты кабельной линии.`);

  return {
    currentAmps: roundedCurrent,
    recommendedSectionMm2: selectedRating.sectionMm2,
    permissibleCurrentAmps: allowableCurrent,
    voltageDropPercent: Math.round(selectedDrop * 10) / 10,
    voltageDropVolts,
    isDropAcceptable,
    recommendedBreakerAmps: selectedRating.recommendedBreakerA,
    cableLabelRecommendation,
    limitingFactor,
    recommendations
  };
}
