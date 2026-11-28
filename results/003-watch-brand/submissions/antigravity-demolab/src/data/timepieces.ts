export type WatchCategory = '全部系列' | '复杂功能' | '正装超薄' | '运动计时';

export type WatchPreset =
  | 'glacier-tourbillon'
  | 'meridien-perpetual'
  | 'aube-ultrathin'
  | 'nocturne-enamel'
  | 'vespera-chrono'
  | 'leman-dualtime';

export interface Timepiece {
  id: WatchPreset;
  name: string;
  englishName: string;
  collection: Exclude<WatchCategory, '全部系列'>;
  benefitHeadline: string;
  summary: string;
  caliber: string;
  diameterMm: number;
  lugToLugMm: number;
  thicknessMm: number;
  caseMaterial: string;
  dialCraft: string;
  strap: string;
  powerReserveHours: number;
  frequencyVph: number;
  jewels: number;
  waterResistance: string;
  priceCny: number;
  caseTone: 'platinum' | 'rose-gold' | 'white-gold' | 'titanium' | 'steel-platinum';
  dialTone: 'glacier' | 'midnight-enamel' | 'frosted-silver' | 'obsidian' | 'slate-blue' | 'silver-blue';
  strapTone: 'midnight-alligator' | 'navy-alligator' | 'slate-calf' | 'black-alligator' | 'titanium-bracelet' | 'charcoal-calf';
}

export const TIMEPIECES: Timepiece[] = [
  {
    id: 'glacier-tourbillon',
    name: '冰川飞行陀飞轮',
    englishName: 'Glacier Flying Tourbillon',
    collection: '复杂功能',
    benefitHeadline: '消解地心引力偏差的纯净读时体验',
    summary:
      '搭载自产 Calibre R-01 手动上链飞行陀飞轮机芯，6 点位无上夹板框架每分钟完整旋转一周，搭配手工玫瑰引擎雕花冰川蓝表盘。',
    caliber: 'Calibre R-01',
    diameterMm: 40.5,
    lugToLugMm: 47.2,
    thicknessMm: 9.6,
    caseMaterial: '950 铂金',
    dialCraft: '手工玫瑰引擎冰川蓝扭索纹',
    strap: '午夜蓝手工鳄鱼皮',
    powerReserveHours: 72,
    frequencyVph: 28800,
    jewels: 33,
    waterResistance: '30 米',
    priceCny: 980000,
    caseTone: 'platinum',
    dialTone: 'glacier',
    strapTone: 'midnight-alligator',
  },
  {
    id: 'meridien-perpetual',
    name: '子午万年历月相',
    englishName: 'Méridien Quantième Perpétuel',
    collection: '复杂功能',
    benefitHeadline: '百年无需手动调校的星象与历法秩序',
    summary:
      '自动识别大小月与闰年周期，6 点位立体金箔月相盘在 122 年内仅产生一日误差，以 18K 玫瑰金表壳收束深邃午夜蓝珐琅盘面。',
    caliber: 'Calibre R-04',
    diameterMm: 39.5,
    lugToLugMm: 46.4,
    thicknessMm: 10.2,
    caseMaterial: '18K 玫瑰金',
    dialCraft: '深午夜蓝釉面珐琅与双月相盘',
    strap: '深海蓝手工鳄鱼皮',
    powerReserveHours: 68,
    frequencyVph: 21600,
    jewels: 38,
    waterResistance: '30 米',
    priceCny: 640000,
    caseTone: 'rose-gold',
    dialTone: 'midnight-enamel',
    strapTone: 'navy-alligator',
  },
  {
    id: 'aube-ultrathin',
    name: '晨曦超薄小三针',
    englishName: 'Aube Ultra-Thin Petite Seconde',
    collection: '正装超薄',
    benefitHeadline: '轻若无物贴合衬衫袖口的纤薄礼服时计',
    summary:
      '整表厚度仅 6.8 毫米，采用 38 毫米克制比例与下沉式小秒针副盘，火焰烧制蓝钢大三针在银霜磨砂表盘上划出清晰刻度。',
    caliber: 'Calibre R-02',
    diameterMm: 38.0,
    lugToLugMm: 44.8,
    thicknessMm: 6.8,
    caseMaterial: '950 铂金',
    dialCraft: '纯银喷砂霜面与轨道刻度',
    strap: '石板灰小牛皮',
    powerReserveHours: 60,
    frequencyVph: 21600,
    jewels: 25,
    waterResistance: '30 米',
    priceCny: 295000,
    caseTone: 'platinum',
    dialTone: 'frosted-silver',
    strapTone: 'slate-calf',
  },
  {
    id: 'nocturne-enamel',
    name: '夜曲大明火珐琅',
    englishName: 'Nocturne Grand Feu',
    collection: '正装超薄',
    benefitHeadline: '历经八百度窑火淬炼的恒久镜面光泽',
    summary:
      '每一枚曜黑大明火珐琅盘面均经七次高温烧制与手工研磨，确保百年不褪色，搭配 18K 白金柳叶针展现极简夜间静谧。',
    caliber: 'Calibre R-02',
    diameterMm: 38.5,
    lugToLugMm: 45.2,
    thicknessMm: 7.4,
    caseMaterial: '18K 白金',
    dialCraft: '800 度高温曜黑大明火珐琅',
    strap: '曜黑亮面鳄鱼皮',
    powerReserveHours: 60,
    frequencyVph: 21600,
    jewels: 25,
    waterResistance: '30 米',
    priceCny: 368000,
    caseTone: 'white-gold',
    dialTone: 'obsidian',
    strapTone: 'black-alligator',
  },
  {
    id: 'vespera-chrono',
    name: '暮星导柱轮计时',
    englishName: 'Vespera Chronographe',
    collection: '运动计时',
    benefitHeadline: '干脆利落的机械按压反馈与双盘计时精度',
    summary:
      '五级钛金属表壳与一体式拉丝链带带来轻盈佩戴感，导柱轮配合水平离合结构让计时启动、停止与归零手感清脆线性。',
    caliber: 'Calibre R-07',
    diameterMm: 41.0,
    lugToLugMm: 48.4,
    thicknessMm: 11.4,
    caseMaterial: '五级钛金属',
    dialCraft: '岩灰蓝放射纹双眼计时盘',
    strap: '五级钛一体式拉丝链带',
    powerReserveHours: 65,
    frequencyVph: 28800,
    jewels: 34,
    waterResistance: '100 米',
    priceCny: 420000,
    caseTone: 'titanium',
    dialTone: 'slate-blue',
    strapTone: 'titanium-bracelet',
  },
  {
    id: 'leman-dualtime',
    name: '莱芒双时区旅者',
    englishName: 'Léman Double Fuseau',
    collection: '运动计时',
    benefitHeadline: '跨洲飞行时单手瞬跳校准的当地时区读时',
    summary:
      '独立镂空蓝钢第二时区指针配合昼夜视窗，无需停秒即可按小时独立前调或回调本地时间，兼顾日内瓦正装气质与全天候防护。',
    caliber: 'Calibre R-05',
    diameterMm: 40.0,
    lugToLugMm: 47.0,
    thicknessMm: 9.8,
    caseMaterial: '精钢与 950 铂金表圈',
    dialCraft: '冰银蓝分区拉丝双时区盘面',
    strap: '炭黑粒面小牛皮',
    powerReserveHours: 70,
    frequencyVph: 28800,
    jewels: 29,
    waterResistance: '100 米',
    priceCny: 265000,
    caseTone: 'steel-platinum',
    dialTone: 'silver-blue',
    strapTone: 'charcoal-calf',
  },
];

export type StudioDialId = 'glacier' | 'midnight-enamel' | 'frosted-silver' | 'obsidian';
export type StudioCaseId = 'platinum' | 'rose-gold' | 'titanium';
export type StudioStrapId = 'midnight-alligator' | 'slate-calf' | 'metal-bracelet';

export interface StudioOption<T extends string> {
  id: T;
  label: string;
  detail: string;
  swatchHex: string;
  priceDeltaCny: number;
}

export const STUDIO_DIALS: StudioOption<StudioDialId>[] = [
  {
    id: 'glacier',
    label: '冰川蓝扭索纹',
    detail: '玫瑰引擎手工雕花',
    swatchHex: '#7FA3C9',
    priceDeltaCny: 32000,
  },
  {
    id: 'midnight-enamel',
    label: '午夜大明火珐琅',
    detail: '多层窑烧深蓝釉面',
    swatchHex: '#0F2747',
    priceDeltaCny: 45000,
  },
  {
    id: 'frosted-silver',
    label: '银霜磨砂',
    detail: '纯银颗粒喷砂质感',
    swatchHex: '#DCE2EA',
    priceDeltaCny: 0,
  },
  {
    id: 'obsidian',
    label: '墨曜太阳纹',
    detail: '深邃石墨放射拉丝',
    swatchHex: '#18202C',
    priceDeltaCny: 18000,
  },
];

export const STUDIO_CASES: StudioOption<StudioCaseId>[] = [
  {
    id: 'platinum',
    label: '950 铂金',
    detail: '高密度冷冽银白光泽',
    swatchHex: '#D5DCE4',
    priceDeltaCny: 120000,
  },
  {
    id: 'rose-gold',
    label: '18K 玫瑰金',
    detail: '温润典雅手工拉丝',
    swatchHex: '#D6A37E',
    priceDeltaCny: 68000,
  },
  {
    id: 'titanium',
    label: '五级钛金属',
    detail: '轻量化微珠喷砂表壳',
    swatchHex: '#8E97A4',
    priceDeltaCny: 0,
  },
];

export const STUDIO_STRAPS: StudioOption<StudioStrapId>[] = [
  {
    id: 'midnight-alligator',
    label: '午夜蓝鳄鱼皮',
    detail: '手工鞍线缝制与折叠扣',
    swatchHex: '#162742',
    priceDeltaCny: 0,
  },
  {
    id: 'slate-calf',
    label: '炭灰小牛皮',
    detail: '细腻柔韧日常佩戴之选',
    swatchHex: '#434C59',
    priceDeltaCny: -6000,
  },
  {
    id: 'metal-bracelet',
    label: '一体式金属链带',
    detail: '倒角抛光三排链节',
    swatchHex: '#B6C0CC',
    priceDeltaCny: 36000,
  },
];

export const STUDIO_BASE_PRICE_CNY = 740000;

export interface CaliberHotspot {
  id: string;
  name: string;
  title: string;
  x: number;
  y: number;
  summary: string;
  metrics: { label: string; value: string }[];
}

export const CALIBER_HOTSPOTS: CaliberHotspot[] = [
  {
    id: 'tourbillon',
    name: '飞行陀飞轮框架',
    title: '6 点位无上夹板悬浮式钛合金框架',
    x: 0.5,
    y: 0.72,
    summary:
      '取消传统上层桥板遮挡，仅以底部滚珠轴承支撑重 0.29 克的五级钛金属框架，每 60 秒自转一周以抵消腕表垂直位置时的重力速率误差。',
    metrics: [
      { label: '框架总重', value: '0.29 g' },
      { label: '构成零件数', value: '67 枚' },
      { label: '旋转周期', value: '60 s' },
    ],
  },
  {
    id: 'balance',
    name: '无卡度摆轮与游丝',
    title: '四枚白金微调砝码与宝玑双层游丝',
    x: 0.34,
    y: 0.56,
    summary:
      '采用可变惯量无卡度摆轮取代传统快慢针，配合手工成型末端曲线的宝玑游丝，确保摆轮在各种发条张力下均维持等时性振荡。',
    metrics: [
      { label: '摆轮振频', value: '28,800 vph (4 Hz)' },
      { label: '日均走时基准', value: '-1 / +2 秒' },
      { label: '微调砝码', value: '4 枚 18K 白金' },
    ],
  },
  {
    id: 'barrels',
    name: '双发条盒传动系统',
    title: '串联双发条盒实现平稳长效扭矩输出',
    x: 0.5,
    y: 0.28,
    summary:
      '两枚高速旋转串联发条盒在 72 小时动力储存周期内持续均衡释放能量，大幅减少满链与低链末段之间的扭矩衰减波动。',
    metrics: [
      { label: '动力储存', value: '72 小时' },
      { label: '有效输出', value: '串联恒力双盒' },
      { label: '上链方式', value: '手动上链阻尼离合' },
    ],
  },
  {
    id: 'bridges',
    name: '日内瓦波纹手工倒角夹板',
    title: '德银镀铑夹板与龙胆木镜面抛光棱角',
    x: 0.69,
    y: 0.43,
    summary:
      '每枚德银夹板表面饰以平行日内瓦条纹，边缘经过制表师以钻石膏与龙胆木棒耗费数十小时手工推磨，形成圆润耀眼的 45 度内角倒角。',
    metrics: [
      { label: '夹板材质', value: '未处理德国银镀铑' },
      { label: '内角倒角', value: '14 处纯手工尖角' },
      { label: '修饰工时', value: '约 42 小时/枚' },
    ],
  },
  {
    id: 'jewels',
    name: '蓝钢螺丝与红宝石轴承',
    title: '290 度恒温烧蓝钢螺丝与沉孔宝石轴承',
    x: 0.31,
    y: 0.34,
    summary:
      '经火焰精准加热至约 290 摄氏度呈现矢车菊蓝的钢质螺丝，与高硬度合成红宝石轴承共同降低轮系轴尖摩擦，长久维持润滑稳定。',
    metrics: [
      { label: '宝石数量', value: '33 颗' },
      { label: '烧蓝温度', value: '290 °C' },
      { label: '螺帽工艺', value: '镜面黑抛光倒角' },
    ],
  },
];

export interface CraftChapter {
  id: 'anglage' | 'guilloche' | 'enamel';
  title: string;
  subtitle: string;
  description: string;
  detailNote: string;
}

export const CRAFT_CHAPTERS: CraftChapter[] = [
  {
    id: 'anglage',
    title: '手工倒角与黑抛光',
    subtitle: '以龙胆木棒逐毫米打磨夹板边缘',
    description:
      '在自动机床无法触及的锐角内侧，制表师手持裹有微米级钻石研磨膏的龙胆木棒，反复推磨出 45 度弧面镜光倒角。螺丝帽则经锌板研磨至光线直射下呈深邃纯黑的镜面效果。',
    detailNote: '请移动鼠标感受光线掠过夹板 45 度倒角边缘时的金属折射。',
  },
  {
    id: 'guilloche',
    title: '玫瑰引擎手工雕花',
    subtitle: '纯银盘面上的物理触感与光影交响',
    description:
      '百年历史的玫瑰引擎车床完全依靠制表师双手摇动曲柄驱动，金刚石刻刀在实心 925 纯银盘面上逐圈刻出微米级几何纹路，再覆以半透明冰川蓝釉漆呈现立体水波质感。',
    detailNote: '每一圈同心几何纹路均由单一工匠不间断刻画完成，保持力道完全一致。',
  },
  {
    id: 'enamel',
    title: '大明火高温烧制珐琅',
    subtitle: '历经八百度烈焰而永不氧化的深海色彩',
    description:
      '将研磨成极细粉末的钴蓝与氧化硅矿物釉料均匀铺洒于金属胎底，先后七次送入 800 至 850 摄氏度的窑炉烧熔并冷却研磨，方能成就如静水般温润且历经百年不褪色的表盘。',
    detailNote: '每次入窑均有形变或气泡风险，成盘率低于四成。',
  },
];

export interface SalonLocation {
  id: string;
  city: string;
  name: string;
  timeZone: string;
  address: string;
  hours: string;
  phone: string;
  note: string;
}

export const SALONS: SalonLocation[] = [
  {
    id: 'geneva',
    city: '日内瓦',
    name: '日内瓦莱芒湖总店',
    timeZone: 'Europe/Zurich',
    address: 'Rue du Rhône 42, 1204 Genève, Switzerland',
    hours: '周一至周六 10:00 - 18:30 (瑞士时间)',
    phone: '+41 22 819 04 00',
    note: '可预约参观独立制表师组装工坊与玫瑰引擎雕花室。',
  },
  {
    id: 'shanghai',
    city: '上海',
    name: '上海外滩源私人沙龙',
    timeZone: 'Asia/Shanghai',
    address: '上海市黄浦区圆明园路 133 号 2 层私人鉴赏厅',
    hours: '每日 10:30 - 20:00 (北京时间)',
    phone: '+86 21 6329 8800',
    note: '提供全系复杂功能腕表实物试戴、表带定制及机芯维护送检。',
  },
  {
    id: 'tokyo',
    city: '东京',
    name: '东京银座钟表鉴赏室',
    timeZone: 'Asia/Tokyo',
    address: '东京都中央区银座 6-8-14 2F',
    hours: '周二至周日 11:00 - 19:30 (东京时间)',
    phone: '+81 3 5537 9120',
    note: '备有专业放大镜检测台与日内瓦档案典藏文献阅览区。',
  },
];

export function formatCny(value: number): string {
  return `¥ ${value.toLocaleString('zh-CN')}`;
}
