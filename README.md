# 🏗️ СтройРасчёт (StroiRaschet)

> **Инженерный портал строительных калькуляторов онлайн по СП, ГОСТ и ПУЭ-7 с интерактивной процедурной 3D-визуализацией.**

[![CI](https://github.com/Mohito-s/StroiRaschet/actions/workflows/ci.yml/badge.svg)](https://github.com/Mohito-s/StroiRaschet/actions/workflows/ci.yml)
[![Astro](https://img.shields.io/badge/Astro-5.4-bc52ee?logo=astro&logoColor=white)](https://astro.build)
[![Preact](https://img.shields.io/badge/Preact-10-673ab8?logo=preact&logoColor=white)](https://preactjs.com)
[![Three.js](https://img.shields.io/badge/Three.js-0.186-black?logo=threedotjs&logoColor=white)](https://threejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vitest](https://img.shields.io/badge/Vitest-3.0-729b1b?logo=vitest&logoColor=white)](https://vitest.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 🌟 Ключевые особенности

- 📐 **18 инженерных калькуляторов по СП, ГОСТ и ПУЭ-7:**
  - **Фундамент:** бетон (ГОСТ 7473-2010), арматурный каркас (СП 63 / ГОСТ 5781-82), глубина промерзания грунта (СП 22 / СП 131), объём септика (СП 32).
  - **Стены и перекрытия:** кирпичная кладка (ГОСТ 530-2012), газобетон (ГОСТ 31360-2007), пиломатериалы (ГОСТ 8486-86).
  - **Кровля и теплотехника:** геометрия кровли (СП 17), снеговая нагрузка на стропила (СП 20 / СП 64), утепление стен по ГСОП (СП 50).
  - **Отделка и ремонт:** цементная и полусухая стяжка (СП 29), штукатурка по маякам (СП 71), шпаклёвка Q1–Q4 (СП 71 / ГОСТ 31387), гипсокартон и металлокаркас КНАУФ (СП 163 / ГОСТ 32614), плитка и затирка (СП 71), эргономика лестницы по Блонделю (СП 55).
  - **Инженерные сети:** сечение кабеля по мощности и падению напряжения (ПУЭ-7), вентиляция и воздухообмен (СП 60 / СП 54).
- 🗺️ **104 климатические pSEO-страницы городов РФ + 12 инженерных статей:**
  - По 52 городам РФ (база СП 131.13330.2020) генерируются отдельные страницы глубины промерзания (`/kalkulyator-glubiny-promerzaniya/<city>/`) и снеговой нагрузки (`/kalkulyator-snegovoy-nagruzki/<city>/`) с предзаполненными формами, таблицами и FAQ JSON-LD.
  - 12 экспертных инженерных руководств (`/stati/`) с нормативными таблицами, разбором ошибок и прямой привязкой к калькуляторам.
  - Всего в статической сборке **145 HTML-страниц**, валидируемых автоматическим SEO-аудитом (`npm run check:seo`).
- 🏠 **Процедурная 3D-сцена (Three.js WebGL + Postprocessing):**
  - Дом генерируется процедурно (`buildHouse()`) из отдельных параметрических кирпичей, цоколя, фронтонов, черепицы, трубы с дымом и тёплых окон.
  - Единый WebGL-контекст между страницами (`ClientRouter` + `transition:persist`), плавная трансформация `house` (главная) ↔ `ambient` (внутренние страницы) без переинициализации.
  - Адаптация под слабые устройства, пауза при уходе из viewport и фреймрейт-независимые анимации (`dt`-сглаживание).
- 🛠️ **Практичные инструменты для объекта:**
  - **1-клик шеринг расчёта** через URL-параметры (`history.replaceState`) — отправка точной конфигурации прорабу или бригаде.
  - **Смета «Мой дом»** (`localStorage`) с экспортом в CSV (Excel / 1С) и чистой 1-страничной печатью / экспортом в PDF.
  - **Быстрый поиск `Cmd+K` / `Ctrl+K`** (Spotlight Search) по всем калькуляторам, статьям и нормам + мобильный нижний док (Thumb Zone).
  - **PWA и офлайн-режим** (`public/sw.js`, `manifest.webmanifest`) — калькуляторы работают на стройплощадке без сети.
- 🎨 **6 калиброванных цветовых тем:**
  - *Неон-чертёж (`neon`)*, *Тёплый уют (`warm`)*, *Лес (`forest`)*, *Закат (`sunset`)*, *Светлая (`light`)*, *Dark (`dark`)*.
  - Единый источник правды в `src/config/theme.ts`, автоматический пересчёт 3D-освещения и защита контраста автотестами (`tests/footer-contrast.test.ts`).

---

## 📂 Структура проекта

```text
Stroicalc/
├── .github/workflows/ci.yml   # CI: check:types -> tests -> build -> check:seo (Node 22)
├── public/                    # Статика, PWA (sw.js, manifest), robots.txt, llms.txt
├── scripts/
│   └── check-seo.ts           # Автоматический SEO-аудит dist/ (meta, JSON-LD, ссылки, sitemap)
├── src/
│   ├── components/
│   │   ├── calculators/       # Preact-острова калькуляторов и общие контролы (common/)
│   │   ├── common/            # Header (Mega-Menu), Footer, SpotlightSearch, MobileBottomBar
│   │   ├── home/              # Виджет сохранённых расчётов «Мой дом»
│   │   ├── seo/               # BaseHead, JsonLd (WebApplication, HowTo, FAQPage, BreadcrumbList)
│   │   └── HouseOrb.ts        # Ядро Three.js сцены (процедурный дом, шейдеры, bloom)
│   ├── config/                # Темы (theme.ts), метаданные сайта (site.ts), партнёры
│   ├── data/                  # Реестры калькуляторов, статей, норм СП/ГОСТ, климатология 52 городов
│   ├── layouts/               # BaseLayout.astro и CalculatorLayout.astro
│   ├── lib/
│   │   ├── calc/              # Чистые математические ядра калькуляторов и urlSync.ts
│   │   └── storage/           # Хранилище «Мой дом» и CSV-экспорт (myHouse.ts)
│   ├── pages/                 # Astro SSG маршруты (калькуляторы, pSEO города, статьи, служебные)
│   └── styles/                # Tailwind CSS 3 и семантические переменные 6 тем (global.css)
├── tests/                     # 23 файла unit-тестов Vitest (99 тестов расчётных ядер и контраста)
└── nginx.conf.example         # Продакшен-конфиг Nginx (TLS, CSP/HSTS, кэш, trailing slash)
```

---

## 🚀 Быстрый старт

### Требования
- Node.js 20.x или 22 LTS
- npm 10.x+

### Установка зависимостей
```bash
npm install
```

### Запуск в режиме разработки
```bash
npm run dev
```
Сервер запустится по адресу `http://localhost:4321` (также доступен в локальной сети для тестов со смартфона).  
Для включения панели калибровки 3D-сцены (`lil-gui`) добавьте `?tune=1` к URL.

### Полный цикл верификации
```bash
npm run check:types   # Генерация типов Astro + проверка TypeScript (0 ошибок)
npm test              # Прогон всех unit-тестов Vitest (tests/ + src/data/)
npm run build         # Astro check + статическая сборка 145 страниц в dist/
npm run check:seo     # Расширенный SEO-аудит собранного dist/
```

---

## 🤖 Разработка с помощью ИИ

Проект создан в режиме AI-assisted engineering: постановка продуктовой архитектуры, отбор нормативной базы СП/ГОСТ и финальная приёмка выполнялись владельцем проекта, а реализация кода, 3D-сцены, тестов, SEO-инфраструктуры и аудитов велась с помощью современных AI-агентов (Antigravity / Gemini, OpenCode).

Каждая инженерная формула покрыта unit-тестами на контрольных примерах и привязана к конкретному пункту СП, ГОСТ или ПУЭ-7; автоматический CI-конвейер проверяет типы, тесты, сборку и SEO при каждом изменении.

---

## 📄 Лицензия

Проект распространяется под лицензией MIT. Подробнее см. в файле [LICENSE](LICENSE).
