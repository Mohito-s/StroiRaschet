import { describe, it, expect } from 'vitest';
import { calculateKrovlya } from '../src/lib/calc/krovlya';

describe('calculateKrovlya', () => {
  it('корректно вычисляет двускатную кровлю 10х10 м с углом 30° и металлочерепицей', () => {
    const res = calculateKrovlya({
      roofType: 'gable',
      materialId: 'metallocherepica',
      buildingLengthM: 10,
      buildingWidthM: 10,
      slopeAngleDeg: 30,
      eavesOverhangM: 0.5
    });

    // Уклон 30° >= мин. уклона металлочерепицы 14°
    expect(res.isSlopeValid).toBe(true);
    expect(res.minSlopeDeg).toBe(14);

    // Длина конька: 10 + 2*0.5 = 11.0 м
    expect(res.ridgeLengthM).toBe(11.0);

    // Полупролет со свесом: 5 + 0.5 = 5.5 м. Длина ската: 5.5 / cos(30°) = 5.5 / 0.866 ~ 6.35 м
    expect(res.slopeLengthM).toBeCloseTo(6.35, 1);

    // Чистая площадь 2 скатов: 2 * 11.0 * 6.35 ~ 139.7 м²
    expect(res.totalRoofAreaM2).toBeCloseTo(139.7, 0);

    // Площадь закупки с запасом 7%
    expect(res.billAreaM2).toBeGreaterThan(res.totalRoofAreaM2);

    // Мембрана: рулоны по 75 м²
    expect(res.membraneRollsCount75m2).toBeGreaterThanOrEqual(2);

    // Планки: конёк 11 м -> 6 планок
    expect(res.ridgePlatesCount).toBe(6);
    expect(res.fastenersPcs).toBeGreaterThan(1000);
  });

  it('сигнализирует о недопустимом уклоне по СП 17.13330 (например, металлочерепица при 10°)', () => {
    const res = calculateKrovlya({
      roofType: 'shed',
      materialId: 'metallocherepica',
      buildingLengthM: 6,
      buildingWidthM: 4,
      slopeAngleDeg: 10, // меньше мин. 14°
      eavesOverhangM: 0.3
    });

    expect(res.isSlopeValid).toBe(false);
  });

  it('рассчитывает листы ОСП-3 для гибкой битумной черепицы', () => {
    const res = calculateKrovlya({
      roofType: 'gable',
      materialId: 'gibkaya_cherepica',
      buildingLengthM: 8,
      buildingWidthM: 8,
      slopeAngleDeg: 25,
      eavesOverhangM: 0.5
    });

    expect(res.isContinuousSheathing).toBe(true);
    expect(res.ospSheetsCount).toBeDefined();
    expect(res.ospSheetsCount).toBeGreaterThan(20);
  });
});
