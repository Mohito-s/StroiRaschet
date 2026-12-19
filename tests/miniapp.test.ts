import { describe, it, expect } from 'vitest';
import { detectMiniAppHost, resolveStartParamPath } from '../src/lib/miniapp/bridge';

describe('Universal Mini App Bridge (Telegram + MAX)', () => {
  it('stays strictly in browser mode for regular visitors (zero external SDK overhead)', () => {
    const host = detectMiniAppHost({
      search: '?type=tape&len=44',
      hash: '',
      userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/128.0',
      hasTelegramWebApp: false,
      hasMaxWebApp: false
    });
    expect(host).toBe('browser');
  });

  it('detects Telegram Mini App by hash params, start param, or WebApp global', () => {
    expect(
      detectMiniAppHost({
        search: '',
        hash: '#tgWebAppData=user%3D123&tgWebAppVersion=7.0&tgWebAppPlatform=android',
        userAgent: 'Mozilla/5.0',
        hasTelegramWebApp: false,
        hasMaxWebApp: false
      })
    ).toBe('telegram');

    expect(
      detectMiniAppHost({
        search: '?tgWebAppStartParam=beton',
        hash: '',
        userAgent: 'Mozilla/5.0',
        hasTelegramWebApp: false,
        hasMaxWebApp: false
      })
    ).toBe('telegram');
  });

  it('detects MAX Mini App by WebAppData, max_app flag, or window.WebApp global', () => {
    expect(
      detectMiniAppHost({
        search: '?max_app=1',
        hash: '',
        userAgent: 'Mozilla/5.0',
        hasTelegramWebApp: false,
        hasMaxWebApp: false
      })
    ).toBe('max');

    expect(
      detectMiniAppHost({
        search: '',
        hash: '',
        userAgent: 'Mozilla/5.0',
        hasTelegramWebApp: false,
        hasMaxWebApp: true
      })
    ).toBe('max');
  });

  it('supports ?miniapp=1 preview mode in regular desktop browsers', () => {
    expect(
      detectMiniAppHost({
        search: '?miniapp=1',
        hash: '',
        userAgent: 'Mozilla/5.0 Firefox/130.0',
        hasTelegramWebApp: false,
        hasMaxWebApp: false
      })
    ).toBe('preview');
  });

  it('resolves safe calculator & article startapp deep-links and blocks open redirects', () => {
    expect(resolveStartParamPath('beton')).toBe('/kalkulyatory/kalkulyator-betona/');
    expect(resolveStartParamPath('gazobeton')).toBe('/kalkulyatory/kalkulyator-gazobetona/');
    expect(resolveStartParamPath('kalkulyator-plitki')).toBe('/kalkulyatory/kalkulyator-plitki/');
    expect(resolveStartParamPath('article__marka-betona-m200-m350')).toBe('/stati/marka-betona-m200-m350/');

    // Security: reject external URLs, path traversal, and invalid inputs
    expect(resolveStartParamPath('https://evil.com')).toBeNull();
    expect(resolveStartParamPath('../admin')).toBeNull();
    expect(resolveStartParamPath('article__../../etc/passwd')).toBeNull();
    expect(resolveStartParamPath('')).toBeNull();
  });
});
