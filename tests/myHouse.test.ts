import { describe, it, expect } from 'vitest';
import { generateCalculationsCsv, type SavedCalculation } from '../src/lib/storage/myHouse';

describe('generateCalculationsCsv', () => {
  it('generates valid UTF-8 BOM CSV with semicolon delimiter', () => {
    const mockList: SavedCalculation[] = [
      {
        id: '1',
        calcSlug: 'kalkulyator-betona',
        calcName: 'Бетон для фундамента',
        title: 'Фундамент (Лента): 20.2 м³',
        summary: 'Объём смеси: 20.2 м³ • Вес: 48.5 т',
        date: '10 нояб. 2026',
        timestamp: 1762732800000,
        url: '/kalkulyatory/kalkulyator-betona/?type=tape'
      }
    ];

    const csv = generateCalculationsCsv(mockList);

    // Starts with UTF-8 BOM
    expect(csv.charCodeAt(0)).toBe(0xFEFF);
    expect(csv).toContain('Бетон для фундамента');
    expect(csv).toContain('Фундамент (Лента): 20.2 м³');
    expect(csv).toContain('Ссылка на расчёт');
  });

  it('escapes quotes in CSV entries properly', () => {
    const mockList: SavedCalculation[] = [
      {
        id: '2',
        calcSlug: 'kalkulyator-kirpicha',
        calcName: 'Кирпич "Премиум"',
        title: 'Дом 10х10 "Стандарт"',
        summary: 'Расход: 12000 шт "одинарного"',
        date: '10 нояб. 2026',
        timestamp: 1762732800000,
        url: '/kalkulyatory/kalkulyator-kirpicha/'
      }
    ];

    const csv = generateCalculationsCsv(mockList);
    expect(csv).toContain('""Премиум""');
    expect(csv).toContain('""Стандарт""');
  });
});
