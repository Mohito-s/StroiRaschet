/**
 * gazobeton.ts
 * Инженерное расчетное ядро для калькулятора газобетонных блоков
 * Нормативная база: ГОСТ 31360-2007, ГОСТ 31359-2007, ГОСТ 31357-2007, СТО НААГ 3.1-2013
 */

import { AERATED_BLOCK_SIZES, type AeratedBlockSize } from '../../data/engineeringNorms';

export type GazobetonDensity = 'D300' | 'D400' | 'D500' | 'D600';
export type GazobetonMortarType = 'mineral_glue' | 'polyurethane_foam';

export interface OpeningInput {
  widthM: number;
  heightM: number;
  count: number;
}

export interface GazobetonCalcParams {
  wallLengthM: number; // Периметр или длина стен, м
  wallHeightM: number; // Высота стен, м
  blockSizeId: string; // ID блока из AERATED_BLOCK_SIZES
  density: GazobetonDensity; // Марка плотности D300, D400, D500, D600
  mortarType: GazobetonMortarType; // Тип клея
  windows: OpeningInput[];
  doors: OpeningInput[];
  marginPercent: number; // Запас на бой и подрезку, % (0..15)
  palletVolumeM3?: number; // Вместимость одного поддона, м³ (по умолчанию 1.44 м³)
}

export interface GazobetonCalcResult {
  blockSize: AeratedBlockSize;
  density: GazobetonDensity;
  mortarType: GazobetonMortarType;
  grossWallAreaM2: number; // Общая площадь стен без вычетов, м²
  openingsAreaM2: number; // Суммарная площадь окон и дверей, м²
  netWallAreaM2: number; // Чистая площадь стен, м²
  netVolumeM3: number; // Чистый объем блоков без запаса, м³
  totalVolumeM3: number; // Объем блоков с учетом запаса, м³
  totalBlocksCount: number; // Итоговое количество блоков, шт
  palletsCount: number; // Количество поддонов (округление вверх), шт
  palletVolumeM3: number;
  mortar: {
    type: GazobetonMortarType;
    mineralGlueBags25kg?: number; // Мешков клея по 25 кг
    mineralGlueKg?: number; // Общий вес сухого клея, кг
    foamCylindersCount?: number; // Баллонов клей-пены по 750-1000 мл
  };
  reinforcement: {
    rowsCount: number; // Количество армируемых рядов (каждый 4-й ряд)
    totalRows: number; // Всего рядов блоков по высоте
    rodsCount8mm: number; // Метраж арматуры d8 (2 прутка в ряд)
    rodsWeightKg: number; // Вес арматуры d8 (0.395 кг/м)
  };
  totalDryWeightTons: number; // Сухой вес блоков, тн
  totalShippingWeightTons: number; // Отгрузочный вес с технологической влажностью ~35%, тн
  marginPercent: number;
}

const DENSITY_KG_M3: Record<GazobetonDensity, number> = {
  D300: 300,
  D400: 400,
  D500: 500,
  D600: 600
};

export function calculateGazobeton(params: GazobetonCalcParams): GazobetonCalcResult {
  const block = AERATED_BLOCK_SIZES.find((b) => b.id === params.blockSizeId) || AERATED_BLOCK_SIZES[0];
  const blockThicknessM = block.widthMm / 1000;
  const blockHeightM = block.heightMm / 1000;
  const blockLengthM = block.lengthMm / 1000;

  const grossWallAreaM2 = Math.max(0, params.wallLengthM * params.wallHeightM);

  // Вычет проемов
  let openingsAreaM2 = 0;
  if (params.windows) {
    for (const w of params.windows) {
      if (w.widthM > 0 && w.heightM > 0 && w.count > 0) {
        openingsAreaM2 += w.widthM * w.heightM * w.count;
      }
    }
  }
  if (params.doors) {
    for (const d of params.doors) {
      if (d.widthM > 0 && d.heightM > 0 && d.count > 0) {
        openingsAreaM2 += d.widthM * d.heightM * d.count;
      }
    }
  }

  const netWallAreaM2 = Math.max(0, grossWallAreaM2 - openingsAreaM2);
  const netVolumeM3 = Math.round(netWallAreaM2 * blockThicknessM * 100) / 100;

  const marginFactor = 1 + Math.max(0, params.marginPercent) / 100;
  const totalVolumeM3 = Math.round(netVolumeM3 * marginFactor * 100) / 100;

  // Количество блоков (чистое и к заказу)
  const singleBlockVolume = blockLengthM * blockHeightM * blockThicknessM;
  const totalBlocksCount = Math.ceil(totalVolumeM3 / singleBlockVolume);

  // Поддоны
  const palletVol = params.palletVolumeM3 && params.palletVolumeM3 > 0 ? params.palletVolumeM3 : 1.44;
  const palletsCount = Math.ceil(totalVolumeM3 / palletVol);

  // Расход клея
  let mortarResult: GazobetonCalcResult['mortar'];
  if (params.mortarType === 'polyurethane_foam') {
    // Клей-пена: 1 баллон примерно на 1.1 м³ кладки
    const foamCylindersCount = Math.ceil(totalVolumeM3 / 1.1);
    mortarResult = {
      type: 'polyurethane_foam',
      foamCylindersCount
    };
  } else {
    // Минеральный тонкошовный клей (ГОСТ 31357): 25 кг (1 мешок) на 1 м³ блоков
    const mineralGlueKg = Math.round(totalVolumeM3 * 25);
    const mineralGlueBags25kg = Math.ceil(mineralGlueKg / 25);
    mortarResult = {
      type: 'mineral_glue',
      mineralGlueKg,
      mineralGlueBags25kg
    };
  }

  // Расчет армирования (СТО НААГ / СП 15.13330):
  // Армируется 1-й ряд, затем каждый 4-й ряд, а также ряды под оконными проемами
  const totalRows = Math.ceil(params.wallHeightM / blockHeightM);
  const reinforcementRowsCount = Math.max(1, Math.floor(totalRows / 4));
  // 2 прутка арматуры d8 по периметру стены + нахлест 10%
  const rodsCount8mm = Math.round(params.wallLengthM * 2 * reinforcementRowsCount * 1.1);
  const rodsWeightKg = Math.round(rodsCount8mm * 0.395 * 10) / 10; // d8 = 0.395 кг/м

  // Масса блоков
  const nominalDensity = DENSITY_KG_M3[params.density] || 400;
  const totalDryWeightTons = Math.round(((totalVolumeM3 * nominalDensity) / 1000) * 100) / 100;
  // Свежий автоклавный газобетон с завода имеет влажность 30-35%
  const totalShippingWeightTons = Math.round(((totalVolumeM3 * nominalDensity * 1.35) / 1000) * 100) / 100;

  return {
    blockSize: block,
    density: params.density,
    mortarType: params.mortarType,
    grossWallAreaM2: Math.round(grossWallAreaM2 * 100) / 100,
    openingsAreaM2: Math.round(openingsAreaM2 * 100) / 100,
    netWallAreaM2: Math.round(netWallAreaM2 * 100) / 100,
    netVolumeM3,
    totalVolumeM3,
    totalBlocksCount,
    palletsCount,
    palletVolumeM3: palletVol,
    mortar: mortarResult,
    reinforcement: {
      rowsCount: reinforcementRowsCount,
      totalRows,
      rodsCount8mm,
      rodsWeightKg
    },
    totalDryWeightTons,
    totalShippingWeightTons,
    marginPercent: params.marginPercent
  };
}
