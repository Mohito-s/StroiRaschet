/**
 * shpaklevka.ts
 * Инженерное расчетное ядро для калькулятора шпаклёвки стен и потолков
 * Нормативная база:
 * - СП 71.13330.2017 («Изоляционные и отделочные покрытия», актуализированный СНиП 3.04.01-87),
 * - Классификатор качества подготовки поверхности Q1–Q4 (КНАУФ / Danogips / СП 71),
 * - ГОСТ 31387-2008 (Смеси сухие строительные шпаклевочные на гипсовом вяжущем),
 * - ГОСТ 33699-2015 (Смеси сухие шпаклевочные полимерные),
 * - ГОСТ 34741-2021 (Грунтовки акриловые водно-дисперсионные).
 */

import { PUTTY_QUALITY_STANDARDS, type PuttyQualityLevel } from '../../data/engineeringNorms';

export type PuttyMixtureType = 'gypsum_dry' | 'polymer_paste' | 'polymer_dry' | 'cement_dry';
export type PuttySurfaceType = 'gkl' | 'plaster' | 'concrete';

export interface ShpaklevkaCalcParams {
  areaM2: number; // Площадь шпаклевания, м²
  qualityLevel: PuttyQualityLevel; // Уровень качества Q1 - Q4
  mixtureType: PuttyMixtureType; // Тип состава
  surfaceType: PuttySurfaceType; // Тип основания (ГКЛ, штукатурка, бетон)
  thicknessMm?: number; // Средняя суммарная толщина слоя, мм (0.5 – 3.0 мм)
  packageWeightKg?: number; // Фасовка (мешок или ведро), кг
  marginPercent?: number; // Запас на подрезку/потери (по умолч. 5%)
}

export interface ShpaklevkaCalcResult {
  areaM2: number;
  qualityLevel: PuttyQualityLevel;
  mixtureType: PuttyMixtureType;
  surfaceType: PuttySurfaceType;
  thicknessMm: number;
  layersCount: number;
  marginPercent: number;
  // Смесь / паста
  totalWeightKg: number; // Общий вес смеси с учетом запаса, кг
  packagesCount: number; // Количество мешков или ведер
  packageWeightKg: number; // Вес одной упаковки, кг
  packageUnit: 'меш.' | 'вёд.'; // Единица упаковки
  waterLiters: number; // Вода для затворения (л), 0 для готовых паст
  // Подготовка и расходные материалы
  primerLiters: number; // Грунтовка глубокого проникновения, л
  primerCanisters: number; // Канистры грунтовки по 10 л
  primerCanisters5L: number; // Канистры грунтовки по 5 л (альтернатива)
  jointTapeMeters: number; // Армирующая лента для стыков ГКЛ (серпянка / бумажная лента), м.п.
  jointTapeRolls50m: number; // Рулонов ленты по 50 м
  sandingSheets: number; // Шлифовальные сетки / круги для шлифовки
  sandingGrit: string; // Рекомендуемая зернистость наждачной бумаги
  // Инженерные примечания и нормы СП 71.13330
  notes: string[];
}

export function calculateShpaklevka(params: ShpaklevkaCalcParams): ShpaklevkaCalcResult {
  const area = Math.max(0, params.areaM2);
  const quality = params.qualityLevel || 'Q3';
  const mixtureType = params.mixtureType || 'gypsum_dry';
  const surfaceType = params.surfaceType || 'plaster';
  const standard = PUTTY_QUALITY_STANDARDS[quality];

  const marginPercent = params.marginPercent !== undefined ? Math.max(0, params.marginPercent) : 5;
  const marginFactor = 1 + marginPercent / 100;

  // Толщина слоя: если не задана вручную, берем нормативную для выбранного уровня качества Q1–Q4
  let thicknessMm = params.thicknessMm && params.thicknessMm > 0 
    ? params.thicknessMm 
    : standard.recommendedThicknessMm;

  let layersCount = standard.defaultLayers;

  // Нормативные расходы на 1 м² при толщине слоя 1.0 мм:
  // - Сухая гипсовая: ~1.1 кг/м² на 1 мм (Knauf Fugen / HP Finish)
  // - Готовая полимерная паста: ~1.65 кг/м² на 1 мм (Danogips SuperFinish / Sheetrock)
  // - Сухая полимерная: ~1.2 кг/м² на 1 мм (Vetonit LR+)
  // - Сухая цементная: ~1.45 кг/м² на 1 мм (Ceresit CT 225)
  let rateKgPerM2Per1mm = 1.1;
  let isReadyPaste = false;
  let defaultPackageKg = 25;
  let waterLitersPerKg = 0.55;

  switch (mixtureType) {
    case 'polymer_paste':
      rateKgPerM2Per1mm = 1.65;
      isReadyPaste = true;
      defaultPackageKg = 18; // Стандартное ведро Sheetrock/Danogips 18.1 кг (10 л)
      waterLitersPerKg = 0;
      break;
    case 'polymer_dry':
      rateKgPerM2Per1mm = 1.2;
      defaultPackageKg = 20; // Vetonit LR+ обычно 20 кг
      waterLitersPerKg = 0.35;
      break;
    case 'cement_dry':
      rateKgPerM2Per1mm = 1.45;
      defaultPackageKg = 25;
      waterLitersPerKg = 0.28;
      break;
    case 'gypsum_dry':
    default:
      rateKgPerM2Per1mm = 1.1;
      defaultPackageKg = 25;
      waterLitersPerKg = 0.55;
      break;
  }

  const packageWeightKg = params.packageWeightKg && params.packageWeightKg > 0 
    ? params.packageWeightKg 
    : defaultPackageKg;

  // Расчет расхода смеси:
  // Для Q1 на ГКЛ шпаклюются ТОЛЬКО швы и шляпки саморезов (плоскость не шпаклюется)
  let baseWeightKg = 0;
  if (quality === 'Q1') {
    if (surfaceType === 'gkl') {
      // Расход на швы ГКЛ: ~0.25 - 0.35 кг сухой смеси на 1 м² перегородки/потолка
      baseWeightKg = area * (isReadyPaste ? 0.45 : 0.30);
      thicknessMm = 1.0;
    } else {
      // Локальная заделка дефектов штукатурки/бетона ~0.4 кг/м²
      baseWeightKg = area * (isReadyPaste ? 0.6 : 0.4);
      thicknessMm = 1.0;
    }
  } else {
    // Q2, Q3, Q4: сплошное шпаклевание всей площади S * thickness * rate
    baseWeightKg = area * thicknessMm * rateKgPerM2Per1mm;
  }

  const totalWeightKg = Math.round(baseWeightKg * marginFactor * 10) / 10;
  const packagesCount = Math.ceil(totalWeightKg / packageWeightKg);
  const packageUnit: 'меш.' | 'вёд.' = isReadyPaste ? 'вёд.' : 'меш.';
  const waterLiters = isReadyPaste ? 0 : Math.round(totalWeightKg * waterLitersPerKg);

  // Расход грунтовки глубокого проникновения (ГОСТ 34741-2021, СП 71.13330 п. 7.2.6):
  // 1 слой ~ 0.15 л/м²
  const primerTotalLiters = Math.round(area * standard.primerLayers * 0.15 * 10) / 10;
  const primerCanisters = Math.ceil(primerTotalLiters / 10);
  const primerCanisters5L = Math.ceil(primerTotalLiters / 5);

  // Армирующая лента для стыков ГКЛ (м.п.):
  // На 1 м² обшивки ГКЛ в среднем приходится ~1.8 м.п. швов стыковки листов
  const jointTapeMeters = surfaceType === 'gkl' ? Math.round(area * 1.8 * 1.1) : 0;
  const jointTapeRolls50m = surfaceType === 'gkl' ? Math.ceil(jointTapeMeters / 50) : 0;

  // Шлифовальные абразивные сетки / диски:
  // При Q1 шлифовка минимальна (1 сетка на 40 м²).
  // При Q2/Q3: 1 сетка на каждые 15–20 м² площади на 1 цикл шлифовки.
  // При Q4: 1 сетка на каждые 10–12 м² (высокие требования к геометрии).
  let sandingRateAreaPerSheet = 20;
  if (quality === 'Q1') sandingRateAreaPerSheet = 40;
  if (quality === 'Q4') sandingRateAreaPerSheet = 12;
  const sandingSheets = area <= 0
    ? 0
    : Math.max(1, Math.ceil(area / sandingRateAreaPerSheet) * (quality === 'Q4' ? 2 : 1));

  // Нормативные рекомендации
  const notes: string[] = [];
  notes.push(`Качество подготовки ${standard.name}: ${standard.targetFinish}.`);
  notes.push(`Рекомендуемая шлифовка: зернистость ${standard.sandingGrit}.`);
  notes.push(`Межслойное грунтование: ${standard.primerLayers} ${standard.primerLayers === 1 ? 'слой' : 'слоя'} (сушка каждого слоя не менее 3–4 часов).`);

  if (quality === 'Q4') {
    notes.push('Для контроля качества Q4 шлифовку выполняйте строго под косой проявочный свет (лампа маляра / лампа Лосева).');
  }
  if (surfaceType === 'gkl' && quality === 'Q1') {
    notes.push('Уровень Q1 не выравнивает плоскость — на стыках листов обязательна армирующая лента (бумажная перфорированная или серпянка).');
  }

  return {
    areaM2: area,
    qualityLevel: quality,
    mixtureType,
    surfaceType,
    thicknessMm,
    layersCount,
    marginPercent,
    totalWeightKg,
    packagesCount,
    packageWeightKg,
    packageUnit,
    waterLiters,
    primerLiters: primerTotalLiters,
    primerCanisters,
    primerCanisters5L,
    jointTapeMeters,
    jointTapeRolls50m,
    sandingSheets,
    sandingGrit: standard.sandingGrit,
    notes
  };
}
