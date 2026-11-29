import { describe, it, expect } from 'vitest';
import { calculateGazobeton } from '../src/lib/calc/gazobeton';

describe('calculateGazobeton', () => {
  it('вычисляет объем и количество блоков для дома 10x10 м (периметр 40 м, высота 3 м)', () => {
    const res = calculateGazobeton({
      wallLengthM: 40,
      wallHeightM: 3.0,
      blockSizeId: '600x250x375', // 600x250x375 мм, объем блока 0.05625 м³
      density: 'D400',
      mortarType: 'mineral_glue',
      windows: [{ widthM: 1.5, heightM: 1.4, count: 4 }], // 4 окна = 8.4 м²
      doors: [{ widthM: 1.0, heightM: 2.1, count: 1 }], // 1 дверь = 2.1 м²
      marginPercent: 5,
      palletVolumeM3: 1.44
    });

    // Площадь стен брутто: 40 * 3 = 120 м²
    expect(res.grossWallAreaM2).toBe(120);
    // Проемы: 8.4 + 2.1 = 10.5 м²
    expect(res.openingsAreaM2).toBe(10.5);
    // Чистая площадь: 109.5 м²
    expect(res.netWallAreaM2).toBe(109.5);
    // Чистый объем при толщине 0.375 м: 109.5 * 0.375 = 41.06 м³
    expect(res.netVolumeM3).toBeCloseTo(41.06, 1);
    // С запасом 5%: 41.06 * 1.05 = 43.11 м³
    expect(res.totalVolumeM3).toBeCloseTo(43.11, 1);

    // Блоков к заказу: 43.11 / (0.6 * 0.25 * 0.375) ~ 767 шт
    expect(res.totalBlocksCount).toBeGreaterThan(700);
    expect(res.totalBlocksCount).toBeLessThan(800);

    // Поддонов: 43.11 / 1.44 ~ 30 шт
    expect(res.palletsCount).toBe(Math.ceil(res.totalVolumeM3 / 1.44));

    // Расход клея: 25 кг на 1 м³
    expect(res.mortar.type).toBe('mineral_glue');
    expect(res.mortar.mineralGlueBags25kg).toBeGreaterThan(40);

    // Армирование: рядов всего 3 / 0.25 = 12 рядов, армируемых рядов ~3
    expect(res.reinforcement.rowsCount).toBe(3);
    expect(res.reinforcement.rodsCount8mm).toBeGreaterThan(200);
  });

  it('корректно рассчитывает клей-пену вместо минерального клея', () => {
    const res = calculateGazobeton({
      wallLengthM: 20,
      wallHeightM: 2.5,
      blockSizeId: '600x200x300',
      density: 'D500',
      mortarType: 'polyurethane_foam',
      windows: [],
      doors: [],
      marginPercent: 0
    });

    expect(res.mortar.type).toBe('polyurethane_foam');
    expect(res.mortar.foamCylindersCount).toBeDefined();
    expect(res.mortar.foamCylindersCount).toBe(Math.ceil(res.totalVolumeM3 / 1.1));
  });
});
