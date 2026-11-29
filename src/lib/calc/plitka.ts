/**
 * plitka.ts
 * Инженерное расчетное ядро для калькулятора керамической плитки и керамогранита
 * Нормативная база: СП 71.13330.2017 («Изоляционные и отделочные покрытия»), СП 29.13330.2011 («Полы»)
 */

import {
  TILE_ADHESIVE_CONSUMPTION,
  calculateGroutConsumptionKgM2
} from '../../data/engineeringNorms';

export type SurfaceType = 'floor' | 'walls' | 'both';
export type LayoutPattern = 'straight' | 'diagonal' | 'offset';

export interface TileOpening {
  widthM: number;
  heightM: number;
  count: number;
}

export interface PlitkaCalcParams {
  surfaceType: SurfaceType;
  // Пол
  floorLengthM?: number;
  floorWidthM?: number;
  // Стены
  roomPerimeterM?: number;
  wallHeightM?: number;
  openings?: TileOpening[];
  // Плитка
  tileLengthMm: number;
  tileWidthMm: number;
  tileThicknessMm: number;
  tilesPerBox?: number; // Штук в пачке (опционально)
  // Укладка и расходные материалы
  pattern: LayoutPattern;
  marginPercent?: number;
  trowelNotchMm: 4 | 6 | 8 | 10 | 12; // Зуб шпателя
  jointWidthMm: number; // Ширина шва в мм (1.5 - 3 мм)
  groutType: 'cement' | 'epoxy';
}

export interface PlitkaCalcResult {
  surfaceType: SurfaceType;
  pattern: LayoutPattern;
  netAreaM2: number; // Чистая площадь облицовки, м²
  marginPercent: number; // Процент запаса
  billAreaM2: number; // Площадь к закупке, м²
  tileCountRaw: number; // Чистое расчетное число плиток
  tileCountTotal: number; // Число плиток к заказу с запасом
  boxesCount?: number; // Количество упаковок плитки
  tilesPerBox?: number;
  adhesive: {
    trowelNotchMm: number;
    consumptionKgM2: number;
    totalKg: number;
    bags25kg: number;
  };
  grout: {
    type: 'cement' | 'epoxy';
    jointWidthMm: number;
    consumptionKgM2: number;
    totalKg: number;
    buckets2kg: number;
  };
  svp: {
    clipsCount: number; // Одноразовые зажимы
    wedgesCount: number; // Многоразовые клинья (на ~20 м² рабочей зоны)
  };
}

export function calculatePlitka(params: PlitkaCalcParams): PlitkaCalcResult {
  let netAreaM2 = 0;

  if (params.surfaceType === 'floor' || params.surfaceType === 'both') {
    const l = Math.max(0, params.floorLengthM ?? 0);
    const w = Math.max(0, params.floorWidthM ?? 0);
    netAreaM2 += l * w;
  }

  if (params.surfaceType === 'walls' || params.surfaceType === 'both') {
    const p = Math.max(0, params.roomPerimeterM ?? 0);
    const h = Math.max(0, params.wallHeightM ?? 0);
    let openingsArea = 0;
    if (params.openings) {
      for (const op of params.openings) {
        if (op.widthM > 0 && op.heightM > 0 && op.count > 0) {
          openingsArea += op.widthM * op.heightM * op.count;
        }
      }
    }
    netAreaM2 += Math.max(0, p * h - openingsArea);
  }

  netAreaM2 = Math.round(netAreaM2 * 100) / 100;

  // Определение запаса
  let defaultMargin = 7;
  if (params.pattern === 'diagonal') {
    defaultMargin = 12;
  } else if (params.pattern === 'offset') {
    defaultMargin = 10;
  }
  const marginPercent = params.marginPercent !== undefined ? params.marginPercent : defaultMargin;
  const marginFactor = 1 + marginPercent / 100;
  const billAreaM2 = Math.round(netAreaM2 * marginFactor * 100) / 100;

  // Площадь одной плитки в м²
  const tileAreaM2 = (params.tileLengthMm * params.tileWidthMm) / 1_000_000;
  const tileCountRaw = tileAreaM2 > 0 ? Math.ceil(netAreaM2 / tileAreaM2) : 0;
  const tileCountTotal = tileAreaM2 > 0 ? Math.ceil(billAreaM2 / tileAreaM2) : 0;

  let boxesCount: number | undefined;
  if (params.tilesPerBox && params.tilesPerBox > 0) {
    boxesCount = Math.ceil(tileCountTotal / params.tilesPerBox);
  }

  // Расход клея
  const adhesiveRate = TILE_ADHESIVE_CONSUMPTION[params.trowelNotchMm] || 4.0;
  const totalAdhesiveKg = Math.round(billAreaM2 * adhesiveRate * 1.05 * 10) / 10; // +5% на неровности
  const bags25kg = Math.ceil(totalAdhesiveKg / 25);

  // Расход затирки
  const groutDensity = params.groutType === 'epoxy' ? 1.55 : 1.65;
  const groutRateKgM2 = calculateGroutConsumptionKgM2(
    params.tileLengthMm,
    params.tileWidthMm,
    params.tileThicknessMm,
    params.jointWidthMm,
    groutDensity
  );
  const totalGroutKg = Math.round(netAreaM2 * groutRateKgM2 * 10) / 10;
  const buckets2kg = Math.ceil(totalGroutKg / 2.0);

  // СВП (клипсы и клинья)
  // Формула СВП: зажимов на плитку = 2 на короткую сторону, 3-4 на длинную.
  // Эмпирический расчет шт/м²:
  let svpPerM2 = 12;
  const maxDim = Math.max(params.tileLengthMm, params.tileWidthMm);
  if (maxDim <= 300) {
    svpPerM2 = 28;
  } else if (maxDim <= 600) {
    svpPerM2 = 14;
  } else {
    svpPerM2 = 9;
  }
  const clipsCount = Math.ceil(billAreaM2 * svpPerM2);
  // Клинья многоразовые — расчет на дневную выработку плиточника (макс. 20 м²)
  const activeSvpArea = Math.min(billAreaM2, 20);
  const wedgesCount = Math.ceil(activeSvpArea * svpPerM2);

  return {
    surfaceType: params.surfaceType,
    pattern: params.pattern,
    netAreaM2,
    marginPercent,
    billAreaM2,
    tileCountRaw,
    tileCountTotal,
    boxesCount,
    tilesPerBox: params.tilesPerBox,
    adhesive: {
      trowelNotchMm: params.trowelNotchMm,
      consumptionKgM2: adhesiveRate,
      totalKg: totalAdhesiveKg,
      bags25kg
    },
    grout: {
      type: params.groutType,
      jointWidthMm: params.jointWidthMm,
      consumptionKgM2: groutRateKgM2,
      totalKg: totalGroutKg,
      buckets2kg
    },
    svp: {
      clipsCount,
      wedgesCount
    }
  };
}
