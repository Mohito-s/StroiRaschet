import { VENTILATION_EXHAUST_NORMS } from '../../data/engineeringNorms';

export interface VentilationCalcInput {
  residentsCount: number;
  livingAreaM2: number;
  ceilingHeightM: number;
  kitchenType: 'electric' | 'gas';
  bathroomsCount: number;
  separateToiletsCount: number;
  ventilationType: 'natural' | 'mechanical';
}

export interface VentilationCalcResult {
  peopleFlowM3h: number;
  areaFlowM3h: number;
  exhaustFlowM3h: number;
  designFlowM3h: number;
  airExchangeRatePerHour: number;
  isAirRateSufficient: boolean;
  totalVolumeM3: number;
  recommendedVelocityMS: number;
  requiredDuctAreaM2: number;
  calculatedDuctDiameterMm: number;
  standardDuctDiameterMm: number;
  standardDuctsCount: number;
  recommendations: string[];
}

const STANDARD_DUCT_DIAMETERS = [100, 125, 150, 160, 200, 250];

/**
 * Расчет требуемого воздухообмена жилого дома и сечения вентиляционных каналов
 * по СП 60.13330.2020 («Отопление, вентиляция и кондиционирование воздуха») и СП 54.13330.2022.
 */
export function calculateVentilation(input: VentilationCalcInput): VentilationCalcResult {
  // 1. Приток по нормам на проживающих (СП 60.13330 п. 7.1.3: 30 м³/ч на человека)
  const peopleFlowM3h = input.residentsCount * VENTILATION_EXHAUST_NORMS.livingRoomPerPersonM3h;

  // 2. Приток по жилой площади (СП 54.13330 табл. 9.1: 3 м³/ч на 1 м² жилых комнат)
  const areaFlowM3h = Math.round(input.livingAreaM2 * VENTILATION_EXHAUST_NORMS.livingRoomPerM2M3h);

  // 3. Вытяжка из загрязненных зон
  const kitchenNorm = input.kitchenType === 'gas' ? VENTILATION_EXHAUST_NORMS.kitchenGasM3h : VENTILATION_EXHAUST_NORMS.kitchenElectricM3h;
  const bathNorm = input.bathroomsCount * VENTILATION_EXHAUST_NORMS.combinedBathroomM3h;
  const toiletNorm = input.separateToiletsCount * VENTILATION_EXHAUST_NORMS.toiletM3h;
  const exhaustFlowM3h = kitchenNorm + bathNorm + toiletNorm;

  // Базовый расчетный расход по максимуму из трех балансов
  let designFlow = Math.max(peopleFlowM3h, areaFlowM3h, exhaustFlowM3h);

  // 4. Проверка по санитарной кратности воздухообмена (не менее 0.35 1/ч общего объема жилья)
  // Ориентировочный полный объем здания с учетом подсобных помещений (~1.25 к жилой площади)
  const totalVolumeM3 = Math.round(input.livingAreaM2 * 1.25 * input.ceilingHeightM);
  let airExchangeRate = totalVolumeM3 > 0 ? designFlow / totalVolumeM3 : 0;

  if (airExchangeRate < 0.35 && totalVolumeM3 > 0) {
    designFlow = Math.round(totalVolumeM3 * 0.35);
    airExchangeRate = 0.35;
  }

  // 5. Расчет сечения магистральных воздуховодов
  // Скорость воздуха: естественная тяга 1.0–1.2 м/с, механическая (бесшумная) 3.0 м/с
  const velocity = input.ventilationType === 'natural' ? 1.2 : 3.0;
  // S = L / (3600 * v)
  const requiredDuctAreaM2 = designFlow / (3600 * velocity);

  // Диаметр одного суммарного круглого воздуховода: D = sqrt(4 * S / PI)
  const calcDiameterMm = Math.round(Math.sqrt((4 * requiredDuctAreaM2) / Math.PI) * 1000);

  // Подбор стандартных типоразмеров воздуховодов (СП 60.13330)
  // Для естественной вентиляции часто используются каналы 125 или 160 мм
  let standardDuctDiameter = 125;
  for (const d of STANDARD_DUCT_DIAMETERS) {
    if (d >= calcDiameterMm) {
      standardDuctDiameter = d;
      break;
    }
    standardDuctDiameter = d;
  }

  // Сколько каналов стандартного диаметра 125/160 мм потребуется для естественной вытяжки
  const singleChannelCapacityM3h = 3600 * velocity * ((Math.PI * Math.pow(0.125, 2)) / 4);
  const standardDuctsCount = Math.max(1, Math.ceil(designFlow / singleChannelCapacityM3h));

  const recommendations: string[] = [];
  recommendations.push(
    `Нормативный воздухообмен дома: ${designFlow} м³/ч (лимитирует: ${
      designFlow === exhaustFlowM3h ? 'вытяжка из кухни и санузлов' : designFlow === areaFlowM3h ? 'норма по площади комнат' : 'потребность проживающих'
    }).`
  );

  if (input.ventilationType === 'natural') {
    recommendations.push(
      `Для естественной вентиляции при скорости воздуха ${velocity} м/с требуется ${standardDuctsCount} отдельных вертикальных вентшахты диаметром 125 мм (или 1 общая труба диаметром не менее ${calcDiameterMm} мм).`
    );
    recommendations.push('Естественная вентиляция работает стабильно только при перепаде высот от решетки до оголовка трубы от 3 метров и при температуре наружного воздуха ниже +10 °C. Летом требуется принудительный подпор.');
  } else {
    recommendations.push(
      `Для приточно-вытяжной механической установки рекомендуется магистральный воздуховод Ø${standardDuctDiameter} мм при комфортной бесшумной скорости потока ${velocity} м/с.`
    );
  }

  return {
    peopleFlowM3h,
    areaFlowM3h,
    exhaustFlowM3h,
    designFlowM3h: designFlow,
    airExchangeRatePerHour: Math.round(airExchangeRate * 100) / 100,
    isAirRateSufficient: airExchangeRate >= 0.35,
    totalVolumeM3,
    recommendedVelocityMS: velocity,
    requiredDuctAreaM2: Math.round(requiredDuctAreaM2 * 10000) / 10000,
    calculatedDuctDiameterMm: calcDiameterMm,
    standardDuctDiameterMm: standardDuctDiameter,
    standardDuctsCount,
    recommendations
  };
}
