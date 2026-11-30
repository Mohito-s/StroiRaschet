import { describe, it, expect } from 'vitest';
import {
  RUSSIAN_CITIES_CLIMATE,
  SNOW_REGIONS_SP20,
  getSnowSlopeFactorMu
} from '../src/data/engineeringNorms';
import { calculateSnowRafter } from '../src/lib/calc/snowRafter';

/**
 * Верификация pSEO-данных «снеговая нагрузка + город» по СП 20.13330.2016:
 * - каждому городу назначен снеговой район I–VIII;
 * - таблица районов математически консистентна (Sg_расч = Sg_норм × 1.4; кг/м² = кПа × 100);
 * - контрольные примеры S0 = Sg · mu совпадают с Таблицей 10.1 и схемой Б.1.
 */
describe('pSEO: снеговая нагрузка по городам (СП 20.13330.2016)', () => {
  const cities = Object.entries(RUSSIAN_CITIES_CLIMATE);

  it('Каждый город имеет валидный снеговой район I–VIII из Таблицы 10.1', () => {
    for (const [slug, data] of cities) {
      expect(SNOW_REGIONS_SP20[data.snowRegion], `город ${slug} (${data.city})`).toBeDefined();
      expect(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']).toContain(data.snowRegion);
    }
  });

  it('Справочник районов консистентен: расчётное значение = нормативное × 1.4, кг/м² = кПа × 100', () => {
    for (const [, info] of Object.entries(SNOW_REGIONS_SP20)) {
      expect(info.designSgKPa).toBeCloseTo(info.normativeSgKPa * 1.4, 6);
      expect(info.normativeSgKgM2).toBeCloseTo(info.normativeSgKPa * 100, 6);
      expect(info.designSgKgM2).toBeCloseTo(info.designSgKPa * 100, 6);
    }
    // Контроль Таблицы 10.1: крайние значения Sg
    expect(SNOW_REGIONS_SP20.I.normativeSgKPa).toBe(0.5);
    expect(SNOW_REGIONS_SP20.VIII.normativeSgKPa).toBe(4.0);
  });

  it('Коэффициент mu по схеме Б.1: 1.0 до 30°, линейный спад 30–60°, 0 после 60°', () => {
    expect(getSnowSlopeFactorMu(0)).toBe(1.0);
    expect(getSnowSlopeFactorMu(25)).toBe(1.0);
    expect(getSnowSlopeFactorMu(30)).toBe(1.0);
    expect(getSnowSlopeFactorMu(45)).toBeCloseTo(0.5, 6);
    expect(getSnowSlopeFactorMu(55)).toBeCloseTo(1 / 6, 6);
    expect(getSnowSlopeFactorMu(60)).toBe(0);
    expect(getSnowSlopeFactorMu(75)).toBe(0);
  });

  it('Контрольный пример (Москва, III район): скат 25° даёт расчётную 210 кг/м², скат 45° — 105 кг/м²', () => {
    const base = {
      roofSlopeDeg: 25,
      rafterLengthM: 4.0,
      rafterStepM: 0.6,
      rafterWidthMm: 50,
      rafterHeightMm: 200,
      roofingType: 'metallocherepica' as const,
      hasInsulation: true
    };

    const flat = calculateSnowRafter({ ...base, region: 'III', roofSlopeDeg: 25 });
    expect(flat.groundSnowLoadKgM2).toBe(210); // 150 × 1.4
    expect(flat.slopeFactorMu).toBe(1.0);

    const steep = calculateSnowRafter({ ...base, region: 'III', roofSlopeDeg: 45 });
    expect(steep.slopeFactorMu).toBeCloseTo(0.5, 6);
    expect(steep.groundSnowLoadKgM2).toBe(210);
  });

  it('Расчёт для города корректно связывает район города и нагрузку на скат', () => {
    // Пермь — V район (Sg = 250, расчёт 350): скат 35° → mu = (60-35)/30
    const perm = cities.find(([, d]) => d.city === 'Пермь');
    expect(perm).toBeDefined();
    const permSnow = SNOW_REGIONS_SP20[perm![1].snowRegion];
    // mu в расчёте округляется до 2 знаков (как в таблице городской страницы)
    const mu35 = Math.round(getSnowSlopeFactorMu(35) * 100) / 100;
    const expectedDesign = Math.round(permSnow.designSgKgM2 * mu35);

    const res = calculateSnowRafter({
      region: perm![1].snowRegion,
      roofSlopeDeg: 35,
      rafterLengthM: 4.0,
      rafterStepM: 0.6,
      rafterWidthMm: 50,
      rafterHeightMm: 200,
      roofingType: 'metallocherepica',
      hasInsulation: true
    });
    expect(res.groundSnowLoadKgM2).toBe(permSnow.designSgKgM2);
    expect(Math.round(permSnow.designSgKgM2 * res.slopeFactorMu)).toBe(expectedDesign);
  });

  it('Slug-и городов уникальны и пригодны для URL', () => {
    const slugs = Object.keys(RUSSIAN_CITIES_CLIMATE);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9_]+$/);
    }
  });
});
