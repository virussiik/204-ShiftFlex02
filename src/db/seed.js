import { getDb } from './connection.js';
import { runMigrations } from './migrate.js';
import { hashPassword } from '../utils/security.js';

export const ACHIEVEMENTS_SEED = [
  {
    code: 'first_shift',
    title_uk: 'Перша зміна',
    title_en: 'First Shift',
    description_uk: 'Успішно завершіть свою першу зміну на ShiftFlex.',
    description_en: 'Successfully complete your very first shift on ShiftFlex.',
    icon: 'Zap',
    xp_reward: 100,
    tier: 'lime',
  },
  {
    code: 'early_bird',
    title_uk: 'Рання пташка',
    title_en: 'Early Bird',
    description_uk: 'Завершіть ранкову зміну (початок до 09:00).',
    description_en: 'Complete an early morning shift starting before 09:00.',
    icon: 'Sunrise',
    xp_reward: 75,
    tier: 'bronze',
  },
  {
    code: 'night_owl',
    title_uk: 'Нічна сова',
    title_en: 'Night Owl',
    description_uk: 'Завершіть вечірню або нічну зміну (після 20:00).',
    description_en: 'Complete an evening or night shift running past 20:00.',
    icon: 'Moon',
    xp_reward: 85,
    tier: 'silver',
  },
  {
    code: 'five_shifts',
    title_uk: 'П’ять змін',
    title_en: '5 Shifts',
    description_uk: 'Завершіть 5 змін на платформі.',
    description_en: 'Complete 5 shifts on the platform.',
    icon: 'Award',
    xp_reward: 200,
    tier: 'silver',
  },
  {
    code: 'ten_shifts',
    title_uk: 'Десять змін',
    title_en: '10 Shifts',
    description_uk: 'Завершіть 10 змін і доведіть свою майстерність.',
    description_en: 'Complete 10 shifts and prove your mastery.',
    icon: 'Trophy',
    xp_reward: 400,
    tier: 'gold',
  },
  {
    code: 'reliable_worker',
    title_uk: 'Надійний виконавець',
    title_en: 'Reliable Worker',
    description_uk: 'Отримайте рейтинг 4.8+ за мінімум 3 відгуками.',
    description_en: 'Maintain a 4.8+ rating across at least 3 reviews.',
    icon: 'ShieldCheck',
    xp_reward: 250,
    tier: 'gold',
  },
  {
    code: 'profile_pro',
    title_uk: 'Профіль Про',
    title_en: 'Profile Pro',
    description_uk: 'Заповніть навички, категорії та графік доступності.',
    description_en: 'Complete your skills, preferred categories, and availability.',
    icon: 'UserCheck',
    xp_reward: 60,
    tier: 'bronze',
  },
  {
    code: 'quick_responder',
    title_uk: 'Швидкий зв’язок',
    title_en: 'Quick Responder',
    description_uk: 'Надішліть щонайменше 3 повідомлення роботодавцям у чаті.',
    description_en: 'Send at least 3 messages to employers in platform chat.',
    icon: 'MessageSquare',
    xp_reward: 50,
    tier: 'bronze',
  },
];

export const DEFAULT_SETTINGS = {
  promoted_job_price_uah: '99',
  business_plan_price_uah: '499',
  hiring_commission_percent: '7',
  hiring_commission_flat_uah: '0',
  maintenance_mode: 'false',
};

function offsetDate(daysFromNow) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export function seedDatabase(db = getDb()) {
  runMigrations(db);

  // Upsert achievements
  const insertAch = db.prepare(`
    INSERT INTO achievements (code, title_uk, title_en, description_uk, description_en, icon, xp_reward, tier)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(code) DO UPDATE SET
      title_uk = excluded.title_uk,
      title_en = excluded.title_en,
      description_uk = excluded.description_uk,
      description_en = excluded.description_en,
      icon = excluded.icon,
      xp_reward = excluded.xp_reward,
      tier = excluded.tier
  `);
  for (const a of ACHIEVEMENTS_SEED) {
    insertAch.run(a.code, a.title_uk, a.title_en, a.description_uk, a.description_en, a.icon, a.xp_reward, a.tier);
  }

  // Upsert default platform settings if missing
  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO platform_settings (key, value) VALUES (?, ?)
  `);
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    insertSetting.run(k, v);
  }

  // Check if already seeded with users
  const userCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  if (userCount > 0) {
    return;
  }

  db.exec('BEGIN;');
  try {
    const insertUser = db.prepare(`
      INSERT INTO users (email, password_hash, role, full_name, avatar_url, phone, city, district, lat, lng, language, theme, is_verified, is_demo)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const demoPass = hashPassword('ShiftFlex2026!');
    const adminPass = hashPassword('AdminShift2026!');

    // 1. Admin (real admin account for incubator evaluation)
    const adminId = insertUser.run(
      'admin@shiftflex.ua',
      adminPass,
      'admin',
      'Олександр Коваленко',
      'https://api.dicebear.com/9.x/notionists/svg?seed=AdminShiftFlex&backgroundColor=c8f169',
      '+380671000001',
      'Kyiv',
      'Pecherskyi',
      50.4501,
      30.5234,
      'uk',
      'dark',
      1,
      0
    ).lastInsertRowid;

    // 2. Demo Worker (for instant demo & full journey)
    const worker1Id = insertUser.run(
      'worker@shiftflex.ua',
      demoPass,
      'worker',
      'Софія Мельник',
      'https://api.dicebear.com/9.x/notionists/svg?seed=SofiaMelnyk&backgroundColor=c8f169',
      '+380672223344',
      'Kyiv',
      'Podil',
      50.4648,
      30.5173,
      'uk',
      'dark',
      1,
      1
    ).lastInsertRowid;

    const worker2Id = insertUser.run(
      'maksym.demo@shiftflex.ua',
      demoPass,
      'worker',
      'Максим Ткаченко',
      'https://api.dicebear.com/9.x/notionists/svg?seed=Maksym&backgroundColor=b6e3f4',
      '+380673334455',
      'Kyiv',
      'Shevchenkivskyi',
      50.4547,
      30.5038,
      'uk',
      'dark',
      1,
      1
    ).lastInsertRowid;

    const worker3Id = insertUser.run(
      'iryna.demo@shiftflex.ua',
      demoPass,
      'worker',
      'Ірина Савченко',
      'https://api.dicebear.com/9.x/notionists/svg?seed=Iryna&backgroundColor=d1d4f9',
      '+380674445566',
      'Lviv',
      'Halytskyi',
      49.8419,
      24.0315,
      'uk',
      'light',
      1,
      1
    ).lastInsertRowid;

    // 3. Demo Employers
    const emp1Id = insertUser.run(
      'employer@shiftflex.ua',
      demoPass,
      'employer',
      'Андрій Бондар',
      'https://api.dicebear.com/9.x/shapes/svg?seed=KavaLab&backgroundColor=c8f169',
      '+380501112233',
      'Kyiv',
      'Podil',
      50.4632,
      30.5161,
      'uk',
      'dark',
      1,
      1
    ).lastInsertRowid;

    const emp2Id = insertUser.run(
      'events@shiftflex.ua',
      demoPass,
      'employer',
      'Катерина Литвин',
      'https://api.dicebear.com/9.x/shapes/svg?seed=UnitEvents&backgroundColor=181b22',
      '+380502223344',
      'Kyiv',
      'Shevchenkivskyi',
      50.4408,
      30.4892,
      'uk',
      'dark',
      1,
      1
    ).lastInsertRowid;

    const emp3Id = insertUser.run(
      'lviv.retail@shiftflex.ua',
      demoPass,
      'employer',
      'Тарас Гнатюк',
      'https://api.dicebear.com/9.x/shapes/svg?seed=FestMarket&backgroundColor=c8f169',
      '+380503334455',
      'Lviv',
      'Halytskyi',
      49.8429,
      24.0305,
      'uk',
      'dark',
      1,
      1
    ).lastInsertRowid;

    const emp4Id = insertUser.run(
      'odesa.hub@shiftflex.ua',
      demoPass,
      'employer',
      'Олена Марченко',
      'https://api.dicebear.com/9.x/shapes/svg?seed=PortLogistics&backgroundColor=181b22',
      '+380504445566',
      'Odesa',
      'Prymorskyi',
      46.4825,
      30.7233,
      'uk',
      'dark',
      1,
      1
    ).lastInsertRowid;

    // Worker profiles
    const insertWorkerProfile = db.prepare(`
      INSERT INTO worker_profiles (
        user_id, headline, bio, skills_json, preferred_categories_json, preferred_locations_json,
        experience_years, experience_summary, desired_hourly_rate, work_schedule_prefs_json,
        availability_json, xp, level, streak_days, completed_shifts_count, rating_avg, rating_count,
        leaderboard_visible, show_real_name_on_leaderboard
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertWorkerProfile.run(
      worker1Id,
      'Студентка КПІ · Бариста & Івент-координатор',
      'Шукаю гнучкі зміни у другій половині дня та на вихідних. Маю досвід у specialty-кав’ярнях та на технологічних конференціях.',
      JSON.stringify(['Barista', 'POS Terminal', 'Customer Service', 'Event Registration', 'English B2']),
      JSON.stringify(['hospitality', 'events', 'retail']),
      JSON.stringify(['Kyiv', 'Podil', 'Shevchenkivskyi']),
      1.5,
      '1.5 роки досвіду у кав’ярні та на молодіжних заходах.',
      185,
      JSON.stringify(['day', 'evening', 'weekend']),
      JSON.stringify({
        [offsetDate(1)]: ['day', 'evening'],
        [offsetDate(2)]: ['morning', 'day'],
        [offsetDate(3)]: ['evening'],
        [offsetDate(4)]: ['day', 'evening'],
        [offsetDate(5)]: ['morning', 'day', 'evening'],
      }),
      420,
      3,
      4,
      3,
      4.9,
      3,
      1,
      1
    );

    insertWorkerProfile.run(
      worker2Id,
      'Кур’єр та логістичний асистент',
      'Пунктуальний, маю власний електровелосипед і досвід швидкої комплектації замовлень.',
      JSON.stringify(['Delivery', 'Warehouse', 'Inventory', 'Fast Packing']),
      JSON.stringify(['delivery', 'logistics', 'retail']),
      JSON.stringify(['Kyiv']),
      2.0,
      '2 роки у міській доставці та на складах.',
      200,
      JSON.stringify(['morning', 'day', 'night']),
      JSON.stringify({}),
      780,
      5,
      7,
      6,
      4.95,
      5,
      1,
      1
    );

    insertWorkerProfile.run(
      worker3Id,
      'Промоутерка & Хостес на івентах',
      'Комунікабельна, вільно володію українською та англійською, працювала на форумах у Львові.',
      JSON.stringify(['Hospitality', 'Event Registration', 'Marketing', 'English C1']),
      JSON.stringify(['events', 'marketing', 'hospitality']),
      JSON.stringify(['Lviv']),
      1.0,
      '1 рік на фестивалях та бізнес-форумах.',
      190,
      JSON.stringify(['day', 'evening']),
      JSON.stringify({}),
      310,
      2,
      2,
      2,
      4.8,
      2,
      1,
      0
    );

    // Employer profiles
    const insertEmpProfile = db.prepare(`
      INSERT INTO employer_profiles (
        user_id, company_name, logo_url, industry, description, website, city, address, lat, lng,
        subscription_plan, subscription_status, subscription_expires_at, rating_avg, rating_count, verified_business
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertEmpProfile.run(
      emp1Id,
      'KavaLab Roastery',
      'https://api.dicebear.com/9.x/shapes/svg?seed=KavaLabLogo&backgroundColor=c8f169',
      'Hospitality & Coffee',
      'Мережа specialty-кав’ярень на Подолі та в центрі Києва. Регулярно залучаємо барист і помічників на пікові зміни.',
      'https://kavalab.example.ua',
      'Kyiv',
      'вул. Сагайдачного, 24, Київ',
      50.4632,
      30.5161,
      'business',
      'active',
      offsetDate(25),
      4.9,
      14,
      1
    );

    insertEmpProfile.run(
      emp2Id,
      'PulseTech Events',
      'https://api.dicebear.com/9.x/shapes/svg?seed=PulseTech&backgroundColor=14171c',
      'Events & Conferences',
      'Організація тех-мітапів, інкубаційних демо-днів та конференцій у Києві.',
      'https://pulsetech.example.ua',
      'Kyiv',
      'вул. Дорогожицька, 3, Київ',
      50.4408,
      30.4892,
      'business',
      'active',
      offsetDate(18),
      4.8,
      9,
      1
    );

    insertEmpProfile.run(
      emp3Id,
      'CraftMarket Lviv',
      'https://api.dicebear.com/9.x/shapes/svg?seed=CraftMarket&backgroundColor=c8f169',
      'Retail & Pop-up',
      'Концептуальний простір локальних брендів та вікенд-маркетів у центрі Львова.',
      'https://craftmarket.example.ua',
      'Lviv',
      'пл. Ринок, 14, Львів',
      49.8429,
      24.0305,
      'free',
      'active',
      null,
      4.7,
      6,
      1
    );

    insertEmpProfile.run(
      emp4Id,
      'NovaHub Logistics',
      'https://api.dicebear.com/9.x/shapes/svg?seed=NovaHub&backgroundColor=14171c',
      'Logistics & E-commerce',
      'Фулфілмент-центр для українських онлайн-брендів. Швидка оплата одразу після зміни.',
      'https://novahub.example.ua',
      'Odesa',
      'вул. Дерибасівська, 19, Одеса',
      46.4825,
      30.7233,
      'free',
      'active',
      null,
      4.6,
      4,
      1
    );

    // Demo Jobs across Ukrainian cities (labeled is_demo = 1)
    const insertJob = db.prepare(`
      INSERT INTO jobs (
        employer_id, title, title_uk, description, description_uk, category,
        city, district, address, lat, lng, shift_date, start_time, end_time,
        duration_hours, schedule_type, pay_amount, pay_per_hour, positions_total, positions_filled,
        experience_required, requirements_json, status, is_promoted, promoted_until, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const jobsData = [
      [
        emp1Id,
        'Specialty Barista — Weekend Peak Shift',
        'Бариста у specialty-кав’ярню — пікова зміна',
        'Assist our lead barista during busy Podil weekend rush: espresso dialing, milk texturing, POS orders, and keeping the bar spotless.',
        'Допомога старшому баристі під час вихідного потоку гостей на Подолі: приготування еспресо й фільтру, робота з касою та підтримка чистоти бару.',
        'hospitality',
        'Kyiv',
        'Podil',
        'вул. Сагайдачного, 24',
        50.4632,
        30.5161,
        offsetDate(1),
        '10:00',
        '18:00',
        8,
        'day',
        1760,
        220,
        2,
        0,
        'basic',
        JSON.stringify(['Barista', 'POS Terminal', 'Customer Service']),
        'open',
        1,
        offsetDate(5),
        1,
      ],
      [
        emp2Id,
        'Event Registration & Guest Coordinator (Youthquake Demo Day)',
        'Координатор реєстрації гостей (Youthquake Demo Day)',
        'Welcome startup founders and investors, scan QR tickets, distribute badges, and guide guests between halls.',
        'Зустріч учасників стартап-події, сканування QR-квитків, видача бейджів та навігація гостей між залами.',
        'events',
        'Kyiv',
        'Shevchenkivskyi',
        'вул. Дорогожицька, 3 (UNIT.City)',
        50.4677,
        30.4619,
        offsetDate(2),
        '14:00',
        '21:00',
        7,
        'evening',
        1680,
        240,
        4,
        1,
        'none',
        JSON.stringify(['Event Registration', 'Customer Service', 'English B2']),
        'open',
        1,
        offsetDate(6),
        1,
      ],
      [
        emp1Id,
        'Morning Coffee Runner & Prep Assistant',
        'Ранковий помічник баристи та підготовка бару',
        'Early opening shift: restock pastries, prep cold brew, handle takeaway orders with smile.',
        'Ранкова зміна відкриття: викладка випічки, підготовка колд-брю, видача замовлень із собою.',
        'hospitality',
        'Kyiv',
        'Pecherskyi',
        'вул. Мечникова, 10',
        50.4375,
        30.5305,
        offsetDate(1),
        '07:30',
        '13:30',
        6,
        'morning',
        1200,
        200,
        2,
        0,
        'none',
        JSON.stringify(['Customer Service', 'Punctuality']),
        'open',
        0,
        null,
        1,
      ],
      [
        emp2Id,
        'Tech Support & AV Stage Assistant',
        'Асистент сцени та технічної підтримки івенту',
        'Help speakers connect laptops, manage handheld microphones, monitor presentation slides during panels.',
        'Допомога спікерам із підключенням ноутбуків, контроль мікрофонів та перемикання презентацій під час панельних дискусій.',
        'tech_support',
        'Kyiv',
        'Shevchenkivskyi',
        'вул. Велика Васильківська, 55',
        50.4334,
        30.5171,
        offsetDate(3),
        '16:00',
        '22:00',
        6,
        'evening',
        1620,
        270,
        2,
        0,
        'basic',
        JSON.stringify(['Audio/Video', 'Troubleshooting', 'English B2']),
        'open',
        0,
        null,
        1,
      ],
      [
        emp3Id,
        'Pop-Up Concept Store Sales Stylist',
        'Консультант поп-ап маркету локальних брендів',
        'Present Ukrainian designer apparel to visitors, manage fitting room, process card payments.',
        'Презентація одягу українських брендів гостям, допомога у примірочній, розрахунок на терміналі.',
        'retail',
        'Lviv',
        'Halytskyi',
        'пл. Ринок, 14, Львів',
        49.8429,
        24.0305,
        offsetDate(2),
        '11:00',
        '19:00',
        8,
        'day',
        1600,
        200,
        3,
        0,
        'none',
        JSON.stringify(['POS Terminal', 'Customer Service', 'Ukrainian C1']),
        'open',
        1,
        offsetDate(4),
        1,
      ],
      [
        emp4Id,
        'E-Commerce Night Fulfillment Packer',
        'Нічний комплектувальник онлайн-замовлень',
        'Scan, pack, and label online fashion orders for next-day courier dispatch. Snacks and taxi compensation included.',
        'Сканування, пакування та маркування онлайн-замовлень до ранкової відправки. Передбачено перекус і компенсацію таксі.',
        'logistics',
        'Odesa',
        'Prymorskyi',
        'вул. Грецька, 33, Одеса',
        46.4832,
        30.7377,
        offsetDate(2),
        '20:00',
        '03:00',
        7,
        'night',
        1890,
        270,
        5,
        1,
        'none',
        JSON.stringify(['Fast Packing', 'Inventory', 'Warehouse']),
        'open',
        0,
        null,
        1,
      ],
      [
        emp2Id,
        'Brand Activation & Sampling Ambassador',
        'Амбасадор бренду на міському фестивалі',
        'Engage festival visitors at our interactive booth, hand out promo kits, collect quick feedback.',
        'Спілкування з гостями фестивалю біля інтерактивного стенду, видача промо-наборів та збір коротких відгуків.',
        'marketing',
        'Kyiv',
        'Obolon',
        'пр. Володимира Івасюка, 12',
        50.5015,
        30.5112,
        offsetDate(4),
        '12:00',
        '18:00',
        6,
        'day',
        1380,
        230,
        3,
        0,
        'none',
        JSON.stringify(['Marketing', 'Customer Service']),
        'open',
        0,
        null,
        1,
      ],
      [
        emp4Id,
        'Express Urban Bike/Foot Courier Shift',
        'Експрес-кур’єр у центральному районі (піший / вело)',
        'Deliver small coffee & bakery boxes within a 2.5 km radius. Guaranteed hourly base + tips.',
        'Доставка невеликих замовлень кави та випічки в радіусі 2.5 км. Гарантована погодинна ставка + чайові.',
        'delivery',
        'Dnipro',
        'Sobornyi',
        'пр. Дмитра Яворницького, 52, Дніпро',
        48.4647,
        35.0462,
        offsetDate(1),
        '11:00',
        '17:00',
        6,
        'day',
        1320,
        220,
        4,
        0,
        'none',
        JSON.stringify(['Delivery', 'Navigation']),
        'open',
        0,
        null,
        1,
      ],
      [
        emp3Id,
        'After-Event Venue Reset & Eco-Sorting',
        'Клінінг та еко-сортування після маркету',
        'Quick 4-hour team shift after closing to pack tables, sort recyclables, and tidy the hall.',
        'Швидка командна зміна на 4 години після закриття: складання стендів, сортування вторсировини та прибирання залу.',
        'cleaning',
        'Kharkiv',
        'Shevchenkivskyi',
        'вул. Сумська, 39, Харків',
        49.9985,
        36.2335,
        offsetDate(3),
        '19:30',
        '23:30',
        4,
        'evening',
        960,
        240,
        4,
        0,
        'none',
        JSON.stringify(['Teamwork', 'Punctuality']),
        'open',
        0,
        null,
        1,
      ],
      // Historical completed shift for worker1 so she already has verified history & stats
      [
        emp1Id,
        'Friday Espresso Bar Support',
        'Підтримка еспресо-бару у п’ятницю',
        'Completed evening barista support shift at KavaLab Podil.',
        'Завершена вечірня зміна підтримки баристи у KavaLab Поділ.',
        'hospitality',
        'Kyiv',
        'Podil',
        'вул. Сагайдачного, 24',
        50.4632,
        30.5161,
        offsetDate(-3),
        '15:00',
        '22:00',
        7,
        'evening',
        1540,
        220,
        1,
        1,
        'basic',
        JSON.stringify(['Barista', 'POS Terminal']),
        'completed',
        0,
        null,
        1,
      ],
      [
        emp2Id,
        'Startup Pitch Night Check-In',
        'Реєстрація гостей на Startup Pitch Night',
        'Completed morning & afternoon check-in shift at PulseTech.',
        'Завершена зміна реєстрації учасників на Startup Pitch Night.',
        'events',
        'Kyiv',
        'Shevchenkivskyi',
        'вул. Дорогожицька, 3',
        50.4677,
        30.4619,
        offsetDate(-6),
        '08:00',
        '14:00',
        6,
        'morning',
        1320,
        220,
        1,
        1,
        'none',
        JSON.stringify(['Event Registration']),
        'completed',
        0,
        null,
        1,
      ],
    ];

    const jobIds = [];
    for (const j of jobsData) {
      jobIds.push(insertJob.run(...j).lastInsertRowid);
    }

    // Applications: worker1 completed 2 shifts + 1 upcoming/accepted so shift lifecycle & history look alive
    const insertApp = db.prepare(`
      INSERT INTO applications (job_id, worker_id, cover_note, status, worker_checked_in_at, completed_at, xp_awarded, commission_fee_uah)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Completed shift 1 (evening)
    const app1Id = insertApp.run(
      jobIds[9],
      worker1Id,
      'Маю досвід роботи на La Marzocco, можу вийти вчасно!',
      'completed',
      offsetDate(-3) + ' 14:55:00',
      offsetDate(-3) + ' 22:05:00',
      150,
      108
    ).lastInsertRowid;

    // Completed shift 2 (morning)
    const app2Id = insertApp.run(
      jobIds[10],
      worker1Id,
      'Вільно спілкуюсь англійською та вже працювала з QR-чек-іном.',
      'completed',
      offsetDate(-6) + ' 07:55:00',
      offsetDate(-6) + ' 14:02:00',
      150,
      92
    ).lastInsertRowid;

    // Active accepted application on job 1 (Events Demo Day)
    insertApp.run(
      jobIds[1],
      worker1Id,
      'Буду рада допомогти команді на Youthquake Demo Day!',
      'accepted',
      null,
      null,
      0,
      0
    );

    // Worker 2 applied to Logistics job
    insertApp.run(
      jobIds[5],
      worker2Id,
      'Швидко працюю зі сканером штрих-кодів.',
      'upcoming',
      null,
      null,
      0,
      0
    );

    // Worker 2 completed shifts count reflects historical data; also unlock earned achievements for worker1
    const insertUserAch = db.prepare(`
      INSERT OR IGNORE INTO user_achievements (user_id, achievement_code) VALUES (?, ?)
    `);
    insertUserAch.run(worker1Id, 'first_shift');
    insertUserAch.run(worker1Id, 'early_bird');
    insertUserAch.run(worker1Id, 'night_owl');
    insertUserAch.run(worker1Id, 'profile_pro');

    insertUserAch.run(worker2Id, 'first_shift');
    insertUserAch.run(worker2Id, 'five_shifts');
    insertUserAch.run(worker2Id, 'reliable_worker');

    // Reviews
    const insertReview = db.prepare(`
      INSERT INTO reviews (job_id, application_id, reviewer_id, reviewee_id, rating, comment)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertReview.run(
      jobIds[9],
      app1Id,
      emp1Id,
      worker1Id,
      5,
      'Софія чудово впоралась із вечірнім потоком гостей, дуже пунктуальна!'
    );
    insertReview.run(
      jobIds[10],
      app2Id,
      emp2Id,
      worker1Id,
      5,
      'Швидка реєстрація без жодних черг, рекомендуємо до співпраці.'
    );

    // Conversation & messages
    const convId = db.prepare(`
      INSERT INTO conversations (job_id, worker_id, employer_id)
      VALUES (?, ?, ?)
    `).run(jobIds[1], worker1Id, emp2Id).lastInsertRowid;

    const insertMsg = db.prepare(`
      INSERT INTO messages (conversation_id, sender_id, body, is_read)
      VALUES (?, ?, ?, ?)
    `);
    insertMsg.run(convId, emp2Id, 'Вітаємо, Софіє! Підтвердили вашу заявку на Youthquake Demo Day. Одяг — smart casual у темних тонах.', 1);
    insertMsg.run(convId, worker1Id, 'Дякую! Підкажіть, будь ласка, біля якого входу зустріч о 13:45?', 1);
    insertMsg.run(convId, emp2Id, 'Головний кампус B12, стійка ShiftFlex біля ресепшену.', 0);

    // Notifications
    const insertNotif = db.prepare(`
      INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertNotif.run(
      worker1Id,
      'application_accepted',
      'Заявку підтверджено!',
      'Application accepted!',
      'PulseTech Events підтвердив вашу участь у зміні «Координатор реєстрації гостей».',
      'PulseTech Events confirmed you for "Event Registration & Guest Coordinator".',
      '/worker/applications'
    );
    insertNotif.run(
      emp1Id,
      'subscription_active',
      'ShiftFlex Business активовано',
      'ShiftFlex Business active',
      'Ваш тариф Business активний. Використовуйте розширену аналітику найму.',
      'Your Business plan is active. Enjoy extended hiring analytics.',
      '/employer/billing'
    );

    // Sponsored educational & student partner offers (Monetization Stream D)
    const insertPartner = db.prepare(`
      INSERT INTO sponsored_partners (name, category_uk, category_en, headline_uk, headline_en, offer_uk, offer_en, cta_url, badge_text)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPartner.run(
      'Prometheus Career Hub',
      'Освітній партнер',
      'Education Partner',
      'Безкоштовний міні-курс клієнтського сервісу та гостинності',
      'Free Hospitality & Customer Service Micro-Course',
      'Отримайте сертифікат за 3 години та +15% до рейтингу у профілі ShiftFlex.',
      'Earn a verified certificate in 3 hours and boost your ShiftFlex hiring rate.',
      'https://prometheus.org.ua',
      'SPONSORED'
    );
    insertPartner.run(
      'StudentCard UA',
      'Студентський сервіс',
      'Student Perks',
      'Знижка 30% на проїзний та каву перед ранковими змінами',
      '30% Off Transit Pass & Coffee Before Morning Shifts',
      'Спеціальна партнерська пропозиція для студентів зі статусом від 2 рівня у Shift Quests.',
      'Special partner perk for students reaching Level 2+ in Shift Quests.',
      'https://example.ua/student-perks',
      'PARTNER'
    );

    // Demo Payments history for employer1
    const insertPayment = db.prepare(`
      INSERT INTO payments (user_id, type, reference_id, amount_uah, currency, status, provider, description_uk, description_en)
      VALUES (?, ?, ?, ?, 'UAH', 'test_succeeded', 'test_sandbox', ?, ?)
    `);
    insertPayment.run(
      emp1Id,
      'business_subscription',
      'business',
      499,
      'Підписка ShiftFlex Business (місячна, тестовий платіж)',
      'ShiftFlex Business monthly subscription (test payment)'
    );
    insertPayment.run(
      emp1Id,
      'promoted_job',
      String(jobIds[0]),
      99,
      'Просування вакансії «Бариста у specialty-кав’ярню»',
      'Promoted shift "Specialty Barista — Weekend Peak Shift"'
    );

    db.prepare(`
      INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'seed_initialized', 'system', 'v1', ?)
    `).run(adminId, JSON.stringify({ note: 'Initial Youthquake demonstration dataset seeded' }));

    db.exec('COMMIT;');
    console.log('[Seed] ShiftFlex demo database populated successfully.');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase();
}
