/**
 * lestnica.ts
 * Инженерное расчетное ядро для калькулятора параметров межэтажной лестницы
 * Нормативная база: СП 55.13330.2016 («Дома жилые одноквартирные», СНиП 31-02-2001),
 * СП 1.13330.2020 («Системы противопожарной защиты. Эвакуационные пути и выходы»),
 * ГОСТ 23120-2016 («Лестницы маршевые, площадки и ограждения стальные»).
 */

export interface LestnicaCalcParams {
  heightMm: number; // Высота между чистыми полами 1-го и 2-го этажей, мм (напр. 2700–3200 мм)
  openingLengthMm?: number; // Длина проема в перекрытии потолка, мм (напр. 2500–3500 мм)
  floorThicknessMm?: number; // Толщина межэтажного перекрытия с полом, мм (по умолч. 250 мм)
  stairWidthMm?: number; // Полезная ширина марша, мм (по СП >= 900 мм, по умолч. 900 мм)
  stepThicknessMm?: number; // Толщина ступени, мм (обычно 40 мм)
  overhangMm?: number; // Выступ/свес ступени (валик), мм (20–40 мм, по умолч. 30 мм)
  desiredStepHeightMm?: number; // Желаемая высота шага (по умолч. 175 мм)
}

export interface LestnicaCalcResult {
  heightMm: number;
  risesCount: number; // Количество подъемов (шагов) N
  stepsCount: number; // Количество ступеней (N - 1)
  stepHeightMm: number; // Точная высота подступенка h, мм
  treadDepthMm: number; // Ширина проступи s, мм (без учета выступа)
  fullStepDepthMm: number; // Полная глубина ступени со свесом (s + overhang), мм
  stairLengthMm: number; // Горизонтальная проекция марша на пол L_run, мм
  stringerLengthMm: number; // Длина косоура / тетивы, мм
  angleDeg: number; // Угол наклона лестницы, градусы
  blondelValue: number; // Формула Блонделя: 2h + s (норма 600–640 мм)
  safetyValue: number; // Формула безопасности: s + h (норма 430–470 мм)
  convenienceValue: number; // Формула удобства: s - h (норма 120 мм)
  // Проверка просвета над головой (СП 55.13330 п. 6.8: мин 2000 мм)
  headClearanceMm?: number;
  hasClearanceWarning: boolean;
  minClearanceAllowedMm: number;
  // Оценки комфорта по СП 55
  isAngleComfortable: boolean;
  angleStatus: 'shallow' | 'ideal' | 'comfortable' | 'steep' | 'critical';
  isBlondelValid: boolean;
  // Спецификация материалов
  stairWidthMm: number;
  stepThicknessMm: number;
  stepsCountTotal: number;
  risersCountTotal: number;
  stringersCount: number;
  handrailLengthM: number;
  balustersCount: number;
}

export function calculateLestnica(params: LestnicaCalcParams): LestnicaCalcResult {
  const H = Math.max(500, params.heightMm);
  const targetStepH = params.desiredStepHeightMm && params.desiredStepHeightMm > 0 ? params.desiredStepHeightMm : 175;
  const overhang = params.overhangMm !== undefined ? Math.max(0, params.overhangMm) : 30;
  const stairWidth = params.stairWidthMm && params.stairWidthMm > 0 ? params.stairWidthMm : 900;
  const stepThickness = params.stepThicknessMm && params.stepThicknessMm > 0 ? params.stepThicknessMm : 40;
  const floorThickness = params.floorThicknessMm && params.floorThicknessMm > 0 ? params.floorThicknessMm : 250;

  // 1. Оптимальное количество подъемов N = round(H / targetStepH)
  const risesCount = Math.max(2, Math.round(H / targetStepH));
  // Все подъемы обязаны быть абсолютно одинаковыми!
  const stepHeightMm = Math.round((H / risesCount) * 10) / 10;
  const stepsCount = risesCount - 1; // Последний шаг — чистый пол 2-го этажа

  // 2. Ширина проступи s из формулы удобства Блонделя: 2h + s = 630 мм => s = 630 - 2h
  // Нормативный диапазон проступи по СП 55.13330: от 250 до 320 мм
  let rawTread = Math.round(630 - 2 * stepHeightMm);
  if (rawTread < 250) rawTread = 250;
  if (rawTread > 340) rawTread = 340;
  const treadDepthMm = rawTread;
  const fullStepDepthMm = treadDepthMm + overhang;

  // 3. Габариты марша
  // Длина марша по полу L_run = (N - 1) * s
  const stairLengthMm = stepsCount * treadDepthMm;

  // Длина тетивы/косоура по теореме Пифагора: L_stringer = sqrt(H^2 + L_run^2)
  const stringerLengthMm = Math.round(Math.sqrt(H * H + stairLengthMm * stairLengthMm));

  // Угол наклона лестницы: tg(alpha) = H / L_run
  const angleRad = Math.atan2(H, stairLengthMm);
  const angleDeg = Math.round(((angleRad * 180) / Math.PI) * 10) / 10;

  // 4. Проверка формул эргономики
  const blondelValue = Math.round(2 * stepHeightMm + treadDepthMm);
  const isBlondelValid = blondelValue >= 600 && blondelValue <= 640;
  const safetyValue = Math.round(treadDepthMm + stepHeightMm);
  const convenienceValue = Math.round(treadDepthMm - stepHeightMm);

  // Классификация угла наклона:
  // < 30° - пологий (занимает много места)
  // 30° - 35° - идеальный комфорт (СП 55)
  // 35° - 40° - комфортный
  // 40° - 45° - крутой
  // > 45° - приставной/критический
  let angleStatus: LestnicaCalcResult['angleStatus'] = 'comfortable';
  if (angleDeg < 30) angleStatus = 'shallow';
  else if (angleDeg <= 35) angleStatus = 'ideal';
  else if (angleDeg <= 40) angleStatus = 'comfortable';
  else if (angleDeg <= 45) angleStatus = 'steep';
  else angleStatus = 'critical';

  const isAngleComfortable = angleDeg >= 30 && angleDeg <= 40;

  // 5. Проверка высоты прохода над головой (просвет под перекрытием)
  // СП 55.13330 п. 6.8: наименьшая высота прохода — не менее 2000 мм (2.0 м)
  const minClearanceAllowedMm = 2000;
  let headClearanceMm: number | undefined;
  let hasClearanceWarning = false;

  if (params.openingLengthMm && params.openingLengthMm > 0) {
    const openingLen = params.openingLengthMm;
    // Расстояние от начала лестницы до кромки перекрытия:
    // Если длина марша stairLengthMm больше длины проема openingLen,
    // то часть ступеней находится под перекрытием потолка.
    const underCeilingRun = Math.max(0, stairLengthMm - openingLen);
    // Номер ступени, находящейся прямо под срезом перекрытия:
    const stepIndexUnderEdge = Math.ceil(underCeilingRun / treadDepthMm);
    // Высота этой ступени от пола 1-го этажа:
    const stepElevation = stepIndexUnderEdge * stepHeightMm;
    // Высота от чистого пола 1-го этажа до низа перекрытия потолка:
    const ceilingHeight = H - floorThickness;
    // Просвет между ступенью и потолком:
    headClearanceMm = Math.max(0, Math.round(ceilingHeight - stepElevation));
    if (headClearanceMm < minClearanceAllowedMm) {
      hasClearanceWarning = true;
    }
  }

  // 6. Спецификация материалов
  const stepsCountTotal = stepsCount;
  const risersCountTotal = risesCount; // подступенки
  const stringersCount = stairWidth > 1000 ? 3 : 2; // При ширине > 1 м нужен центральный косоур
  const handrailLengthM = Math.round((stringerLengthMm / 1000) * 1.1 * 10) / 10;
  // Балясины: минимум 1 на ступень + по 1 на углах
  const balustersCount = stepsCountTotal + 2;

  return {
    heightMm: H,
    risesCount,
    stepsCount,
    stepHeightMm,
    treadDepthMm,
    fullStepDepthMm,
    stairLengthMm,
    stringerLengthMm,
    angleDeg,
    blondelValue,
    safetyValue,
    convenienceValue,
    headClearanceMm,
    hasClearanceWarning,
    minClearanceAllowedMm,
    isAngleComfortable,
    angleStatus,
    isBlondelValid,
    stairWidthMm: stairWidth,
    stepThicknessMm: stepThickness,
    stepsCountTotal,
    risersCountTotal,
    stringersCount,
    handrailLengthM,
    balustersCount
  };
}
