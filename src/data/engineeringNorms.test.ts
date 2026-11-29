import { describe, it, expect } from 'vitest';
import {
  SNOW_REGIONS_SP20,
  getSnowSlopeFactorMu,
  RUSSIAN_CITIES_CLIMATE,
  calculateFrostDepthMeters,
  calculateRequiredThermalResistance,
  calculateCircuitCurrent,
  calculateVoltageDropPercent,
  calculateSepticWorkingVolume,
  calculateGroutConsumptionKgM2,
  SOIL_FROST_COEFFICIENTS
} from './engineeringNorms';

describe('Engineering Norms Verification (СП and ГОСТ)', () => {
  it('correctly calculates snow loads and slope factors per СП 20.13330.2016', () => {
    // Moscow is Snow Region III: Sg = 1.5 kPa, design value = 2.1 kPa
    const regionIII = SNOW_REGIONS_SP20['III'];
    expect(regionIII.normativeSgKPa).toBe(1.5);
    expect(regionIII.designSgKPa).toBe(2.1);
    expect(regionIII.designSgKgM2).toBe(210);

    // Slope factor mu:
    expect(getSnowSlopeFactorMu(25)).toBe(1.0); // <= 30 deg -> 1.0
    expect(getSnowSlopeFactorMu(45)).toBe(0.5); // (60 - 45) / 30 = 0.5
    expect(getSnowSlopeFactorMu(60)).toBe(0.0); // >= 60 deg -> 0
    expect(getSnowSlopeFactorMu(70)).toBe(0.0);
  });

  it('correctly calculates seasonal frost depth per СП 22.13330.2016 and СП 131.13330.2020', () => {
    // Moscow: Mt = 23.0. Clay/loam d0 = 0.23.
    // d_fn = 0.23 * sqrt(23.0) = 0.23 * 4.7958 = 1.103 m -> 1.10 m
    const moscow = RUSSIAN_CITIES_CLIMATE['moscow'];
    expect(moscow).toBeDefined();
    const clayD0 = SOIL_FROST_COEFFICIENTS['clay_loam'].d0;
    const res = calculateFrostDepthMeters(clayD0, moscow.Mt, 1.0);
    expect(res.d_fn).toBe(1.10);
    expect(res.d_f).toBe(1.10);

    // Heated building with slab on ground (kh = 0.5):
    const resHeated = calculateFrostDepthMeters(clayD0, moscow.Mt, 0.5);
    expect(resHeated.d_f).toBe(0.55);
  });

  it('correctly calculates required thermal resistance R_req per СП 50.13330.2012', () => {
    // Moscow GSOP = 4551
    // R_req = 0.00035 * 4551 + 1.4 = 1.59285 + 1.4 = 2.99 m²·°C/Вт
    const moscow = RUSSIAN_CITIES_CLIMATE['moscow'];
    const rReq = calculateRequiredThermalResistance(moscow.GSOP);
    expect(rReq).toBe(2.99);
  });

  it('correctly calculates electric current and voltage drop per ПУЭ-7 and ГОСТ 31996-2012', () => {
    // 1-phase 220V, 3500 Watts (washing machine + kettle), cosPhi = 0.95
    // I = 3500 / (220 * 0.95) = 16.746 A
    const current = calculateCircuitCurrent(3500, 220, 0.95);
    expect(Math.round(current * 100) / 100).toBe(16.75);

    // Copper cable 2.5 mm², length 20 m:
    // deltaU = (2 * 16.746 * 20 * 0.0175 / 2.5) * 100 / 220 = (4.689 / 220) * 100 = 2.13%
    const drop = calculateVoltageDropPercent(current, 20, 2.5, 'copper', 220);
    expect(Math.round(drop * 100) / 100).toBe(2.13);
    expect(drop).toBeLessThan(5.0); // Within PUE standard
  });

  it('correctly calculates septic capacity per СП 32.13330.2018', () => {
    // 4 residents, 200 l/person/day -> daily 0.8 m³ -> 3 days retention -> 2.4 m³ total
    // Since 0.8 <= 1.0 m³/day -> 1 chamber or 2 chambers for > 1.0
    const septic = calculateSepticWorkingVolume(4, 200);
    expect(septic.dailyFlowM3).toBe(0.8);
    expect(septic.totalVolumeM3).toBe(2.4);
    expect(septic.chambersCount).toBe(1);

    // 6 residents, 200 l -> 1.2 m³/day -> 2 chambers (75% and 25%)
    const septic6 = calculateSepticWorkingVolume(6, 200);
    expect(septic6.dailyFlowM3).toBe(1.2);
    expect(septic6.totalVolumeM3).toBe(3.6);
    expect(septic6.chambersCount).toBe(2);
    expect(septic6.chamberVolumes[0]).toBe(2.7); // 75%
    expect(septic6.chamberVolumes[1]).toBe(0.9); // 25%
  });

  it('correctly calculates tile grout per СП 71.13330.2017', () => {
    // Tile 300x300x8 mm, joint 2 mm, density 1.65
    // raw = ((300 + 300) * 8 * 2 * 1.65) / (300 * 300) = (600 * 16 * 1.65) / 90000 = 15840 / 90000 = 0.176
    // with 10% reserve = 0.176 * 1.1 = 0.1936 -> 0.19 kg/m²
    const grout = calculateGroutConsumptionKgM2(300, 300, 8, 2, 1.65);
    expect(grout).toBe(0.19);
  });
});
