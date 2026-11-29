import { describe, it, expect } from 'vitest';
import { calculateShtukaturka } from '../src/lib/calc/shtukaturka';

describe('calculateShtukaturka (СП 71.13330.2017)', () => {
  it('рассчитывает гипсовую штукатурку Rotband для комнаты 50 м² толщиной 15 мм', () => {
    // 50 м², толщина 15 мм, расход 8.5 кг на 10 мм => 50 * 1.5 * 8.5 = 637.5 кг
    // С запасом 5%: 637.5 * 1.05 = 669.375 => 669 кг
    // Мешки по 30 кг: ceil(669 / 30) = 23 мешка
    const res = calculateShtukaturka({
      areaM2: 50,
      thicknessMm: 15,
      plasterType: 'gypsum',
      bagWeightKg: 30,
      marginPercent: 5,
      wallHeightM: 2.7,
      beaconStepM: 1.3
    });

    expect(res.dryMixTotalKg).toBe(669);
    expect(res.bagsCount).toBe(23);
    expect(res.bagWeightKg).toBe(30);
    expect(res.waterLiters).toBeGreaterThan(350);
    expect(res.needsMeshWarning).toBe(false);
    expect(res.multiLayerWarning).toBe(false);
    expect(res.beaconsCount).toBeGreaterThan(10);
    expect(res.primerCanisters10L).toBe(1); // 50 * 0.18 = 9 л => 1 канистра
  });

  it('рассчитывает цементную штукатурку санузла с превышением 20 мм (сетка и многослойность)', () => {
    // 30 м², толщина 25 мм, расход 16.5 кг на 10 мм => 30 * 2.5 * 16.5 = 1237.5 кг
    // С запасом 7%: 1237.5 * 1.07 = 1324.125 => 1324 кг
    // Мешки по 25 кг: ceil(1324 / 25) = 53 мешка
    const res = calculateShtukaturka({
      areaM2: 30,
      thicknessMm: 25,
      plasterType: 'cement',
      bagWeightKg: 25,
      marginPercent: 7
    });

    expect(res.dryMixTotalKg).toBe(1324);
    expect(res.bagsCount).toBe(53);
    expect(res.needsMeshWarning).toBe(true); // > 20 мм
    expect(res.multiLayerWarning).toBe(true); // > 20 мм для цемента
  });
});
