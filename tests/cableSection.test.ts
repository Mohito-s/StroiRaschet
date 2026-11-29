import { describe, it, expect } from 'vitest';
import { calculateCableSection } from '../src/lib/calc/cableSection';

describe('calculateCableSection (ПУЭ-7 + ГОСТ 31996-2012)', () => {
  it('selects 2.5 mm2 copper for 3.5 kW 230V at short distance (current limited)', () => {
    // 3.5 kW / (230 * 0.95) = 16.0 A
    // 1.5 mm2 allows 19 A closed, but 16A breaker requires 2.5 mm2
    const result = calculateCableSection({
      powerWatts: 3500,
      voltage: 230,
      lengthMeters: 20,
      cosPhi: 0.95,
      metal: 'copper',
      installation: 'closed'
    });

    expect(result.currentAmps).toBe(16.0);
    expect(result.recommendedSectionMm2).toBe(2.5);
    expect(result.isDropAcceptable).toBe(true);
    expect(result.voltageDropPercent).toBeLessThan(5.0);
    expect(result.cableLabelRecommendation).toContain('ВВГнг(А)-LS 3×2.5');
  });

  it('upscales to 4.0 mm2 on long distance due to voltage drop', () => {
    // 3.5 kW, 230V, but 80 meters line
    const result = calculateCableSection({
      powerWatts: 3500,
      voltage: 230,
      lengthMeters: 80,
      metal: 'copper',
      installation: 'closed'
    });

    expect(result.recommendedSectionMm2).toBeGreaterThanOrEqual(4.0);
    expect(result.isDropAcceptable).toBe(true);
    expect(result.voltageDropPercent).toBeLessThanOrEqual(5.0);
    expect(result.limitingFactor).toBe('voltage_drop');
  });

  it('selects 5-core cable for 3-phase 400V 15 kW connection', () => {
    const result = calculateCableSection({
      powerWatts: 15000,
      voltage: 400,
      lengthMeters: 30,
      metal: 'copper',
      installation: 'closed'
    });

    expect(result.cableLabelRecommendation).toContain('5×');
    expect(result.recommendedSectionMm2).toBeGreaterThanOrEqual(4.0);
  });
});
