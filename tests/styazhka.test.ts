import { describe, it, expect } from 'vitest';
import { calculateStyazhka } from '../src/lib/calc/styazhka';

describe('calculateStyazhka', () => {
  it('вычисляет пескобетон М300 для пола 20 м² слоем 50 мм', () => {
    const res = calculateStyazhka({
      areaM2: 20,
      perimeterM: 18,
      thicknessMm: 50,
      screedType: 'sand_concrete_m300',
      isFloating: false,
      bagWeightKg: 40,
      marginPercent: 5
    });

    // Объем: 20 * 0.05 = 1.0 м³
    expect(res.volumeM3).toBe(1.0);
    expect(res.isThicknessValid).toBe(true);

    // Вес: 20 * (50/10) * 19.5 * 1.05 = 2047.5 кг ~ 2048 кг
    expect(res.dryMixTotalKg).toBeGreaterThan(2000);
    expect(res.dryMixTotalKg).toBeLessThan(2100);

    // Мешки по 40 кг: 2048 / 40 ~ 52 мешка
    expect(res.bagsCount).toBe(Math.ceil(res.dryMixTotalKg / 40));

    // Демпферная лента: 18 м -> 1 рулон (20 м)
    expect(res.damperTapeRolls20m).toBe(1);
  });

  it('сигнализирует о недопустимой толщине для плавающей стяжки (< 40 мм по СП 29)', () => {
    const res = calculateStyazhka({
      areaM2: 30,
      thicknessMm: 25, // меньше 40 мм
      screedType: 'sand_concrete_m300',
      isFloating: true
    });

    expect(res.isThicknessValid).toBe(false);
    expect(res.minAllowedThicknessMm).toBe(40);
  });
});
