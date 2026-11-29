/**
 * krovlya.ts
 * Инженерное расчетное ядро калькулятора кровли и кровельных материалов
 * Нормативная база: СП 17.13330.2017 («Кровли»), ГОСТ 24045-2016, ГОСТ 32806-2014
 */

import { ROOFING_MATERIALS_SP17, type RoofingMaterialNorm } from '../../data/engineeringNorms';

export type RoofType = 'gable' | 'shed' | 'hip';

export interface KrovlyaCalcParams {
  roofType: RoofType; // Тип кровли: двускатная, односкатная, вальмовая
  materialId: string; // ID покрытия из ROOFING_MATERIALS_SP17
  // Размеры проекции дома
  buildingLengthM: number; // Длина здания вдоль конька, м
  buildingWidthM: number; // Ширина здания (пролет), м
  slopeAngleDeg: number; // Угол наклона скатов в градусах (например, 25°-45°)
  eavesOverhangM: number; // Свес карниза, м (обычно 0.4 - 0.6 м)
  rafterStepM?: number; // Шаг стропил, м (по умолчанию 0.6 м)
  marginPercent?: number; // Ручной запас (или по умолчанию из нормы СП 17)
}

export interface KrovlyaCalcResult {
  roofType: RoofType;
  material: RoofingMaterialNorm;
  slopeAngleDeg: number;
  isSlopeValid: boolean; // Проверка минимального допустимого угла по СП 17.13330
  minSlopeDeg: number;
  ridgeLengthM: number; // Длина конька, м
  slopeLengthM: number; // Длина ската от конька до свеса, м
  totalRoofAreaM2: number; // Чистая геометрическая площадь покрытия, м²
  billAreaM2: number; // Площадь закупки с учетом отхода и нахлестов, м²
  marginPercent: number; // Процент запаса
  // Подкровельные слои (пирог)
  membraneRollsCount75m2: number; // Рулонов ветро-влагозащиты (рулон 75 м², нахлест 15%)
  membraneAreaM2: number; // Требуемая площадь мембраны с нахлестом
  counterBattensMeters: number; // Погонаж бруска контробрешетки 50х50 мм
  battensMeters: number; // Погонаж доски обрешетки 25х100 (или ОСП плиты)
  battensVolumeM3: number; // Объем доски обрешетки в кубах
  isContinuousSheathing: boolean; // Требуется ли сплошной настил (ОСП) под гибкую черепицу
  ospSheetsCount?: number; // Листов ОСП 1250х2500х9-12 мм (~3.125 м²)
  // Доборные элементы (планки)
  ridgePlatesCount: number; // Коньковых планок (длина 2.0 м, нахлест 10 см)
  eavesPlatesCount: number; // Карнизных планок / капельников (длина 2.0 м)
  gablePlatesCount: number; // Торцевых / ветровых планок (длина 2.0 м)
  gutterLengthM: number; // Длина водосточного желоба по карнизам, м
  fastenersPcs: number; // Кровельных саморезов (8-10 шт/м²)
  fastenersBoxes250: number; // Коробок саморезов по 250 шт
}

export function calculateKrovlya(params: KrovlyaCalcParams): KrovlyaCalcResult {
  const material = ROOFING_MATERIALS_SP17[params.materialId] || ROOFING_MATERIALS_SP17['metallocherepica'];
  const overhang = Math.max(0, params.eavesOverhangM ?? 0.5);
  const angleRad = (params.slopeAngleDeg * Math.PI) / 180;
  const cosAngle = Math.max(0.1, Math.cos(angleRad));

  const isSlopeValid = params.slopeAngleDeg >= material.minSlopeDeg;
  const minSlopeDeg = material.minSlopeDeg;

  let ridgeLengthM = 0;
  let slopeLengthM = 0;
  let totalRoofAreaM2 = 0;
  let gutterLengthM = 0;
  let gableTotalLengthM = 0;

  const L = params.buildingLengthM;
  const W = params.buildingWidthM;

  if (params.roofType === 'shed') {
    // Односкатная кровля
    ridgeLengthM = 0;
    // Длина ската = (Ширина + 2 * overhang) / cos(alpha)
    slopeLengthM = (W + 2 * overhang) / cosAngle;
    const roofWidth = L + 2 * overhang;
    totalRoofAreaM2 = slopeLengthM * roofWidth;
    gutterLengthM = roofWidth; // Водосток с нижнего карниза
    gableTotalLengthM = 2 * slopeLengthM; // 2 боковых торца
  } else if (params.roofType === 'gable') {
    // Двускатная кровля (симметричная)
    ridgeLengthM = L + 2 * overhang;
    // Полупролет со свесом
    const halfSpanWithOverhang = W / 2 + overhang;
    slopeLengthM = halfSpanWithOverhang / cosAngle;
    // 2 ската
    totalRoofAreaM2 = 2 * ridgeLengthM * slopeLengthM;
    gutterLengthM = 2 * ridgeLengthM; // Карнизы с обеих сторон
    gableTotalLengthM = 4 * slopeLengthM; // 4 фронтонных свеса
  } else {
    // Вальмовая кровля (четырехскатная)
    const effectiveL = L + 2 * overhang;
    const effectiveW = W + 2 * overhang;
    // Конёк вальмовой кровли короче длины здания на ширину здания (при равных уклонах):
    ridgeLengthM = Math.max(0.5, effectiveL - effectiveW);
    // Проекционная площадь = effectiveL * effectiveW
    totalRoofAreaM2 = (effectiveL * effectiveW) / cosAngle;
    slopeLengthM = (effectiveW / 2) / cosAngle;
    gutterLengthM = 2 * (effectiveL + effectiveW); // Периметр карнизов по всему контуру
    gableTotalLengthM = 0; // У вальмы нет торцевых планок фронтона, там ребра вальм
  }

  // Расчет запаса на подрезку
  let defaultMargin = params.roofType === 'hip' ? material.wastePercentHip : material.wastePercentGable;
  const marginPercent = params.marginPercent !== undefined ? params.marginPercent : defaultMargin;
  const marginFactor = 1 + marginPercent / 100;
  const billAreaM2 = Math.round(totalRoofAreaM2 * marginFactor * 100) / 100;

  // Подкровельная гидро-пароизоляционная мембрана (рулон 75 м², нахлест полотен 15 см = +15%)
  const membraneAreaM2 = Math.round(totalRoofAreaM2 * 1.15 * 10) / 10;
  const membraneRollsCount75m2 = Math.ceil(membraneAreaM2 / 75);

  // Контробрешетка (брусок 50х50 вдоль стропил с шагом rafterStepM, по умолч. 0.6 м)
  const rafterStep = params.rafterStepM && params.rafterStepM > 0 ? params.rafterStepM : 0.6;
  const counterBattensMeters = Math.round(totalRoofAreaM2 / rafterStep);

  // Обрешетка
  const isContinuousSheathing = material.id === 'gibkaya_cherepica';
  let ospSheetsCount: number | undefined;
  let battensMeters = 0;
  let battensVolumeM3 = 0;

  if (isContinuousSheathing) {
    // Под гибкую черепицу нужен сплошной настил из ОСП-3 (лист 2.5х1.25 = 3.125 м²) + запас 7%
    ospSheetsCount = Math.ceil((totalRoofAreaM2 * 1.07) / 3.125);
    // Разреженная поддерживающая обрешетка под ОСП с шагом 300 мм:
    battensMeters = Math.round((totalRoofAreaM2 / 0.3) * 1.05);
  } else {
    // Шаговая обрешетка (под металлочерепицу шаг 350 мм, доска 25х100 мм)
    const battenStep = 0.35;
    battensMeters = Math.round((totalRoofAreaM2 / battenStep) * 1.05);
  }
  // Объем доски обрешетки 25х100 мм (0.025 * 0.1 * метры)
  battensVolumeM3 = Math.round(battensMeters * 0.025 * 0.1 * 100) / 100;

  // Планки (стандартная длина штучной планки 2.0 м, рабочий нахлест 10 см = 1.9 м эффективная длина)
  const ridgePlatesCount = ridgeLengthM > 0 ? Math.ceil(ridgeLengthM / 1.9) : 0;
  const eavesPlatesCount = Math.ceil(gutterLengthM / 1.9);
  const gablePlatesCount = gableTotalLengthM > 0 ? Math.ceil(gableTotalLengthM / 1.9) : 0;

  // Кровельные саморезы: 8-10 шт/м²
  const fastenersPcs = Math.ceil(totalRoofAreaM2 * 9);
  const fastenersBoxes250 = Math.ceil(fastenersPcs / 250);

  return {
    roofType: params.roofType,
    material,
    slopeAngleDeg: params.slopeAngleDeg,
    isSlopeValid,
    minSlopeDeg,
    ridgeLengthM: Math.round(ridgeLengthM * 100) / 100,
    slopeLengthM: Math.round(slopeLengthM * 100) / 100,
    totalRoofAreaM2: Math.round(totalRoofAreaM2 * 100) / 100,
    billAreaM2,
    marginPercent,
    membraneRollsCount75m2,
    membraneAreaM2,
    counterBattensMeters,
    battensMeters,
    battensVolumeM3,
    isContinuousSheathing,
    ospSheetsCount,
    ridgePlatesCount,
    eavesPlatesCount,
    gablePlatesCount,
    gutterLengthM: Math.round(gutterLengthM * 10) / 10,
    fastenersPcs,
    fastenersBoxes250
  };
}
