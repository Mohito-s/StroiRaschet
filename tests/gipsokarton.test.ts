import { describe, it, expect } from 'vitest';
import { calculateGipsokarton } from '../src/lib/calc/gipsokarton';

describe('calculateGipsokarton (СП 163.1325800.2014 & КНАУФ)', () => {
  it('correctly calculates interior partition with 1 layer of drywall (Knauf C 111)', () => {
    // Длина 5 м, высота 2.7 м -> площадь 13.5 м². Обшивка с 2-х сторон = 27 м².
    const res = calculateGipsokarton({
      structureType: 'partition',
      lengthM: 5.0,
      heightOrWidthM: 2.7,
      layers: 1,
      studSpacingMm: 600,
      sheetSize: '2500x1200',
      openingsAreaM2: 0,
      withInsulation: true,
      marginPercent: 7
    });

    expect(res.grossAreaM2).toBe(13.5);
    expect(res.netAreaM2).toBe(13.5);
    // 2 стороны * 1 слой = 27 м²
    expect(res.claddingAreaM2).toBe(27);
    // 27 м² / 3.0 м² = 9 листов. С 7% запасом: 9 * 1.07 = 9.63 -> 10 листов
    expect(res.sheetsCount).toBe(10);
    // Направляющие профили (пол + потолок = 10м + стены 5.4м = ~15.4м) -> ~6 хлыстов
    expect(res.guideProfilesCount).toBeGreaterThanOrEqual(5);
    // Стоечные профили (длина 5м / 0.6м = ~9 стоек * 2.7м = ~24.3м) -> ~9-10 хлыстов
    expect(res.studProfilesCount).toBeGreaterThanOrEqual(8);
    // Шурупы TN 25
    expect(res.screwsTN25Count).toBeGreaterThan(600);
    expect(res.screwsTN35Count).toBe(0); // Однослойная обшивка не требует TN 35
    // Звукоизоляция
    expect(res.insulationAreaM2).toBeGreaterThan(13);
    expect(res.insulationPackagesCount).toBeGreaterThanOrEqual(2);
  });

  it('correctly calculates double-layer partition (Knauf C 112) with TN 35 screws', () => {
    const res = calculateGipsokarton({
      structureType: 'partition',
      lengthM: 6.0,
      heightOrWidthM: 3.0,
      layers: 2,
      studSpacingMm: 600,
      sheetSize: '2500x1200'
    });

    // 18 м² * 2 стороны * 2 слоя = 72 м² обшивки
    expect(res.claddingAreaM2).toBe(72);
    expect(res.sheetsCount).toBeGreaterThanOrEqual(24);
    // Для 2-го слоя обязательны саморезы TN 35
    expect(res.screwsTN35Count).toBeGreaterThan(800);
    expect(res.jointPuttyBags25kg).toBeGreaterThanOrEqual(1);
  });

  it('correctly calculates suspended ceiling (Knauf P 113) with crabs and hangers', () => {
    // Потолок 4 м × 5 м = 20 м²
    const res = calculateGipsokarton({
      structureType: 'ceiling',
      lengthM: 5.0,
      heightOrWidthM: 4.0,
      layers: 1,
      studSpacingMm: 400
    });

    expect(res.netAreaM2).toBe(20);
    // Подвесы прямые (~1.8 шт/м² -> ~36 шт)
    expect(res.hangersCount).toBeGreaterThanOrEqual(30);
    // Соединители «крабы»
    expect(res.connectorsCrabsCount).toBeGreaterThan(15);
    // 1 сторона обшивки потолка
    expect(res.claddingAreaM2).toBe(20);
  });

  it('correctly calculates wall lining (Knauf C 623) with direct hangers', () => {
    const res = calculateGipsokarton({
      structureType: 'wall_lining',
      lengthM: 4.0,
      heightOrWidthM: 2.7,
      layers: 1
    });

    expect(res.netAreaM2).toBe(10.8);
    expect(res.hangersCount).toBeGreaterThan(15); // Подвесы для фиксации стоек к базовой стене
    expect(res.connectorsCrabsCount).toBe(0); // На стене крабы не требуются
  });
});
