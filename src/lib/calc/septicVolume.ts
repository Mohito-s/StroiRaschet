import { calculateSepticWorkingVolume } from '../../data/engineeringNorms';

export type SepticSoilType = 'sand_coarse' | 'sand_medium' | 'sandy_loam' | 'loam' | 'clay';

export interface SepticCalcInput {
  residentsCount: number;
  waterTableDepthM: number;
  soilType: SepticSoilType;
  dailyLitersPerPerson?: number;
}

export interface SepticCalcResult {
  dailyFlowM3: number;
  totalWorkingVolumeM3: number;
  chambersCount: 1 | 2 | 3;
  chamberVolumesM3: number[];
  soilAbsorptionLPerM2Day: number;
  filtrationAreaM2: number;
  drainagePipeLengthM: number;
  isDrainageWellAllowed: boolean;
  concreteRingsPlan: {
    ringsPerChamber: number[];
    wellsCount: number;
    ringType: string;
  };
  sanitaryNorms: {
    distanceToHouseM: number;
    distanceToWellM: number;
    distanceToFenceM: number;
  };
  recommendations: string[];
  warning?: string;
}

const SOIL_ABSORPTION_RATES: Record<SepticSoilType, { rate: number; name: string }> = {
  sand_coarse: { rate: 80, name: 'Песок крупный и гравелистый' },
  sand_medium: { rate: 60, name: 'Песок средней крупности' },
  sandy_loam: { rate: 25, name: 'Супесь' },
  loam: { rate: 12, name: 'Суглинок' },
  clay: { rate: 0, name: 'Глина тяжелая / водоупор' }
};

/**
 * Расчет полезного объема септика и сооружений подземной фильтрации
 * по СП 32.13330.2018 (п. 9.2.13–9.2.15), СТО НОПРИМ 2.17.176-2015 и СП 53.13330.2019.
 */
export function calculateSepticVolume(input: SepticCalcInput): SepticCalcResult {
  const dailyLiters = input.dailyLitersPerPerson || 200;
  const baseVolume = calculateSepticWorkingVolume(input.residentsCount, dailyLiters);

  const soilInfo = SOIL_ABSORPTION_RATES[input.soilType] || SOIL_ABSORPTION_RATES.sandy_loam;
  const absorptionRate = soilInfo.rate;

  let filtrationAreaM2 = 0;
  let drainagePipeLengthM = 0;

  if (absorptionRate > 0) {
    filtrationAreaM2 = Math.round(((baseVolume.dailyFlowM3 * 1000) / absorptionRate) * 10) / 10;
    // При ширине дренажной траншеи 0.8 м с щебеночной подушкой 200 мм:
    drainagePipeLengthM = Math.round((filtrationAreaM2 / 0.8) * 10) / 10;
  }

  // Фильтрующий колодец разрешен при УГВ >= 2.5–3.0 м (дно колодца на глубине ~2 м должно быть на 1 м выше УГВ)
  // и в песчаных или супесчаных грунтах
  const isDrainageWellAllowed =
    input.waterTableDepthM >= 2.5 &&
    (input.soilType === 'sand_coarse' || input.soilType === 'sand_medium' || input.soilType === 'sandy_loam');

  // Расчет ж/б колец КС 15.9 (диаметр 1.5 м, высота 0.9 м, объем 1.59 м³ полезного с учетом переливов ~1.2 м³)
  const ringsPerChamber = baseVolume.chamberVolumes.map((vol) => Math.max(2, Math.ceil(vol / 1.2)));

  // Санитарно-защитные зоны СП 53.13330.2019
  const distanceToWell = input.soilType === 'clay' || input.soilType === 'loam' ? 20 : 35;
  const sanitaryNorms = {
    distanceToHouseM: 5,
    distanceToWellM: distanceToWell,
    distanceToFenceM: 1
  };

  const recommendations: string[] = [];
  let warning: string | undefined;

  recommendations.push(
    `Суточный приток стоков для ${input.residentsCount} чел.: ${baseVolume.dailyFlowM3} м³/сут. Нормативное 3-суточное отстаивание требует рабочего объёма не менее ${baseVolume.totalVolumeM3} м³.`
  );

  if (baseVolume.chambersCount === 1) {
    recommendations.push('Допускается 1-камерный септик (суточный расход менее 1 м³/сут по п. 9.2.13.3 СП 32.13330).');
  } else if (baseVolume.chambersCount === 2) {
    recommendations.push(`Рекомендуется 2-камерный септик: 1-я камера (септик-отстойник) ${baseVolume.chamberVolumes[0]} м³, 2-я камера ${baseVolume.chamberVolumes[1]} м³.`);
  } else {
    recommendations.push(`Рекомендуется 3-камерный септик с соотношением объемов 50% / 25% / 25% для качественного осветления стоков.`);
  }

  if (input.soilType === 'clay') {
    warning = 'Глинистый водоупорный грунт не впитывает воду (коэффициент фильтрации близок к нулю). Почвенная фильтрация невозможна! Требуется станция глубокой биологической очистки (АУ) со сбросом обеззараженной воды на рельеф или в канаву.';
  } else if (input.waterTableDepthM < 2.0) {
    warning = `Высокий уровень грунтовых вод (${input.waterTableDepthM} м). Монтаж стандартных сборных колец без гидроизоляции приведет к затоплению септика. Рекомендуется монолитный пластиковый герметичный септик с якорением и поверхностное насыпное поле фильтрации с насосом.`;
  } else if (isDrainageWellAllowed && filtrationAreaM2 <= 12) {
    recommendations.push(`Благодаря низкому УГВ и песчаному основанию вместо траншей поля фильтрации можно применить фильтрующий колодец диаметром 1.5 м.`);
  } else {
    recommendations.push(`Требуется дренажное поле рассеивания площадью не менее ${filtrationAreaM2} м² (суммарная длина перфорированных труб ${drainagePipeLengthM} м).`);
  }

  return {
    dailyFlowM3: baseVolume.dailyFlowM3,
    totalWorkingVolumeM3: baseVolume.totalVolumeM3,
    chambersCount: baseVolume.chambersCount,
    chamberVolumesM3: baseVolume.chamberVolumes,
    soilAbsorptionLPerM2Day: absorptionRate,
    filtrationAreaM2,
    drainagePipeLengthM,
    isDrainageWellAllowed,
    concreteRingsPlan: {
      ringsPerChamber,
      wellsCount: baseVolume.chambersCount,
      ringType: 'КС 15.9 (Ø 1.5 м, h = 0.9 м)'
    },
    sanitaryNorms,
    recommendations,
    warning
  };
}
