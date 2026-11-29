import { describe, it, expect } from 'vitest';
import { calculatePlitka } from '../src/lib/calc/plitka';

describe('calculatePlitka', () => {
  it('вычисляет керамогранит для пола 4х3 м (12 м²) формата 600х600 мм с прямой укладкой', () => {
    const res = calculatePlitka({
      surfaceType: 'floor',
      floorLengthM: 4.0,
      floorWidthM: 3.0,
      tileLengthMm: 600,
      tileWidthMm: 600,
      tileThicknessMm: 9,
      tilesPerBox: 4, // 1.44 м² в пачке
      pattern: 'straight',
      trowelNotchMm: 10, // зуб 10 мм
      jointWidthMm: 2.0,
      groutType: 'cement'
    });

    expect(res.netAreaM2).toBe(12.0);
    // С запасом 7%: 12 * 1.07 = 12.84 м²
    expect(res.billAreaM2).toBe(12.84);

    // Площадь 1 плитки: 0.36 м². Чистое число: 12 / 0.36 ~ 34 шт. К заказу: 12.84 / 0.36 ~ 36 шт.
    expect(res.tileCountRaw).toBe(34);
    expect(res.tileCountTotal).toBe(36);
    expect(res.boxesCount).toBe(9); // 36 / 4 = 9 пачек

    // Клей: 5.0 кг/м² * 12.84 * 1.05 ~ 67.4 кг -> 3 мешка по 25 кг
    expect(res.adhesive.bags25kg).toBe(3);

    // Затирка цементная
    expect(res.grout.totalKg).toBeGreaterThan(1.0);
    expect(res.grout.buckets2kg).toBeGreaterThanOrEqual(1);

    // СВП: ~14 клипс на м²
    expect(res.svp.clipsCount).toBeGreaterThan(150);
  });

  it('корректно увеличивает запас для диагональной укладки', () => {
    const res = calculatePlitka({
      surfaceType: 'floor',
      floorLengthM: 5.0,
      floorWidthM: 4.0,
      tileLengthMm: 450,
      tileWidthMm: 450,
      tileThicknessMm: 8,
      pattern: 'diagonal',
      trowelNotchMm: 8,
      jointWidthMm: 2.0,
      groutType: 'cement'
    });

    expect(res.marginPercent).toBe(12);
    expect(res.billAreaM2).toBeCloseTo(22.4, 1);
  });
});
