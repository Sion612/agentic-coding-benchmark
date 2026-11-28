import type { BoutiqueSalon, CraftPillar, HeritageMilestone } from '../types/horology';

export const CRAFT_PILLARS: CraftPillar[] = [
  {
    id: 'anglage',
    name: { zh: '手工镜面倒角', en: 'Anglage & Interior Angles' },
    frenchSubtitle: 'Anglage Rentrant à la Main',
    hoursPerPiece: '92 h',
    tolerance: '0.003 mm',
    tools: { zh: '微细什锦锉、砂纸棒、龙胆木髓与金刚石抛光膏', en: 'Vallorbe files, gentian wood pegs & diamond paste' },
    description: {
      zh: '任何数控机床都无法切削出两个斜面交汇的锐利内角（Angle Rentrant）。瓦朗库尔工匠手执细如发丝的龙胆木棒，沿着德国银夹板边缘反复研磨，令每一条棱线在光线折射下如液态黄金般流动。',
      en: 'No CNC mill can produce a true sharp interior angle where two bevels meet. Our artisans polish every German silver edge by hand with gentian wood and diamond paste until light glides along it like liquid gold.',
    },
    detailNote: {
      zh: '每枚 VC-09 机芯包含 26 处独立手工锐角与 112 处外缘镜面倒角。',
      en: 'Every Calibre VC-09 features 26 sharp hand-cut interior angles and 112 polished bevels.',
    },
  },
  {
    id: 'guillochage',
    name: { zh: '玫瑰车床玑镂刻花', en: 'Rose-Engine Guillochage' },
    frenchSubtitle: 'Guillochage sur Tour à Rosette',
    hoursPerPiece: '36 h',
    tolerance: '0.015 mm',
    tools: { zh: '1904 年日内瓦古董玫瑰车床与手工淬火刻刀', en: '1904 Geneva rose-engine lathe & hand-tempered burins' },
    description: {
      zh: '在没有电力驱动的古董玫瑰车床前，工匠左手匀速摇动铸铁飞轮，右手以毫厘力度控制金刚石刻刀，在实心金坯表盘上逐道刻出“大麦粒”与“巴黎钉纹”，赋予表盘深邃的光影层次。',
      en: 'Guided solely by human touch at a hand-cranked 1904 rose-engine lathe, the guillocheur carves barleycorn and Clous de Paris facets into solid gold blanks, creating living play of shadow and light.',
    },
    detailNote: {
      zh: '一次细微的手部颤动即意味着整枚实金表盘报废重制，零容错率。',
      en: 'A single hesitation spoils the solid gold dial blank—zero correction is possible.',
    },
  },
  {
    id: 'email',
    name: { zh: '大明火窑烧珐琅', en: 'Grand Feu Enamel' },
    frenchSubtitle: 'Émail Grand Feu à 820°C',
    hoursPerPiece: '48 h',
    tolerance: '0.05 mm',
    tools: { zh: '玛瑙研钵、天然矿物釉粉与 820°C 高温窑炉', en: 'Agate mortar, mineral silica powders & 820°C kiln' },
    description: {
      zh: '将研磨至微米级的天然矿物釉粉薄敷于金质基底，随后送入 820°C 窑炉烧结并反复冷却检视八次以上。历经高温淬炼的象牙白或午夜蓝珐琅，纵使跨越数百年亦保持初生般的温润光泽。',
      en: 'Micro-ground mineral oxides are dusted onto a gold dial plate and fired over eight times at 820°C. The vitrified glass surface achieves an eternal depth impervious to UV or time.',
    },
    detailNote: {
      zh: '高温烧制过程中的气泡与细微龟裂令成品合格率不足 35%。',
      en: 'Thermal stress and micro-fissures yield a passing selection rate below 35%.',
    },
  },
  {
    id: 'gravure',
    name: { zh: '微型手工金雕', en: 'Hand Relief Engraving' },
    frenchSubtitle: 'Gravure Taille-Douce au Burin',
    hoursPerPiece: '65 h',
    tolerance: '0.008 mm',
    tools: { zh: '40 倍双目显微镜与二十余种微雕钢凿', en: '40× binocular microscope & 24 bespoke steel burins' },
    description: {
      zh: '在厚度不足 0.8 毫米的夹板与表底盖内环上，雕刻师于高倍显微镜下直接以刻刀凿出浮雕卷草纹与私人委托铭文。每一道金属切面都保留独一无二的手工笔触温度。',
      en: 'Working beneath a 40× stereo microscope, the master engraver carves freehand scroll motifs and bespoke client dedications into 0.8mm-thin bridges, leaving unmistakable artisanal strokes.',
    },
    detailNote: {
      zh: '所有高定表背手雕铭文均由同一位世家雕刻师签注工坊暗记。',
      en: 'Each bespoke caseback inscription bears the discreet hallmark of its master engraver.',
    },
  },
];

export const HERITAGE_MILESTONES: HeritageMilestone[] = [
  {
    year: '1847',
    archiveCode: 'ARCH. 001 · LE SENTIER',
    title: { zh: '创立汝山谷计时工坊', en: 'Founding in the Vallée de Joux' },
    location: { zh: '瑞士 · 勒桑捷 (Le Sentier)', en: 'Le Sentier, Switzerland' },
    summary: {
      zh: '制表师 Henri-Louis Valencour 于汝山谷寒冬的木屋顶楼创立个人工作坊，专注于高精密天文台怀表与棘轮恒力擒纵装置的研发。',
      en: 'Henri-Louis Valencour establishes his workshop in an attic overlooking Lac de Joux, dedicated to observatory pocket chronometers and constant-force escapements.',
    },
  },
  {
    year: '1889',
    archiveCode: 'ARCH. 042 · PARIS',
    title: { zh: '巴黎世博会机械金奖', en: 'Paris Exposition Gold Medal' },
    location: { zh: '法国 · 巴黎', en: 'Paris, France' },
    summary: {
      zh: '凭借首枚融合万年历与三问报时功能的 18K 金质大复杂怀表，荣获 1889 年巴黎世界博览会高级制表金奖，声名跻身欧洲皇室收藏清单。',
      en: 'Awarded the Gold Medal at the 1889 Exposition Universelle for a grand complication pocket watch pairing a perpetual calendar with cathedral-gong minute repeating.',
    },
  },
  {
    year: '1928',
    archiveCode: 'ARCH. 118 · GENÈVE',
    title: { zh: '日内瓦天文台走时纪录', en: 'Geneva Observatory Precision Record' },
    location: { zh: '瑞士 · 日内瓦', en: 'Genève, Switzerland' },
    summary: {
      zh: '世家 Calibre 19’’’ 天文台机芯在日内瓦天文台 45 天六方位温差测试中斩获第一名，日均误差控制在惊人的 0.18 秒以内。',
      en: 'Calibre 19’’’ wins First Prize at the Geneva Observatory 45-day six-position thermal trials with a mean daily variation below 0.18 seconds.',
    },
  },
  {
    year: '1974',
    archiveCode: 'ARCH. 209 · RENAISSANCE',
    title: { zh: '石英浪潮中的机械坚守', en: 'Defending Mechanical Horology' },
    location: { zh: '瑞士 · 日内瓦老城区', en: 'Rue du Rhône, Genève' },
    summary: {
      zh: '当全球制表业向电子化妥协时，Valencour 家族购回三台 19 世纪古董玫瑰车床并签下“永不生产石英机芯”的世家宪章。',
      en: 'Amid the quartz upheaval, the third generation acquires three 19th-century rose engines and ratifies the Maison charter vowing never to produce a quartz movement.',
    },
  },
  {
    year: '2019',
    archiveCode: 'ARCH. 314 · ACOUSTICS',
    title: { zh: '大教堂音簧声学专利', en: 'Cathedral Gong Acoustic Architecture' },
    location: { zh: '日内瓦声学实验室', en: 'Geneva Acoustic Lab' },
    summary: {
      zh: '历时七年声学研究，成功将高碳钢音簧与表壳共鸣腔一体化耦合，在保持 10.4 毫米纤薄表身的同时将音量提升 4.5 分贝。',
      en: 'Seven years of metallurgical research yield a case-coupled cathedral gong architecture delivering +4.5 dB acoustic projection within a 10.4mm profile.',
    },
  },
  {
    year: '2026',
    archiveCode: 'ARCH. 400 · CALIBRE VC-09',
    title: { zh: 'VC-09 镂空飞行陀飞轮面世', en: 'Debut of Calibre VC-09 Architecture' },
    location: { zh: '全球私人沙龙同步呈献', en: 'Global Private Salons' },
    summary: {
      zh: '集双发条盒 72 小时动储、0.29 克悬浮钛金属陀飞轮与 26 处手工锐角倒角于一身，开启 Valencour 独立高定新纪元。',
      en: 'Uniting twin-barrel 72-hour reserve, a 0.29g cantilevered titanium tourbillon, and 26 hand-cut interior angles to inaugurate a new era of bespoke commissions.',
    },
  },
];

export const BOUTIQUE_SALONS: BoutiqueSalon[] = [
  {
    id: 'geneva',
    city: { zh: '日内瓦 · 创始总店', en: 'Genève · Maison Mère' },
    country: { zh: '瑞士', en: 'Switzerland' },
    timezone: 'Europe/Zurich',
    flagshipTag: { zh: '发源地历史沙龙', en: 'Historic Flagship & Manufacture' },
    address: { zh: 'Rue du Rhône 42, 1204 Genève, Switzerland', en: 'Rue du Rhône 42, 1204 Genève, Switzerland' },
    hours: { zh: '周一至周六 10:00 – 18:30（仅限预约）', en: 'Mon – Sat 10:00 – 18:30 · By Appointment' },
    phone: '+41 22 819 18 47',
    services: [
      { zh: '制表大师一对一沙龙', en: 'Master Watchmaker Consultation' },
      { zh: '高定孤品博物馆档案阅览', en: 'Historic Archive Access' },
      { zh: '原厂保养与检测', en: 'Manufacture Servicing' },
    ],
  },
  {
    id: 'paris',
    city: { zh: '巴黎 · 芳登广场沙龙', en: 'Paris · Place Vendôme' },
    country: { zh: '法国', en: 'France' },
    timezone: 'Europe/Paris',
    flagshipTag: { zh: '欧洲高级定制沙龙', en: 'European Bespoke Salon' },
    address: { zh: '18 Place Vendôme, 75001 Paris, France', en: '18 Place Vendôme, 75001 Paris, France' },
    hours: { zh: '周一至周六 10:30 – 19:00（仅限预约）', en: 'Mon – Sat 10:30 – 19:00 · By Appointment' },
    phone: '+33 1 42 68 18 47',
    services: [
      { zh: '大明火珐琅定制品鉴', en: 'Grand Feu Dial Curation' },
      { zh: '私人茶歇鉴赏套房', en: 'Private Tasting Lounge' },
    ],
  },
  {
    id: 'shanghai',
    city: { zh: '上海 · 外滩源私人公馆', en: 'Shanghai · Bund Yuan Salon' },
    country: { zh: '中国', en: 'China' },
    timezone: 'Asia/Shanghai',
    flagshipTag: { zh: '亚太区旗舰私享公馆', en: 'Asia-Pacific Flagship Residence' },
    address: { zh: '中国上海市黄浦区圆明园路 169 号协进大楼二层', en: '2F, 169 Yuanmingyuan Rd, Bund Yuan, Shanghai' },
    hours: { zh: '每日 11:00 – 20:00（尊享私密预约制）', en: 'Daily 11:00 – 20:00 · Private Appointment' },
    phone: '+86 21 6321 1847',
    services: [
      { zh: '三问报时声学暗室体验', en: 'Acoustic Minute Repeater Chamber' },
      { zh: '驻店日内瓦认证制表师', en: 'Resident Geneva-Certified Watchmaker' },
      { zh: '中文私人藏家定制顾问', en: 'Dedicated Collector Concierge' },
    ],
  },
  {
    id: 'tokyo',
    city: { zh: '东京 · 银座并木通沙龙', en: 'Tokyo · Ginza Namiki-dori' },
    country: { zh: '日本', en: 'Japan' },
    timezone: 'Asia/Tokyo',
    flagshipTag: { zh: '东亚藏家静谧沙龙', en: 'Ginza Collector Sanctuary' },
    address: { zh: '7-6-12 Ginza, Chuo-ku, Tokyo 104-0061, Japan', en: '7-6-12 Ginza, Chuo-ku, Tokyo 104-0061, Japan' },
    hours: { zh: '周二至周日 11:00 – 19:30', en: 'Tue – Sun 11:00 – 19:30' },
    phone: '+81 3 5550 1847',
    services: [
      { zh: '黑曜石漆艺合作臻品展陈', en: 'Urushi Lacquer Vault Viewing' },
      { zh: '机芯微观放大检视台', en: 'Microscopic Calibre Bench' },
    ],
  },
  {
    id: 'hongkong',
    city: { zh: '香港 · 中环遮打大厦套房', en: 'Hong Kong · Chater House Suite' },
    country: { zh: '中国香港', en: 'Hong Kong' },
    timezone: 'Asia/Hong_Kong',
    flagshipTag: { zh: '大中华区典藏鉴赏套房', en: 'Collector Penthouse Suite' },
    address: { zh: 'Suite 2408, Chater House, 8 Connaught Road Central, HK', en: 'Suite 2408, Chater House, 8 Connaught Rd Central, HK' },
    hours: { zh: '周一至周六 10:30 – 19:00', en: 'Mon – Sat 10:30 – 19:00' },
    phone: '+852 2521 1847',
    services: [
      { zh: '全球孤品借调鉴赏', en: 'Global Vault Transfer Viewing' },
      { zh: '私人表带定制量体', en: 'Bespoke Strap Tailoring' },
    ],
  },
];
