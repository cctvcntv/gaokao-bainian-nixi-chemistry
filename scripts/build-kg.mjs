// 生成化学知识图谱 data/knowledge-graph.json（60 知识点 + 五地区得分位，各 100 分）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'data', 'knowledge-graph.json');

// ---------- 北京卷得分位（2025 年官方结构：14 单选×3=42 + 15（10）+16（12）+17（12）+18（13）+19（11）=58） ----------
const slots = [
  {
    id: 'choice-basic', name: '选择·基础', short: '第1–10题', score: 30, count: 10, tier: 'foundation',
    coreKps: ['kp-atomic-structure-basic', 'kp-mole-concept', 'kp-ionic-reaction', 'kp-redox-basic', 'kp-sulfur'],
    desc: '10 道 3 分单选：化学用语、NA、离子反应、氧化还原、元素化合物与有机基础，目标是 30 分零失误',
  },
  {
    id: 'choice-hard', name: '选择·压轴', short: '第11–14题', score: 12, count: 4, tier: 'advanced',
    coreKps: ['kp-unit-cell', 'kp-aqueous-equilibrium-comp', 'kp-organic-synthesis', 'kp-experiment-design'],
    desc: '第11–14题常考晶胞计算、水溶液图像、有机合成与实验探究等区分度题，重信息提取与模型迁移',
  },
  {
    id: 'nc-15', name: '非选择·第15题', short: '第15题', score: 10, count: 1, tier: 'foundation',
    coreKps: ['kp-electron-config', 'kp-vsepr-hybridization', 'kp-unit-cell', 'kp-coordination'],
    desc: '第15题 10 分：常考物质结构与性质综合（电子排布、键角、晶胞、配合物、元素推断）',
  },
  {
    id: 'nc-16', name: '非选择·第16题', short: '第16题', score: 12, count: 1, tier: 'advanced',
    coreKps: ['kp-galvanic-cell', 'kp-electrolysis', 'kp-chemical-equilibrium', 'kp-equilibrium-shift', 'kp-thermochemistry'],
    desc: '第16题 12 分：常考化学反应原理综合（电化学、速率与平衡、热化学、能量图像）',
  },
  {
    id: 'nc-17', name: '非选择·第17题', short: '第17题', score: 12, count: 1, tier: 'foundation',
    coreKps: ['kp-organic-structure', 'kp-organic-synthesis', 'kp-carboxylic-acid', 'kp-aldehyde-ketone'],
    desc: '第17题 12 分：常考有机合成路线推断（官能团、反应类型、方程式、同分异构、信息迁移）',
  },
  {
    id: 'nc-18', name: '非选择·第18题', short: '第18题', score: 13, count: 1, tier: 'advanced',
    coreKps: ['kp-industrial-process', 'kp-hess-law', 'kp-precipitation-equilibrium', 'kp-inorganic-comp'],
    desc: '第18题 13 分：常考工业流程与反应原理综合（热化学、pH 调控、Ksp、平衡转化率与图像）',
  },
  {
    id: 'nc-19', name: '非选择·第19题', short: '第19题', score: 11, count: 1, tier: 'sprint',
    coreKps: ['kp-experiment-design', 'kp-experiment-apparatus', 'kp-experiment-data', 'kp-neutralization-titration', 'kp-organic-research'],
    desc: '第19题 11 分：常考实验探究与定量测定（方案设计、操作规范、滴定计算、误差与评价）',
  },
];

// ---------- 其他卷种得分位蓝图（均为 100 分制；按 2025 年公开试卷结构设定） ----------
// 贵州卷：14 单选×3=42 + 15（14）+16（14）+17（15）+18（15）=58，75 分钟
const guizhouSlots = [
  { id: 'gz-choice-basic', name: '选择·基础', short: '第1–10题', score: 30, count: 10, tier: 'foundation', coreKps: ['kp-atomic-structure-basic', 'kp-mole-concept', 'kp-ionic-reaction', 'kp-redox-basic', 'kp-sulfur'], desc: '10 道 3 分单选：化学与生活、化学用语、NA、实验基本操作与元素化合物基础' },
  { id: 'gz-choice-hard', name: '选择·压轴', short: '第11–14题', score: 12, count: 4, tier: 'advanced', coreKps: ['kp-aqueous-equilibrium-comp', 'kp-galvanic-cell', 'kp-unit-cell', 'kp-organic-structure'], desc: '第11–14题 4 道 3 分单选：实验结论评价、滴定图像、催化机理、晶体结构等' },
  { id: 'gz-15', name: '非选择·实验探究', short: '第15题', score: 14, count: 1, tier: 'advanced', coreKps: ['kp-experiment-apparatus', 'kp-experiment-design', 'kp-experiment-data', 'kp-neutralization-titration'], desc: '第15题 14 分：制备、分离提纯与滴定测定的综合实验题' },
  { id: 'gz-16', name: '非选择·工艺流程', short: '第16题', score: 14, count: 1, tier: 'advanced', coreKps: ['kp-industrial-process', 'kp-inorganic-comp', 'kp-precipitation-equilibrium', 'kp-electrolysis'], desc: '第16题 14 分：金属回收/资源利用流程，重浸出、分离、Ksp 与循环' },
  { id: 'gz-17', name: '非选择·反应原理', short: '第17题', score: 15, count: 1, tier: 'sprint', coreKps: ['kp-reaction-principle-comp', 'kp-hess-law', 'kp-equilibrium-shift', 'kp-chemical-equilibrium'], desc: '第17题 15 分：热化学、速率、平衡常数与图像综合，重定量计算' },
  { id: 'gz-18', name: '非选择·有机合成', short: '第18题', score: 15, count: 1, tier: 'foundation', coreKps: ['kp-organic-structure', 'kp-organic-synthesis', 'kp-organic-spectroscopy', 'kp-carboxylic-acid'], desc: '第18题 15 分：有机合成路线分析（官能团、条件、同分异构、路线设计）' },
];

// 新课标卷：7 单选×6=42 + 8（14）+9（14）+10（15）+11（15）=58，75 分钟
const xkb1Slots = [
  { id: 'x1-choice-basic', name: '选择·基础', short: '第1–5题', score: 30, count: 5, tier: 'foundation', coreKps: ['kp-matter-classify', 'kp-ionic-reaction', 'kp-redox-basic', 'kp-mole-concept', 'kp-electrolysis'], desc: '5 道 6 分单选：化学与生活、反应式正误、有机结构、电化学、元素推断基础' },
  { id: 'x1-choice-hard', name: '选择·压轴', short: '第6–7题', score: 12, count: 2, tier: 'advanced', coreKps: ['kp-reaction-principle-comp', 'kp-aqueous-equilibrium-comp', 'kp-electrolysis'], desc: '第6–7题 2 道 6 分单选：机理图像与溶液平衡图像，区分度高' },
  { id: 'x1-8', name: '非选择·实验', short: '第8题', score: 14, count: 1, tier: 'advanced', coreKps: ['kp-experiment-apparatus', 'kp-experiment-design', 'kp-experiment-data', 'kp-redox-basic'], desc: '第8题 14 分：物质制备、提纯与性质验证实验' },
  { id: 'x1-9', name: '非选择·工艺流程', short: '第9题', score: 14, count: 1, tier: 'advanced', coreKps: ['kp-industrial-process', 'kp-inorganic-comp', 'kp-precipitation-equilibrium', 'kp-crystal-types'], desc: '第9题 14 分：矿物资源利用流程与晶胞、Ksp 综合' },
  { id: 'x1-10', name: '非选择·反应原理', short: '第10题', score: 15, count: 1, tier: 'sprint', coreKps: ['kp-reaction-principle-comp', 'kp-thermochemistry', 'kp-chemical-equilibrium', 'kp-equilibrium-shift'], desc: '第10题 15 分：热化学、平衡常数、速率方程与图像综合计算' },
  { id: 'x1-11', name: '非选择·有机合成', short: '第11题', score: 15, count: 1, tier: 'foundation', coreKps: ['kp-organic-synthesis', 'kp-organic-structure', 'kp-organic-spectroscopy', 'kp-carboxylic-acid'], desc: '第11题 15 分：有机合成路线与信息迁移，含路线设计小问' },
];

// 天津卷：12 单选×3=36 + 13–16 各 16 分 = 64，60 分钟
const tianjinSlots = [
  { id: 'tj-choice-basic', name: '选择·基础', short: '第1–8题', score: 24, count: 8, tier: 'foundation', coreKps: ['kp-matter-classify', 'kp-ionic-reaction', 'kp-redox-basic', 'kp-atomic-structure-basic', 'kp-organic-basic'], desc: '8 道 3 分单选：化学与生活、离子共存、周期律、实验操作与基础概念' },
  { id: 'tj-choice-hard', name: '选择·压轴', short: '第9–12题', score: 12, count: 4, tier: 'advanced', coreKps: ['kp-aqueous-equilibrium-comp', 'kp-electrolysis', 'kp-organic-structure', 'kp-equilibrium-shift'], desc: '第9–12题 4 道 3 分单选：水溶液图像、电化学、有机结构与平衡' },
  { id: 'tj-13', name: '非选择·第13题', short: '第13题', score: 16, count: 1, tier: 'advanced', coreKps: ['kp-periodic-properties', 'kp-vsepr-hybridization', 'kp-thermochemistry', 'kp-salt-hydrolysis'], desc: '第13题 16 分：以典型非金属元素为线索的结构+热化学+水解综合' },
  { id: 'tj-14', name: '非选择·第14题', short: '第14题', score: 16, count: 1, tier: 'foundation', coreKps: ['kp-organic-synthesis', 'kp-organic-structure', 'kp-organic-spectroscopy', 'kp-carboxylic-acid'], desc: '第14题 16 分：有机合成路线推断与同分异构、命名、共面等' },
  { id: 'tj-15', name: '非选择·第15题', short: '第15题', score: 16, count: 1, tier: 'advanced', coreKps: ['kp-experiment-design', 'kp-experiment-data', 'kp-neutralization-titration', 'kp-solution-concentration'], desc: '第15题 16 分：定量实验（溶液配制、沉淀称量、氧化还原滴定、误差）' },
  { id: 'tj-16', name: '非选择·第16题', short: '第16题', score: 16, count: 1, tier: 'sprint', coreKps: ['kp-reaction-principle-comp', 'kp-electrolysis', 'kp-equilibrium-shift', 'kp-salt-hydrolysis'], desc: '第16题 16 分：催化转化/电化学与平衡综合，重守恒式与图像' },
];

// 上海卷：5 道综合大题（18+14+12+43+13=100），60 分钟
const shanghaiSlots = [
  { id: 'sh-pc', name: '第1大题·碳酸丙烯酯合成', short: '第1大题', score: 18, count: 1, tier: 'foundation', coreKps: ['kp-organic-structure', 'kp-hess-law', 'kp-reaction-rate', 'kp-ionic-reaction'], desc: '第1大题 18 分：键与结构、热效应、化学反应速率与条件控制' },
  { id: 'sh-wolfram', name: '第2大题·钨化学', short: '第2大题', score: 14, count: 1, tier: 'foundation', coreKps: ['kp-periodic-properties', 'kp-vsepr-hybridization', 'kp-crystal-types'], desc: '第2大题 14 分：元素周期律、分子结构、晶体类型与密度' },
  { id: 'sh-fosinopril', name: '第3大题·福辛普利中间体合成', short: '第3大题', score: 12, count: 1, tier: 'foundation', coreKps: ['kp-organic-synthesis', 'kp-aldehyde-ketone', 'kp-organic-spectroscopy'], desc: '第3大题 12 分：有机合成、官能团转化与仪器分析' },
  { id: 'sh-germanium', name: '第4大题·锗的工业提取', short: '第4大题', score: 43, count: 1, tier: 'advanced', coreKps: ['kp-industrial-process', 'kp-experiment-design', 'kp-neutralization-titration', 'kp-redox-basic'], desc: '第4大题 43 分：分步升温提取流程、除杂、氧化还原滴定与纯度计算' },
  { id: 'sh-iron', name: '第5大题·铁及其化合物', short: '第5大题', score: 13, count: 1, tier: 'sprint', coreKps: ['kp-iron', 'kp-salt-hydrolysis', 'kp-experiment-design'], desc: '第5大题 13 分：铁盐性质、胶体/水解与实验方案评价' },
];

// [id, name, grade, term, module, textbook, difficulty, weight, prereq, slots, core, examNote]
const rows = [
  // ================= 高一（18） =================
  ['kp-matter-classify', '物质的分类、转化与分散系', '高一', '上学期', '物质及其变化', '必修第一册 第一章', 1, 2, [], ['choice-basic'],
    '按组成与性质分类（树状/交叉）；胶体区别于溶液的本质是分散质粒径 1–100 nm，产生丁达尔效应；酸、碱、盐、氧化物按性质与价态归类并建立转化关系。',
    '北京卷常在第1–4题以3分单选考胶体、物质分类、传统文化与生活情境中的化学物质，属必拿分。'],
  ['kp-ionic-reaction', '离子反应与离子方程式', '高一', '上学期', '物质及其变化', '必修第一册 第一章', 2, 4, ['kp-matter-classify'], ['choice-basic', 'nc-15'],
    '离子方程式书写四步：写、拆、删、查；拆写看强弱与状态（难溶/弱电解质/气体/氧化物不拆）；“量多量少”按少者定系数；离子共存查颜色、沉淀、气体、氧化还原与配位。',
    '北京卷第3、6题等常考离子方程式正误、离子共存与物质除杂，也是工艺流程题“浸出/除杂”的语言基础。'],
  ['kp-redox-basic', '氧化还原反应概念与电子转移', '高一', '上学期', '物质及其变化', '必修第一册 第一章', 2, 4, ['kp-matter-classify'], ['choice-basic'],
    '本质是电子转移（得失或偏移），特征为化合价升降；氧化剂得电子被还原、还原剂失电子被氧化；用“升失氧、降得还”与双线桥/单线桥书电子转移，再用电子守恒配平。',
    '北京卷每年必考：3分单选常考氧化还原判断、电子转移数目、氧化性/还原性强弱与信息给予反应。'],
  ['kp-sodium', '钠及其化合物', '高一', '上学期', '海水中的重要元素——钠和氯', '必修第一册 第二章', 2, 3, ['kp-redox-basic'], ['choice-basic'],
    'Na 与水/氧气（常温 Na2O、加热 Na2O2）反应；Na2O2 与 H2O、CO2 反应放出 O2；Na2CO3 与 NaHCO3 的溶解度、热稳定性、与酸反应快慢及相互转化；焰色试验用铂丝蘸取。',
    '北京卷常以钠的化合物考实验现象、除杂（Na2CO3 中除 NaHCO3）、侯氏制碱法与物质鉴别。'],
  ['kp-chlorine', '氯及其化合物与氯气制备', '高一', '上学期', '海水中的重要元素——钠和氯', '必修第一册 第二章', 2, 3, ['kp-redox-basic'], ['choice-basic'],
    'Cl2 与金属（Fe→FeCl3）、H2、H2O、NaOH 反应；氯水成分与 HClO 漂白；Cl2 实验室制备用 MnO2+浓盐酸加热，依次饱和食盐水除 HCl、浓硫酸干燥、向上排空气收集、NaOH 溶液尾气吸收。',
    '北京卷第7题等常考 Cl2 制备装置、除杂顺序与尾气处理，以及含氯消毒剂（NaClO、ClO2）的性质。'],
  ['kp-mole-concept', '物质的量、摩尔质量与阿伏加德罗常数', '高一', '上学期', '海水中的重要元素——钠和氯', '必修第一册 第二章', 2, 5, [], ['choice-basic'],
    '核心换算：n=m/M=N/NA=V/Vm=cV；NA 判断题查“四看”：看状态与条件、看物质是否电离/水解、看是否可逆、看电子转移与微粒种类。',
    '北京卷选择题常以 NA 正误判断、微粒数目计算出现，是贯穿全卷化学计算的基础工具。'],
  ['kp-gas-mole', '气体摩尔体积与阿伏加德罗定律', '高一', '上学期', '海水中的重要元素——钠和氯', '必修第一册 第二章', 2, 3, ['kp-mole-concept'], ['choice-basic'],
    '标准状况（0 ℃、101 kPa）下 Vm≈22.4 L/mol，只适用于气体；同温同压下 V∝n、ρ∝M；同温同体积 p∝n；混合气体用平均摩尔质量 M̄=m总/n总。',
    '北京卷常在 NA 题、混合气体（NO2/N2O4 等）与气体体积计算中考查，注意条件与状态。'],
  ['kp-solution-concentration', '物质的量浓度与溶液配制', '高一', '上学期', '海水中的重要元素——钠和氯', '必修第一册 第二章', 2, 3, ['kp-mole-concept'], ['choice-basic', 'nc-19'],
    'c=n/V；稀释 c1V1=c2V2；容量瓶检查规格与检漏；配制步骤：计算→称量/量取→溶解→冷却→转移→洗涤→定容→摇匀；误差用 c=n/V 看 n、V 的变化。',
    '北京卷实验题与选择常考容量瓶使用、配制步骤、仪器名称与误差分析（俯视/仰视）。'],
  ['kp-iron', '铁及其化合物', '高一', '上学期', '铁 金属材料', '必修第一册 第三章', 2, 4, ['kp-redox-basic'], ['choice-basic', 'nc-18'],
    '“铁三角”：Fe、Fe2+、Fe3+ 的相互转化；Fe(OH)2 白色沉淀易被氧化（制备时用植物油/煤油隔绝空气）；Fe3+ 用 KSCN 变红检验、Fe2+ 用氯水+KSCN 或 K3[Fe(CN)6] 检验；FeCl3 水解可净水。',
    '北京卷高频：常考补铁剂、印刷电路板废液回收、铁盐净水与铁离子检验，是工艺流程题的主角。'],
  ['kp-metal-materials', '金属材料、铝及其化合物', '高一', '上学期', '铁 金属材料', '必修第一册 第三章', 2, 3, ['kp-ionic-reaction'], ['choice-basic'],
    '合金硬度通常大于成分金属、熔点更低；Al2O3 与 Al(OH)3 两性；铝盐与强碱反应量不同产物不同（Al3+ + 3OH− → Al(OH)3；过量 OH− → AlO2−）；铝热反应可用于焊接钢轨。',
    '北京卷常以 Al 的两性、铝土矿提取铝与合金材料情境考离子方程式和流程分析。'],
  ['kp-atomic-structure-basic', '原子结构、核素与同位素', '高一', '上学期', '物质结构 元素周期律', '必修第一册 第四章', 1, 3, [], ['choice-basic', 'nc-15'],
    '原子中：质子数=核电荷数=核外电子数；质量数 A=质子数 Z+中子数 N；核素是具有一定质子数和中子数的原子，同位素是同一元素的不同核素，化学性质几乎相同。',
    '北京卷第1题等常以核素在考古测年、医学示踪、月壤探测中的应用设置情境，考同位素与核素概念辨析。'],
  ['kp-periodic-table', '元素周期表与元素周期律', '高一', '上学期', '物质结构 元素周期律', '必修第一册 第四章', 2, 4, ['kp-atomic-structure-basic'], ['choice-basic'],
    '位—构—性：周期序数=电子层数，主族序数=最外层电子数；同周期从左到右金属性减弱、非金属性增强；同主族由上到下金属性增强、非金属性减弱；用最高价氧化物对应水化物酸碱性、置换等事实作判据。',
    '北京卷常考短周期元素推断、周期律事实解释与“结构决定性质”的同类比较。'],
  ['kp-chemical-bond-basic', '化学键与物质构成', '高一', '上学期', '物质结构 元素周期律', '必修第一册 第四章', 2, 3, ['kp-atomic-structure-basic'], ['choice-basic'],
    '离子键（活泼金属与活泼非金属）、共价键（同种/不同种非金属）、极性键与非极性键；电子式书写注意 8 电子稳定；化学键断裂与形成伴随能量变化；离子化合物可能含共价键，共价化合物一定不含离子键。',
    '北京卷常考电子式正误、化学键类型判断、物质类别与微粒间作用力的对应关系。'],
  ['kp-sulfur', '硫及其化合物', '高一', '下学期', '化工生产中的重要非金属元素', '必修第二册 第五章', 2, 4, ['kp-redox-basic'], ['choice-basic', 'nc-18'],
    'SO2 是酸性氧化物，兼有漂白性（不漂白指示剂，加热可恢复）和还原性（使溴水、KMnO4 褪色）；浓硫酸具酸性、吸水性、脱水性和强氧化性（常温使 Fe、Al 钝化）；SO4 2− 检验：先加稀盐酸无沉淀、再加 BaCl2 生成白色沉淀。',
    '北京卷高频：常考 SO2 性质与实验（试管液面上升、品红褪色）、SO2 制备与除杂、工业制硫酸流程与尾气处理。'],
  ['kp-nitrogen', '氮及其化合物', '高一', '下学期', '化工生产中的重要非金属元素', '必修第二册 第五章', 3, 4, ['kp-redox-basic'], ['choice-basic', 'nc-18'],
    'NH3 实验室制备（NH4Cl+Ca(OH)2 加热、碱石灰干燥、向下排空气、防倒吸）；喷泉实验看溶解度；NO 易被 O2 氧化为 NO2；NO2 与 H2O 反应生成 HNO3 和 NO；浓 HNO3 常温使 Fe、Al 钝化，稀 HNO3 也可氧化 Fe2+、S 等。',
    '北京卷第16题等常考 HNO3 工业制备、NOx 尾气处理、氨的合成与含氮化合物转化。'],
  ['kp-inorganic-materials', '无机非金属材料：硅、陶瓷、玻璃与新型材料', '高一', '下学期', '化工生产中的重要非金属元素', '必修第二册 第五章', 1, 2, ['kp-matter-classify'], ['choice-basic'],
    'SiO2 是酸性氧化物，与 NaOH、HF 反应但不与一般酸反应；硅酸、硅酸盐（Na2SiO3 水溶液黏稠，可作矿物胶）；传统无机非金属材料（陶瓷、玻璃、水泥）与新型材料（碳化硅、氮化硅、光导纤维、硅芯片）。',
    '北京卷常以芯片、光导纤维、碳化硅、氮化硅等科技情境考查材料分类、成分与性质。'],
  ['kp-reaction-energy-basic', '化学反应与能量变化初步', '高一', '下学期', '化学反应与能量', '必修第二册 第六章', 2, 3, ['kp-chemical-bond-basic'], ['choice-basic'],
    '放热反应（燃烧、酸碱中和、活泼金属与酸、大多数化合反应）与吸热反应（大多数分解、C+CO2、Ba(OH)2·8H2O 与 NH4Cl）；键能计算：ΔH=反应物总键能−生成物总键能；原电池把化学能转化为电能，负极氧化、正极还原。',
    '北京卷选择题常以吸放热判断、能量示意图、原电池构成与正负极判断出现。'],
  ['kp-organic-basic', '有机化合物初步：甲烷、乙烯、乙醇与乙酸', '高一', '下学期', '有机化合物', '必修第二册 第七章', 2, 4, ['kp-chemical-bond-basic'], ['choice-basic', 'nc-17'],
    '甲烷：正四面体、取代反应；乙烯：平面结构、加成反应（使溴水褪色）、加聚反应；乙醇：与 Na 置换、催化氧化成乙醛、与乙酸酯化；乙酸：具有酸性（与 NaHCO3 反应生成 CO2）、酯化反应；糖类、蛋白质、油脂属基本营养物质。',
    '北京卷常以乙烯、乙醇、乙酸、油脂等实际物质考结构、官能团、反应类型与用途。'],

  // ================= 高二（34） =================
  ['kp-thermochemistry', '反应热、热化学方程式与燃烧热', '高二', '上学期', '化学反应的热效应', '选择性必修1 第一章', 2, 4, ['kp-reaction-energy-basic'], ['choice-basic', 'nc-16'],
    'ΔH=生成物总能量−反应物总能量=反应物总键能−生成物总键能；热化学方程式须标状态、计量数、ΔH（kJ·mol−1，与计量数对应）；燃烧热：1 mol 纯物质完全燃烧生成稳定氧化物；中和热：稀溶液生成 1 mol H2O 放出的热量。',
    '北京卷选择与第16题常考热化学方程式正误、燃烧热/中和热概念、能量图像与键能计算。'],
  ['kp-hess-law', '盖斯定律与反应热计算', '高二', '上学期', '化学反应的热效应', '选择性必修1 第一章', 3, 4, ['kp-thermochemistry'], ['choice-basic', 'nc-16', 'nc-18'],
    '目标反应可由已知反应线性组合得到，ΔH 同步进行相同加减；循环路径中“分步反应热之和=总反应热”；计算前先观察目标反应与已知反应中各物质的系数和位置，再定倍数与方向。',
    '北京卷第18题等常以 H2S 制 SO2、尿素/合成氨等情境考盖斯定律与热化学方程式书写。'],
  ['kp-reaction-rate', '化学反应速率及影响因素', '高二', '上学期', '化学反应速率与化学平衡', '选择性必修1 第二章', 2, 4, ['kp-mole-concept'], ['choice-basic', 'nc-16', 'nc-19'],
    'v=Δc/Δt（单位 mol·L−1·s−1 或 min−1），同一反应用不同物质表示时速率之比=化学计量数之比；影响因素：浓度、温度、压强（气体）、催化剂、接触面积；用有效碰撞与活化能解释；探究实验用控制变量法。',
    '北京卷常在第16题考速率计算与影响因素、控制变量实验设计，以及催化剂/温度对产率的影响。'],
  ['kp-chemical-equilibrium', '化学平衡状态与平衡常数', '高二', '上学期', '化学反应速率与化学平衡', '选择性必修1 第二章', 3, 5, ['kp-reaction-rate'], ['choice-basic', 'nc-16', 'nc-18'],
    '平衡标志：正反应速率=逆反应速率（同一物质）且各组分浓度不再变化；K=生成物浓度幂之积/反应物浓度幂之积（固体、纯液体不写），K 只随温度改变；Q<K 正移、Q>K 逆移、Q=K 平衡；用“三段式”算转化率与含量。',
    '北京卷第16、18题核心：平衡常数表达式、转化率计算、K 与 Q 判断，以及平衡标志辨析。'],
  ['kp-equilibrium-shift', '化学平衡移动与图像', '高二', '上学期', '化学反应速率与化学平衡', '选择性必修1 第二章', 3, 5, ['kp-chemical-equilibrium'], ['choice-basic', 'nc-16', 'nc-18'],
    '勒夏特列原理：改变影响平衡的一个条件，平衡向减弱这种改变的方向移动；图像题“先拐先平数值大、定一议二”；压强/温度对转化率的影响要结合气体计量数差 Δν 与 ΔH 判断；注意催化剂只改速率不改平衡。',
    '北京卷第16、18题常考转化率/含量随温度、压强、投料比变化的图像，以及平衡移动的原理解释。'],
  ['kp-ionization-equilibrium', '弱电解质的电离平衡', '高二', '上学期', '水溶液中的离子反应与平衡', '选择性必修1 第三章', 3, 4, ['kp-chemical-equilibrium', 'kp-ionic-reaction'], ['choice-basic', 'nc-16'],
    '弱电解质部分电离、存在电离平衡；Ka（或 Kb）只随温度变化；稀释时电离程度增大、离子浓度减小；升温电离程度增大；同离子效应抑制电离；比较强弱电解质看初始浓度与 pH、稀释后 pH 变化、导电能力。',
    '北京卷常考 Ka 计算与比较、稀释/升温/加同离子对电离度的影响，以及强弱电解质的实验证明。'],
  ['kp-water-ph', '水的电离与溶液的 pH', '高二', '上学期', '水溶液中的离子反应与平衡', '选择性必修1 第三章', 3, 4, ['kp-ionization-equilibrium'], ['choice-basic', 'nc-16'],
    'Kw=c(H+)·c(OH−)，只随温度升高而增大（25 ℃ 为 1.0×10−14）；pH=−lg c(H+)；酸、碱溶液中水电离出的 c(H+) 被抑制，盐类水解促进水的电离；酸碱混合先判断谁过量再算 c(H+) 或 c(OH−)。',
    '北京卷常考 pH 计算、酸碱混合、水电离程度比较，以及 pH 试纸/计使用的规范表述。'],
  ['kp-salt-hydrolysis', '盐类的水解及应用', '高二', '上学期', '水溶液中的离子反应与平衡', '选择性必修1 第三章', 3, 5, ['kp-water-ph'], ['choice-basic', 'nc-16', 'nc-18'],
    '规律：“有弱才水解、越弱越水解、谁强显谁性、同强显中性”；水解方程式用可逆号、不标气体沉淀；Kh=Kw/Ka；三类守恒：电荷守恒、物料守恒、质子守恒；应用：配制易水解盐加酸抑制、明矾净水、泡沫灭火器、热纯碱去油污、NH4Cl 除锈。',
    '北京卷高频：离子浓度大小比较、三大守恒、盐溶液蒸干产物判断、双水解与水解平衡移动。'],
  ['kp-precipitation-equilibrium', '沉淀溶解平衡与 Ksp', '高二', '上学期', '水溶液中的离子反应与平衡', '选择性必修1 第三章', 3, 4, ['kp-ionization-equilibrium'], ['choice-basic', 'nc-18'],
    '难溶电解质饱和溶液中 Ksp 只与温度有关；Qc>Ksp 生成沉淀、Qc=Ksp 平衡、Qc<Ksp 不饱和；同离子效应使溶解度减小；沉淀转化方向：一般由溶解度大（Ksp 大）的向溶解度小（Ksp 小）的转化；分步沉淀按先达 Ksp 者先沉淀。',
    '北京卷第18题工艺流程常考除杂 pH 计算、Ksp 判断沉淀是否完全、沉淀转化与试剂选择。'],
  ['kp-neutralization-titration', '酸碱中和滴定及误差分析', '高二', '上学期', '水溶液中的离子反应与平衡', '选择性必修1 第三章', 2, 3, ['kp-water-ph'], ['choice-basic', 'nc-19'],
    '酸式滴定管（玻璃活塞）盛酸性/强氧化性溶液，碱式滴定管（橡胶管+玻璃珠）盛碱性溶液；指示剂：强酸强碱用酚酞或甲基橙，不用石蕊；终点判断：“滴入最后半滴…溶液由…变为…且半分钟内不恢复”；c待=c标V标/V待，误差看 V标 偏大则偏高。',
    '北京卷第19题实验题常考滴定操作、终点现象、指示剂选择、样品纯度计算与误差分析（俯视/仰视、气泡、润洗）。'],
  ['kp-galvanic-cell', '原电池与化学电源', '高二', '上学期', '化学反应与电能', '选择性必修1 第四章', 3, 5, ['kp-reaction-energy-basic', 'kp-redox-basic'], ['choice-basic', 'nc-16'],
    '原电池把化学能转化为电能，本质是自发的氧化还原反应；负极失电子（氧化）、正极得电子（还原）；电子由负极经外电路流向正极，阳离子移向正极、阴离子移向负极；盐桥平衡电荷；电极反应式注意介质（酸/碱/熔融盐）与电荷守恒。',
    '北京卷第16题高频：铅酸电池、锂电池、燃料电池、海水电池的电极反应式、离子迁移与电量计算。'],
  ['kp-electrolysis', '电解池与金属腐蚀防护', '高二', '上学期', '化学反应与电能', '选择性必修1 第四章', 3, 5, ['kp-galvanic-cell'], ['choice-basic', 'nc-16'],
    '电解池阳极接电源正极、发生氧化（活性电极先失电子；惰性电极看阴离子放电顺序）；阴极接电源负极、发生还原（阳离子放电顺序 Ag+>Cu2+>H+>…）；电解精炼铜、电镀、氯碱工业、电冶金；金属腐蚀以电化学腐蚀为主，牺牲阳极或外加电流保护。',
    '北京卷常考电解装置分析、电极反应式、离子交换膜、电化学计算（电子守恒）与金属防腐。'],
  ['kp-electron-config', '能层、能级、电子排布式与轨道表示式', '高二', '下学期', '原子结构与性质', '选择性必修2 第一章', 3, 4, ['kp-atomic-structure-basic'], ['choice-basic', 'nc-15'],
    '按构造原理（1s→2s→2p→3s→3p→4s→3d→4p…）填充，每轨道最多 2 个自旋相反电子，简并轨道优先单独占且自旋平行；价层电子排布式与轨道表示式（方框+箭头）；Cr、Cu 的 3d 半满/全满特例。',
    '北京卷第15题固定起手式：补全基态原子轨道表示式、写价层电子排布式（如基态 Fe、Zn、Mg）。'],
  ['kp-periodic-properties', '电离能、电负性与元素周期律深化', '高二', '下学期', '原子结构与性质', '选择性必修2 第一章', 3, 4, ['kp-electron-config', 'kp-periodic-table'], ['choice-basic', 'nc-15'],
    '第一电离能总体同周期递增，但 IIA>IIIA、VA>VIA（半满/全满稳定）；电负性用于判断键的极性与元素化合价（F 最大，O、N、Cl 次之）；简单离子半径：电子层少者小，同层核电荷大者小，电子数多者大（如 Cl−>Na+）。',
    '北京卷常在第1–14题与第15题考电离能/电负性比较、半径比较及“结构—性质”解释。'],
  ['kp-vsepr-hybridization', 'VSEPR模型、杂化轨道与分子空间结构', '高二', '下学期', '分子结构与性质', '选择性必修2 第二章', 3, 5, ['kp-chemical-bond-basic', 'kp-electron-config'], ['choice-basic', 'nc-15'],
    '价层电子对数=σ键电子对数+孤电子对数（孤对=(a−xb)/2）；VSEPR 模型与分子空间结构区分（如 NH3：四面体 VSEPR、三角锥形分子）；杂化类型与价层电子对数对应：2→sp、3→sp2、4→sp3；键角比较：孤对斥力>双键/三键>单键，如 H2O<NH3<CH4。',
    '北京卷第15题必考：VSEPR 模型名称、空间结构、键角大小解释（孤电子对斥力）、杂化类型与等电子体。'],
  ['kp-molecular-polarity', '分子极性、分子间作用力与氢键', '高二', '下学期', '分子结构与性质', '选择性必修2 第二章', 2, 4, ['kp-vsepr-hybridization'], ['choice-basic', 'nc-15'],
    '含极性键的分子是否极性看空间对称（正负电荷中心是否重合）；范德华力随相对分子质量增大、分子极性增强而增大；氢键（N/O/F—H…N/O/F）使熔沸点反常升高（H2O>H2S、HF>HCl）；氢键还影响溶解度与密度；相似相溶。',
    '北京卷常考熔沸点比较及解释（氢键/范德华力/分子间作用力）、溶解性与极性判断。'],
  ['kp-coordination', '配位键与配合物', '高二', '下学期', '分子结构与性质', '选择性必修2 第二章', 3, 3, ['kp-vsepr-hybridization'], ['choice-basic', 'nc-15', 'nc-19'],
    '配位键：一方提供孤电子对（配体 N、O、F、Cl 等），另一方提供空轨道；配合物由内界（中心原子+配体）与外界组成，内界很稳定、外界可电离；[Cu(NH3)4]2+ 深蓝色、[Fe(SCN)]2+ 红色、[FeF6]3− 无色；配位反应用于离子检验、沉淀溶解与颜色变化分析。',
    '北京卷第15题与实验题常考配位原子判断、配位数、配离子在溶液中的平衡与颜色变化、配合物应用。'],
  ['kp-crystal-types', '晶体类型与常见晶体性质', '高二', '下学期', '晶体结构与性质', '选择性必修2 第三章', 3, 4, ['kp-molecular-polarity', 'kp-chemical-bond-basic'], ['choice-basic', 'nc-15'],
    '四类晶体：分子晶体（分子间作用力）、共价晶体（共价键）、离子晶体（离子键）、金属晶体（金属键）；熔沸点：共价晶体很高，离子晶体较高，分子晶体较低（有氢键例外）；可通过熔点、沸点、硬度、导电性判断晶体类型；同类型晶体比较看作用力强弱。',
    '北京卷常考晶体类型判断、熔点比较与解释、离子晶体配位数、金属晶体堆积方式。'],
  ['kp-unit-cell', '晶胞结构与晶体密度计算', '高二', '下学期', '晶体结构与性质', '选择性必修2 第三章', 4, 5, ['kp-crystal-types'], ['choice-hard', 'nc-15'],
    '均摊法：顶点 1/8、棱 1/4、面 1/2、体内 1；晶胞中粒子数比=化学式；配位数看最近且等距的同种/异种粒子数；密度 ρ=Z·M/(NA·a3)，注意 nm=10−7 cm、pm=10−10 cm；晶胞中原子坐标与投影图。',
    '北京卷第15题与选择题压轴常考晶胞化学式、密度表达式（含 M、NA、a）、配位数与空间利用率。'],
  ['kp-crystal-structure-detail', '典型晶体结构与性质', '高二', '下学期', '晶体结构与性质', '选择性必修2 第三章', 3, 3, ['kp-unit-cell'], ['choice-basic', 'nc-15'],
    'NaCl 型（配位数 6）、CsCl 型（配位数 8）、金刚石（sp3、配位数 4、键角 109°28′）、石墨（层内 sp2 共价键与大 π 键，层间范德华力，能导电）、干冰（分子晶体、面心立方）、冰（氢键、密度小于水）。',
    '北京卷常考典型晶体的结构特征、配位数、导电性与熔沸点对比，以及石墨/金刚石结构辨析。'],
  ['kp-organic-structure', '有机物的分类、命名与同分异构', '高二', '下学期', '有机化合物的结构特点与研究方法', '选择性必修3 第一章', 2, 4, ['kp-organic-basic'], ['choice-basic', 'nc-17'],
    '按官能团分类；系统命名：选最长碳链为主链、从离支链近的一端编号、取代基位次最小、同基合并；同分异构：碳链异构、位置异构、官能团异构（烯/环、醛/酮、酸/酯、醇/醚）、顺反异构、手性异构；不饱和度 Ω=(2C+2−H−X)/2。',
    '北京卷第17题必考：官能团名称、系统命名、同分异构体数目（含条件限定）、顺反/手性判断。'],
  ['kp-organic-research', '研究有机物的一般方法：分离提纯与波谱', '高二', '下学期', '有机化合物的结构特点与研究方法', '选择性必修3 第一章', 2, 3, ['kp-organic-structure'], ['choice-basic', 'nc-19'],
    '分离提纯：重结晶（溶解度差异）、蒸馏（沸点差异）、萃取分液（溶解度与密度）、柱色谱；结构测定：质谱（相对分子质量）、红外光谱（官能团/化学键）、核磁共振氢谱（等效氢种类与面积比）、X 射线衍射（空间结构/手性）；元素分析（最简式）。',
    '北京卷常考核磁共振氢谱几组峰、面积比、波谱方法与仪器分析选择（X 射线衍射、质谱、红外）。'],
  ['kp-alkane', '烷烃的结构与性质', '高二', '下学期', '烃', '选择性必修3 第二章', 1, 2, ['kp-organic-structure'], ['choice-basic', 'nc-17'],
    '碳原子 sp3 杂化、四面体、单键可旋转；同系物差 CH2；化学性质稳定，常考取代反应（光照下与卤素/Cl2，产物多种）；随碳数增多熔沸点升高；同分异构体数目随碳数增多。',
    '北京卷常考烷烃的取代反应、同分异构体数目、熔沸点规律与共面/手性判断。'],
  ['kp-alkene', '烯烃与二烯烃', '高二', '下学期', '烃', '选择性必修3 第二章', 2, 4, ['kp-alkane'], ['choice-basic', 'nc-17'],
    '碳碳双键含 1 个 σ 键和 1 个 π 键，π 键易断裂；加成（Br2、H2、HX、H2O）、加聚、氧化（KMnO4 酸性溶液、臭氧）、燃烧；顺反异构；1,3-丁二烯可发生 1,2-加成与 1,4-加成（共轭二烯）。',
    '北京卷高频：乙烯/丙烯/丁二烯的加成与加聚、溴水与酸性 KMnO4 褪色的区别、顺反异构。'],
  ['kp-alkyne', '炔烃与乙炔', '高二', '下学期', '烃', '选择性必修3 第二章', 2, 3, ['kp-alkene'], ['choice-basic', 'nc-17'],
    '碳碳三键为直线形（sp 杂化）；乙炔实验室制备：CaC2+2H2O→Ca(OH)2+C2H2↑（饱和食盐水减缓反应，CuSO4 溶液除 H2S、PH3）；加成、加聚、氧化（使酸性 KMnO4 褪色）；尾气处理与实验装置。',
    '北京卷常考乙炔制备及除杂、与溴水/酸性 KMnO4 的现象、炔烃加氢与加聚。'],
  ['kp-aromatic', '芳香烃', '高二', '下学期', '烃', '选择性必修3 第二章', 3, 4, ['kp-alkene', 'kp-chemical-bond-basic'], ['choice-basic', 'nc-17'],
    '苯为平面正六边形，6 个碳原子各提供 1 个 p 电子形成大 π 键（介于单双键之间，特殊稳定性）；易取代（溴代需 FeBr3、硝化需浓 H2SO4/浓 HNO3 加热、磺化）难加成、不能使溴水/酸性 KMnO4 褪色；甲苯侧链可被酸性 KMnO4 氧化、光照下侧链取代。',
    '北京卷常考苯的结构与性质辨析、苯的同系物、硝化/溴代条件、甲苯氧化与侧链取代。'],
  ['kp-haloalkane', '卤代烃', '高二', '下学期', '烃的衍生物', '选择性必修3 第三章', 2, 4, ['kp-alkane'], ['choice-basic', 'nc-17'],
    '水解：NaOH 水溶液、加热，生成醇；消去：NaOH 醇溶液、加热，生成烯（β-H 条件）；检验卤素：水解后先加稀 HNO3 酸化，再加 AgNO3，看沉淀颜色（AgCl 白、AgBr 浅黄、AgI 黄）；卤代烃在有机合成中起“桥梁”作用。',
    '北京卷常考卤代烃水解/消去条件、有机合成路线中的转化、卤素检验操作（先酸化）。'],
  ['kp-alcohol-phenol', '醇与酚', '高二', '下学期', '烃的衍生物', '选择性必修3 第三章', 3, 5, ['kp-haloalkane'], ['choice-basic', 'nc-17', 'nc-19'],
    '醇：与 Na 置换放出 H2（羟基氢）、消去成烯（浓硫酸 170 ℃）、催化氧化成醛/酮（邻碳有 H）、酯化（酸脱羟基醇脱氢）；酚：弱酸性（苯酚露置变粉红、与 NaOH 反应，不能使指示剂变红）、苯环上邻对位取代（浓溴水白色沉淀）、显色（FeCl3 紫色）、易氧化；醇与酚可互溶不溶/鉴别。',
    '北京卷第17题核心：醇/酚性质对比、苯酚钠与 CO2 反应、醇的催化氧化与消去、有机合成中的醇→醛→酸。'],
  ['kp-aldehyde-ketone', '醛与酮', '高二', '下学期', '烃的衍生物', '选择性必修3 第三章', 2, 4, ['kp-alcohol-phenol'], ['choice-basic', 'nc-17'],
    '醛基（—CHO）可被银氨溶液氧化（水浴加热，银镜）、被新制 Cu(OH)2 悬浊液氧化（加热至沸腾，砖红色 Cu2O）；也能被 H2 还原为醇；醛与酮的区别在于醛可发生银镜和 Cu(OH)2 反应；甲醛（HCHO）相当于含两个醛基，与足量银氨溶液反应生成 4Ag。',
    '北京卷常考银氨溶液/新制 Cu(OH)2 的配制与条件、醛的检验与定量计算、醛→酸转化。'],
  ['kp-carboxylic-acid', '羧酸、酯与油脂', '高二', '下学期', '烃的衍生物', '选择性必修3 第三章', 2, 4, ['kp-aldehyde-ketone'], ['choice-basic', 'nc-17', 'nc-19'],
    '羧酸酸性（与 Na2CO3 反应放出 CO2，卤素/羟基吸电子增强酸性）；酯化反应（酸脱羟基醇脱氢，浓硫酸催化可逆）；酯水解（酸性逆水解、碱性不可逆皂化）；油脂是高级脂肪酸甘油酯，碱性水解制肥皂；甲酸含醛基可发生银镜反应。',
    '北京卷常考酯化反应方程式、酯/酰胺水解、羧酸酸性比较、油脂皂化与油脂结构判断。'],
  ['kp-bio-macromolecule', '糖类、蛋白质与核酸', '高二', '下学期', '生物大分子', '选择性必修3 第四章', 2, 2, ['kp-aldehyde-ketone'], ['choice-basic'],
    '单糖（葡萄糖、果糖，C6H12O6 同分异构）、二糖（蔗糖非还原糖、麦芽糖还原糖）、多糖（淀粉、纤维素，水解最终生成葡萄糖）；蛋白质由氨基酸脱水缩合形成肽键，两性，盐析（可逆）与变性（不可逆）；核酸由磷酸、戊糖、碱基构成。',
    '北京卷常在第2–4题考糖类/蛋白质/核酸的成分、水解产物、变性与盐析、高分子概念辨析。'],
  ['kp-polymer', '合成高分子', '高二', '下学期', '合成高分子', '选择性必修3 第五章', 2, 3, ['kp-alkene', 'kp-carboxylic-acid'], ['choice-basic', 'nc-17'],
    '加聚：单体含 C=C/C≡C，产物只有高聚物；缩聚：单体至少含双官能团（如二元酸+二元醇、氨基酸），产物高聚物+小分子（H2O/HCl 等）；由高聚物找单体：主链有双键→二烯型，链节中酯/酰胺键→缩聚型；可降解高分子（PLA、PBAT）看酯键水解。',
    '北京卷常考单体/链节/聚合类型判断、加聚与缩聚区分、可降解塑料与环保材料。'],
  ['kp-organic-synthesis', '有机合成路线的设计与分析', '高二', '下学期', '有机合成', '选择性必修3 综合', 4, 5, ['kp-alcohol-phenol', 'kp-aldehyde-ketone', 'kp-carboxylic-acid', 'kp-haloalkane'], ['choice-hard', 'nc-17'],
    '逆合成分析：从目标分子倒推官能团来源；转化网络：烯↔卤代烃↔醇→醛→酸→酯；保护与脱保护（氨基乙酰化、羟基保护）；官能团引入顺序（先防氧化/防干扰）；信息给予反应照抄“断键—成键”模式并迁移。',
    '北京卷第17题压轴：合成路线中反应条件、试剂作用、中间体结构、方程式与路线设计，重信息迁移。'],
  ['kp-organic-spectroscopy', '有机结构推断与波谱综合', '高二', '下学期', '有机化学基础', '选择性必修3 综合', 3, 3, ['kp-organic-research'], ['choice-hard', 'nc-17'],
    '综合推断四看：看分子式算不饱和度、看红外确定官能团、看核磁确定氢的种类与数目、看反应条件定反应类型；注意对称性与等效氢，苯环二取代的邻/间/对位数目；官能团保护与衍生化。',
    '北京卷选择题与第17题常考核磁共振氢谱组数、同分异构体数目、由波谱数据推结构简式。'],

  // ================= 高三（8） =================
  ['kp-inorganic-comp', '无机元素化合物综合推断与转化', '高三', '上学期', '无机综合', '化学专题', 4, 4, ['kp-sodium', 'kp-iron', 'kp-sulfur', 'kp-nitrogen'], ['choice-hard', 'nc-18'],
    '建立“价—类二维图”：同种元素不同价态、不同类别物质的转化；记特征颜色（Fe2+浅绿、Fe3+黄、Cu2+蓝、MnO4−紫、Fe(SCN)2+红）、特征沉淀与气体；框图推断抓“单质→氧化物→酸/碱→盐”的转化链与特殊反应。',
    '北京卷第18题与选择题常以矿物加工、金属回收、尾气处理为背景考元素化合物转化和离子方程式。'],
  ['kp-industrial-process', '化学工艺流程题', '高三', '上学期', '工艺流程', '化学专题', 4, 5, ['kp-iron', 'kp-sulfur', 'kp-precipitation-equilibrium', 'kp-electrolysis'], ['nc-18'],
    '读流程：原料→预处理（粉碎、焙烧、酸浸/碱浸）→浸出液→除杂（调 pH、加氧化剂/还原剂）→主产品→母液循环；看到 Ksp 想沉淀转化与 pH 范围，看到 H2O2/KMnO4 想氧化还原，看到“可循环”找母液成分，看到“灼烧”想分解与结晶；答题模板：目的、离子方程式、操作、原因。',
    '北京卷第18题与各地非选择题必考：试剂作用（氧化/还原/调节 pH/沉淀）、循环物质、Ksp 与产率计算、工艺评价。'],
  ['kp-experiment-apparatus', '化学实验基本操作、仪器与装置', '高三', '上学期', '化学实验', '化学专题', 3, 4, ['kp-solution-concentration', 'kp-chlorine'], ['choice-basic', 'nc-19'],
    '仪器名称与用途：分液漏斗、恒压滴液漏斗、三颈烧瓶、球形冷凝管（下进上出）、容量瓶、滴定管；装置顺序：发生→净化（饱和食盐水、浓硫酸、CuSO4 等）→干燥→收集/反应→尾气处理；防倒吸（倒扣漏斗、缓冲瓶）；操作先后：查气密性→装药→加热→停止加热先撤导管。',
    '北京卷选择题与第19题常考仪器名称、装置连接正误、操作先后（分液、蒸馏、制备 O2/SO2/Cl2/NH3）、安全与环保。'],
  ['kp-experiment-design', '实验方案设计与探究', '高三', '上学期', '化学实验', '化学专题', 4, 5, ['kp-experiment-apparatus', 'kp-redox-basic', 'kp-chemical-equilibrium'], ['nc-19', 'choice-hard'],
    '探究实验流程：提出问题→猜想→设计（控制变量/对照/空白）→操作→现象→结论→反思评价；验证性实验先排除干扰（如检验 SO4 2− 先加盐酸排除 CO3 2−、SO3 2−）；定量实验看测定原理与误差；评价题从“是否可行、是否严密、是否环保、是否安全”四角度答。',
    '北京卷第19题压轴：研究平衡常数测定、氧化还原反应规律、条件对反应的影响，考“现象→结论”的逻辑严密性。'],
  ['kp-experiment-data', '实验数据处理、滴定计算与误差分析', '高三', '上学期', '化学实验', '化学专题', 3, 4, ['kp-neutralization-titration', 'kp-solution-concentration'], ['nc-19'],
    '有效数字与单位；平行实验取平均、离群数据舍弃；滴定计算用关系式法（如 2Cu2+~I2~2S2O3 2−）；误差分析盯“待测物质的量偏大/偏小（V标）”与“指示剂/终点”的影响；纯度、质量分数、含量表达式注意量纲与样品取用量。',
    '北京卷与贵州/天津第19题必考：多组数据取平均、关系式法计算纯度、误差偏大/偏小原因表述。'],
  ['kp-reaction-principle-comp', '化学反应原理综合', '高三', '下学期', '反应原理综合', '化学反应原理', 4, 5, ['kp-hess-law', 'kp-equilibrium-shift', 'kp-galvanic-cell', 'kp-electrolysis'], ['nc-16', 'nc-18'],
    '综合题按“热—速—平—电”四块拆：盖斯定律求 ΔH、速率方程与曲线求 v、三段式求转化率与 Kp（用分压）、Q/K 判移动方向、电极反应式书写；图像题先定轴（温度/压强/投料比），再看平衡点与速率控制，注意“先拐先平”。',
    '北京卷第16、18题及各地第17/16题必考：Kp 计算、转化率/平衡常数、电极反应与能量变化，是拉分主战场。'],
  ['kp-aqueous-equilibrium-comp', '水溶液中的离子平衡综合与图像', '高三', '下学期', '水溶液综合', '化学反应原理', 4, 4, ['kp-water-ph', 'kp-salt-hydrolysis', 'kp-precipitation-equilibrium'], ['choice-hard', 'nc-16'],
    '分布系数图像（δ-pH）：交点看 pKa；对数图像（lgc-pH）：斜率为 ±1 对应电荷变化；滴定曲线：起点、半等当点（pH=pKa）、等当点、突跃；比较离子浓度用三大守恒+电荷守恒；复杂体系先写全部平衡再取舍（主次反应）。',
    '北京卷第12题等选择题与贵州/新课标压轴：酸碱滴定曲线、分布分数图、lgc 图、Ksp 曲线，是选择题区分度所在。'],
  ['kp-exam-strategy', '规范答题与化学应考策略', '高三', '下学期', '应试策略', '北京卷专题', 2, 3, ['kp-experiment-data'], ['choice-basic', 'nc-19'],
    '规范书写：化学式/离子符号/电子式/结构简式/结构式区分；化学方程式配平、条件、气体沉淀符号；热化学方程式标状态与 ΔH；文字表述模板：“因为……平衡向……移动，所以……”；时间分配：选择约 25–30 分钟、非选择 60 分钟，先拿满基础分。',
    '北京卷 100 分 90 分钟：选择 42 分 + 非选择 58 分；前 10 选择 + 第15/17题基础问是必拿池，规范表达是“会做不丢分”的关键。'],
];

const kps = rows.map(([id, name, grade, term, module, textbook, difficulty, weight, prereq, kpSlots, core, examNote]) => ({
  id, name, grade, term, module, textbook, difficulty, weight, prereq, slots: kpSlots, core, examNote,
}));

// ---------- 校验：id 唯一、prereq 存在且无环、得分位合法、各地区得分位合计 100 ----------
const ids = new Set(kps.map((k) => k.id));
if (ids.size !== kps.length) throw new Error('知识点 id 重复');
const allSlots = [...slots, ...guizhouSlots, ...xkb1Slots, ...tianjinSlots, ...shanghaiSlots];
const slotIds = new Set(slots.map((s) => s.id));
for (const k of kps) {
  for (const p of k.prereq) if (!ids.has(p)) throw new Error(`先修不存在: ${k.id} -> ${p}`);
  for (const s of k.slots) if (!slotIds.has(s)) throw new Error(`得分位不存在: ${k.id} -> ${s}`);
  if (!k.slots.length) throw new Error(`无得分位: ${k.id}`);
}
for (const s of allSlots) {
  for (const c of s.coreKps) if (!ids.has(c)) throw new Error(`coreKps 不存在: ${s.id} -> ${c}`);
  if (!(s.score > 0) || !(s.count > 0)) throw new Error(`得分位配置非法: ${s.id}`);
}
for (const [name, arr] of [['beijing', slots], ['guizhou', guizhouSlots], ['xkb1', xkb1Slots], ['tianjin', tianjinSlots], ['shanghai', shanghaiSlots]]) {
  const sum = arr.reduce((s, x) => s + x.score, 0);
  if (sum !== 100) throw new Error(`${name} 得分位总分 ${sum} ≠ 100`);
  const idsSet = new Set(arr.map((s) => s.id));
  if (idsSet.size !== arr.length) throw new Error(`${name} 得分位 id 重复`);
}
const allSlotIds = allSlots.map((s) => s.id);
if (new Set(allSlotIds).size !== allSlotIds.length) throw new Error('跨地区得分位 id 重复');
// 有向环检测
const state = new Map();
const visit = (id) => {
  if (state.get(id) === 1) throw new Error(`先修存在环: ${id}`);
  if (state.get(id) === 2) return;
  state.set(id, 1);
  for (const p of kps.find((k) => k.id === id).prereq) visit(p);
  state.set(id, 2);
};
kps.forEach((k) => visit(k.id));

const kg = {
  subject: '化学',
  region: '北京卷',
  textbook: '人教版（2019）',
  updatedAt: '2026-12-28',
  note: '知识图谱以《普通高中化学课程标准（2017年版2020年修订）》与人教版 2019 教材为纲，覆盖必修第一册、第二册与选择性必修1（化学反应原理）、选择性必修2（物质结构与性质）、选择性必修3（有机化学基础）；北京卷得分位按 2025 年官方结构（14 单选×3=42 + 非选择 15–19 共 58，100 分 90 分钟）设定；贵州卷、新课标卷、天津卷、上海卷得分位按 2025 年公开试卷结构设定（各 100 分；天津非选择题官方仅公布合计 64 分，按 4 题各 16 分建模；上海第4大题分值由总分与其余四题标注推算为 43 分）。',
  regionMeta: {
    beijing: { label: '北京卷', full: '北京卷（等级性考试）', totalScore: 100, minutes: 90, structure: '14 单选×3 + 非选择 15（10）+ 16（12）+ 17（12）+ 18（13）+ 19（11），90 分钟' },
    guizhou: { label: '贵州卷', full: '贵州卷（新高考自主命题）', totalScore: 100, minutes: 75, structure: '14 单选×3 + 非选择 15（14）+ 16（14）+ 17（15）+ 18（15），75 分钟' },
    xkb1: { label: '新课标卷', full: '新课标卷（全国卷）', totalScore: 100, minutes: 75, structure: '7 单选×6 + 非选择 8（14）+ 9（14）+ 10（15）+ 11（15），75 分钟' },
    tianjin: { label: '天津卷', full: '天津卷（自主命题）', totalScore: 100, minutes: 60, structure: '12 单选×3 + 非选择 13–16（各 16），60 分钟' },
    shanghai: { label: '上海卷', full: '上海卷（等级性考试）', totalScore: 100, minutes: 60, structure: '5 道综合大题（18+14+12+43+13），60 分钟' },
  },
  slots,
  guizhouSlots,
  xkb1Slots,
  tianjinSlots,
  shanghaiSlots,
  kps,
};

fs.writeFileSync(OUT, JSON.stringify(kg, null, 2));
console.log(`已写入 ${OUT}: ${kps.length} 知识点, 北京 ${slots.length} 得分位, 五地区各 100 分`);
console.log('年级分布:', [...new Set(kps.map((k) => k.grade))].map((g) => `${g} ${kps.filter((k) => k.grade === g).length}`).join(' / '));
