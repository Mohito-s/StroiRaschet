/**
 * shtukaturka.ts
 * Инженерное расчетное ядро для калькулятора штукатурки стен
 * Нормативная база: СП 71.13330.2017 («Изоляционные и отделочные покрытия», актуализированный СНиП 3.04.01-87),
 * ГОСТ 31377-2008 (Смеси сухие строительные штукатурные на гипсовом вяжущем),
 * ГОСТ 33083-2014 (Смеси сухие строительные на цементном вяжущем).
 */

export type PlasterType = 'gypsum' | 'cement' | 'cement_lime';

export interface ShtukaturkaCalcParams {
  areaM2: number; // Площадь стен, м²
  thicknessMm: number; // Средняя толщина слоя по маякам, мм (обычно 10–30 мм)
  plasterType: PlasterType; // Тип штукатурной смеси
  bagWeightKg?: 25 | 30; // Фасовка мешка, кг (для гипса 30 по умолч., для цемента 25)
  beaconStepM?: number; // Шаг маяков, м (1.2–1.5 м под правило)
  wallHeightM?: number; // Высота стен, м (для расчета длины маяков)
  marginPercent?: number; // Запас, % (по умолч. 5%)
}

export interface ShtukaturkaCalcResult {
  plasterType: PlasterType;
  areaM2: number;
  thicknessMm: number;
  // Сухая смесь
  dryMixTotalKg: number; // Суммарный вес сухой смеси с учетом запаса, кг
  bagsCount: number; // Количество мешков
  bagWeightKg: number;
  waterLiters: number; // Объем воды для затворения, л
  // Маяки и подготовка
  beaconsCount: number; // Штук маячковых профилей (L = 3.0 м)
  beaconStepM: number;
  primerLiters: number; // Грунтовка глубокого проникновения (1-2 слоя), л
  primerCanisters10L: number; // Канистр по 10 л
  meshAreaM2: number; // Штукатурная сетка (при толщине > 20 мм или по стыкам), м²
  meshRolls50m2: number; // Рулонов по 50 м²
  // Нормативные предупреждения
  needsMeshWarning: boolean; // Рекомендуется армирующая сетка (> 20 мм)
  multiLayerWarning: boolean; // Превышение максимального слоя за 1 проход (СП 71.13330)
  maxSingleLayerMm: number;
  marginPercent: number;
}

export function calculateShtukaturka(params: ShtukaturkaCalcParams): ShtukaturkaCalcResult {
  const area = Math.max(0, params.areaM2);
  const thickness = Math.max(1, params.thicknessMm);
  const marginPercent = params.marginPercent !== undefined ? params.marginPercent : 5;
  const marginFactor = 1 + marginPercent / 100;
  const beaconStep = params.beaconStepM && params.beaconStepM > 0 ? params.beaconStepM : 1.3;
  const wallHeight = params.wallHeightM && params.wallHeightM > 0 ? params.wallHeightM : 2.7;

  // Нормативный расход сухой смеси на 1 м² при толщине слоя 10 мм:
  // - Гипсовая (Knauf Rotband / Волма Слой): ~8.5 кг/м² на 10 мм
  // - Цементная (Knauf Unterputz / Ceresit CT 24): ~16.5 кг/м² на 10 мм
  // - Цементно-известковая: ~14.0 кг/м² на 10 мм
  let ratePerM2Per10mm = 8.5;
  let defaultBagWeight: 25 | 30 = 30;
  let waterLitersPerKg = 0.6; // Гипс ~0.6-0.65 л на 1 кг
  let maxSingleLayerMm = 50; // Гипс до 50 мм локально, обычно до 30 мм

  if (params.plasterType === 'cement') {
    ratePerM2Per10mm = 16.5;
    defaultBagWeight = 25;
    waterLitersPerKg = 0.2; // Цемент ~0.18-0.22 л на 1 кг
    maxSingleLayerMm = 20; // Цемент за 1 слой не более 20 мм (СП 71.13330 п. 7.2.13)
  } else if (params.plasterType === 'cement_lime') {
    ratePerM2Per10mm = 14.0;
    defaultBagWeight = 25;
    waterLitersPerKg = 0.25;
    maxSingleLayerMm = 25;
  }

  const bagWeight = params.bagWeightKg || defaultBagWeight;

  // Базовый вес: S * (thickness / 10) * ratePerM2Per10mm
  const baseWeightKg = area * (thickness / 10) * ratePerM2Per10mm;
  const dryMixTotalKg = Math.round(baseWeightKg * marginFactor);
  const bagsCount = Math.ceil(dryMixTotalKg / bagWeight);

  // Вода для затворения
  const waterLiters = Math.round(dryMixTotalKg * waterLitersPerKg);

  // Расчет маяков:
  // При высоте стены H, длина стен = Area / H.
  // Число вертикальных линий маяков = (Area / H) / beaconStep + запас 10%
  const wallLengthTotal = wallHeight > 0 ? area / wallHeight : Math.sqrt(area) * 4;
  const beaconLines = Math.ceil((wallLengthTotal / beaconStep) * 1.08);
  // Маяки обычно продаются хлыстами 3.0 м (или 2.7 м)
  const beaconsCount = Math.max(1, beaconLines);

  // Грунтовка глубокого проникновения (СП 71.13330.2017 п. 7.2.6):
  // Расход 0.15 - 0.20 л/м² в 1-2 слоя (для сильновпитывающих оснований газобетон/кирпич)
  const primerLiters = Math.round(area * 0.18 * 10) / 10;
  const primerCanisters10L = Math.ceil(primerLiters / 10);

  // Сетка штукатурная (стеклотканевая щелочестойкая ячейка 5х5 мм):
  // По СП 71.13330.2017 армирование обязательно при толщине слоя более 20 мм
  const needsMeshWarning = thickness > 20;
  const meshAreaM2 = Math.round(area * 1.1); // нахлест полотен 10 см
  const meshRolls50m2 = Math.ceil(meshAreaM2 / 50);

  // Предупреждение о послойном нанесении
  const multiLayerWarning = thickness > maxSingleLayerMm;

  return {
    plasterType: params.plasterType,
    areaM2: area,
    thicknessMm: thickness,
    dryMixTotalKg,
    bagsCount,
    bagWeightKg: bagWeight,
    waterLiters,
    beaconsCount,
    beaconStepM: beaconStep,
    primerLiters,
    primerCanisters10L,
    meshAreaM2,
    meshRolls50m2,
    needsMeshWarning,
    multiLayerWarning,
    maxSingleLayerMm,
    marginPercent
  };
}
