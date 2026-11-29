import { describe, it, expect } from 'vitest';
import { calculateSnowRafter } from '../src/lib/calc/snowRafter';

describe('calculateSnowRafter (СП 20.13330.2016 + СП 64.13330.2017)', () => {
  it('correctly calculates snow load and rafter stress for Moscow III region', () => {
    // III регион Sg = 210 кгс/м², уклон 25° (mu = 1.0)
    // Стропило 50х200 мм, пролет 4 м, шаг 0.6 м
    const result = calculateSnowRafter({
      region: 'III',
      roofSlopeDeg: 25,
      rafterLengthM: 4.0,
      rafterStepM: 0.6,
      rafterWidthMm: 50,
      rafterHeightMm: 200,
      roofingType: 'metallocherepica',
      hasInsulation: false
    });

    expect(result.groundSnowLoadKgM2).toBe(210);
    expect(result.slopeFactorMu).toBe(1.0);
    expect(result.isSafe).toBe(true);
    expect(result.strengthUtilizationPercent).toBeLessThan(100);
    expect(result.maxAllowableStepM).toBeGreaterThan(0.6);
  });

  it('reduces mu to 0 for steep roofs >= 60 degrees', () => {
    const result = calculateSnowRafter({
      region: 'IV',
      roofSlopeDeg: 60,
      rafterLengthM: 3.5,
      rafterStepM: 0.8,
      rafterWidthMm: 50,
      rafterHeightMm: 150,
      roofingType: 'profnastil',
      hasInsulation: false
    });

    expect(result.slopeFactorMu).toBe(0);
    // Нагрузка только от собственного веса кровли
    expect(result.totalDesignLoadKgM2).toBeLessThan(20);
    expect(result.isSafe).toBe(true);
  });

  it('detects unsafe rafter overloaded section', () => {
    // Высокая снеговая нагрузка (регион V = 350 кгс/м²), длинный пролет 6 м, слабая доска 50х100 мм
    const result = calculateSnowRafter({
      region: 'V',
      roofSlopeDeg: 20,
      rafterLengthM: 6.0,
      rafterStepM: 0.9,
      rafterWidthMm: 50,
      rafterHeightMm: 100,
      roofingType: 'natural_tile',
      hasInsulation: true
    });

    expect(result.isSafe).toBe(false);
    expect(result.strengthUtilizationPercent).toBeGreaterThan(100);
    expect(result.maxAllowableStepM).toBeLessThan(0.9);
  });
});
