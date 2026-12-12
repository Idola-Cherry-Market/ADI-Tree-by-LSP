# TEXT-SITES.md · 一处内容会出现的全部落点（改内容必查）

> 铁律（YG 2026-12-12）：**每次改动任何玩法内容（数值 / 公式 / 描述 / 名称 / 文案），必须按本清单逐处检查并同步，不允许只改一处就交付。**
> 一份内容通常在 5–7 个地方重复出现，漏一处就会造成「公式改了说明没改」或「verify 没报错但文案是旧的」。

## 一、落点清单（按层/数据类型的真实文件名）

| # | 落点 | 文件 | 什么时候要改 |
|---|---|---|---|
| 1 | **实际公式 / 逻辑** | `js/layers/core-<层>.js`（core-a/inf/ctn/eternity/rep/er/dlt/pu/ng/challenges/core.js） | 改数值、公式、机制时必改（唯一真相源） |
| 2 | **数据表的常量** | 同 core 文件里的 `const ADI_*_INFO / *_DIMS / *_DEFS`（如 ADI_AD_DIMS、ADI_ID_DIMS、ADI_TD_INFO） | 改维度/购买项的 Start/Base/Scale/MultpP、效果常量时 |
| 3 | **层按钮定义（title / display / tooltip）** | `js/layers/row1.js`(a/ch) `row2.js`(inf/rep) `row3.js`(ctn) `row4.js`(e) `side.js` | 改按钮标题、按钮上显示的数值、tooltip 文案时 |
| 4 | **节点描述（玩家在看板/研究表上看到的字）** | `js/layers/core-er.js` 的 `ADI_ER_TABLES`（ert1/ert2）+ `ADI_ER_NODES` 的 `desc` | **改 ER 研究效果/价格必改**（ert 表价格、nodes desc 是两处不同数据） |
| 5 | **说明页（玩家按说明看到的全部文案）** | `js/layers/ui-text.js` 的 `ADI_ui_text_<层>()`（stat/auto/ng/pu/ctn/cc/e/er/ec/dlt/a/ch/inf/rep/ic 共 14 个） | 任何玩家可见数值/公式/措辞改动，找到对应层的函数同步 |
| 6 | **sim 单元断言（逻辑期望值）** | `test/layers/<层>.js`（a/cc/ch/ctn/dlt/e/ec/er/ic/inf/ng/pu/qol/rep） | 改了逻辑或数值，断言期望要跟着改；**失效的旧断言要删掉，不要留着制造假失败** |
| 7 | **harness 静态文案断言（说明页文本）** | `test/harness.js` 第 315、326、327 行附近的字符串数组 | **改了 ui-text.js 里被断言的句子必须同步，否则静态防坑自检失败** |
| 8 | **规则文档** | `docs-ai/GAME-MECHANICS.md`（按 § 章节：1 口径 / 2 反物质 / 3 NG / 3.1 Ctn / 3.2 E / 4 无限 / 5 ID / 7 挑战 / 7.1 EC / 7.2 Dlt） | 所有玩法数值/公式/描述改动同步文档对应段落 |
| 9 | **术语表** | `docs-ai/GLOSSARY.md` | 改了标准名/简称/英文/术语含义时 |
| 10 | **版本号头（只在升版本时）** | `js/mod.js` 的 `VERSION.num`、`docs-ai/AGENTS.md` 与 `GAME-MECHANICS.md` 文档头 | 每次升版本 |
| 11 | **单文件版（自动生成，不手改）** | `index-mobile.html` | 跑 `python tools/build_mobile.py` 自动内联，`index.html` 是入口壳不含公式 |
| 12 | **更新日志（历史记录，不改旧条目）** | `js/changelog.js` | 只在新增一条本次版本说明时追加；**不要修改历史条目** |

## 二、三类内容的典型改法

### A. 改一个数值 / 公式（如「ER1.1 分母 10→8」「DB Scale 0.2→1.5」）
必查：①公式 `core-*.js` → ②数据表常量（若在表里）→ ③节点描述 `core-er.js`（若是 ER）→ ④说明页 `ui-text.js` 对应层函数 → ⑤sim 断言 `test/layers/<层>.js` → ⑥harness 文本断言（若该句被断言）→ ⑦文档 `GAME-MECHANICS.md` → ⑧跑 `build_mobile.py`。

### B. 改玩家可见文案（按钮字 / 说明页句子 / 节点描述）
必查：①源头（按钮在 row*.js 的 title/display/tooltip；说明页在 ui-text.js；ER 节点在 core-er.js 的 desc）→ ②harness.js 的字符串数组（若该句被断言）→ ③文档 GAME-MECHANICS.md → ④术语表（若涉及名字）。

### C. 新增 / 删除一个机制对象（新维度、新 Buyable、新挑战、新里程碑）
必查：①core 文件加定义+逻辑 → ②数据表 → ③row*.js 挂载 → ④core-er.js 节点（若是 ER）→ ⑤ui-text.js 说明页 → ⑥test/layers 对应断言 → ⑦harness.js（结构/文案断言）→ ⑧文档 → ⑨术语表。

## 三、验证必须覆盖文本同步

- `node test/sim.js` —— 逻辑断言；但**它不检查说明页文案**。
- `node -e "require('./test/harness.js')"` —— **静态防坑自检，会检查说明页关键文案、结构、写法**；以前只跑浏览器 verify 会漏掉这一类，务必一起跑。
- `node tools/verify.mjs` —— 浏览器实测（JS 异常/版本号/启动），也不检查说明页文案。
- 三关 = sim + harness自检 + verify，**缺一不可**。

## 四、易漏点的历史教训

- **harness.js 的文案断言**：改了 `ui-text.js` 的说明页，若不同步 harness 里的字符串数组，静态自检失败但浏览器 verify 照样通过 → 曾造成 v2.0.7–v2.0.11 连续多版说明书仍是旧公式（本次 2026-12-12 才发现并修）。
- **core-er.js 有两套描述**：`ADI_ER_TABLES`（价格 base）和 `ADI_ER_NODES`（效果 desc）是两处不同数据，早期改一处漏一处。
- **数据表里的副本**：sim 断言里往往复制了一份常量表（如 ID_TABLE、TD 表），改源码表时 **sim 里的副本也要改**（否则断言用旧值失败）。
- **index-mobile.html 不手改**：它由 `tools/build_mobile.py` 自动内联，手改会被下次重灌覆盖。
