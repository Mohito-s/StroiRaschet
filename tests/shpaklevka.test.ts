import { describe, it, expect } from 'vitest';
import { calculateShpaklevka } from '../src/lib/calc/shpaklevka';

describe('calculateShpaklevka (СП 71.13330.2017 & Q1–Q4 standards)', () => {
  it('correctly calculates standard Q3 high-quality finish on plaster with dry gypsum mix', () => {
    const res = calculateShpaklevka({
      areaM2: 50,
      qualityLevel: 'Q3',
      mixtureType: 'gypsum_dry',
      surfaceType: 'plaster',
      thicknessMm: 1.5,
      packageWeightKg: 25,
      marginPercent: 5
    });

    // Base weight: 50 * 1.5 * 1.1 = 82.5 kg. With 5% margin: 82.5 * 1.05 = 86.625 -> ~86.6 kg
    expect(res.totalWeightKg).toBeGreaterThanOrEqual(86);
    expect(res.totalWeightKg).toBeLessThanOrEqual(87);
    // Bags of 25 kg: ceil(86.6 / 25) = 4 bags
    expect(res.packagesCount).toBe(4);
    expect(res.packageUnit).toBe('меш.');
    expect(res.waterLiters).toBeGreaterThan(0);
    // Q3 has 2 primer layers: 50 * 2 * 0.15 = 15 L
    expect(res.primerLiters).toBe(15);
    expect(res.primerCanisters).toBe(2); // two 10L canisters
    expect(res.jointTapeMeters).toBe(0); // plaster doesn't require GKL joint tape
  });

  it('correctly calculates Q1 joint sealing on GKL (only joints, not entire surface)', () => {
    const res = calculateShpaklevka({
      areaM2: 60,
      qualityLevel: 'Q1',
      mixtureType: 'gypsum_dry',
      surfaceType: 'gkl',
      packageWeightKg: 25,
      marginPercent: 5
    });

    // Q1 on GKL: 60 * 0.3 * 1.05 = ~18.9 kg
    expect(res.totalWeightKg).toBeLessThan(30);
    expect(res.packagesCount).toBe(1); // 1 bag of 25 kg suffices
    // Joint tape: ~60 * 1.8 * 1.1 = ~119 m
    expect(res.jointTapeMeters).toBeGreaterThan(100);
    expect(res.jointTapeRolls50m).toBe(3); // 3 rolls of 50m
  });

  it('correctly handles ready polymer paste in buckets for premium Q4 finish', () => {
    const res = calculateShpaklevka({
      areaM2: 40,
      qualityLevel: 'Q4',
      mixtureType: 'polymer_paste',
      surfaceType: 'concrete',
      thicknessMm: 2.0,
      packageWeightKg: 18,
      marginPercent: 10
    });

    // Base: 40 * 2.0 * 1.65 = 132 kg. With 10%: 132 * 1.10 = 145.2 kg
    expect(res.totalWeightKg).toBeCloseTo(145.2, 1);
    expect(res.packagesCount).toBe(9); // ceil(145.2 / 18) = 9 buckets
    expect(res.packageUnit).toBe('вёд.');
    expect(res.waterLiters).toBe(0); // Ready-made paste does NOT require water mixing
    expect(res.sandingGrit).toContain('P240');
    // Q4 primer: 3 layers = 40 * 3 * 0.15 = 18 L
    expect(res.primerLiters).toBe(18);
  });

  it('respects zero area edge case safely', () => {
    const res = calculateShpaklevka({
      areaM2: 0,
      qualityLevel: 'Q2',
      mixtureType: 'gypsum_dry',
      surfaceType: 'plaster'
    });

    expect(res.totalWeightKg).toBe(0);
    expect(res.packagesCount).toBe(0);
    expect(res.primerLiters).toBe(0);
    expect(res.sandingSheets).toBe(0);
  });
});
