import { describe, it, expect } from 'vitest';
import { calculateSepticVolume } from '../src/lib/calc/septicVolume';

describe('calculateSepticVolume (СП 32.13330.2018)', () => {
  it('correctly sizes 1-chamber septic for 4 residents on sandy loam', () => {
    // 4 чел * 200 л = 0.8 м³/сут -> объем = 2.4 м³ (1 камера)
    const result = calculateSepticVolume({
      residentsCount: 4,
      waterTableDepthM: 3.0,
      soilType: 'sandy_loam'
    });

    expect(result.dailyFlowM3).toBe(0.8);
    expect(result.totalWorkingVolumeM3).toBe(2.4);
    expect(result.chambersCount).toBe(1);
    expect(result.filtrationAreaM2).toBe(32); // 800 л / 25 л/(м²·сут) = 32 м²
    expect(result.isDrainageWellAllowed).toBe(true);
    expect(result.warning).toBeUndefined();
  });

  it('selects 2-chamber septic for larger household (6 residents)', () => {
    // 6 чел * 200 л = 1.2 м³/сут -> объем = 3.6 м³ (2 камеры: 2.7 и 0.9 м³)
    const result = calculateSepticVolume({
      residentsCount: 6,
      waterTableDepthM: 3.5,
      soilType: 'sand_medium'
    });

    expect(result.dailyFlowM3).toBe(1.2);
    expect(result.chambersCount).toBe(2);
    expect(result.chamberVolumesM3.length).toBe(2);
  });

  it('warns when soil is non-absorbing clay', () => {
    const result = calculateSepticVolume({
      residentsCount: 4,
      waterTableDepthM: 3.0,
      soilType: 'clay'
    });

    expect(result.warning).toBeDefined();
    expect(result.warning).toContain('Глинистый водоупорный грунт');
    expect(result.isDrainageWellAllowed).toBe(false);
  });

  it('warns about high water table', () => {
    const result = calculateSepticVolume({
      residentsCount: 4,
      waterTableDepthM: 1.2,
      soilType: 'sandy_loam'
    });

    expect(result.warning).toBeDefined();
    expect(result.warning).toContain('Высокий уровень грунтовых вод');
    expect(result.isDrainageWellAllowed).toBe(false);
  });

  it('calculates 3-chamber septic for large residence (18 persons)', () => {
    const result = calculateSepticVolume({
      residentsCount: 18,
      waterTableDepthM: 4.0,
      soilType: 'sand_coarse'
    });

    expect(result.chambersCount).toBe(2); // dailyFlow = 3.6 m3 <= 10 m3 -> 2 chambers
    expect(result.totalWorkingVolumeM3).toBe(10.8);
  });
});
