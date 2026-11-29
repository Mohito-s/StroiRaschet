import { describe, it, expect } from 'vitest';
import { calculateLestnica } from '../src/lib/calc/lestnica';

describe('calculateLestnica (СП 55.13330.2016 / Формула Блонделя)', () => {
  it('рассчитывает стандартную лестницу высотой 2800 мм с идеальным комфортом', () => {
    // Высота 2800 мм, желаемый шаг 175 мм => N = round(2800 / 175) = 16 подъемов
    // Высота шага h = 2800 / 16 = 175.0 мм
    // Ступеней: 15 шт
    // Проступь s = 630 - 2 * 175 = 280 мм
    // Блондель: 2 * 175 + 280 = 630 мм (идеально!)
    // Длина марша: 15 * 280 = 4200 мм
    // Угол наклона: atan(2800 / 4200) = 33.7° (идеально!)
    const res = calculateLestnica({
      heightMm: 2800,
      desiredStepHeightMm: 175,
      overhangMm: 30,
      stairWidthMm: 900
    });

    expect(res.risesCount).toBe(16);
    expect(res.stepsCount).toBe(15);
    expect(res.stepHeightMm).toBe(175);
    expect(res.treadDepthMm).toBe(280);
    expect(res.fullStepDepthMm).toBe(310);
    expect(res.blondelValue).toBe(630);
    expect(res.isBlondelValid).toBe(true);
    expect(res.angleDeg).toBeCloseTo(33.7, 1);
    expect(res.isAngleComfortable).toBe(true);
    expect(res.angleStatus).toBe('ideal');
    expect(res.stringersCount).toBe(2);
  });

  it('определяет опасное занижение прохода над головой (< 2000 мм)', () => {
    // Высота 3000 мм, короткий проем перекрытия 2000 мм при толщине перекрытия 300 мм
    const res = calculateLestnica({
      heightMm: 3000,
      openingLengthMm: 2000,
      floorThicknessMm: 300
    });

    expect(res.headClearanceMm).toBeDefined();
    expect(res.hasClearanceWarning).toBe(true);
    expect(res.headClearanceMm!).toBeLessThan(2000);
  });
});
