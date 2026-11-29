/**
 * gipsokarton.ts
 * Инженерное расчетное ядро для калькулятора гипсокартона и металлокаркаса (ГКЛ / ГВЛ)
 * Нормативная база:
 * - СП 163.1325800.2014 («Конструкции с применением гипсокартонных и гипсоволокнистых листов. Правила проектирования и монтажа»),
 * - ГОСТ 32614-2012 (Плиты гипсовые строительные / гипсокартонные листы),
 * - ГОСТ Р 56387-2015 / ГОСТ 14918-2020 (Профили стальные тонкостенные оцинкованные для гипсокартона),
 * - Альбомы рабочих чертежей комплектных систем КНАУФ (Серии С 111, С 112, С 623, П 113).
 */

export type DrywallStructureType = 'partition' | 'wall_lining' | 'ceiling';
export type DrywallLayers = 1 | 2;
export type DrywallSheetSize = '2500x1200' | '3000x1200';
export type StudSpacingMm = 400 | 600;

export interface GipsokartonCalcParams {
  structureType: DrywallStructureType; // Тип конструкции: перегородка, облицовка стены, подвесной потолок
  lengthM: number; // Длина перегородки / комнаты, м
  heightOrWidthM: number; // Высота стены / ширина комнаты, м
  layers: DrywallLayers; // 1 или 2 слоя обшивки
  studSpacingMm?: StudSpacingMm; // Шаг профилей: 600 мм (стандарт) или 400 мм (усиленный/под плитку)
  sheetSize?: DrywallSheetSize; // Размер листа: 2.5×1.2 м (3.0 м²) или 3.0×1.2 м (3.6 м²)
  openingsAreaM2?: number; // Площадь дверей / окон для вычета, м²
  withInsulation?: boolean; // Минераловатная шумоизоляция внутри перегородки/каркаса
  marginPercent?: number; // Запас на подрезку (по умолч. 5-10%)
}

export interface GipsokartonCalcResult {
  structureType: DrywallStructureType;
  grossAreaM2: number; // Общая площадь конструкции, м²
  netAreaM2: number; // Чистая площадь каркаса, м²
  claddingAreaM2: number; // Суммарная площадь обшивки ГКЛ (с учетом слоев и сторон), м²
  layers: DrywallLayers;
  studSpacingMm: StudSpacingMm;
  marginPercent: number;

  // Листы ГКЛ
  sheetSize: DrywallSheetSize;
  sheetAreaM2: number;
  sheetsCount: number; // Количество листов ГКЛ (шт) с учетом подрезки

  // Металлокаркас
  guideProfilesCount: number; // Профиль направляющий (ПН / UW / UD), хлыстов по 3.0 м
  guideProfilesMeters: number; // Погонная длина направляющих, м
  studProfilesCount: number; // Профиль стоечный / потолочный (ПС / CW / CD), хлыстов по 3.0 м
  studProfilesMeters: number; // Погонная длина стоек/потолков, м
  hangersCount: number; // Прямые подвесы (для потолка и облицовки стен), шт
  connectorsCrabsCount: number; // Одноуровневые соединители «крабы» (для потолка), шт

  // Крепёж и метизы
  screwsTN25Count: number; // Саморезы для 1-го слоя ГКЛ к металлу (3.5×25 мм), шт (пачки по 1000/500)
  screwsTN35Count: number; // Саморезы для 2-го слоя ГКЛ к металлу (3.5×35 мм), шт
  screwsLNCount: number; // Саморезы «клопы» металл-металл (3.5×9.5 мм) для каркаса, шт
  dowelsCount: number; // Дюбель-гвозди (6×40 мм) для направляющих и подвесов, шт

  // Изоляция и отделка швов
  damperTapeMeters: number; // Уплотнительная лента (Диктунгсбанд) под направляющие, м.п.
  damperTapeRolls30m: number; // Рулонов ленты по 30 м
  insulationAreaM2: number; // Звукоизоляция минераловатная (Knauf Акустик / Rockwool), м²
  insulationPackagesCount: number; // Упаковок утеплителя (по 6 м² в пачке)
  jointTapeMeters: number; // Армирующая лента для стыков ГКЛ (серпянка / бумажная), м.п.
  jointTapeRolls50m: number; // Рулонов серпянки по 50 м
  jointPuttyKg: number; // Шпаклёвка для швов ГКЛ (Knauf Fugen / Унифлот), кг
  jointPuttyBags25kg: number; // Мешков шпаклёвки по 25 кг

  notes: string[];
}

export function calculateGipsokarton(params: GipsokartonCalcParams): GipsokartonCalcResult {
  const length = Math.max(0.5, params.lengthM);
  const heightOrWidth = Math.max(0.5, params.heightOrWidthM);
  const openings = Math.max(0, params.openingsAreaM2 || 0);
  const layers = params.layers || 1;
  const studSpacing = params.studSpacingMm || 600;
  const sheetSize = params.sheetSize || '2500x1200';
  const marginPercent = params.marginPercent !== undefined ? Math.max(0, params.marginPercent) : 7;
  const marginFactor = 1 + marginPercent / 100;
  const withInsulation = params.withInsulation ?? (params.structureType === 'partition');

  // Габариты листа
  const sheetLength = sheetSize === '3000x1200' ? 3.0 : 2.5;
  const sheetWidth = 1.2;
  const sheetArea = sheetLength * sheetWidth; // 3.0 или 3.6 м²

  // Площадь конструкции
  const grossAreaM2 = Math.round(length * heightOrWidth * 100) / 100;
  const netAreaM2 = Math.max(0.5, Math.round((grossAreaM2 - openings) * 100) / 100);

  // Множитель сторон обшивки:
  // - Перегородка (partition): 2 стороны (обе стороны каркаса зашиваются ГКЛ)
  // - Облицовка стены (wall_lining): 1 сторона
  // - Потолок (ceiling): 1 сторона
  const sidesCount = params.structureType === 'partition' ? 2 : 1;
  const claddingAreaM2 = Math.round(netAreaM2 * sidesCount * layers * 100) / 100;

  // Количество листов ГКЛ с запасом на подрезку
  const rawSheets = claddingAreaM2 / sheetArea;
  const sheetsCount = Math.ceil(rawSheets * marginFactor);

  // 1. Металлокаркас: Направляющие профили (ПН / UW / UD)
  // Длина направляющих:
  // - Для перегородки: пол + потолок + примыкания к стенам: 2 * L + 2 * H (периметр) минус ширина двери (~0.9м при наличии)
  // - Для облицовки стены: пол + потолок + 2 боковых примыкания к стенам: 2 * L + 2 * H
  // - Для потолка: периметр комнаты: 2 * (L + W)
  let guideMetersRaw = 0;
  if (params.structureType === 'ceiling') {
    guideMetersRaw = 2 * (length + heightOrWidth);
  } else {
    // Стены / перегородки
    const doorsDeduction = openings > 0 ? 0.9 : 0;
    guideMetersRaw = 2 * length + 2 * heightOrWidth - doorsDeduction;
  }
  const guideProfilesMeters = Math.round(guideMetersRaw * 1.08 * 10) / 10;
  const guideProfilesCount = Math.ceil(guideProfilesMeters / 3.0); // Профили стандартно 3.0 м

  // 2. Металлокаркас: Стоечные профили (ПС / CW) или потолочные (ПП / CD 60/27)
  let studProfilesMeters = 0;
  let studProfilesCount = 0;
  let hangersCount = 0;
  let connectorsCrabsCount = 0;

  if (params.structureType === 'partition' || params.structureType === 'wall_lining') {
    // Шаг стоек: 0.6 м или 0.4 м. Число вертикальных стоек = floor(L / step) + 1 стойка в конце + 1 на дверь
    const studsLines = Math.floor(length / (studSpacing / 1000)) + 1 + (openings > 0 ? 2 : 0);
    const rawStudsMeters = studsLines * heightOrWidth;
    studProfilesMeters = Math.round(rawStudsMeters * 1.05 * 10) / 10;
    studProfilesCount = Math.ceil(studProfilesMeters / 3.0);

    // Для облицовки стены на относе (С 623) стойки крепятся к стене прямыми подвесами через каждые 0.7 м
    if (params.structureType === 'wall_lining') {
      const hangersPerStud = Math.max(2, Math.floor(heightOrWidth / 0.7));
      hangersCount = Math.ceil(studsLines * hangersPerStud * 1.05);
    }
  } else {
    // Подвесной потолок П 113:
    // Основные профили идут с шагом 1.2 м вдоль длины:
    const mainLines = Math.floor(heightOrWidth / 1.2) + 1;
    const mainMeters = mainLines * length;
    // Несущие поперечные профили идут с шагом 0.5 м (или 0.4 м под шаг ГКЛ):
    const subStep = studSpacing === 400 ? 0.4 : 0.5;
    const subLines = Math.floor(length / subStep) + 1;
    const subMeters = subLines * heightOrWidth;
    const totalCeilingMeters = (mainMeters + subMeters) * 1.06;
    studProfilesMeters = Math.round(totalCeilingMeters * 10) / 10;
    studProfilesCount = Math.ceil(studProfilesMeters / 3.0);

    // Подвесы для потолка: шаг подвесов по основной линии 0.7–0.8 м -> ~1.5–2 подвеса на 1 м²
    hangersCount = Math.ceil(netAreaM2 * 1.8);
    // Соединители «крабы» в точках пересечения основных и несущих профилей:
    connectorsCrabsCount = Math.ceil(mainLines * subLines * 0.9);
  }

  // 3. Крепеж и метизы по нормативам СП 163.1325800.2014
  // - Саморезы TN25 для 1-го слоя: 25 шт на 1 м² каждого листа обшивки
  const singleLayerCladdingArea = netAreaM2 * sidesCount;
  const screwsTN25Count = Math.ceil(singleLayerCladdingArea * 25 * 1.08);
  // - Саморезы TN35 для 2-го слоя (если layers === 2): 25 шт на 1 м²
  const screwsTN35Count = layers === 2 ? Math.ceil(singleLayerCladdingArea * 25 * 1.08) : 0;
  // - Саморезы «клопы» LN 9.5 мм: крепление профилей к подвесам и крабам (по 4 шт на узел)
  const jointsCount = hangersCount * 4 + connectorsCrabsCount * 8 + (guideProfilesCount * 4);
  const screwsLNCount = Math.max(100, Math.ceil(jointsCount * 1.1));
  // - Дюбель-гвозди (6×40) для направляющих (шаг 0.5 м) и подвесов:
  const dowelsForGuides = Math.ceil(guideProfilesMeters / 0.5);
  const dowelsForHangers = hangersCount * (params.structureType === 'ceiling' ? 2 : 1);
  const dowelsCount = Math.ceil((dowelsForGuides + dowelsForHangers) * 1.1);

  // 4. Изоляция и герметизация
  // Уплотнительная демпферная лента (Диктунгсбанд) под направляющие профили (равна длине направляющих):
  const damperTapeMeters = Math.round(guideProfilesMeters);
  const damperTapeRolls30m = Math.ceil(damperTapeMeters / 30);

  // Минераловатная звукоизоляция (в плитах 1200×600 или рулонах)
  const insulationAreaM2 = withInsulation ? Math.round(netAreaM2 * 1.05) : 0;
  const insulationPackagesCount = withInsulation ? Math.ceil(insulationAreaM2 / 6.0) : 0;

  // 5. Швы и шпаклевка стыков
  // Длина швов ГКЛ: ~1.8 м.п. на 1 м² площади наружного слоя обшивки
  const jointTapeMeters = Math.round(singleLayerCladdingArea * 1.8 * 1.08);
  const jointTapeRolls50m = Math.ceil(jointTapeMeters / 50);
  // Расход шпаклевки для заделки швов (Knauf Fugen / Унифлот): ~0.35–0.40 кг на 1 м² обшивки
  const jointPuttyKg = Math.round(singleLayerCladdingArea * (layers === 2 ? 0.6 : 0.35) * marginFactor * 10) / 10;
  const jointPuttyBags25kg = Math.ceil(jointPuttyKg / 25);

  const notes: string[] = [];
  if (params.structureType === 'partition') {
    notes.push('Конструкция перегородки (по типу КНАУФ С 111 / С 112): обшивка с обеих сторон металлокаркаса.');
  } else if (params.structureType === 'ceiling') {
    notes.push('Подвесной одноуровневый потолок (по типу КНАУФ П 113): каркас из профилей ПП 60/27 с подвесами и крабами.');
  } else {
    notes.push('Облицовка стены на металлокаркасе (КНАУФ С 623): каркас монтируется с виброразвязкой на прямых подвесах.');
  }

  if (studSpacing === 400) {
    notes.push('Усиленный шаг стоек 400 мм: рекомендуется под последующую укладку плитки и в помещениях с повышенной нагрузкой.');
  } else {
    notes.push('Стандартный шаг стоек 600 мм: кратен ширине листа 1200 мм (стык листов строго по оси стойки).');
  }

  if (layers === 2) {
    notes.push('Двухслойная обшивка (2 слоя ГКЛ): значительно повышает ударопрочность, жесткость и индекс звукоизоляции стены (до 52–55 дБ).');
  }

  return {
    structureType: params.structureType,
    grossAreaM2,
    netAreaM2,
    claddingAreaM2,
    layers,
    studSpacingMm: studSpacing,
    marginPercent,
    sheetSize,
    sheetAreaM2: sheetArea,
    sheetsCount,
    guideProfilesCount,
    guideProfilesMeters,
    studProfilesCount,
    studProfilesMeters,
    hangersCount,
    connectorsCrabsCount,
    screwsTN25Count,
    screwsTN35Count,
    screwsLNCount,
    dowelsCount,
    damperTapeMeters,
    damperTapeRolls30m,
    insulationAreaM2,
    insulationPackagesCount,
    jointTapeMeters,
    jointTapeRolls50m,
    jointPuttyKg,
    jointPuttyBags25kg,
    notes
  };
}
