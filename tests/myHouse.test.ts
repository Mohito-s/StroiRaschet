import { describe, it, expect } from 'vitest';
import {
  exportCalculationsJson,
  generateCalculationsCsv,
  generateCalculationsText,
  importCalculationsJson,
  type SavedCalculation
} from '../src/lib/storage/myHouse';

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

  it('neutralizes CSV formula injection prefixes (=, +, -, @)', () => {
    const mockList: SavedCalculation[] = [
      {
        id: '3',
        calcSlug: 'kalkulyator-betona',
        calcName: '=CMD()',
        title: '+1+1',
        summary: '@SUM(A1:A2)',
        date: '-2026',
        timestamp: 1762732800000,
        url: '/kalkulyatory/kalkulyator-betona/'
      }
    ];

    const csv = generateCalculationsCsv(mockList);
    expect(csv).toContain('"\'=CMD()"');
    expect(csv).toContain('"\'+1+1"');
    expect(csv).toContain('"\'@SUM(A1:A2)"');
    expect(csv).toContain('"\'-2026"');
  });

  it('formats plain-text summary and round-trips JSON backup safely', () => {
    const mockList: SavedCalculation[] = [
      {
        id: '10',
        calcSlug: 'kalkulyator-betona',
        calcName: 'Бетон для фундамента',
        title: 'Лента 10х10',
        summary: '22.4 м³ · М300',
        date: '20 дек. 2026',
        timestamp: 1766188800000,
        url: '/kalkulyatory/kalkulyator-betona/?type=tape'
      }
    ];

    const txt = generateCalculationsText(mockList);
    expect(txt).toContain('Сводная смета «Мой дом»');
    expect(txt).toContain('1. Лента 10х10 [Бетон для фундамента]');
    expect(txt).toContain('22.4 м³ · М300');

    const json = exportCalculationsJson(mockList);
    const res = importCalculationsJson(json);
    expect(res.imported).toBe(1);
    expect(res.total).toBe(1);

    // Rejects invalid payloads
    expect(() => importCalculationsJson('{"foo":"bar"}')).toThrow();
  });
});
