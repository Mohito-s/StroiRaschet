/**
 * styazhka.ts
 * Инженерное расчетное ядро для калькулятора стяжки пола
 * Нормативная база: СП 29.13330.2011 («Полы», СНиП 2.03.13-88), ГОСТ 31357-2007
 */

export type ScreedType = 'sand_concrete_m300' | 'self_leveling' | 'semi_dry';

export interface StyazhkaCalcParams {
  areaM2: number; // Площадь помещения, м²
  perimeterM?: number; // Периметр стен, м (для демпферной ленты)
  thicknessMm: number; // Толщина стяжки, мм
  screedType: ScreedType; // Вид стяжки
  isFloating: boolean; // Плавающая стяжка (по утеплителю/шумоизоляции)
  bagWeightKg?: 25 | 40 | 50; // Вес мешка
  marginPercent?: number; // Запас, % (по умолч. 5%)
}

export interface StyazhkaCalcResult {
  screedType: ScreedType;
  areaM2: number;
  thicknessMm: number;
  isThicknessValid: boolean; // Проверка минимальной нормативной толщины по СП 29
  minAllowedThicknessMm: number;
  volumeM3: number; // Геометрический объем раствора, м³
  dryMixTotalKg: number; // Общий вес сухой смеси, кг
  bagsCount: number; // Мешков сухой смеси
  bagWeightKg: number;
  waterLiters: number; // Вода для затворения (ориентир)
  perimeterM: number;
  damperTapeRolls20m: number; // Рулонов демпферной ленты по 20 м
  reinforcementMeshAreaM2: number; // Металлическая сетка 100х100 (при плавающей стяжке)
  fiberKg?: number; // Фиброволокно полипропиленовое
  underlayFilmAreaM2?: number; // Полиэтиленовая пленка 200 мкм под плавающую стяжку
  marginPercent: number;
}

export function calculateStyazhka(params: StyazhkaCalcParams): StyazhkaCalcResult {
  const area = Math.max(0, params.areaM2);
  const thickness = Math.max(1, params.thicknessMm);
  const perimeter = params.perimeterM && params.perimeterM > 0 ? params.perimeterM : Math.round(4 * Math.sqrt(area) * 10) / 10;
  const marginPercent = params.marginPercent !== undefined ? params.marginPercent : 5;
  const marginFactor = 1 + marginPercent / 100;

  // Минимальная толщина по СП 29.13330.2011 (п. 8.4):
  // По бетонному основанию: мин. 20 мм (ЦПС) или 2 мм (наливной пол).
  // Плавающая по изоляции: мин. 40 мм (при нормативном армировании).
  let minAllowed = 20;
  if (params.screedType === 'self_leveling') {
    minAllowed = 2;
  } else if (params.isFloating) {
    minAllowed = 40;
  }
  const isThicknessValid = thickness >= minAllowed;

  // Объем раствора в м³
  const volumeM3 = Math.round(((area * thickness) / 1000) * 100) / 100;

  // Нормативный расход сухой смеси на 1 м² при толщине 10 мм:
  // - Пескобетон М300: ~19.0 - 20.0 кг/м² на 10 мм
  // - Наливной пол: ~15.5 - 16.5 кг/м² на 10 мм
  // - Полусухая: ~18.5 кг/м² на 10 мм
  let ratePerM2Per10mm = 19.5;
  let bagWeight = params.bagWeightKg || 40;
  let waterLitersPerKg = 0.16;

  if (params.screedType === 'self_leveling') {
    ratePerM2Per10mm = 16.0;
    bagWeight = params.bagWeightKg || 25;
    waterLitersPerKg = 0.22;
  } else if (params.screedType === 'semi_dry') {
    ratePerM2Per10mm = 18.5;
    bagWeight = params.bagWeightKg || 50;
    waterLitersPerKg = 0.12;
  }

  const baseKg = (area * (thickness / 10) * ratePerM2Per10mm);
  const dryMixTotalKg = Math.round(baseKg * marginFactor);
  const bagsCount = Math.ceil(dryMixTotalKg / bagWeight);

  // Вода затворения
  const waterLiters = Math.round(dryMixTotalKg * waterLitersPerKg);

  // Демпферная лента (рулоны по 20 пог. м)
  const damperTapeRolls20m = Math.ceil(perimeter / 20);

  // Армирование и пленка
  let reinforcementMeshAreaM2 = 0;
  let fiberKg: number | undefined;
  let underlayFilmAreaM2: number | undefined;

  if (params.isFloating) {
    // Под плавающую стяжку обязательна гидроизоляционная пленка (нахлест 20%)
    underlayFilmAreaM2 = Math.round(area * 1.2);
    // Армирование сеткой Вр-1 100х100 (нахлест 15%)
    reinforcementMeshAreaM2 = Math.round(area * 1.15);
  }

  if (params.screedType === 'semi_dry') {
    // В полусухую стяжку добавляют 0.9 кг фиброволокна на 1 м³
    fiberKg = Math.round(volumeM3 * 0.9 * 10) / 10;
  }

  return {
    screedType: params.screedType,
    areaM2: area,
    thicknessMm: thickness,
    isThicknessValid,
    minAllowedThicknessMm: minAllowed,
    volumeM3,
    dryMixTotalKg,
    bagsCount,
    bagWeightKg: bagWeight,
    waterLiters,
    perimeterM: perimeter,
    damperTapeRolls20m,
    reinforcementMeshAreaM2,
    fiberKg,
    underlayFilmAreaM2,
    marginPercent
  };
}
