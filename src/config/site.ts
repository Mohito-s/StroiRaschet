// SEO, Analytics & Social Channels (можно переопределять через env в Cloudflare Pages / GitHub)
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const nodeEnv = typeof process !== 'undefined' ? process.env : {};

export const SITE_NAME = 'СтройРасчёт';
export const SITE_TAGLINE = 'Строительные калькуляторы онлайн по СП и ГОСТ';
export const SITE_URL = (
  env.PUBLIC_SITE_URL ||
  nodeEnv.PUBLIC_SITE_URL ||
  'https://stroyraschet-8fu.pages.dev'
).replace(/\/$/, '');
export const SITE_DESCRIPTION = 'Профессиональные и точные строительные калькуляторы для фундамента, стен, кровли, пиломатериалов и инженерных систем. Расчёты строго по СП и ГОСТ.';

// Contacts & Community (публичные ссылки задаются через env, не хардкодятся в репозитории)
export const CONTACT_EMAIL = 'contact@stroyraschet.ru';
export const TELEGRAM_URL = env.PUBLIC_TG_CHANNEL_URL || '';
export const TELEGRAM_GROUP_URL = env.PUBLIC_TG_GROUP_URL || '';
export const VK_GROUP_URL = env.PUBLIC_VK_GROUP_URL || '';
export const OK_GROUP_URL = env.PUBLIC_OK_GROUP_URL || '';
export const DZEN_CHANNEL_URL = env.PUBLIC_DZEN_CHANNEL_URL || '';
export const OPERATOR_NAME = 'Администрация сервиса СтройРасчёт';
export const ATTRIBUTION_TEXT = 'Цитирование допускается со ссылкой на источник.';

// Lightweight Feedback API (Cloudflare Pages Function: functions/api/feedback.ts)
export const FEEDBACK_ENDPOINT = '/api/feedback';

export const YANDEX_VERIFICATION = env.PUBLIC_YANDEX_VERIFICATION || '';
export const GOOGLE_VERIFICATION = env.PUBLIC_GOOGLE_VERIFICATION || '';
export const YANDEX_METRIKA_ID = env.PUBLIC_YANDEX_METRIKA_ID || '';
