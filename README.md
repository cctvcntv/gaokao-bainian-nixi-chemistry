# 百日逆袭 · 高考化学（五地区）

一个**本地多用户、纯本地、离线可用**的高考化学学习系统。支持 **北京卷 / 贵州卷 / 新课标卷 / 天津卷 / 上海卷** 五地区化学卷，内置 **初高衔接「化学入门桥」（4 大模块 12 个专题 + 36 道衔接自测）**、60 个知识点、183 道真题、360 道章节练习、60 份系统讲义、60 份零基础通俗教程、60 张 SVG 示意图、527 张闪卡与 240 条地区考法。

- 服务地址：`http://127.0.0.1:8791`（与数学 8787 / 物理 8788 / 英语 8789 分离）
- 默认账号：`student / 123456`（首次启动自动创建，北京卷；可在设置中修改密码）
- 当前版本：**v1.0.0**
- GitHub 仓库：<https://github.com/cctvcntv/gaokao-bainian-nixi-chemistry>（GitHub 不支持中文仓库名，采用 ASCII 名；项目名称仍为「高考百日逆袭（化学）」）
- 在线更新源（默认）：<https://github.com/cctvcntv/gaokao-bainian-nixi-chemistry/releases/latest/download/latest.json>
- Release 发布页：<https://github.com/cctvcntv/gaokao-bainian-nixi-chemistry/releases/latest>
- 项目目录：`D:\高考百日逆袭\百日逆袭（化学）`
- 安装包：`D:\高考百日逆袭\安装包\高考百日逆袭（化学）安装包.exe`（仓库 `release/` 与 GitHub Release 同步发布）
- 技术文档：[docs/项目技术文档.md](docs/项目技术文档.md) · 策划方案：[docs/化学百日逆袭策划方案.md](docs/化学百日逆袭策划方案.md) · 开发文档：[docs/项目开发文档.md](docs/项目开发文档.md)
- 授权工具：`D:\高考百日逆袭\apikey授权管理\ApiKeyLicenseTool.exe`（与数学/物理共用算法与工具）
- 开源协议：[LICENSE](LICENSE)（PolyForm Noncommercial License 1.0.0，**版权归作者吴兵所有，不得用于商业用途**）

---

## 开源协议与版权

**Copyright (c) 2026 吴兵 (Wu Bing). All rights reserved.**

本项目采用 **PolyForm Noncommercial License 1.0.0** 非商业许可协议，完整条款见 [LICENSE](LICENSE)。

- **允许**：个人学习、研究、教学及公益/教育/科研等非商业用途；可复制、修改与分发，但须保留版权声明、`Required Notice` 与本协议。
- **禁止**：未经作者书面许可，**不得将本项目（含源码、安装包、更新包、题库内容、文档）用于任何商业用途**。
- **商业授权**：请联系作者吴兵（13520011319、17611186113）取得书面许可。
- 本项目按“现状”提供，不附带任何明示或默示的担保。

---

## 一、内容规模

| 资产 | 数量 | 说明 |
|---|---|---|
| 卷种 | **5** | 北京卷（2020–2026，133 题）、贵州卷（2025，18 题）、新课标卷（2025，11 题）、天津卷（2025，16 题）、上海卷（2025，5 道综合大题 = 多小问）；**共 183 道真题，全部 100 分制** |
| 初高衔接专题 | **12** | 4 大模块：化学用语与计量、离子反应与反应原理、物质结构与周期律、有机化学与实验；含初中/高中对比、最大断层、核心讲解、慢动作步骤、手把手例题、易错点与高考关联 |
| 衔接自测 | **36** | 每个专题 3 道单选，服务端判分并返回解析；答对 2 题及以上即过关，进度可随学习数据备份/恢复 |
| 知识点 | **60** | 人教版（2019）必修第一/二册 + 选择性必修 1/2/3；高一 18 / 高二 34 / 高三 8；先修无环 |
| 得分位 | **7 + 6 + 6 + 6 + 5** | 每地区各 100 分：北京 7 位；贵州/新课标/天津各 6 位；上海 5 道综合大题 |
| 章节练习 | **360** | 60 知识点 × 6 题（4 单选 + 1 填空 + 1 解答；AI 命制并明确标注） |
| 系统讲义 | **60** | 概念/规律、方法模型、典型例题（提示 + 规范解答）、易错点、随堂检测 |
| 零基础通俗教程 | **60** | 生活类比、核心画面、慢动作步骤、手把手例题、口诀、误区、保底策略 |
| 示意图 | **60** | 脚本按坐标绘制的 SVG（实验装置、工业流程、能量图、滴定曲线、晶胞、有机转化网络等） |
| 闪卡 | **527** | 方法 60 / 概念 287 / 易错 60 / 口诀 60 / 辨析 60 |
| 地区化考法 | **240** | 贵州 / 新课标 / 天津 / 上海 × 60 知识点各自的考法与得分策略 |
| 学习数据备份 | JSON 导出/导入 | 覆盖答题、掌握度、错题、考试、计划、宠物、闪卡、小测、衔接进度等；导入前自动快照 |
| 系统更新 | 在线 + 离线 + 回滚 | SHA256 校验、自动备份、自动重启、一键回滚；支持局域网更新源与上传 zip |

### 五地区卷种结构

| 地区 | 满分/时长 | 结构 |
|---|---|---|
| 北京卷 | 100 分 / 90 分钟 | 14 单选×3 + 非选择 15（10）+ 16（12）+ 17（12）+ 18（13）+ 19（11） |
| 贵州卷 | 100 分 / 75 分钟 | 14 单选×3 + 非选择 15（14）+ 16（14）+ 17（15）+ 18（15） |
| 新课标卷 | 100 分 / 75 分钟 | 7 单选×6 + 非选择 8（14）+ 9（14）+ 10（15）+ 11（15） |
| 天津卷 | 100 分 / 60 分钟 | 12 单选×3 + 非选择 13–16（各 16） |
| 上海卷 | 100 分 / 60 分钟 | 5 道综合大题（PC 合成 18 + 钨化学 14 + 福辛普利中间体 12 + 锗的提取 43 + 铁及其化合物 13） |

> 北京 2024、2026 年与天津卷的逐题分值官方未逐题公布，按结构建模并在语料 `notes` 中说明；模考总分严格 100 分。非北京地区隐藏北京专属的 `kp-exam-strategy`，知识点详情改用该地区的 `region-exam-seed.json` 考法。

---

## 二、快速启动

```powershell
# 环境：Node.js ≥ 22（内置 node:sqlite）；安装包版无需另装 Node
cd "D:\高考百日逆袭\百日逆袭（化学）"
npm install
npm run build          # 前端构建到 dist/
npm start              # http://127.0.0.1:8791
```

Windows 安装包（推荐给最终用户）：

```powershell
# 直接双击 D:\高考百日逆袭\安装包\高考百日逆袭（化学）安装包.exe
# 静默安装到指定目录：
& "D:\高考百日逆袭\安装包\高考百日逆袭（化学）安装包.exe" /S /DIR="C:\Tools\BainianChemistry" --no-shortcut
```

启用 AI（AI 助教/讲解/阅卷/变式/讲义/视频转教材）：运行 `D:\高考百日逆袭\apikey授权管理\ApiKeyLicenseTool.exe` 生成注册码 → 设置 → 系统注册码 → 粘贴并激活；未授权时基础学习功能全部可用，AI 接口返回 403 并弹窗提示。

常用命令：

| 命令 | 作用 |
|---|---|
| `npm run dev` / `npm run build` / `npm start` | 开发 / 构建 / 启动（默认 8791） |
| `npm run validate:corpus` | 校验 KG / 五地区真题 / 练习 / 讲义 / 教程 / 图 / 闪卡 / 地区考法 / 初高衔接 |
| `npm run smoke` | 端到端 API 冒烟（北京卷基线） |
| `npm run test:factory` | 出厂测试：五地区 + 初高衔接 + 备份导入恢复 + 在线更新/回滚 |
| `npm run gen:lessons` / `gen:tutorials` / `gen:practice` | 批量生成讲义 / 通俗教程 / 章节练习（需 `DEEPSEEK_API_KEY`） |
| `node scripts/extract-corpus.mjs` / `extract-other-regions.mjs` | 抽取北京 / 四地区真题（需 `DEEPSEEK_API_KEY`） |
| `npm run gen:regexam` / `gen:bridge` | 生成地区考法 / 初高衔接内容 |
| `npm run gen:diagrams` / `gen:flashcards` | 生成示意图 / 闪卡 |
| `npm run make:update` / `serve:updates` | 生成更新包 / 启动局域网更新源（默认 8792） |
| `npm run capture:screenshots` | 无头 Chrome 自动截取关键页面 |
| `node scripts/build-installer.mjs` | 制作 exe 安装包到 `..\安装包` |
| `node scripts/test-installer.mjs` | 安装包出厂验收（静默安装 → 启动服务 → 功能 → 启动器 → 卸载） |

环境变量（生成脚本必须显式设置，源码不含默认 Key）：`DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL`。

---

## 三、功能地图

- **今日学习 / 学习计划 / 百日作战 / 学习地图 / 初高衔接（12 专题 + 36 自测）/ 知识精讲（通俗教程 + 示意图 + 讲义 + 随堂检测）/ 答题（AI 白板 + 语音 + 阅卷）/ 智能题库 / 真题实战 / 错题本 / 增分模块 / 10 分钟小测 / 闪卡 / 学情周报 / 学情报告（8 维化学雷达）/ 导出 / AI 助教 / 视频转教材 / 设置 / 陪学宠物（小化）**。
- 多地区适配：登录/注册可选五地区；`bootstrap`、`/api/kg`、`/api/boost`、`/api/questions`、组卷、得分位、预估分、知识点考法均按账号地区隔离。
- 三级池：100 分制统一使用 60 / 82 / 92 参考线；分值区间由各地 slots 动态生成（北京 52/37/11、贵州/新课标 45/40/15、天津 42/40/18、上海 44/43/13）。

### 初高衔接 · 化学入门桥

入口：左侧导航 **初高衔接**，或 **学习地图 → 初高衔接 · 化学入门桥** 横幅。

- **12 个衔接专题**：①化学式、化合价与化学用语 ②物质的量：把微粒「打包」来数 ③离子反应：拆与不拆的分界线 ④氧化还原：电子的「转账」 ⑤化学平衡与守恒思想 ⑥反应热与电化学初步 ⑦元素周期律：位—构—性一条线 ⑧化学键与分子空间结构 ⑨晶体与晶胞：从「看外观」到「算微粒」 ⑩有机物的骨架与官能团 ⑪有机反应类型：取代、加成、消去、氧化 ⑫化学实验：操作、装置与定量。
- 每个专题包含：初中已学 vs 高中升级、最大断层、一句话讲明白与生活类比、核心讲解、慢动作拆解、手把手例题（提示/规范解答）、易错点、高考关联与对应知识点入口。
- **衔接自测**：每个专题 3 道单选，由服务端判分（题目详情不下发答案）；答对 2 题及以上自动标记「已过关」，显示最佳成绩与解析；也可手动标记学完。
- **进度持久化与备份**：进度保存在 `bridge_progress` 表，随「学习数据导出」一起备份、导入恢复；重置学习数据时同步清空。
- **接口**：`GET /api/bridge`、`GET /api/bridge/:id`、`POST /api/bridge/:id/submit`、`POST /api/bridge/:id/progress`。

### 学习数据导出 / 导入恢复

入口：**设置 → 学习数据备份与恢复**。导出文件 `bainian-chemistry-用户名-地区-日期.json`（格式标识 `bainian-nixi-chemistry-backup`，版本 1），不含密码、登录令牌、系统注册码与视频文件；导入需同地区账号并二次确认，导入前自动生成 `data\backups\pre-import-*.db` 快照。接口：`GET /api/backup/export`、`POST /api/backup/inspect`、`POST /api/backup/import`。

### 系统在线更新

入口：**设置 → 系统在线更新**。支持在线更新源（默认 `https://github.com/cctvcntv/gaokao-bainian-nixi-chemistry/releases/latest/download/latest.json`）、局域网更新源（`npm run serve:updates`，默认 8792）与离线 zip；更新前自动备份、校验 SHA256、更新后自动重启，失败自动回滚；`data/app.db`、`data/uploads` 与系统授权不受影响。接口：`GET /api/update/status`、`PUT /api/update/config`、`GET /api/update/check`、`POST /api/update/apply|upload|apply-offline|rollback`。

### exe 安装包

- 位置：`D:\高考百日逆袭\安装包\高考百日逆袭（化学）安装包.exe`（附 `安装说明.md`、`SHA256SUMS.txt`）。
- 默认安装到 `%LOCALAPPDATA%\BainianNixi-Chemistry`，创建桌面与开始菜单快捷方式；`百日逆袭.exe` 自动拉起 8791 并打开浏览器；`卸载.exe` 可选择保留或删除学习数据。
- **覆盖安装/升级安装不会覆盖已有 `data\app.db` 与 `data\uploads`**；首次安装才由 `app.db.seed` 复制。

---

## 四、目录结构

```
百日逆袭（化学）/
├─ server/          db.js engine.js ai.js index.js license.js licenseService.js backup.js update.js bridge.js
├─ src/             23 个页面 + 组件（含 BridgePage 初高衔接；设置页含备份/更新卡片）
├─ installer/       launcher.cs / installer.cs / uninstaller.cs（C# WinForms，csc 编译）
├─ data/
│  ├─ knowledge-graph.json（60 知识点 + 五地区 slots + regionMeta）
│  ├─ region-exam-seed.json（四地区 × 60 知识点考法）
│  ├─ bridge-seed.json（初高衔接 12 专题 + 36 道自测）
│  ├─ corpus/beijing-2020…2026.json、guizhou-2025.json、xkb1-2025.json、tianjin-2025.json、shanghai-2025.json + raw/
│  ├─ practice-seed.json lessons-seed.json tutorials-seed.json flashcards-seed.json
│  ├─ diagrams/*.svg + manifest.json
│  └─ app.db uploads/ backups/ updates/
├─ scripts/         build-kg extract-corpus extract-other-regions gen-* validate-corpus smoke factory-test
│                   make-update-package.mjs serve-updates.mjs build-installer.mjs test-installer.mjs capture-screenshots.mjs
├─ docs/            化学百日逆袭策划方案.md 项目开发文档.md 项目技术文档.md screenshots/ logs/
└─ dist/
```

---

## 五、验证记录（v1.0.0，2026-12-28）

- `npm run build`：通过（23 个页面）。
- `npm run validate:corpus`：全部通过——五地区 slots 各 100 分；真题 11 套 183 题（北京 133 + 贵州 18 + 新课标 11 + 天津 16 + 上海 5）；360 练习；60 讲义；60 教程；60 SVG；527 闪卡；240 条地区考法；初高衔接 12 专题（4 模块）+ 36 道自测。
- `npm run smoke`：**64 通过 / 0 失败**（北京卷端到端）。
- `npm run test:factory`：**132 通过 / 0 失败**——五地区注册/登录/知识图谱/得分位/题库隔离/2025 卷组卷与交卷满分；初高衔接 12 专题/36 题、不下发答案、服务端判分与过关、进度持久化；备份导出（不含密码令牌，含衔接进度）/重置/预检/未确认拒绝/恢复/跨地区拒绝/非法格式拒绝；在线更新 1.0.0→1.0.1 自动重启 + 回滚 1.0.1→1.0.0。
- 安装包验收 `node scripts/test-installer.mjs`：**29 通过 / 0 失败**（安装包约 37.4MB）——静默安装、文件完整性（内置 node.exe/express/multer/语料（含 bridge-seed.json）/基线库）、安装版服务 183 真题 + 360 练习、默认账号、2025 北京卷 19 题/100 分/90 分钟、备份接口、更新中心 v1.0.0、初高衔接 12 专题/36 题与详情、启动器自动拉起 8791、静默卸载删除目录。安装说明与校验值：`D:\高考百日逆袭\安装包\安装说明-化学.md`、`SHA256SUMS-化学.txt`。
- 日志：`docs/logs/`；页面截图：`docs/screenshots/`（19 张，含桌面与移动端）。

---

## 六、已知边界

- 非北京四地区首期收录 2025 年一套真题（北京 2020–2026 共 7 套）；后续可按 `extract-other-regions.mjs` 增量补充，得分位模型不变。
- 北京 2024、2026 年与天津卷的逐题分值官方未逐题公布，按结构建模并在语料 `notes` 中注明；模考总分严格 100 分。
- 上海卷按「5 道综合大题」建模（与网络回忆版题卡一致），单题包含多小问；第4大题分值由总分推算为 43 分。
- 在线更新默认指向 GitHub Releases（需能访问 GitHub；不可达时可在设置中改局域网源或上传离线包）；更新清单与更新包通过 SHA256 校验，但未做代码签名，请仅使用可信更新源。
- 安装包未做商业代码签名，首次运行可能出现 SmartScreen 提示，选择“仍要运行”即可。
- 离线注册码采用客户端本地校验，共享密钥随安装包内置（安装目录 `data\license-secret.txt`，仓库不提交）；授权机制定位为防误用与商业约定，不防御逆向客户端。源码仓库与安装包均不包含大模型 API Key（AI 能力仅通过有效的系统注册码授权启用）。
- AI 生成内容（练习/讲义/教程/变式/阅卷）均标注来源，不能替代教师审核；AI 功能需激活系统注册码。
- 多用户为单机多账号模型；对外网开放前需 HTTPS、限流与独立部署。
