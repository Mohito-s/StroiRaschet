import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getUrlString,
  getUrlNumber,
  getUrlBoolean,
  syncUrlParams,
  flushUrlParams,
  getShareableUrl
} from '../src/lib/calc/urlSync';

describe('urlSync (Pillar 3: 1-Click Calculation Share)', () => {
  let mockUrl: URL;

  beforeEach(() => {
    mockUrl = new URL('https://stroyraschet.ru/kalkulyatory/kalkulyator-betona/?theme=neon&type=tape&length=40&margin=5&skirt=true');
    
    (globalThis as any).window = {
      get location() {
        return mockUrl;
      },
      set location(val: any) {
        mockUrl = val;
      },
      history: {
        state: null,
        replaceState: vi.fn((_state, _title, url) => {
          mockUrl = new URL(url, 'https://stroyraschet.ru');
        })
      }
    };
  });

  afterEach(() => {
    delete (globalThis as any).window;
  });

  it('correctly reads string, number, and boolean from URL query parameters', () => {
    expect(getUrlString('type', 'slab')).toBe('tape');
    expect(getUrlString('missing', 'default')).toBe('default');

    expect(getUrlNumber('length', 10)).toBe(40);
    expect(getUrlNumber('margin', 7)).toBe(5);
    expect(getUrlNumber('missing', 12)).toBe(12);

    expect(getUrlBoolean('skirt', false)).toBe(true);
    expect(getUrlBoolean('missing', true)).toBe(true);
  });

  it('preserves existing parameters like theme while updating calculator params', () => {
    syncUrlParams({ length: 48, width: 0.5, height: 0.9 }, 0); // Immediate
    expect((window as any).history.replaceState).toHaveBeenCalled();

    // Verify theme=neon is preserved
    expect(getUrlString('theme', '')).toBe('neon');
    expect(getUrlNumber('length', 0)).toBe(48);
    expect(getUrlNumber('width', 0)).toBe(0.5);
    expect(getUrlNumber('height', 0)).toBe(0.9);
  });

  it('deletes empty, null, or undefined keys from the URL', () => {
    syncUrlParams({ length: undefined, margin: null, type: '' }, 0);
    const search = mockUrl.search;
    expect(search).not.toContain('length=');
    expect(search).not.toContain('margin=');
    expect(search).not.toContain('type=');
    // theme should still be intact
    expect(search).toContain('theme=neon');
  });

  it('flushes pending debounced params immediately when requested', () => {
    vi.useFakeTimers();
    syncUrlParams({ grade: 'M300' }, 250);
    // Not flushed yet
    expect(getUrlString('grade', '')).toBe('');

    flushUrlParams();
    expect(getUrlString('grade', '')).toBe('M300');
    vi.useRealTimers();
  });

  it('generates a full shareable URL with current parameters', () => {
    syncUrlParams({ length: 50 }, 0);
    const shareUrl = getShareableUrl();
    expect(shareUrl).toContain('https://stroyraschet.ru/kalkulyatory/kalkulyator-betona/');
    expect(shareUrl).toContain('length=50');
  });

  it('returns safe fallback in SSR environment without window', () => {
    delete (globalThis as any).window;
    expect(getUrlString('type', 'fallback')).toBe('fallback');
    expect(getUrlNumber('length', 99)).toBe(99);
    expect(getUrlBoolean('skirt', false)).toBe(false);
    expect(getShareableUrl()).toBe('');
  });
});
