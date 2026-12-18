export const SITE_NAME = 'СтройРасчёт';
export const SITE_TAGLINE = 'Строительные калькуляторы онлайн по СП и ГОСТ';
export const SITE_URL = 'https://stroyraschet.ru';
export const SITE_DESCRIPTION = 'Профессиональные и точные строительные калькуляторы для фундамента, стен, кровли, пиломатериалов и инженерных систем. Расчёты строго по СП и ГОСТ.';

// Contacts & Community
export const CONTACT_EMAIL = 'contact@stroyraschet.ru';
export const TELEGRAM_URL = 'https://t.me/stroyraschet';
export const OPERATOR_NAME = 'Администрация сервиса СтройРасчёт';
export const ATTRIBUTION_TEXT = 'Цитирование допускается со ссылкой на источник.';

// Lightweight Feedback API (Cloudflare Pages Function: functions/api/feedback.ts)
export const FEEDBACK_ENDPOINT = '/api/feedback';

// SEO & Analytics verification tokens (можно задавать через env в Cloudflare Pages)
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
export const YANDEX_VERIFICATION = env.PUBLIC_YANDEX_VERIFICATION || '';
export const GOOGLE_VERIFICATION = env.PUBLIC_GOOGLE_VERIFICATION || '';
export const YANDEX_METRIKA_ID = env.PUBLIC_YANDEX_METRIKA_ID || '';
