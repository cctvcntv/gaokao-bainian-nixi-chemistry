export type RegionId = 'beijing' | 'guizhou' | 'xkb1' | 'tianjin' | 'shanghai';

export interface RegionInfo {
  id: RegionId;
  /** 短标签，用于侧栏、标题、badge */
  label: string;
  /** 完整名称，用于设置页、题库、真题 */
  full: string;
  bankFull: string;
  paperTitle: string;
  registerSub: string;
  structureText: string;
  realSource: string;
  countsKey: 'beijingReal' | 'guizhouReal' | 'xkb1Real' | 'tianjinReal' | 'shanghaiReal';
  yearsText: string;
  examTip: string;
  minutes: number;
}

export const REGION_LIST: RegionInfo[] = [
  {
    id: 'beijing',
    label: '北京卷',
    full: '北京卷（等级性考试）',
    bankFull: '北京卷',
    paperTitle: '北京卷',
    registerSub: '14 单选 + 5 非选择（100 分 / 90 分钟）',
    structureText: '14 单选×3 + 非选择 15（10）+ 16（12）+ 17（12）+ 18（13）+ 19（11）',
    realSource: 'beijing_gaokao',
    countsKey: 'beijingReal',
    yearsText: '2020–2026 真题',
    examTip: '前 10 选择 + 第15题结构 + 第17题有机稳住，16/18/19 题分问拿分',
    minutes: 90,
  },
  {
    id: 'guizhou',
    label: '贵州卷',
    full: '贵州卷（新高考自主命题）',
    bankFull: '贵州卷',
    paperTitle: '贵州卷',
    registerSub: '14 单选 + 4 非选择（100 分 / 75 分钟）',
    structureText: '14 单选×3 + 非选择 15（14）+ 16（14）+ 17（15）+ 18（15）',
    realSource: 'guizhou_gaokao',
    countsKey: 'guizhouReal',
    yearsText: '2025 真题',
    examTip: '选择 14 题稳拿，15 实验与 16 流程抓规范，17 原理与 18 有机分问写',
    minutes: 75,
  },
  {
    id: 'xkb1',
    label: '新课标卷',
    full: '新课标卷（全国卷）',
    bankFull: '新课标卷',
    paperTitle: '新课标卷',
    registerSub: '7 单选 + 4 非选择（100 分 / 75 分钟）',
    structureText: '7 单选×6 + 非选择 8（14）+ 9（14）+ 10（15）+ 11（15）',
    realSource: 'xkb1_gaokao',
    countsKey: 'xkb1Real',
    yearsText: '2025 真题',
    examTip: '7 道单选零失误，8/9 题抓主干，10 题原理与 11 题有机按小问拿分',
    minutes: 75,
  },
  {
    id: 'tianjin',
    label: '天津卷',
    full: '天津卷（自主命题）',
    bankFull: '天津卷',
    paperTitle: '天津卷',
    registerSub: '12 单选 + 4 非选择（100 分 / 60 分钟）',
    structureText: '12 单选×3 + 非选择 13–16（各 16）',
    realSource: 'tianjin_gaokao',
    countsKey: 'tianjinReal',
    yearsText: '2025 真题',
    examTip: '60 分钟节奏快：选择约 20 分钟、非选择约 35 分钟，13/15 题先拿基础问',
    minutes: 60,
  },
  {
    id: 'shanghai',
    label: '上海卷',
    full: '上海卷（等级性考试）',
    bankFull: '上海卷',
    paperTitle: '上海卷',
    registerSub: '5 道综合大题（100 分 / 60 分钟）',
    structureText: '5 道综合大题：PC 合成 18 + 钨化学 14 + 福辛普利中间体 12 + 锗的提取 43 + 铁及其化合物 13',
    realSource: 'shanghai_gaokao',
    countsKey: 'shanghaiReal',
    yearsText: '2025 真题',
    examTip: '按大题作答：基础小问先拿稳，流程与滴定抓守恒与关系式，综合题分小问抢分',
    minutes: 60,
  },
];

export const REGION_IDS: RegionId[] = REGION_LIST.map((r) => r.id);

export function regionInfo(id?: string): RegionInfo {
  return REGION_LIST.find((r) => r.id === id) || REGION_LIST[0];
}

export type ProvinceId = '';
export const PROVINCE_LIST: { id: ProvinceId; label: string }[] = [];
export function provinceLabel(id?: string): string {
  return '';
}
export function regionLabelWithProvince(region?: string, province?: string): string {
  return regionInfo(region).label;
}
