import type { CalibreHotspot, CalibreLayer } from '../types/horology';

export const CALIBRE_LAYERS: CalibreLayer[] = [
  {
    index: 0,
    code: 'L1',
    name: { zh: '珍珠纹钌金属主夹板', en: 'Perlage Ruthenium Mainplate' },
    description: {
      zh: '手工钻孔重叠珍珠纹打磨，承载全部轮系与红宝石轴承基底。',
      en: 'Hand-spotted overlapping perlage mainplate anchoring the entire gear train.',
    },
  },
  {
    index: 1,
    code: 'L2',
    name: { zh: '双发条盒与渐开线传动轮系', en: 'Twin Barrels & Going Train' },
    description: {
      zh: '串联双发条盒输出 72 小时恒定扭矩，经中心轮、过轮、秒轮逐级加速传至擒纵。',
      en: 'Series-coupled twin barrels delivering 72-hour constant torque across gilded involute wheels.',
    },
  },
  {
    index: 2,
    code: 'L3',
    name: { zh: '飞行陀飞轮与自由游丝擒纵', en: 'Flying Tourbillon & Free-Sprung Balance' },
    description: {
      zh: '无上桥悬浮架构，内含宝玑双层游丝与 18K 玫瑰金惯性微调砝码摆轮。',
      en: 'Cantilevered titanium cage housing a Breguet overcoil and variable-inertia 18K balance wheel.',
    },
  },
  {
    index: 3,
    code: 'L4',
    name: { zh: '日内瓦波纹手工倒角夹板', en: 'Côtes de Genève Bridges' },
    description: {
      zh: '45° 镜面抛光手工倒角、18K 金质套筒与 290°C 火烤蓝钢固定螺丝。',
      en: 'Mirror-chamfered German silver bridges with gold chatons and 290°C flame-blued screws.',
    },
  },
  {
    index: 4,
    code: 'L5',
    name: { zh: '外围大教堂报时音簧环', en: 'Cathedral Acoustic Gong Ring' },
    description: {
      zh: '高碳声学钢材冷锻绕制，与表壳声学共鸣腔耦合放大清越报时余韵。',
      en: 'Cold-forged high-carbon acoustic steel gongs coupled to the case resonance ring.',
    },
  },
];

export const CALIBRE_HOTSPOTS: CalibreHotspot[] = [
  {
    id: 'balance',
    code: '01',
    layerIndex: 2,
    xRatio: 0,
    yRatio: 0.42,
    title: { zh: '无卡度自由游丝摆轮', en: 'Free-Sprung Balance & Breguet Overcoil' },
    subtitle: { zh: '6 时位动态等时性核心', en: '6 O’Clock Isochronous Oscillator' },
    metallurgy: { zh: '18K 玫瑰金摆轮环 · 4 枚铂金微调砝码', en: '18K Rose Gold Rim · 4 Platinum Inertia Weights' },
    tolerance: '±0.002 mm',
    handHours: 24,
    description: {
      zh: '摒弃传统快慢针，通过四枚内嵌铂金微调砝码调校惯量，搭配手工弯制宝玑双层游丝，确保摆轮在所有方位与动力衰减区间保持极致等时性。',
      en: 'Regulated exclusively via four recessed platinum timing weights and a hand-formed Breguet overcoil hairspring, eliminating positional rate drift across the full 72-hour reserve.',
    },
  },
  {
    id: 'tourbillon',
    code: '02',
    layerIndex: 2,
    xRatio: -0.22,
    yRatio: 0.52,
    title: { zh: '一分钟悬浮飞行陀飞轮', en: 'One-Minute Cantilevered Tourbillon Cage' },
    subtitle: { zh: '0.29 克轻量化钛金属框架', en: '0.29g Grade 5 Titanium Carriage' },
    metallurgy: { zh: '五级钛金属镂空框架 · 黑色镜面抛光', en: 'Grade 5 Titanium · Black Mirror Polish (Berçage)' },
    tolerance: '±0.003 mm',
    handHours: 38,
    description: {
      zh: '由底部单滚珠轴承支撑，每 60 秒自转一圈，抵消腕表垂直佩戴时的地心引力位差。框架上缘采用耗时 38 小时的“黑色镜面抛光”，特定角度下深邃如黑曜石。',
      en: 'Supported solely from beneath by ceramic micro-bearings, rotating once per minute to average out vertical gravity errors. Its upper bridge receives 38 hours of speculum black polishing.',
    },
  },
  {
    id: 'barrels',
    code: '03',
    layerIndex: 1,
    xRatio: -0.28,
    yRatio: -0.28,
    title: { zh: '双发条盒恒力储能架构', en: 'Series-Coupled Twin Mainspring Barrels' },
    subtitle: { zh: '72 小时线性扭矩输出', en: '72-Hour Linear Torque Delivery' },
    metallurgy: { zh: '高弹性镍钴合金主发条 · 太阳纹盖板', en: 'Nivaflex Alloy Springs · Sunray-Brushed Covers' },
    tolerance: '±0.005 mm',
    handHours: 16,
    description: {
      zh: '两只同轴串联的高速发条盒协同释放扭矩，避免单发条盒在最后 24 小时出现的振幅衰减，稳定驱动陀飞轮与复杂功能齿轮组。',
      en: 'Two series-coupled fast-rotating barrels flatten the torque delivery curve, preserving high balance amplitude well into the final day of power reserve.',
    },
  },
  {
    id: 'bridges',
    code: '04',
    layerIndex: 3,
    xRatio: 0.3,
    yRatio: -0.24,
    title: { zh: '德国银手工倒角日内瓦夹板', en: 'Hand-Beveled German Silver Bridges' },
    subtitle: { zh: '未经电镀的天然暖银质感', en: 'Untreated Maillechort · 45° Anglage' },
    metallurgy: { zh: '未处理德国银（Maillechort）· 龙胆木抛光', en: 'Raw German Silver · Gentian Wood Polished' },
    tolerance: '±0.004 mm',
    handHours: 52,
    description: {
      zh: '选用随着岁月愈发温润的传统未镀层德国银制作夹板，饰以细腻日内瓦波纹；夹板边缘 45 度斜面及所有锐利内角均由工匠徒手锉削并抛光成镜面光带。',
      en: 'Milled from untreated Maillechort that acquires a warm golden patina over decades. Each 45-degree bevel and sharp interior corner is hand-filed and burnished to a liquid sheen.',
    },
  },
  {
    id: 'governor',
    code: '05',
    layerIndex: 4,
    xRatio: 0.34,
    yRatio: 0.25,
    title: { zh: '大教堂音簧与静音调速轮', en: 'Cathedral Acoustic Gong & Silent Governor' },
    subtitle: { zh: '声学谐振报时架构', en: 'Centrifugal Chime Timing Regulator' },
    metallurgy: { zh: '专有冷锻声学钢簧 · 黄金配重块', en: 'Cold-Forged Acoustic Steel · 18K Flyweights' },
    tolerance: '±0.002 mm',
    handHours: 30,
    description: {
      zh: '环绕机芯外缘的大教堂音簧长度近普通音簧两倍，低音更沉稳悠长。离心式静音调速器利用离心力精确控制报时节奏，运转时几乎零机械噪音。',
      en: 'Wrapping almost twice around the movement perimeter, the cathedral gong yields deeper sustain while the silent centrifugal governor spaces strikes with musical precision.',
    },
  },
  {
    id: 'chatons',
    code: '06',
    layerIndex: 3,
    xRatio: -0.02,
    yRatio: -0.02,
    title: { zh: '18K 金质套筒与蓝钢螺丝', en: '18K Gold Chatons & Flame-Blued Screws' },
    subtitle: { zh: '传统怀表黄金时代印记', en: '19th-Century Chronometer Signature' },
    metallurgy: { zh: '合成刚玉红宝石 · 290°C 矢车菊蓝钢', en: 'Synthetic Ruby Bearings · 290°C Cornflower Steel' },
    tolerance: '±0.001 mm',
    handHours: 14,
    description: {
      zh: '每颗高硬度合成红宝石皆镶嵌于独立的 18K 黄金套筒内，并以三枚 290°C 明火烤制的矢车菊蓝钢微丝钉固定，兼具低摩擦减磨与绝美视觉层次。',
      en: 'Synthetic rubies sit inside turned 18K gold chatons secured by screws individually flame-blued over brass filings at exactly 290°C.',
    },
  },
];
