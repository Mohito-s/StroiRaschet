import { describe, it, expect } from 'vitest';
import { calculateFrostDepth } from '../src/lib/calc/frostDepth';

describe('calculateFrostDepth (СП 22.13330.2016)', () => {
  it('correctly calculates normative and design depth for Moscow clay_loam unheated', () => {
    // Москва Mt = 23.0, d0 = 0.23, unheated kh = 1.1
    // d_fn = 0.23 * sqrt(23) = 1.103 m -> 1.1 m
    // d_f = 1.103 * 1.1 = 1.213 m -> 1.21 m
    // d_found = 1.21 + 0.15 = 1.36 m
    const result = calculateFrostDepth({
      cityId: 'moscow',
      soilType: 'clay_loam',
      thermalMode: 'unheated'
    });

    expect(result.normativeFrostDepthM).toBe(1.1);
    expect(result.designFrostDepthM).toBe(1.21);
    expect(result.recommendedFoundationDepthM).toBe(1.36);
    expect(result.frostHeavingRisk).toBe('сильнопучинистый');
  });

  it('correctly reduces depth for heated building with floor on ground', () => {
    // Москва slab_ground kh = 0.5
    const result = calculateFrostDepth({
      cityId: 'moscow',
      soilType: 'clay_loam',
      thermalMode: 'slab_ground'
    });

    expect(result.normativeFrostDepthM).toBe(1.1);
    expect(result.designFrostDepthM).toBe(0.55);
    expect(result.recommendedFoundationDepthM).toBe(0.7);
  });

  it('handles coarse gravel non-heaving soil', () => {
    const result = calculateFrostDepth({
      cityId: 'saint_petersburg',
      soilType: 'coarse_gravel',
      thermalMode: 'unheated'
    });

    expect(result.frostHeavingRisk).toBe('непучинистый');
    expect(result.recommendedFoundationDepthM).toBe(0.5);
  });

  it('applies insulated skirt reduction', () => {
    const regular = calculateFrostDepth({
      cityId: 'moscow',
      soilType: 'clay_loam',
      thermalMode: 'insulated_floor',
      hasInsulatedSkirt: false
    });

    const insulated = calculateFrostDepth({
      cityId: 'moscow',
      soilType: 'clay_loam',
      thermalMode: 'insulated_floor',
      hasInsulatedSkirt: true
    });

    expect(insulated.designFrostDepthM).toBeLessThan(regular.designFrostDepthM);
  });
});
