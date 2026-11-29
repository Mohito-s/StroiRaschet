import { describe, it, expect } from 'vitest';
import { calculateVentilation } from '../src/lib/calc/ventilation';

describe('calculateVentilation (СП 60.13330.2020 + СП 54.13330.2022)', () => {
  it('correctly calculates air exchange and duct size for family house', () => {
    // 4 чел (120 м³/ч), жилая площадь 60 м² (180 м³/ч), газовая плита (90) + 1 совмещенный с/у (50) = 140 м³/ч
    // Максимум: 180 м³/ч
    const result = calculateVentilation({
      residentsCount: 4,
      livingAreaM2: 60,
      ceilingHeightM: 2.8,
      kitchenType: 'gas',
      bathroomsCount: 1,
      separateToiletsCount: 0,
      ventilationType: 'natural'
    });

    expect(result.peopleFlowM3h).toBe(120);
    expect(result.areaFlowM3h).toBe(180);
    expect(result.exhaustFlowM3h).toBe(140);
    expect(result.designFlowM3h).toBe(180);
    expect(result.isAirRateSufficient).toBe(true);
    expect(result.calculatedDuctDiameterMm).toBeGreaterThan(150);
  });

  it('adjusts duct velocity and dimensions for mechanical ventilation', () => {
    const natural = calculateVentilation({
      residentsCount: 4,
      livingAreaM2: 80,
      ceilingHeightM: 3.0,
      kitchenType: 'electric',
      bathroomsCount: 2,
      separateToiletsCount: 1,
      ventilationType: 'natural'
    });

    const mechanical = calculateVentilation({
      residentsCount: 4,
      livingAreaM2: 80,
      ceilingHeightM: 3.0,
      kitchenType: 'electric',
      bathroomsCount: 2,
      separateToiletsCount: 1,
      ventilationType: 'mechanical'
    });

    expect(mechanical.recommendedVelocityMS).toBe(3.0);
    expect(natural.recommendedVelocityMS).toBe(1.2);
    // При механической вентиляции из-за более высокой скорости сечение воздуховода меньше
    expect(mechanical.calculatedDuctDiameterMm).toBeLessThan(natural.calculatedDuctDiameterMm);
  });

  it('enforces minimum sanitary air exchange rate 0.35 1/h for large low-occupancy house', () => {
    // 1 человек в большом доме (жилая 150 м², объем ~560 м³)
    const result = calculateVentilation({
      residentsCount: 1,
      livingAreaM2: 150,
      ceilingHeightM: 3.0,
      kitchenType: 'electric',
      bathroomsCount: 1,
      separateToiletsCount: 0,
      ventilationType: 'natural'
    });

    expect(result.airExchangeRatePerHour).toBeGreaterThanOrEqual(0.35);
    expect(result.isAirRateSufficient).toBe(true);
  });
});
