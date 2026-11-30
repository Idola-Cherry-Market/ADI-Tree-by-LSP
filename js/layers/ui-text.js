/* ui-text.js —— 各层「说明」页的公式文字（TMT 层定义里 tabFormat 引用）
 *
 * 位置：js/layers/ui-text.js，modFiles 第 2 项（core.js 之后、side/row*.js 之前）。
 *
 * 写法约定（YG 指定）：
 *   - 一条一行：`机制名 = 公式`
 *   - 来源一律用简称（见 docs-ai/GLOSSARY.md）；条件取值写成 `(来源 → 值)`
 *   - 四类数量一律标口径：`pcs`（购买次数）/ `effPcs`（有效购买数，进效果）/ `pricePcs`（价格购买数，进价格）/ `amt`（数量，进生产）
 *   - 幂用 `^`、乘 `×`、除 `÷`；失效写成 `× (CnC → 0)`
 *   - 运算顺序「先加减 → 后乘除 → 最后乘方」，必要时用中间变量拆层
 *   - 只描述当前代码，不改任何数值
 *
 * 约定函数名：ADL_ui_text_<层id>()，返回 HTML 字符串，层定义的 tabFormat 引用这个函数。
 * 排版：外层包 <div class="side-note">（mod.css 给宽度上限 + 允许换行），否则文字会被面板右边缘裁掉。
 *
 * 当前状态：四个侧边栏层只有「内容待定」说明——机制定下来后，这里必须与 core.js 的实现同步。
 *
 * 排版统一（YG 指定）：9 个说明页都用 <pre> 左对齐 + 等宽字体；字体 15px；
 * 长行用 pre-wrap + break-word 自动折行（不再横向滚动、不裁切）。
 */
const ADL_NOTE_PRE_STYLE = "white-space:pre-wrap;overflow-wrap:break-word;text-align:left;font-family:Consolas,Monaco,monospace;font-size:15px;line-height:1.45;margin:0;padding:0;";

function ADL_ui_text_stat() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"统计（Stat）· 清单",
			"只读项：",
			"　反物质 = player.points（当前）",
			"　每秒产量 = ADL_pointGen() = A1Damt × A1Dmult × Tkspd",
			"　历史最高反物质 = maxPoints（只涨不跌，永不重置；PU0.2 读它）",
			"　无限次数 = inf.times（每次无限 +1；IU3.3 每秒再加；永不重置，含 NG）",
			"　游玩时间 = timePlayed（永不重置；IU1.1 读它）",
			"",
			"测试倍速（调试工具，不是玩法内容）：",
			"　player.devSpeed = ×1 … ×1000 共 8 档；[ 减速 / ] 加速 / 0 复位",
			"　倍速写进存档、同时加速游玩时间；右上角显示 Dev Speed: Nx",
			"　不支持 0×（暂停）——引擎把 0 当假值忽略",
		].join("\n") +
		'</pre></div>'
}

function ADL_ui_text_auto() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"自动化（Auto）· 清单",
			"解锁来源：C1–C13 → 开关 1–13；IC1–IC8 → 开关 101–108；IC2 → 开关 14（自动 DS）",
			"开关状态存 auto 层（NG 不重置）；倍率奖励随挑战层 NG 清，需重新完成",
			"",
			"执行频率：",
			"　维度 / Tkspd：每帧买满到买不起为止",
			"　重置类 / DS / ID：每 0.05 秒一轮；单轮每种上限 1000 次",
			"　DB / TB / G 顺序：G > TB > DB",
			"",
			"开关清单：",
			"　1–8　自动买满 A1D–A8D",
			"　9　　自动买满 Tkspd",
			"　10　 自动 DB　　11 自动 G　　12 自动 TB",
			"　13　 被动 IP：每秒 + 可获得IP × 0.0001 ÷ (lg(1e10+可获得IP))^2",
			"　14　 自动 DS（IC2 解锁）",
			"　101–108　自动 I1D–I8D（花 IP 买满）",
		].join("\n") +
		'</pre></div>'
}

function ADL_ui_text_ng() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"新游戏（NG）· 清单",
			"NG 点 = player.ng.points；每次 NG 重置 +1（定值）；只增不减",
			"重置门槛：已购 PU 数量 ≥ 需求数（初值 2；每 NG 后再解锁新 PU 则需求 +2）",
			"重置范围：除 stat / pu / ng / auto 外的所有层回初始状态",
			"　例外：无限次数（inf.times）永不重置，含 NG；devSpeed 是调试工具不在范围",
			"",
			"里程碑 1（NG 点 ≥ 1）：",
			"　* 显示 inf / rep / ic 三层；TB 可买",
			"　* Nerf1.1 / 1.2 / 1.3 生效",
			"　* PU1.1 / PU1.2 显示",
			"",
			"Nerf（1 NG 点后生效）：",
			"　Nerf1.1：AD Basecost × (5 × 2^序号)^(0.5 + 0.5 × NG点)",
			"　　　　　 Ts Basecost × 3^(0.5 + 0.5 × NG点)",
			"　　序号 = 维度序号（A1D = 1 … A8D = 8）",
			"　Nerf1.2：IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))",
			"　Nerf1.3：星系 costpcs ×1.11",
		].join("\n") +
		'</pre></div>'
}

function ADL_ui_text_pu() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"永久升级（PU）· 清单",
			"一次买断，效果永久；任何重置都不清（PU 层 NG 保留）",
			"",
			"PU0.1 维度自强　价格 1e69 反物质",
			"　维度倍率 *= (1 + 0.25 × 自己effpcs)^2",
			"　　　　　　　 * (1 + 0.1 × 同种维度effpcs总和)",
			"　对 A1D–A8D 与 ID1–ID8 各自生效，两组各自求和",
			"PU0.2 历史之力　价格 1.79e308 反物质",
			"　反物质维度倍率 *= (log10(maxPoints))^0.75",
			"PU1.1 第零维度　价格 1e85 IP（1 NG 点后显示）",
			"　解锁 A0D：amt = prod0（≥1）",
			"　自产 += amt^0.5 × A0D倍率 × diff（不吃 Ts）",
			"　A0D倍率 = (DBMult × C2B × C3B × C7B × Power",
			"　　　　　　 * PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.5",
			"　　^ IC4B（^1.05）；不吃 C3C / IC4C / 专属倍率 / DSMult",
			"　TsMult *= A0D数量",
			"　PU0.1全体项 = 1 + 0.1 × 8维effpcs总和（需买 PU0.1）",
			"PU1.2　价格与效果待定（1 NG 点后显示）",
			"",
			"统计项：timePlayed / maxPoints 永远不重置",
		].join("\n") +
		'</pre></div>'
}

// ---------------- 树层 ----------------

function ADL_ui_text_a() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
		"反物质（AM）· 公式清单：",
		"pcs = 购买数（buyable 等级）；",
		"costpcs = 价格购买数（仅进价格）；effpcs = 有效购买数（仅进效果）；amt = 数量（仅进生产）",
		"反物质维度：A1D 生产反物质；A[n]D → A[n−1]D（n = 2…8）；A0D（PU1.1 解锁）自产自己",
		"",
		"AD effpcs =（0 + ADpcs + IU2.1）",
		"　* C1C",
		"　* C7C",
		"AD costpcs =（0 + ADpcs）",
		"　* C5C",
		"AD amt =（0 + AD effpcs + 上一维度生产amt）",
		"　^ C1C",
		"　^ C7C",
		"",
		"AD MultpP Base：2.125 / 2.25 / 2.375 / 2.5 / 2.625 / 2.75 / 2.875 / 3",
		"ADMultpP =（（Base + C4B）",
		"　* IPB1.2）",
		"　^ C4C",
		"AD Mult = （1",
		"　* MultpP ^ effpcs",
		"　* DBMult",
		"　* DSMult（仅 A8D）",
		"　* PU0.1　* PU0.2",
		"　* Power　* IU1.1　* IU2.3",
		"　* C2C * C2B",
		"　* C3C * C3B",
		"　* C6C * C7B * C13C",
		"　* IC7C）",
		"　^ IC4C　^ IC4B（^1.05）",
		"",
		"各 AD Startcost / Basecost / Basescale：",
		"A1D 10 / 1e2 / 3　　A2D 100 / 1e3 / 4",
		"A3D 1e4 / 1e4 / 6　　A4D 1e7 / 1e6 / 9",
		"A5D 1e11 / 1e9 / 13　A6D 1e15 / 1e12 / 18",
		"A7D 1e20 / 1e15 / 24　A8D 1e25 / 1e20 / 31",
		"AD Costformula = Startcost",
		"　* (Basecost * Nerf1.1) ^ costpcs",
		"　* Basescale ^ ((costpcs / 7)^2)",
		"AD Cost = 1",
		"　* Costformula",
		"　* C1B",
		"　* IU1.2",
		"　* C10C",
		"",
		"DSMult = 1",
		"　* (log10(A1Damt) ÷ 7)^2",
		"　* IC2C * IC2B",
		"　* C8B",
		"　* C8C",
		"",
		"DBBase = 3　* IPB1.1",
		"DB effpcs =（0 + pcs + IU3.2）",
		"　* IC2C * IC8C * IC5B",
		"DB costpcs =（0 + pcs ）* IC5C",
		"DBMult = Base ^ effpcs",
		"",
		"TB effpcs =（0 + pcs + IU3.2）",
		"　* IC2C * IC5B",
		"TB costpcs =（0 + pcs）* IC5C",
		"TBeffect1 =（4 + IU1.3）* effpcs * C12C",
		"TBeffect2 =（10 + C12C）* effpcs ^0.75",
		"",
		"G effpcs =（0 + pcs + IU3.2）",
		"　* IC2C * IC5B",
		"G costpcs =（0 + pcs）* IC5C * Nerf1.3",
		"Geffect1 =（0.015 + C11B）* (1 + effpcs)^1.5　* C11C",
		"Geffect2 =（1.01 + IC3B）^ effpcs　* C11C",
		"",
		"DB/TB/G Costformula =（Startcost + Basecost * costpcs + (Basescale * costpcs)^2）",
		"　* C6B * C6C",
		"Startcost / Basecost / Basescale：DB 2 / 1.25 / 0.2　TB 3 / 2 / 0.4　G 4.1 / 4.5 / 0.8",
		"",
		"Tkspd_upg_effect =（1.13 + C9B + Geffect1）* Geffect2",
		"　* IC3C",
		"Ts effpcs =（（0 + Tspcs + TBeffect1 + TBeffect2 + IU3.1）",
		"　* C9C）",
		"　^ IC3C",
		"TsMult = Tkspd_upg_effect ^ Ts effpcs",
		"　* IU2.2 * A0Damt",
		"TsCost = 1 * (20 * Nerf1.1)^costpcs * 3^((costpcs / 7)^2)",
		"",
		"A0D：以^0.5的数量生产自己，Tickspeed * A0D",
		"A0D倍率 = (DBMult * C2B * C3B * C7B * Inf Power * PU0.1全体项 * PU0.2 * IU1.1 * IU2.3)^0.5",
		"　^ IC4B",
		"",
		"没有 A1D 且反物质不够买 1 个 A1D 时，自动补到 1 个 A1D 的价格；",
		].join("\n") +
		'</pre></div>'
}
function ADL_ui_text_ch() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"普通挑战 C1–C13 · 清单",
			"目标统一 1.79e308 反物质；进入 / 退出都 fullReset（AM 层全清），不给 IP / 无限次数",
			"CnC = 进行中限制；CnB = 完成奖励（永久解锁对应自动化 + 倍率）",
			"IC1 内的 C 限制同时生效但奖励不叠加",
			"",
			"C1C：A1D amt ^0.5、effpcs ×0.5",
			"　C1B：自动 A1D；AD Startcost ÷ 4^完成数",
			"C2C：AD Mult ÷ 3^序号",
			"　C2B：自动 A2D；AD Mult × (1+DB×0.1+TB×0.25+G×0.5)^2",
			"C3C：买入后 c3Penalty = min(1, 0.001+0.001×距上次买入秒数)",
			"　C3B：自动 A3D；AD Mult × (1+0.1×本次无限秒数)",
			"C4C：MultpP ^0.75",
			"　C4B：自动 A4D；AD MultpP +0.1",
			"C5C：AD costpcs ×1.25",
			"　C5B：自动 A5D；AD Basecost ×0.95",
			"C6C：A7D/A8D Mult → 0；DB/G 改吃 A6D 且价格 ×2",
			"　C6B：自动 A6D；DB/TB/G Basecost ×0.95",
			"C7C：奇数维 amt ^0.75、effpcs ×0.5",
			"　C7B：自动 A7D；AD Mult × (lg(100+总AD数量))^2",
			"C8C：DB/G 失效；献祭 = 现倍率 × 获得倍率",
			"　　　且清全部维度（A1D–A8D 次数 + 生产累积）",
			"　C8B：自动 A8D；献祭倍率 × (1+献祭前 A8D amt)^3",
			"C9C：Ts effpcs ×0.5（不取整）",
			"　C9B：自动 Ts；Ts MultpP +0.01",
			"C10C：DB 效果失效；AD Cost ÷ DBMult^2",
			"　C10B：自动 DB；DB 重置保留反物质",
			"C11C：星系 effpcs ×0.2（进 Geffect）",
			"　C11B：自动 G；Geffect1 系数 +0.005",
			"C12C：TBeffect1 → 0、TBeffect2 系数 −6",
			"　C12B：自动 TB；TB 重置保留 DB 数量",
			"C13C：偶数 AD Mult → 0；奇数维链式 A[n]D → A[n−2]D；IU 全失效",
			"　C13B：被动 IP 系数 = 0.0001/(lg(1e10+可获IP))^2",
			"　　　　无限次数 = max(1, 本次最高DB^0.5)",
		].join("\n") +
		'</pre></div>'
}

function ADL_ui_text_inf() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"无限（I）· 清单",
			"显示：1 NG 点里程碑后；重置门槛：当前反物质 ≥ 1.79e308",
			"　　　（挑战中也照常重置，但 IP = 0）",
			"重置：AM 层全部；不重置：C / IC / PU / NG、inf.times（永不重置含 NG）",
			"　ID 等级保留、数量回到 pricePcs、Infinity Power 清零",
			"　Rep 数量与计时清零（IC7B 后不清）、等级保留",
			"　反物质归 0，下一 tick 保底补到 1 个 A1D 的价钱",
			"",
			"IP gain = 10^(log10(重置前反物质) ÷ (300 + 20 × NG点))",
			"　* IPB1.3（×2^effPcs）",
			"　挑战中（任意 C / IC）→ 0；不取整",
			"",
			"无限维度 ID1–ID8：",
			"　IDcost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)",
			"　IDmult = MultpP^effPcs × Rep因子 × PU0.1倍率 × IC1B倍率",
			"　　Rep因子 = (lg(10+Rep))^3；IC6C 改为除数",
			"　　IC1B = lg(TsMult)（需开对应自动化）",
			"　　PU0.1（需买）= (1+0.25×该ID effpcs)^2",
			"　　　　　　　　　 × (1+0.1×8个ID effpcs总和)",
			"　产量 = amt × IDmult（不吃 Ts）；ID8 → … → ID1 → Infinity Power",
			"　ADMult *= max(1, Power)^2.5",
			"　Power 指数：IC7C ÷5、IC8C ×0、IC8B（完成）+0.5",
			"　IP > 1e1000（严格大于）后买 ID 不扣 IP（ID 免费里程碑，跨 NG 保留）",
			"",
			"无限次数：每次重置 +1；C13B 后本次可得 = max(1, 本次最高DB^0.5)",
			"每个 IC 完成 = 2 个额外普通挑战完成数（IU2.2 的 2^完成数）",
		].join("\n") +
		'</pre></div>'
}

function ADL_ui_text_rep() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"复制品（Rep）· 清单",
			"Rep = 复制品数量（下限 1，重置后按 1 计）",
			"本层 pcs / effpcs / costpcs 三者相等",
			"显示：1 NG 点里程碑后；无限重置清数量与计时（IC7B 后不清）、升级等级保留",
			"",
			"复制间隔（秒）= 2 × (1 + 0.01×lg(1+Rep)) × 2^(lg(1+Rep)÷500) × 0.95^effpcs",
			"　* IC6B（完成）：÷ max(1, Ts有效数量^0.25)",
			"复制能力 = 1 + effpcs÷100",
			"每 interval 秒：Rep = Rep × 复制能力",
			"Rep倍率 = (lg(10+Rep))^3，乘进 IDmult",
			"　IC6C：Rep 倍率改除数（IDmult ÷ Rep倍率）",
			"　IC7C：Power 指数 ÷5",
			"",
			"复制品升级（花 IP）：",
			"　RepU1 间隔：cost = 10^(70 + 16×pcs + (pcs÷7)^2)",
			"　RepU2 能力：cost = 10^(70 + 8×pcs + 0.2×(pcs÷7)^1.5)",
			"　IC6C：两者 effpcs 固定 = 10",
		].join("\n") +
		'</pre></div>'
}

function ADL_ui_text_ic() {
	return '<div class="side-note"><pre style="' + ADL_NOTE_PRE_STYLE + '">' +
		[
			"无限挑战 IC1–IC8 · 清单",
			"目标 1e(308×n²) 反物质；进/出都 fullReset；挑战中无限重置 IP = 0",
			"每个 IC 完成 = 2 个额外普通完成数",
			"ICnC = 进行中限制；ICnB = 完成奖励（自动 I n D + 倍率）",
			"自动化解锁 NG 不清，倍率 NG 后失效",
			"",
			"IC1C：同时进行 C1/C2/C3/C4/C5/C9/C11/C12（奖励不叠加）",
			"　IC1B：自动 I1D；IDmult × lg(TsMult)",
			"IC2C：只能自动献祭（间隔 0.2×DS次数 秒）",
			"　　　DS倍率 ×A1D^0.25、DB/TB/G effpcs ×0.25",
			"　IC2B：自动 I2D / DS；DS倍率 ×A1D^0.02；DS 不重置任何东西",
			"IC3C：Ts effpcs ^0.75、TsUpgEffect ×1.1^G",
			"　IC3B：自动 I3D；Geffect2 底数 +0.005",
			"IC4C：ADMult ^0.75",
			"　IC4B：自动 I4D；ADMult ^1.05",
			"IC5C：DB/TB/G costpcs ×1.5",
			"　IC5B：自动 I5D；DB/TB/G effpcs ×1.05",
			"IC6C：Rep 升级 effpcs = 10、Rep 倍率改除数（IDmult ÷ Rep倍率）",
			"　IC6B：自动 I6D；复制间隔 ÷ max(1,Ts有效数^0.25)",
			"IC7C：Power 指数 ÷5（^0.5）、ADMult × Rep^0.5",
			"　IC7B：自动 I7D；Rep 不被无限重置",
			"IC8C：Power 指数 ×0（效果归 1）、星系 effpcs ×0.2",
			"　　　DB effpcs ×星系effpcs",
			"　IC8B：自动 I8D；Power 指数 +0.5",
		].join("\n") +
		'</pre></div>'
}
