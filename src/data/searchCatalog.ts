export interface SearchItem {
  id: string;
  title: string;
  category: 'calculator' | 'article' | 'page';
  categoryLabel: string;
  categoryGroup?: 'fundament' | 'steny' | 'krovlya' | 'otdelka' | 'inzheneriya' | 'info';
  url: string;
  normCode?: string;
  description: string;
  keywords: string[];
  icon: string;
}

export const SEARCH_ITEMS: SearchItem[] = [
  // 1. Нулевой цикл и фундамент
  {
    id: 'kalkulyator-betona',
    title: 'Калькулятор бетона для фундамента',
    category: 'calculator',
    categoryLabel: 'Фундамент',
    categoryGroup: 'fundament',
    url: '/kalkulyatory/kalkulyator-betona/',
    normCode: 'ГОСТ 7473-2010',
    description: 'Расчёт кубатуры ленты, плиты, свай, массы смеси и рейсов миксера.',
    keywords: ['бетон', 'ленточный', 'плита', 'сваи', 'раствор', 'кубатура', 'цемент', 'миксер', 'м200', 'м300', 'м350', 'фундамент'],
    icon: 'cube'
  },
  {
    id: 'kalkulyator-armatury',
    title: 'Арматурный каркас фундамента',
    category: 'calculator',
    categoryLabel: 'Фундамент',
    categoryGroup: 'fundament',
    url: '/kalkulyatory/kalkulyator-armatury/',
    normCode: 'ГОСТ 5781-82 / СП 63',
    description: 'Длина и вес прутков А500С, хомуты, нахлёсты и защитный слой бетона.',
    keywords: ['арматура', 'каркас', 'а500с', 'пруток', 'хомуты', 'нахлест', 'гибка', 'тоннаж', 'сталь', 'ростверк'],
    icon: 'grid'
  },
  {
    id: 'kalkulyator-glubiny-promerzaniya',
    title: 'Глубина промерзания грунта',
    category: 'calculator',
    categoryLabel: 'Фундамент',
    categoryGroup: 'fundament',
    url: '/kalkulyatory/kalkulyator-glubiny-promerzaniya/',
    normCode: 'СП 22.13330.2016',
    description: 'Нормативная глубина промерзания по регионам РФ для суглинков, песков и супесей.',
    keywords: ['промерзание', 'грунт', 'суглинок', 'песок', 'мороз', 'отмостка', 'города', 'климат', 'подошва', 'пучение'],
    icon: 'thermometer'
  },
  {
    id: 'kalkulyator-septika',
    title: 'Септик и очистные сооружения',
    category: 'calculator',
    categoryLabel: 'Фундамент',
    categoryGroup: 'fundament',
    url: '/kalkulyatory/kalkulyator-septika/',
    normCode: 'СП 32.13330.2018',
    description: 'Трёхсуточный объём стоков на семью, бетонные кольца и площадь фильтрации.',
    keywords: ['септик', 'канализация', 'кольца', 'стоки', 'фильтрация', 'дренаж', 'станция', 'кс', 'слив'],
    icon: 'droplet'
  },

  // 2. Стены и перекрытия
  {
    id: 'kalkulyator-kirpicha',
    title: 'Кирпичная кладка стен',
    category: 'calculator',
    categoryLabel: 'Стены',
    categoryGroup: 'steny',
    url: '/kalkulyatory/kalkulyator-kirpicha/',
    normCode: 'ГОСТ 530-2012',
    description: 'Расчёт рядового и облицовочного кирпича, раствора и вычет проёмов.',
    keywords: ['кирпич', 'кладка', 'одинарный', 'полуторный', 'облицовка', 'раствор', 'швы', 'проемы', 'стены'],
    icon: 'layers'
  },
  {
    id: 'kalkulyator-gazobetona',
    title: 'Газобетонные блоки (D400–D600)',
    category: 'calculator',
    categoryLabel: 'Стены',
    categoryGroup: 'steny',
    url: '/kalkulyatory/kalkulyator-gazobetona/',
    normCode: 'ГОСТ 31360-2007',
    description: 'Кубатура газоблоков, расход полиуретанового клея или сухой смеси.',
    keywords: ['газобетон', 'пеноблок', 'газоблок', 'd400', 'd500', 'd600', 'клей', 'блоки', 'армопояс', 'перемычки'],
    icon: 'box'
  },
  {
    id: 'kalkulyator-pilomaterialov',
    title: 'Пиломатериалы: доска и брус',
    category: 'calculator',
    categoryLabel: 'Стены',
    categoryGroup: 'steny',
    url: '/kalkulyatory/kalkulyator-pilomaterialov/',
    normCode: 'ГОСТ 8486-86',
    description: 'Перевод кубических метров в штуки и обратно, площадь обшивки и масса партии.',
    keywords: ['доска', 'брус', 'пиломатериалы', 'кубы', 'штуки', 'обрезная', 'вагонка', 'дерево', 'каркас'],
    icon: 'columns'
  },

  // 3. Кровля и стропила
  {
    id: 'kalkulyator-krovli',
    title: 'Геометрическая площадь кровли',
    category: 'calculator',
    categoryLabel: 'Кровля',
    categoryGroup: 'krovlya',
    url: '/kalkulyatory/kalkulyator-krovli/',
    normCode: 'СП 17.13330.2017',
    description: 'Двускатная, вальмовая и односкатная крыша: площадь скатов, карнизы, конёк.',
    keywords: ['кровля', 'крыша', 'скаты', 'вальмовая', 'двускатная', 'металлочерепица', 'профнастил', 'ондулин', 'уклон'],
    icon: 'triangle'
  },
  {
    id: 'kalkulyator-snegovoy-nagruzki',
    title: 'Снеговая нагрузка на стропила',
    category: 'calculator',
    categoryLabel: 'Кровля',
    categoryGroup: 'krovlya',
    url: '/kalkulyatory/kalkulyator-snegovoy-nagruzki/',
    normCode: 'СП 20.13330.2016',
    description: 'Давление снегового пласта по зонам РФ I–VIII с проверкой угла наклона.',
    keywords: ['снег', 'нагрузка', 'стропила', 'снеговой район', 'давление', 'шаг стропил', 'каркас крыши'],
    icon: 'cloud-snow'
  },

  // 4. Отделка и ремонт
  {
    id: 'kalkulyator-utepleniya',
    title: 'Теплоизоляция стен (ГСОП)',
    category: 'calculator',
    categoryLabel: 'Отделка',
    categoryGroup: 'otdelka',
    url: '/kalkulyatory/kalkulyator-utepleniya/',
    normCode: 'СП 50.13330.2012',
    description: 'Толщина минеральной ваты, пенопласта или PIR по климатическому району.',
    keywords: ['утепление', 'теплоизоляция', 'минвата', 'пеноплекс', 'pir', 'гсоп', 'сопротивление', 'фасад'],
    icon: 'shield'
  },
  {
    id: 'kalkulyator-styazhki',
    title: 'Цементная стяжка пола',
    category: 'calculator',
    categoryLabel: 'Отделка',
    categoryGroup: 'otdelka',
    url: '/kalkulyatory/kalkulyator-styazhki/',
    normCode: 'СП 29.13330.2011',
    description: 'Объём ЦПС смеси, мешки по 25/50 кг, наливной пол и демпферная лента.',
    keywords: ['стяжка', 'пол', 'наливной пол', 'цпс', 'пескобетон', 'м150', 'м200', 'мешки', 'маяки'],
    icon: 'square'
  },
  {
    id: 'kalkulyator-shtukaturki',
    title: 'Штукатурка стен по маякам',
    category: 'calculator',
    categoryLabel: 'Отделка',
    categoryGroup: 'otdelka',
    url: '/kalkulyatory/kalkulyator-shtukaturki/',
    normCode: 'СП 71.13330.2017',
    description: 'Расход гипсовой (Ротбанд) и цементной штукатурки по кривизне стен.',
    keywords: ['штукатурка', 'гипсовая', 'ротбанд', 'маяки', 'выравнивание', 'стены', 'мешки', 'расход'],
    icon: 'feather'
  },
  {
    id: 'kalkulyator-shpaklevki',
    title: 'Шпаклёвка стен и потолков (Q1–Q4)',
    category: 'calculator',
    categoryLabel: 'Отделка',
    categoryGroup: 'otdelka',
    url: '/kalkulyatory/kalkulyator-shpaklevki/',
    normCode: 'СП 71.13330.2017',
    description: 'Финишное шпаклевание под обои и покраску: стандарты Q1–Q4, сухие смеси и полимерные пасты.',
    keywords: ['шпаклевка', 'шпатлевка', 'q1', 'q2', 'q3', 'q4', 'ветонита', 'ротбанд паста', 'danogips', 'sheetrock', 'фуген', 'грунтовка', 'шлифовка'],
    icon: 'layers'
  },
  {
    id: 'kalkulyator-gipsokartona',
    title: 'Гипсокартон и профили (ГКЛ)',
    category: 'calculator',
    categoryLabel: 'Отделка',
    categoryGroup: 'otdelka',
    url: '/kalkulyatory/kalkulyator-gipsokartona/',
    normCode: 'СП 163.1325800',
    description: 'Перегородки С 111/112, фальшстены и потолки: листы ГКЛ, профили ПН/ПС, подвесы, крабы и саморезы.',
    keywords: ['гипсокартон', 'гкл', 'гвл', 'перегородка', 'профиль', 'кнауф', 'пн', 'пс', 'пп', 'крабы', 'подвесы', 'саморезы', 'потолок'],
    icon: 'grid'
  },
  {
    id: 'kalkulyator-plitki',
    title: 'Плитка и эпоксидная затирка',
    category: 'calculator',
    categoryLabel: 'Отделка',
    categoryGroup: 'otdelka',
    url: '/kalkulyatory/kalkulyator-plitki/',
    normCode: 'СП 71.13330.2017',
    description: 'Керамогранит, кафель, клей и затирка швов с запасом на подрезку.',
    keywords: ['плитка', 'керамогранит', 'затирка', 'клей', 'кафель', 'швы', 'крестики', 'санузел', 'ванная'],
    icon: 'grid'
  },
  {
    id: 'kalkulyator-lestnicy',
    title: 'Эргономика межэтажной лестницы',
    category: 'calculator',
    categoryLabel: 'Отделка',
    categoryGroup: 'otdelka',
    url: '/kalkulyatory/kalkulyator-lestnicy/',
    normCode: 'СП 55.13330.2016',
    description: 'Формула Блонделя 2h + s = 63 см: проступь, подступенок, проём и угол наклона.',
    keywords: ['лестница', 'ступени', 'блондель', 'подступенок', 'проступь', 'косоур', 'тетива', 'проем'],
    icon: 'stairs'
  },

  // 5. Инженерные сети
  {
    id: 'kalkulyator-secheniya-kabelya',
    title: 'Сечение электрического кабеля',
    category: 'calculator',
    categoryLabel: 'Инженерия',
    categoryGroup: 'inzheneriya',
    url: '/kalkulyatory/kalkulyator-secheniya-kabelya/',
    normCode: 'ПУЭ-7',
    description: 'Подбор сечения медного кабеля (ВВГнг) по нагрузке в кВт и падению напряжения.',
    keywords: ['кабель', 'провод', 'ввгнг', 'сечение', 'электрика', 'мощность', 'квт', 'амперы', 'автомат'],
    icon: 'zap'
  },
  {
    id: 'kalkulyator-ventilyacii',
    title: 'Вентиляция и воздухообмен',
    category: 'calculator',
    categoryLabel: 'Инженерия',
    categoryGroup: 'inzheneriya',
    url: '/kalkulyatory/kalkulyator-ventilyacii/',
    normCode: 'СП 60.13330.2020',
    description: 'Объём притока свежего воздуха по числу жильцов и диаметры вентканалов.',
    keywords: ['вентиляция', 'воздухообмен', 'приток', 'вытяжка', 'вентканал', 'диаметр', 'кратность', 'кубы в час'],
    icon: 'wind'
  },

  // Статьи
  {
    id: 'stati-beton',
    title: 'Как точно рассчитать объём бетона для ленточного фундамента по СП 63.13330',
    category: 'article',
    categoryLabel: 'Статьи',
    url: '/stati/kak-rasschitat-beton-dlya-fundamenta/',
    normCode: 'СП 63 / ГОСТ 7473',
    description: 'Разбор формулы геометрии ленты с учётом углов, распора опалубки и уплотнения.',
    keywords: ['статья', 'руководство', 'бетон', 'лента', 'опалубка', 'вибрирование', 'ошибки'],
    icon: 'file-text'
  },
  {
    id: 'stati-gazobeton',
    title: 'Кладка стен из газобетона: расчёт блоков, клея и армирования по ГОСТ 31360',
    category: 'article',
    categoryLabel: 'Статьи',
    url: '/stati/kladka-gazobetona-gost-31360/',
    normCode: 'ГОСТ 31360 / СП 15',
    description: 'Технология возведения стен из автоклавного газобетона: клей, швы и арматура.',
    keywords: ['статья', 'руководство', 'газобетон', 'тонкошовный клей', 'd500', 'армирование швов'],
    icon: 'file-text'
  },
  {
    id: 'stati-lestnica',
    title: 'Расчёт лестницы на второй этаж по формуле Блонделя и СП 55.13330',
    category: 'article',
    categoryLabel: 'Статьи',
    url: '/stati/raschet-lestnicy-formula-blondelya/',
    normCode: 'СП 55 / Блондель',
    description: 'Инженерная методика проектирования безопасной и удобной межэтажной лестницы.',
    keywords: ['статья', 'руководство', 'лестница', 'формула блонделя', 'эргономика шага', 'безопасность'],
    icon: 'file-text'
  },

  // Основные разделы
  {
    id: 'page-kalkulyatory',
    title: 'Каталог строительных калькуляторов',
    category: 'page',
    categoryLabel: 'Разделы',
    url: '/kalkulyatory/',
    description: 'Все 16 онлайн-калькуляторов с фильтрами по этапам строительства.',
    keywords: ['каталог', 'все калькуляторы', 'список', 'расчеты'],
    icon: 'layers'
  },
  {
    id: 'page-normy',
    title: 'База строительных норм СП и ГОСТ',
    category: 'page',
    categoryLabel: 'Разделы',
    url: '/normy/',
    description: 'Официальные первоисточники строительных норм, ГОСТ и сводов правил.',
    keywords: ['нормы', 'гост', 'сп', 'снип', 'документы', 'стандарты'],
    icon: 'shield'
  },
  {
    id: 'page-o-proekte',
    title: 'О проекте «СтройРасчёт»',
    category: 'page',
    categoryLabel: 'Разделы',
    url: '/o-proekte/',
    description: 'Инженерные принципы, точность расчётов и отсутствие скрытых накруток.',
    keywords: ['о проекте', 'миссия', 'редакция', 'точность', 'о нас'],
    icon: 'info'
  },
  {
    id: 'page-kontakty',
    title: 'Контакты и обратная связь',
    category: 'page',
    categoryLabel: 'Разделы',
    url: '/kontakty/',
    description: 'Связь с инженерной редакцией и предложения по сотрудничеству.',
    keywords: ['контакты', 'почта', 'обратная связь', 'поддержка'],
    icon: 'mail'
  }
];
