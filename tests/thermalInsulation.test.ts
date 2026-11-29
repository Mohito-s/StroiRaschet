import { describe, it, expect } from 'vitest';
import { calculateThermalInsulation } from '../src/lib/calc/thermalInsulation';

describe('calculateThermalInsulation (СП 50.13330.2012)', () => {
  it('correctly calculates required insulation for solid brick wall in Moscow', () => {
    // Москва ГСОП = 4551 -> R_req = 0.00035 * 4551 + 1.4 = 2.99
    // Кирпич полнотелый 380 мм, минвата lambda = 0.042
    const result = calculateThermalInsulation({
      cityId: 'moscow',
      baseMaterial: 'ceramic_brick_solid',
      baseThicknessMm: 380,
      insulationMaterial: 'mineral_wool',
      wallAreaM2: 120
    });

    expect(result.requiredR).toBe(2.99);
    expect(result.isBaseSufficient).toBe(false);
    expect(result.recommendedThicknessMm).toBeGreaterThanOrEqual(100);
    expect(result.finalR).toBeGreaterThanOrEqual(2.99);
    expect(result.energySavingPercent).toBeGreaterThan(60);
    expect(result.totalAnnualSavingsKWh).toBeGreaterThan(5000);
  });

  it('recognizes aerated concrete D400 400mm as sufficient in mild climate', () => {
    // Краснодар ГСОП = 2563 -> R_req = 0.00035 * 2563 + 1.4 = 2.30
    // Газобетон D400 400 мм (lambda = 0.13) -> R ~ 3.2
    const result = calculateThermalInsulation({
      cityId: 'krasnodar',
      baseMaterial: 'gazobeton_d400',
      baseThicknessMm: 400,
      insulationMaterial: 'mineral_wool'
    });

    expect(result.isBaseSufficient).toBe(true);
    expect(result.exactInsulationThicknessMm).toBe(0);
    expect(result.recommendedThicknessMm).toBe(0);
  });

  it('warns about condensation risk when using XPS on aerated concrete', () => {
    const result = calculateThermalInsulation({
      cityId: 'moscow',
      baseMaterial: 'gazobeton_d500',
      baseThicknessMm: 300,
      insulationMaterial: 'extruded_polystyrene'
    });

    expect(result.condensationRisk).toBe('high');
    expect(result.recommendations.some(r => r.includes('паропроницаем'))).toBe(true);
  });
});
