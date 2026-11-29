/**
 * engineeringNorms.ts
 * Полная официальная нормативная база для инженерных строительных калькуляторов портала «СтройРасчёт».
 * Основано строго на действующих государственных стандартах и сводах правил РФ:
 * - СП 20.13330.2016 («Нагрузки и воздействия», Актуализированная редакция СНиП 2.01.07-85*)
 * - СП 22.13330.2016 («Основания зданий и сооружений», СНиП 2.02.01-83*)
 * - СП 131.13330.2020 («Строительная климатология», СНиП 23-01-99*)
 * - СП 50.13330.2012 («Тепловая защита зданий», СНиП 23-02-2003)
 * - ПУЭ (7-е издание, главы 1.3 и 7.1) + ГОСТ 31996-2012
 * - СП 32.13330.2018 («Канализация. Наружные сети и сооружения», СНиП 2.04.03-85)
 * - СП 60.13330.2020 («Отопление, вентиляция и кондиционирование воздуха») + СП 54.13330.2022
 * - ГОСТ 31360-2007, ГОСТ 31359-2007 (Ячеистый бетон автоклавного твердения)
 * - СП 17.13330.2017 («Кровли», СНиП II-26-76)
 * - СП 71.13330.2017 («Изоляционные и отделочные покрытия») + СП 29.13330.2011 («Полы»)
 */

// =============================================================================
// 1. СП 20.13330.2016: Снеговые нагрузки РФ (Таблица 10.1)
// =============================================================================

export interface SnowRegionNorm {
  region: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII';
  normativeSgKPa: number; // Нормативный вес снегового покрова земли Sg, кПа
  normativeSgKgM2: number; // Нормативный вес Sg в кгс/м²
  designSgKPa: number; // Расчетное значение с коэффициентом надежности gamma_f = 1.4 (кПа)
  designSgKgM2: number; // Расчетное значение в кгс/м²
  description: string;
}

export const SNOW_REGIONS_SP20: Record<string, SnowRegionNorm> = {
  I: { region: 'I', normativeSgKPa: 0.5, normativeSgKgM2: 50, designSgKPa: 0.7, designSgKgM2: 70, description: 'Юг РФ, побережье Черного моря, Астрахань' },
  II: { region: 'II', normativeSgKPa: 1.0, normativeSgKgM2: 100, designSgKPa: 1.4, designSgKgM2: 140, description: 'Ростов-на-Дону, Волгоград, Красноярск, Иркутск' },
  III: { region: 'III', normativeSgKPa: 1.5, normativeSgKgM2: 150, designSgKPa: 2.1, designSgKgM2: 210, description: 'Москва, МО, Санкт-Петербург, Воронеж, Тюмень' },
  IV: { region: 'IV', normativeSgKPa: 2.0, normativeSgKgM2: 200, designSgKPa: 2.8, designSgKgM2: 280, description: 'Казань, Самара, Нижний Новгород, Екатеринбург, Новосибирск' },
  V: { region: 'V', normativeSgKPa: 2.5, normativeSgKgM2: 250, designSgKPa: 3.5, designSgKgM2: 350, description: 'Пермь, Уфа, Киров, Архангельск, Вологда' },
  VI: { region: 'VI', normativeSgKPa: 3.0, normativeSgKgM2: 300, designSgKPa: 4.2, designSgKgM2: 420, description: 'Северные и предгорные районы Урала и Сибири' },
  VII: { region: 'VII', normativeSgKPa: 3.5, normativeSgKgM2: 350, designSgKPa: 4.9, designSgKgM2: 490, description: 'Камчатка, Сахалин (равнинные участки)' },
  VIII: { region: 'VIII', normativeSgKPa: 4.0, normativeSgKgM2: 400, designSgKPa: 5.6, designSgKgM2: 560, description: 'Высокогорные и экстремально снежные зоны' }
};

/**
 * Коэффициент перехода от веса снегового покрова земли к нагрузке на покрытие (mu)
 * по СП 20.13330.2016 (Приложение Б, схема Б.1 для односкатных и двускатных кровель):
 * - при alpha <= 30 град: mu = 1.0
 * - при 30 < alpha < 60 град: mu = (60 - alpha) / 30
 * - при alpha >= 60 град: mu = 0 (снег скатывается, нагрузка не учитывается)
 */
export function getSnowSlopeFactorMu(slopeAngleDeg: number): number {
  if (slopeAngleDeg <= 30) return 1.0;
  if (slopeAngleDeg >= 60) return 0.0;
  return Math.max(0, (60 - slopeAngleDeg) / 30);
}

// =============================================================================
// 2. СП 22.13330.2016 и СП 131.13330.2020: Глубина промерзания и климатология
// =============================================================================

export interface SoilFrostCoefficient {
  type: string;
  name: string;
  d0: number; // Нормативный коэффициент типа грунта d0 (м) по п. 5.5.3 СП 22.13330.2016
  description: string;
}

export const SOIL_FROST_COEFFICIENTS: Record<string, SoilFrostCoefficient> = {
  clay_loam: {
    type: 'clay_loam',
    name: 'Суглинки и глины',
    d0: 0.23,
    description: 'Наиболее распространенный пучинистый грунт средней полосы РФ'
  },
  sandy_loam: {
    type: 'sandy_loam',
    name: 'Супеси, пески мелкие и пылеватые',
    d0: 0.28,
    description: 'Пылеватые и мелкие пески с умеренной пучинистостью'
  },
  sand_medium_coarse: {
    type: 'sand_medium_coarse',
    name: 'Пески гравелистые, крупные и средней крупности',
    d0: 0.30,
    description: 'Непучинистые или слабопучинистые песчаные грунты'
  },
  coarse_gravel: {
    type: 'coarse_gravel',
    name: 'Крупнообломочные грунты',
    d0: 0.34,
    description: 'Щебень, гравий, скальные обломки'
  }
};

export interface RussianCityClimateData {
  city: string;
  region: string;
  snowRegion: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII' | 'VIII';
  Mt: number; // Сумма абсолютных значений среднемесячных отрицательных температур (СП 131.13330)
  tExtColdestFiveDays: number; // Расчетная температура наружного воздуха холодной пятидневки обеспеченностью 0.92, °C
  tHeatingPeriodAvg: number; // Средняя температура периода со среднесуточной t <= 8 °C, °C
  durationHeatingPeriodDays: number; // Продолжительность отопительного периода, суток
  GSOP: number; // Градусо-сутки отопительного периода для жилых помещений (t_int = 20 °C)
}

export const RUSSIAN_CITIES_CLIMATE: Record<string, RussianCityClimateData> = {
  moscow: {
    city: 'Москва',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 23.0,
    tExtColdestFiveDays: -25,
    tHeatingPeriodAvg: -2.2,
    durationHeatingPeriodDays: 205,
    GSOP: 4551
  },
  saint_petersburg: {
    city: 'Санкт-Петербург',
    region: 'Северо-Западный ФО',
    snowRegion: 'III',
    Mt: 18.3,
    tExtColdestFiveDays: -24,
    tHeatingPeriodAvg: -1.3,
    durationHeatingPeriodDays: 211,
    GSOP: 4494
  },
  kazan: {
    city: 'Казань',
    region: 'Приволжский ФО',
    snowRegion: 'IV',
    Mt: 38.7,
    tExtColdestFiveDays: -30,
    tHeatingPeriodAvg: -4.7,
    durationHeatingPeriodDays: 210,
    GSOP: 5187
  },
  nizhny_novgorod: {
    city: 'Нижний Новгород',
    region: 'Приволжский ФО',
    snowRegion: 'IV',
    Mt: 39.8,
    tExtColdestFiveDays: -29,
    tHeatingPeriodAvg: -3.6,
    durationHeatingPeriodDays: 209,
    GSOP: 4932
  },
  samara: {
    city: 'Самара',
    region: 'Приволжский ФО',
    snowRegion: 'IV',
    Mt: 44.9,
    tExtColdestFiveDays: -28,
    tHeatingPeriodAvg: -4.8,
    durationHeatingPeriodDays: 200,
    GSOP: 4960
  },
  ufa: {
    city: 'Уфа',
    region: 'Приволжский ФО',
    snowRegion: 'V',
    Mt: 61.2,
    tExtColdestFiveDays: -33,
    tHeatingPeriodAvg: -5.4,
    durationHeatingPeriodDays: 213,
    GSOP: 5410
  },
  yekaterinburg: {
    city: 'Екатеринбург',
    region: 'Уральский ФО',
    snowRegion: 'IV',
    Mt: 46.3,
    tExtColdestFiveDays: -32,
    tHeatingPeriodAvg: -5.4,
    durationHeatingPeriodDays: 221,
    GSOP: 5613
  },
  chelyabinsk: {
    city: 'Челябинск',
    region: 'Уральский ФО',
    snowRegion: 'III',
    Mt: 50.1,
    tExtColdestFiveDays: -32,
    tHeatingPeriodAvg: -5.7,
    durationHeatingPeriodDays: 216,
    GSOP: 5551
  },
  novosibirsk: {
    city: 'Новосибирск',
    region: 'Сибирский ФО',
    snowRegion: 'IV',
    Mt: 63.3,
    tExtColdestFiveDays: -37,
    tHeatingPeriodAvg: -7.7,
    durationHeatingPeriodDays: 222,
    GSOP: 6150
  },
  krasnoyarsk: {
    city: 'Красноярск',
    region: 'Сибирский ФО',
    snowRegion: 'II',
    Mt: 58.0,
    tExtColdestFiveDays: -37,
    tHeatingPeriodAvg: -6.1,
    durationHeatingPeriodDays: 228,
    GSOP: 5951
  },
  omsk: {
    city: 'Омск',
    region: 'Сибирский ФО',
    snowRegion: 'IV',
    Mt: 62.5,
    tExtColdestFiveDays: -35,
    tHeatingPeriodAvg: -7.5,
    durationHeatingPeriodDays: 216,
    GSOP: 5940
  },
  perm: {
    city: 'Пермь',
    region: 'Приволжский ФО',
    snowRegion: 'V',
    Mt: 47.8,
    tExtColdestFiveDays: -33,
    tHeatingPeriodAvg: -5.1,
    durationHeatingPeriodDays: 223,
    GSOP: 5597
  },
  voronezh: {
    city: 'Воронеж',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 26.5,
    tExtColdestFiveDays: -24,
    tHeatingPeriodAvg: -2.3,
    durationHeatingPeriodDays: 191,
    GSOP: 4260
  },
  volgograd: {
    city: 'Волгоград',
    region: 'Южный ФО',
    snowRegion: 'II',
    Mt: 24.2,
    tExtColdestFiveDays: -24,
    tHeatingPeriodAvg: -2.0,
    durationHeatingPeriodDays: 178,
    GSOP: 3916
  },
  rostov_on_don: {
    city: 'Ростов-на-Дону',
    region: 'Южный ФО',
    snowRegion: 'II',
    Mt: 8.2,
    tExtColdestFiveDays: -20,
    tHeatingPeriodAvg: 0.1,
    durationHeatingPeriodDays: 166,
    GSOP: 3303
  },
  krasnodar: {
    city: 'Краснодар',
    region: 'Южный ФО',
    snowRegion: 'II',
    Mt: 4.5,
    tExtColdestFiveDays: -17,
    tHeatingPeriodAvg: 2.8,
    durationHeatingPeriodDays: 149,
    GSOP: 2563
  },
  sochi: {
    city: 'Сочи',
    region: 'Южный ФО',
    snowRegion: 'I',
    Mt: 0.0,
    tExtColdestFiveDays: -4,
    tHeatingPeriodAvg: 6.9,
    durationHeatingPeriodDays: 121,
    GSOP: 1585
  },
  arkhangelsk: {
    city: 'Архангельск',
    region: 'Северо-Западный ФО',
    snowRegion: 'V',
    Mt: 43.1,
    tExtColdestFiveDays: -31,
    tHeatingPeriodAvg: -3.8,
    durationHeatingPeriodDays: 244,
    GSOP: 5807
  },
  tyumen: {
    city: 'Тюмень',
    region: 'Уральский ФО',
    snowRegion: 'III',
    Mt: 57.4,
    tExtColdestFiveDays: -35,
    tHeatingPeriodAvg: -6.4,
    durationHeatingPeriodDays: 216,
    GSOP: 5702
  },
  vladivostok: {
    city: 'Владивосток',
    region: 'Дальневосточный ФО',
    snowRegion: 'II',
    Mt: 22.4,
    tExtColdestFiveDays: -22,
    tHeatingPeriodAvg: -3.8,
    durationHeatingPeriodDays: 196,
    GSOP: 4665
  },
  khabarovsk: {
    city: 'Хабаровск',
    region: 'Дальневосточный ФО',
    snowRegion: 'II',
    Mt: 55.4,
    tExtColdestFiveDays: -31,
    tHeatingPeriodAvg: -8.8,
    durationHeatingPeriodDays: 208,
    GSOP: 5990
  },
  irkutsk: {
    city: 'Иркутск',
    region: 'Сибирский ФО',
    snowRegion: 'II',
    Mt: 60.3,
    tExtColdestFiveDays: -36,
    tHeatingPeriodAvg: -7.5,
    durationHeatingPeriodDays: 240,
    GSOP: 6600
  },
  barnaul: {
    city: 'Барнаул',
    region: 'Сибирский ФО',
    snowRegion: 'V',
    Mt: 60.8,
    tExtColdestFiveDays: -36,
    tHeatingPeriodAvg: -7.0,
    durationHeatingPeriodDays: 217,
    GSOP: 5859
  },
  tomsk: {
    city: 'Томск',
    region: 'Сибирский ФО',
    snowRegion: 'V',
    Mt: 64.8,
    tExtColdestFiveDays: -37,
    tHeatingPeriodAvg: -7.5,
    durationHeatingPeriodDays: 232,
    GSOP: 6380
  },
  kemerovo: {
    city: 'Кемерово',
    region: 'Сибирский ФО',
    snowRegion: 'IV',
    Mt: 64.2,
    tExtColdestFiveDays: -37,
    tHeatingPeriodAvg: -7.3,
    durationHeatingPeriodDays: 226,
    GSOP: 6170
  },
  novokuznetsk: {
    city: 'Новокузнецк',
    region: 'Сибирский ФО',
    snowRegion: 'IV',
    Mt: 62.5,
    tExtColdestFiveDays: -36,
    tHeatingPeriodAvg: -7.0,
    durationHeatingPeriodDays: 221,
    GSOP: 5967
  },
  saratov: {
    city: 'Саратов',
    region: 'Приволжский ФО',
    snowRegion: 'III',
    Mt: 34.2,
    tExtColdestFiveDays: -25,
    tHeatingPeriodAvg: -3.6,
    durationHeatingPeriodDays: 196,
    GSOP: 4626
  },
  tolyatti: {
    city: 'Тольятти',
    region: 'Приволжский ФО',
    snowRegion: 'IV',
    Mt: 43.5,
    tExtColdestFiveDays: -28,
    tHeatingPeriodAvg: -4.5,
    durationHeatingPeriodDays: 203,
    GSOP: 4974
  },
  izhevsk: {
    city: 'Ижевск',
    region: 'Приволжский ФО',
    snowRegion: 'V',
    Mt: 48.2,
    tExtColdestFiveDays: -32,
    tHeatingPeriodAvg: -4.9,
    durationHeatingPeriodDays: 221,
    GSOP: 5503
  },
  yaroslavl: {
    city: 'Ярославль',
    region: 'Центральный ФО',
    snowRegion: 'IV',
    Mt: 33.1,
    tExtColdestFiveDays: -28,
    tHeatingPeriodAvg: -2.7,
    durationHeatingPeriodDays: 217,
    GSOP: 4926
  },
  ryazan: {
    city: 'Рязань',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 27.8,
    tExtColdestFiveDays: -26,
    tHeatingPeriodAvg: -2.3,
    durationHeatingPeriodDays: 206,
    GSOP: 4594
  },
  penza: {
    city: 'Пенза',
    region: 'Приволжский ФО',
    snowRegion: 'IV',
    Mt: 36.6,
    tExtColdestFiveDays: -27,
    tHeatingPeriodAvg: -3.6,
    durationHeatingPeriodDays: 206,
    GSOP: 4862
  },
  naberezhnye_chelny: {
    city: 'Набережные Челны',
    region: 'Приволжский ФО',
    snowRegion: 'V',
    Mt: 43.2,
    tExtColdestFiveDays: -31,
    tHeatingPeriodAvg: -4.9,
    durationHeatingPeriodDays: 213,
    GSOP: 5304
  },
  lipetsk: {
    city: 'Липецк',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 27.4,
    tExtColdestFiveDays: -25,
    tHeatingPeriodAvg: -2.5,
    durationHeatingPeriodDays: 198,
    GSOP: 4455
  },
  tula: {
    city: 'Тула',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 26.2,
    tExtColdestFiveDays: -25,
    tHeatingPeriodAvg: -2.4,
    durationHeatingPeriodDays: 207,
    GSOP: 4637
  },
  kirov: {
    city: 'Киров',
    region: 'Приволжский ФО',
    snowRegion: 'V',
    Mt: 44.8,
    tExtColdestFiveDays: -32,
    tHeatingPeriodAvg: -4.3,
    durationHeatingPeriodDays: 226,
    GSOP: 5492
  },
  cheboksary: {
    city: 'Чебоксары',
    region: 'Приволжский ФО',
    snowRegion: 'IV',
    Mt: 40.5,
    tExtColdestFiveDays: -30,
    tHeatingPeriodAvg: -4.1,
    durationHeatingPeriodDays: 212,
    GSOP: 5110
  },
  kursk: {
    city: 'Курск',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 21.6,
    tExtColdestFiveDays: -23,
    tHeatingPeriodAvg: -1.7,
    durationHeatingPeriodDays: 195,
    GSOP: 4232
  },
  tver: {
    city: 'Тверь',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 26.8,
    tExtColdestFiveDays: -27,
    tHeatingPeriodAvg: -2.0,
    durationHeatingPeriodDays: 215,
    GSOP: 4730
  },
  bryansk: {
    city: 'Брянск',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 19.5,
    tExtColdestFiveDays: -23,
    tHeatingPeriodAvg: -1.4,
    durationHeatingPeriodDays: 199,
    GSOP: 4259
  },
  belgorod: {
    city: 'Белгород',
    region: 'Центральный ФО',
    snowRegion: 'II',
    Mt: 17.6,
    tExtColdestFiveDays: -22,
    tHeatingPeriodAvg: -1.4,
    durationHeatingPeriodDays: 187,
    GSOP: 4002
  },
  vladimir: {
    city: 'Владимир',
    region: 'Центральный ФО',
    snowRegion: 'IV',
    Mt: 31.5,
    tExtColdestFiveDays: -27,
    tHeatingPeriodAvg: -2.7,
    durationHeatingPeriodDays: 213,
    GSOP: 4835
  },
  kaluga: {
    city: 'Калуга',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 24.5,
    tExtColdestFiveDays: -25,
    tHeatingPeriodAvg: -2.0,
    durationHeatingPeriodDays: 207,
    GSOP: 4554
  },
  orel: {
    city: 'Орёл',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 23.4,
    tExtColdestFiveDays: -24,
    tHeatingPeriodAvg: -2.1,
    durationHeatingPeriodDays: 201,
    GSOP: 4442
  },
  smolensk: {
    city: 'Смоленск',
    region: 'Центральный ФО',
    snowRegion: 'III',
    Mt: 20.8,
    tExtColdestFiveDays: -24,
    tHeatingPeriodAvg: -1.5,
    durationHeatingPeriodDays: 213,
    GSOP: 4580
  },
  vologda: {
    city: 'Вологда',
    region: 'Северо-Западный ФО',
    snowRegion: 'IV',
    Mt: 37.0,
    tExtColdestFiveDays: -30,
    tHeatingPeriodAvg: -3.0,
    durationHeatingPeriodDays: 226,
    GSOP: 5198
  },
  cherepovets: {
    city: 'Череповец',
    region: 'Северо-Западный ФО',
    snowRegion: 'IV',
    Mt: 34.5,
    tExtColdestFiveDays: -29,
    tHeatingPeriodAvg: -2.8,
    durationHeatingPeriodDays: 223,
    GSOP: 5084
  },
  murmansk: {
    city: 'Мурманск',
    region: 'Северо-Западный ФО',
    snowRegion: 'V',
    Mt: 32.8,
    tExtColdestFiveDays: -27,
    tHeatingPeriodAvg: -2.4,
    durationHeatingPeriodDays: 275,
    GSOP: 6160
  },
  petrozavodsk: {
    city: 'Петрозаводск',
    region: 'Северо-Западный ФО',
    snowRegion: 'IV',
    Mt: 27.6,
    tExtColdestFiveDays: -27,
    tHeatingPeriodAvg: -1.8,
    durationHeatingPeriodDays: 232,
    GSOP: 5058
  },
  stavropol: {
    city: 'Ставрополь',
    region: 'Северо-Кавказский ФО',
    snowRegion: 'II',
    Mt: 7.2,
    tExtColdestFiveDays: -18,
    tHeatingPeriodAvg: 0.8,
    durationHeatingPeriodDays: 167,
    GSOP: 3206
  },
  astrakhan: {
    city: 'Астрахань',
    region: 'Южный ФО',
    snowRegion: 'I',
    Mt: 12.5,
    tExtColdestFiveDays: -20,
    tHeatingPeriodAvg: -0.6,
    durationHeatingPeriodDays: 163,
    GSOP: 3358
  },
  kaliningrad: {
    city: 'Калининград',
    region: 'Северо-Западный ФО',
    snowRegion: 'II',
    Mt: 6.4,
    tExtColdestFiveDays: -18,
    tHeatingPeriodAvg: 1.5,
    durationHeatingPeriodDays: 187,
    GSOP: 3460
  }
};

/**
 * Коэффициент теплового режима здания kh по СП 22.13330.2016 (Таблица 5.2):
 * Учитывает снижение глубины промерзания за счет тепла здания.
 */
export const BUILDING_THERMAL_KH: Record<string, { label: string; kh: number }> = {
  unheated: { label: 'Неотапливаемое сооружение / открытый грунт', kh: 1.1 },
  insulated_floor: { label: 'Отапливаемое с полами по лагам / утеплителю', kh: 0.8 },
  slab_ground: { label: 'Отапливаемое с полами по грунту (плита, теплый пол)', kh: 0.5 },
  basement: { label: 'Отапливаемое с отапливаемым цоколем / подвалом', kh: 0.4 }
};

/**
 * Расчет нормативной и расчетной глубины промерзания по СП 22.13330.2016:
 * d_fn = d0 * sqrt(Mt)
 * d_f = kh * d_fn
 */
export function calculateFrostDepthMeters(d0: number, Mt: number, kh: number = 1.0): { d_fn: number; d_f: number } {
  const d_fn = d0 * Math.sqrt(Math.max(0, Mt));
  const d_f = d_fn * kh;
  return {
    d_fn: Math.round(d_fn * 100) / 100,
    d_f: Math.round(d_f * 100) / 100
  };
}

// =============================================================================
// 3. СП 50.13330.2012: Теплоизоляция и строительные материалы
// =============================================================================

export interface ThermalMaterial {
  id: string;
  name: string;
  densityKgM3: number; // Плотность, кг/м³
  lambdaB: number; // Коэффициент теплопроводности в условиях эксплуатации Б (СП 50.13330 Приложение Т), Вт/(м·°C)
  category: 'structural' | 'insulation' | 'finish';
}

export const THERMAL_MATERIALS: Record<string, ThermalMaterial> = {
  gazobeton_d400: { id: 'gazobeton_d400', name: 'Газобетон D400 автоклавный', densityKgM3: 400, lambdaB: 0.13, category: 'structural' },
  gazobeton_d500: { id: 'gazobeton_d500', name: 'Газобетон D500 автоклавный', densityKgM3: 500, lambdaB: 0.16, category: 'structural' },
  ceramic_brick_hollow: { id: 'ceramic_brick_hollow', name: 'Кирпич керамический пустотелый', densityKgM3: 1400, lambdaB: 0.52, category: 'structural' },
  ceramic_brick_solid: { id: 'ceramic_brick_solid', name: 'Кирпич керамический полнотелый', densityKgM3: 1800, lambdaB: 0.70, category: 'structural' },
  silicate_brick: { id: 'silicate_brick', name: 'Кирпич силикатный', densityKgM3: 1900, lambdaB: 0.81, category: 'structural' },
  timber_pine: { id: 'timber_pine', name: 'Брус сосновый (поперек волокон)', densityKgM3: 500, lambdaB: 0.15, category: 'structural' },
  reinforced_concrete: { id: 'reinforced_concrete', name: 'Железобетон монолитный', densityKgM3: 2500, lambdaB: 2.04, category: 'structural' },
  mineral_wool: { id: 'mineral_wool', name: 'Минераловатный утеплитель (базальт)', densityKgM3: 100, lambdaB: 0.042, category: 'insulation' },
  expanded_polystyrene: { id: 'expanded_polystyrene', name: 'Пенополистирол фасадный (ППС / ПСБ-С)', densityKgM3: 25, lambdaB: 0.039, category: 'insulation' },
  extruded_polystyrene: { id: 'extruded_polystyrene', name: 'Экструдированный пенополистирол (XPS)', densityKgM3: 35, lambdaB: 0.034, category: 'insulation' },
  pir_board: { id: 'pir_board', name: 'PIR плита теплоизоляционная', densityKgM3: 32, lambdaB: 0.024, category: 'insulation' },
  cement_plaster: { id: 'cement_plaster', name: 'Штукатурка цементно-песчаная', densityKgM3: 1800, lambdaB: 0.93, category: 'finish' },
  gypsum_plaster: { id: 'gypsum_plaster', name: 'Штукатурка гипсовая', densityKgM3: 1000, lambdaB: 0.35, category: 'finish' }
};

/**
 * Базовое требуемое сопротивление теплопередаче стены R_req по формуле (5.1) СП 50.13330.2012:
 * R_req = a * GSOP + b
 * Для наружных стен жилых зданий: a = 0.00035, b = 1.4
 */
export function calculateRequiredThermalResistance(GSOP: number): number {
  const rReq = 0.00035 * GSOP + 1.4;
  return Math.round(rReq * 100) / 100;
}

// =============================================================================
// 4. ПУЭ (7-е издание): Токовые нагрузки и сечения кабелей
// =============================================================================

export interface CablePermissibleCurrent {
  sectionMm2: number;
  copperClosedAirA: number; // Медь: в одной трубе/штробе (закрыто), А
  copperOpenAirA: number; // Медь: открыто в воздухе, А
  aluminumClosedAirA: number; // Алюминий: закрыто, А
  aluminumOpenAirA: number; // Алюминий: открыто, А
  recommendedBreakerA: number; // Рекомендуемый номинал автомата защиты, А
}

export const CABLE_CURRENT_RATINGS_PUE: CablePermissibleCurrent[] = [
  { sectionMm2: 1.5, copperClosedAirA: 19, copperOpenAirA: 23, aluminumClosedAirA: 0, aluminumOpenAirA: 0, recommendedBreakerA: 10 },
  { sectionMm2: 2.5, copperClosedAirA: 25, copperOpenAirA: 30, aluminumClosedAirA: 19, aluminumOpenAirA: 24, recommendedBreakerA: 16 },
  { sectionMm2: 4.0, copperClosedAirA: 35, copperOpenAirA: 41, aluminumClosedAirA: 28, aluminumOpenAirA: 32, recommendedBreakerA: 25 },
  { sectionMm2: 6.0, copperClosedAirA: 42, copperOpenAirA: 50, aluminumClosedAirA: 36, aluminumOpenAirA: 39, recommendedBreakerA: 32 },
  { sectionMm2: 10.0, copperClosedAirA: 55, copperOpenAirA: 80, aluminumClosedAirA: 42, aluminumOpenAirA: 60, recommendedBreakerA: 50 },
  { sectionMm2: 16.0, copperClosedAirA: 75, copperOpenAirA: 100, aluminumClosedAirA: 60, aluminumOpenAirA: 75, recommendedBreakerA: 63 }
];

export const ELECTRICAL_RESISTIVITY = {
  copper: 0.0175, // Ом * мм² / м (ГОСТ 31996-2012)
  aluminum: 0.0280 // Ом * мм² / м
};

/**
 * Расчет расчетного тока:
 * 1-фазная сеть (220/230 В): I = P / (U * cosPhi)
 * 3-фазная сеть (380/400 В): I = P / (sqrt(3) * U * cosPhi)
 */
export function calculateCircuitCurrent(powerWatts: number, voltageVolts: 220 | 230 | 380 | 400, cosPhi: number = 0.95): number {
  if (voltageVolts >= 380) {
    return powerWatts / (Math.sqrt(3) * voltageVolts * cosPhi);
  }
  return powerWatts / (voltageVolts * cosPhi);
}

/**
 * Расчет падения напряжения delta U (%):
 * 1Ф: deltaU = (2 * I * L * rho / S) * 100 / U
 * 3Ф: deltaU = (sqrt(3) * I * L * rho / S) * 100 / U
 */
export function calculateVoltageDropPercent(
  currentA: number,
  lengthMeters: number,
  sectionMm2: number,
  metal: 'copper' | 'aluminum',
  voltageVolts: 220 | 230 | 380 | 400
): number {
  const rho = ELECTRICAL_RESISTIVITY[metal];
  if (voltageVolts >= 380) {
    const deltaVolts = (Math.sqrt(3) * currentA * lengthMeters * rho) / sectionMm2;
    return (deltaVolts / voltageVolts) * 100;
  }
  const deltaVolts = (2 * currentA * lengthMeters * rho) / sectionMm2;
  return (deltaVolts / voltageVolts) * 100;
}

// =============================================================================
// 5. СП 32.13330.2018: Септики и локальные очистные сооружения (п. 9.2.13)
// =============================================================================

export interface SepticNorms {
  dailyWaterPerPersonLiters: number; // Норма суточного водоотведения на 1 чел (150-200 л)
  retentionDays: number; // Время отстаивания стоков (не менее 3 суток при расходе до 5 м³/сут)
}

export const SEPTIC_DEFAULT_NORMS: SepticNorms = {
  dailyWaterPerPersonLiters: 200,
  retentionDays: 3.0
};

export function calculateSepticWorkingVolume(personsCount: number, dailyLitersPerPerson: number = 200): {
  dailyFlowM3: number;
  totalVolumeM3: number;
  chambersCount: 1 | 2 | 3;
  chamberVolumes: number[];
} {
  const dailyFlowM3 = (personsCount * dailyLitersPerPerson) / 1000;
  const totalVolumeM3 = Math.round(dailyFlowM3 * 3.0 * 10) / 10;

  let chambersCount: 1 | 2 | 3 = 1;
  let chamberVolumes: number[] = [totalVolumeM3];

  if (dailyFlowM3 <= 1.0) {
    chambersCount = 1;
    chamberVolumes = [totalVolumeM3];
  } else if (dailyFlowM3 <= 10.0) {
    chambersCount = 2;
    chamberVolumes = [
      Math.round(totalVolumeM3 * 0.75 * 10) / 10,
      Math.round(totalVolumeM3 * 0.25 * 10) / 10
    ];
  } else {
    chambersCount = 3;
    chamberVolumes = [
      Math.round(totalVolumeM3 * 0.50 * 10) / 10,
      Math.round(totalVolumeM3 * 0.25 * 10) / 10,
      Math.round(totalVolumeM3 * 0.25 * 10) / 10
    ];
  }

  return { dailyFlowM3, totalVolumeM3, chambersCount, chamberVolumes };
}

// =============================================================================
// 6. СП 60.13330.2020 и СП 54.13330.2022: Вентиляция и воздухообмен
// =============================================================================

export const VENTILATION_EXHAUST_NORMS = {
  kitchenElectricM3h: 60, // Кухня с электроплитой
  kitchenGasM3h: 90, // Кухня с 4-конфорочной газовой плитой
  bathroomM3h: 25, // Ванная комната
  toiletM3h: 25, // Туалет раздельный
  combinedBathroomM3h: 50, // Совмещенный санузел
  livingRoomPerPersonM3h: 30, // Приток на 1 жильца
  livingRoomPerM2M3h: 3.0 // Приток на 1 м² жилой площади
};

// =============================================================================
// 7. СП 17.13330.2017: Кровельные уклоны и покрытия
// =============================================================================

export interface RoofingMaterialNorm {
  id: string;
  name: string;
  minSlopeDeg: number; // Минимальный уклон ската, град
  overlapLongitudinalMm: number; // Продольный нахлест, мм
  wastePercentGable: number; // Отход на подрезку двускатной кровли, %
  wastePercentHip: number; // Отход на подрезку вальмовой кровли, %
}

export const ROOFING_MATERIALS_SP17: Record<string, RoofingMaterialNorm> = {
  metallocherepica: { id: 'metallocherepica', name: 'Металлочерепица', minSlopeDeg: 14, overlapLongitudinalMm: 150, wastePercentGable: 7, wastePercentHip: 15 },
  profnastil: { id: 'profnastil', name: 'Профнастил кровельный (НС-35, С-21)', minSlopeDeg: 10, overlapLongitudinalMm: 200, wastePercentGable: 6, wastePercentHip: 12 },
  gibkaya_cherepica: { id: 'gibkaya_cherepica', name: 'Гибкая битумная черепица', minSlopeDeg: 12, overlapLongitudinalMm: 100, wastePercentGable: 5, wastePercentHip: 10 },
  shifer: { id: 'shifer', name: 'Волнистый шифер (хризотилцемент)', minSlopeDeg: 16, overlapLongitudinalMm: 150, wastePercentGable: 8, wastePercentHip: 15 },
  falcevaya: { id: 'falcevaya', name: 'Фальцевая кровля (сталь, цинк-титан)', minSlopeDeg: 7, overlapLongitudinalMm: 50, wastePercentGable: 5, wastePercentHip: 8 },
  natural_tile: { id: 'natural_tile', name: 'Керамическая / цементно-песчаная черепица', minSlopeDeg: 22, overlapLongitudinalMm: 80, wastePercentGable: 7, wastePercentHip: 12 }
};

// =============================================================================
// 8. ГОСТ 31360-2007: Газобетонные блоки автоклавного твердения
// =============================================================================

export interface AeratedBlockSize {
  id: string;
  name: string;
  lengthMm: number;
  heightMm: number;
  widthMm: number;
  volumeM3: number;
  blocksPerM3: number;
}

export const AERATED_BLOCK_SIZES: AeratedBlockSize[] = [
  { id: '600x200x300', name: '600 × 200 × 300 мм (несущие стены)', lengthMm: 600, heightMm: 200, widthMm: 300, volumeM3: 0.036, blocksPerM3: 27.78 },
  { id: '600x250x300', name: '600 × 250 × 300 мм (несущие стены)', lengthMm: 600, heightMm: 250, widthMm: 300, volumeM3: 0.045, blocksPerM3: 22.22 },
  { id: '600x250x375', name: '600 × 250 × 375 мм (энергоэффективные)', lengthMm: 600, heightMm: 250, widthMm: 375, volumeM3: 0.05625, blocksPerM3: 17.78 },
  { id: '600x250x400', name: '600 × 250 × 400 мм (без доп. утепления)', lengthMm: 600, heightMm: 250, widthMm: 400, volumeM3: 0.060, blocksPerM3: 16.67 },
  { id: '600x250x200', name: '600 × 250 × 200 мм (внутренние несущие)', lengthMm: 600, heightMm: 250, widthMm: 200, volumeM3: 0.030, blocksPerM3: 33.33 },
  { id: '625x250x300', name: '625 × 250 × 300 мм (несущие стены)', lengthMm: 625, heightMm: 250, widthMm: 300, volumeM3: 0.046875, blocksPerM3: 21.33 },
  { id: '625x250x375', name: '625 × 250 × 375 мм (энергоэффективные)', lengthMm: 625, heightMm: 250, widthMm: 375, volumeM3: 0.05859, blocksPerM3: 17.07 },
  { id: '625x250x400', name: '625 × 250 × 400 мм (без доп. утепления)', lengthMm: 625, heightMm: 250, widthMm: 400, volumeM3: 0.0625, blocksPerM3: 16.00 },
  { id: '600x250x100', name: '600 × 250 × 100 мм (перегородка)', lengthMm: 600, heightMm: 250, widthMm: 100, volumeM3: 0.015, blocksPerM3: 66.67 },
  { id: '600x250x150', name: '600 × 250 × 150 мм (перегородка усиленная)', lengthMm: 600, heightMm: 250, widthMm: 150, volumeM3: 0.0225, blocksPerM3: 44.44 }
];

export const AERATED_GLUE_NORM = {
  dryMixKgPerM3: 25, // Стандартный расход сухого клея при шве 2 мм: 25 кг (1 мешок) на 1 м³ кладки (ГОСТ 31357-2007)
  reinforcementRowsInterval: 4 // Армирование каждые 4 ряда кладки арматурой d8
};

// =============================================================================
// 9. СП 71.13330.2017: Плиточные клеи и затирка
// =============================================================================

export const TILE_ADHESIVE_CONSUMPTION: Record<number, number> = {
  4: 2.0, // Шпатель 4 мм -> 2.0 кг/м² (мозаика)
  6: 3.0, // Шпатель 6 мм -> 3.0 кг/м² (плитка до 20х20)
  8: 4.0, // Шпатель 8 мм -> 4.0 кг/м² (плитка до 30х30)
  10: 5.0, // Шпатель 10 мм -> 5.0 кг/м² (плитка до 60х60)
  12: 6.0 // Шпатель 12 мм -> 6.0 кг/м² (крупноформатный керамогранит)
};

/**
 * Расчет расхода затирки по формуле СП 71.13330.2017 / ГОСТ:
 * M = ((L + W) * H * D * rho) / (L * W) * 1.1 кг/м²
 * @param tileLengthMm длина плитки, мм
 * @param tileWidthMm ширина плитки, мм
 * @param tileThicknessMm толщина плитки, мм
 * @param jointWidthMm ширина межплиточного шва, мм
 * @param densityKgDm3 плотность затирки (цементная ~1.65, эпоксидная ~1.55)
 */
export function calculateGroutConsumptionKgM2(
  tileLengthMm: number,
  tileWidthMm: number,
  tileThicknessMm: number,
  jointWidthMm: number,
  densityKgDm3: number = 1.65
): number {
  if (tileLengthMm <= 0 || tileWidthMm <= 0) return 0;
  const rawKgM2 = ((tileLengthMm + tileWidthMm) * tileThicknessMm * jointWidthMm * densityKgDm3) / (tileLengthMm * tileWidthMm);
  return Math.round(rawKgM2 * 1.1 * 100) / 100;
}

// =============================================================================
// 10. СП 71.13330.2017: Шпаклёвка стен и потолков (стандарты Q1–Q4)
// =============================================================================

export type PuttyQualityLevel = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface PuttyQualityStandard {
  level: PuttyQualityLevel;
  name: string;
  description: string;
  targetFinish: string;
  defaultLayers: number;
  recommendedThicknessMm: number;
  primerLayers: number;
  sandingGrit: string;
}

export const PUTTY_QUALITY_STANDARDS: Record<PuttyQualityLevel, PuttyQualityStandard> = {
  Q1: {
    level: 'Q1',
    name: 'Q1 — Базовая заделка стыков',
    description: 'Заделка швов ГКЛ/ГВЛ с армирующей лентой и шпаклевание шляпок саморезов. Без сплошного выравнивания плоскости.',
    targetFinish: 'Под плитку, керамогранит, декоративные стеновые панели',
    defaultLayers: 1,
    recommendedThicknessMm: 1.0,
    primerLayers: 1,
    sandingGrit: 'Без шлифовки или грубая P80'
  },
  Q2: {
    level: 'Q2',
    name: 'Q2 — Стандартная подготовка',
    description: 'Заделка швов + сплошное базовое шпаклевание в 1 слой (до 1.0 мм). Допускаются мелкие риски глубиной до 0.5 мм.',
    targetFinish: 'Под тяжелые виниловые и флизелиновые обои, жидкие обои, штукатурку с зерном от 1 мм',
    defaultLayers: 1,
    recommendedThicknessMm: 1.0,
    primerLayers: 1,
    sandingGrit: 'P100 – P120'
  },
  Q3: {
    level: 'Q3',
    name: 'Q3 — Высококачественная подготовка',
    description: 'Заделка швов + стартовый слой + финишное шпаклевание в 2 слоя (суммарно 1.5–2 мм). Межслойная шлифовка.',
    targetFinish: 'Под тонкие гладкие обои, матовую интерьерную краску, тонкослойную венецианку',
    defaultLayers: 2,
    recommendedThicknessMm: 1.5,
    primerLayers: 2,
    sandingGrit: 'P150 – P180'
  },
  Q4: {
    level: 'Q4',
    name: 'Q4 — Премиум-подготовка',
    description: 'Полный цикл Q3 + ультратонкое сплошное шпаклевание готовой полимерной пастой под проявочный свет (лампа Лосева).',
    targetFinish: 'Под глянцевую краску, полуглянец, перламутр, металлики и скользящий свет',
    defaultLayers: 3,
    recommendedThicknessMm: 2.0,
    primerLayers: 3,
    sandingGrit: 'P240 – P320 (под проявочную лампу)'
  }
};

