/* core.js —— 常量 + 全部 ADL_ 计算函数 + 挑战/机制元数据
 *
 * 位置：js/layers/core.js，modFiles 第 1 项，**必须最先加载**（其他文件依赖这里的函数）。
 *
 * 铁律：
 *   1. 这里的每个数值、每个指数都由 YG 给定，不许「为了平衡」改。
 *   2. 一个公式只在这一个地方实现；ui-text.js 的说明页文字、docs-ai/GAME-MECHANICS.md 都必须与这里一致。
 *   3. 公式改了，说明页同步改（以代码为准，不反问「以哪个为准」）。
 *
 * 章节布局：见下方「定位索引」；每段以 @@ 编号标记，Ctrl+F 搜编号即可跳转。
 */

/* ------------------------------------------------------------
 * 定位索引：Ctrl+F 搜 @@ 编号即可跳转；下列顺序 = 文件物理顺序
 *   [01] 四类数量口径   ADL_pcs / ADL_effPcs / ADL_pricePcs / ADL_dimAmt
 *   [02] 挑战元数据     ADL_CH_IDS / ADL_CH_INFO / ADL_CHALLENGES / ADL_c / ADL_chDone / ADL_fullReset
 *                       ADL_IC_IDS / ADL_IC_INFO / ADL_ic / ADL_icDone / ADL_icGoal
 *   [03] 反物质层       A1D–A8D 四常量 + cost/mult；Tkspd；数量/产量/维度链；一键买满
 *   [04] DS 献祭        ADL_dsMult / ADL_dsMultGain / ADL_doSacrifice
 *   [05] 自动化         ADL_autoId / ADL_autoOwned / ADL_unlockAuto / ADL_autoActive / ADL_toggleAuto / ADL_autoClickable / ADL_autoTick
 *                       开关来源：C1–C13、IC2（自动 DS）、IC1–IC8（自动 I1D–I8D）
 *   [06] DB 提升        ADL_dbCost / ADL_dbMult / ADL_doDBReset / ADL_buyDB
 *   [07] 星系 G         ADL_gCost / ADL_geffect1 / ADL_geffect2 / ADL_doGalaxyReset / ADL_buyG
 *   [08] TB             ADL_tbCost / ADL_tbEff1 / ADL_tbEff2 / ADL_doTBReset
 *   [09] PU             ADL_pu11Mult / ADL_pu12Mult / ADL_puHas / ADL_puDisplayName
 *                       A0D：ADL_a0Unlocked / ADL_a0Amt / ADL_a0Mult / ADL_a0Produce（PU1.1 解锁）
 *   [10] 保底           ADL_antiStall
 *   [11] NG / Nerf      ADL_ngPoints / ADL_canNG / ADL_doNGReset / ADL_ngMilestone1 / ADL_nerf11Mult / ADL_infIPGain
 *   [12] 无限 I         ADL_infGain / ADL_onInfPrestige / ADL_doInfReset
 *   [13] 无限维度 ID    ADL_ID1..8_* / ADL_idMult / ADL_idProd / ADL_idProduce
 *   [14] 复制品 Rep     ADL_repAmt / ADL_repCost / ADL_repInterval / ADL_repPower / ADL_repMult / ADL_repTick
 *   [15] IPB            ADL_ipb11Effect / ADL_ipb12Effect / ADL_ipb13Effect
 *   [16] IU             ADL_iu11Effect / ADL_iu22Effect / ADL_iu33Effect / ADL_iuOn / ADL_infTimesGain / ADL_ch13PassiveIPRate
 *   [17] 调试倍速       ADL_devSpeed / ADL_setDevSpeed / ADL_SPEED_PRESETS
 *
 * 挑战效果定位（CnC = 进行中限制；CnB = 完成奖励）：
 *   C1  [03] ADL_effPcs / ADL_dimAmt / ADL_ch1StartDiv
 *   C2  [03] ADL_ch2Curse / ADL_ch2Reward
 *   C3  [03] ADL_c3Penalty / ADL_ch3Reward
 *   C4  [03] ADL_ch4Base（8 个 ADL_A<n>Dmult 共用）
 *   C5  [03] ADL_pricePcs / ADL_A<n>Dcost
 *   C6  [03][06][07] ADL_dimMult / ADL_dbCost / ADL_gCost / ADL_buyDB / ADL_buyG
 *   C7  [03] ADL_effPcs / ADL_dimAmt / ADL_ch7Reward / ADL_totalDimAmt
 *   C8  [04][06][07] ADL_canSacrifice / ADL_doSacrifice / ADL_canBuyDB / ADL_canBuyG
 *   C9  [03][05] ADL_tsEffPcs / ADL_tsUpgEffect / ADL_autoTick
 *   C10 [06] ADL_ch10CostDiv（÷DBMult²）/ ADL_doDBReset / ADL_autoTick
 *   C11 [07] ADL_geffect1 / ADL_geffect2 / ADL_autoTick
 *   C12 [08] ADL_tbEff1 / ADL_tbEff2 / ADL_doTBReset / ADL_autoTick
 *   C13 [03][12][16] ADL_produceDims / ADL_ch13Curse / ADL_iuOn / ADL_infTimesGain / ADL_ch13PassiveIPRate
 * ------------------------------------------------------------ */

// @@ [01] 四类数量口径 @@
// ============================================================
// 四类数量（命名与用途不可混用）
//
//   ① 购买次数   purchase  / pcs       买了几次。引擎字段 player[layer].buyables[id]，只增不减（重置清零）。
//                                      只用来定位"买到第几个"，不直接进价格或效果公式。
//   ② 有效购买数 effective / effPcs    = pcs 依次经过「先加减 → 后乘除 → 再乘方」。**用于升级 / 效果计算**。
//   ③ 价格购买数 price     / pricePcs  = pcs 依次经过「先加减 → 后乘除 → 再乘方」。**用于价格增长**。
//   ④ 数量       amount    / amt       维度实际持有数量。**用于维度生产**（生产公式只认它）。
//
// 三个 pcs**必须分开取**——以后会加"增加有效购买数"和"降低价格购买数"的效果。
//
// 写法铁律：
//   · ②③ 允许自造函数，但**变化项不许再包函数**——加/减/乘/除/乘方直接写在函数体里
//   · 顺序固定：先做完所有加减 → 再做所有乘除 → 最后做乘方（除非 YG 另有说明）
//   · 升级（upgrades）的效果同样按这个顺序算
//
// 与 TMT 原生能力的关系（查过引擎，结论见 docs-ai/TMT-functions.md）：
//   · ① 读：原生 `getBuyableAmount(layer, id)`；写：`setBuyableAmount` / `addBuyables`
//     （写的是 pcs；写完要 `updateBuyableTemp(layer)` 刷 tmp，否则效果显示是旧值）
//   · ②③ 引擎没有对应物——这是本项目唯一必须自造的部分
//   · ④ 数量不是 buyable 的等级，**不能**塞进 buyables 字段，各层自存（如 player.a.amt1…）
//   · 效果读值可用原生 `buyableEffect(layer, id)`（读 tmp 里算好的 effect）
//   · 等级上限用原生 `purchaseLimit`；"买得起"判定走层内 `canAfford` 钩子
// ============================================================

// ① 购买次数：走 TMT 原生读取（别直接摸 player[layer].buyables）
function ADL_pcs(layer, id) {
	if (!player[layer] || !player[layer].buyables) return new Decimal(0)
	const n = getBuyableAmount(layer, id)
	return n === undefined ? new Decimal(0) : new Decimal(n)
}

// ② 有效购买数：pcs 起算，先加减 → 后乘除 → 再乘方
function ADL_effPcs(layer, id) {
	let v = new Decimal(0).add(ADL_pcs(layer, id))
	// IC6C：复制品两个升级的效果购买数固定 10
	if (layer === "rep" && ADL_ic(6)) v = new Decimal(10)

	// —— 第一步：加减（增加/减少有效购买数的效果都写在这一段，直接写表达式，不包函数）——
	// IU2.1：所有反物质维度（A1D–A8D，buyable 11–24）的 effPcs + 2×log10(1 + 无限次数)
	if (layer === "a" && id >= 11 && id <= 24 && ADL_iuOn(21)) v = v.add(ADL_iu21Effect())
	// IU3.2：DB / TB / G（buyable 32/34/33）的 effPcs + 0.1×(log10(IP))^0.25
	if (layer === "a" && (id === 32 || id === 33 || id === 34)) v = v.add(ADL_iu32Effect())

	// —— 第二步：乘除 ——
	// C1C：A1D 效果数量 ×0.5；C7C：奇数维度（A1D/A3D/A5D/A7D）效果数量 ×0.5
	if (layer === "a" && id === 11 && ADL_c(1)) v = v.times(0.5)
	if (layer === "a" && (id === 11 || id === 13 || id === 21 || id === 23) && ADL_c(7)) v = v.times(0.5)
	// IC2C：DB/G/TB 有效数量 ×0.25；IC8C：DB 有效数量 × 星系有效数量
	if (layer === "a" && (id === 32 || id === 33 || id === 34) && ADL_ic(2)) v = v.times(0.25)
	// IC8C：星系（33）效果数量 ×0.2
	if (layer === "a" && id === 33 && ADL_ic(8)) v = v.times(0.2)
	if (layer === "a" && id === 32 && ADL_ic(8)) v = v.times(ADL_effPcs("a", 33))
	// IC5B：DB / TB / G 的效果购买数 ×1.05
	if (layer === "a" && (id === 32 || id === 33 || id === 34) && ADL_icDone(5)) v = v.times(1.05)

	// —— 第三步：乘方 ——
	// 暂无

	return v
}

// ③ 价格购买数：pcs 起算，先加减 → 后乘除 → 再乘方
function ADL_pricePcs(layer, id, rawOverride) {
	let v = new Decimal(0).add(rawOverride === undefined ? ADL_pcs(layer, id) : new Decimal(rawOverride))

	// —— 第一步：加减 ——
	// 暂无

	// —— 第二步：乘除 ——
	// C5C：所有反物质维度的价格购买数 ×1.25（作用于 costPcs，不是把价格整体 ^1.25）
	if (layer === "a" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 24)) && ADL_c(5)) v = v.times(1.25)
	// IC5C：DB / TB / G 的价格购买数 ×1.5
	if (layer === "a" && (id === 32 || id === 33 || id === 34) && ADL_ic(5)) v = v.times(1.5)
	// Nerf1.3：星系（33）的价格购买数 ×1.11（NG1 里程碑后；作用于 costPcs）
	if (layer === "a" && id === 33 && ADL_ngMilestone1()) v = v.times(1.11)

	// —— 第三步：乘方 ——
	// 暂无

	return v
}

// ④ 数量：各层自己在 startData 里存字段（如 player.a.amt1…amt8），
//    生产公式必须读数量，不能拿 pcs 当数量用。

// @@ [02] 挑战元数据与判定 @@
// ============================================================
// 普通挑战 C1–C13（ch 层，id 3 列网格）
//   · 进行中判定 ADL_c(n)：inChallenge("ch", id)；完成判定 ADL_chDone(n)：hasChallenge("ch", id)
//   · 目标统一 1.79e308 反物质；进入 / 退出走 ADL_fullReset（不送 IP / 无限次数）
//   · C[n]C / C[n]B 的具体效果内联在各自计算函数里，不另包 *Bonus/*Reduction 函数
// ============================================================
const ADL_CH_IDS = [11, 12, 13, 21, 22, 23, 31, 32, 33, 41, 42, 43, 51]
const ADL_CH_GOAL = new Decimal("1.79e308")

function ADL_chId(n) { return ADL_CH_IDS[n - 1] }
function ADL_chNum(id) { return ADL_CH_IDS.indexOf(Number(id)) + 1 }
function ADL_chGoal() { return ADL_CH_GOAL }
function ADL_c(n) { return inChallenge("ch", ADL_chId(n)) || (ADL_ic(1) && ADL_IC1_CHS.indexOf(n) >= 0) }
function ADL_chDone(n) { return hasChallenge("ch", ADL_chId(n)) }

// 无限挑战 IC1–IC8：id 按 3 列排布；IC1 内 8 个普通挑战的限制同时生效（奖励不叠加）
const ADL_IC_IDS = [11, 12, 13, 21, 22, 23, 31, 32]
const ADL_IC1_CHS = [1, 2, 3, 4, 5, 9, 11, 12]
const ADL_IC_INFO = {
	11: { name: "IC1", desc: "同时进行 C1/C2/C3/C4/C5/C9/C11/C12", reward: "自动 I1D；ID 倍率 ×lg(Tickspeed)" },
	12: { name: "IC2", desc: "只能自动献祭，间隔 0.2×DS次数 秒；DS倍率 ×A1D^0.25；DB/TB/G 有效数量 ×0.25", reward: "自动 I2D / 自动 DS；DS倍率 ×A1D^0.02；DS 不重置任何东西" },
	13: { name: "IC3", desc: "Tickspeed 有效数量^0.75；Tickspeed upg 效果 ×1.1^G", reward: "自动 I3D；星系第二效果的底数 +0.005" },
	21: { name: "IC4", desc: "ADMult^0.75", reward: "自动 I4D；ADMult^1.05" },
	22: { name: "IC5", desc: "DB / TB / G 的价格 pcs ×1.5", reward: "自动 I5D；DB/TB/G 的效果 pcs ×1.05" },
	23: { name: "IC6", desc: "复制品两个升级的效果 pcs=10；Rep 效果改为降低 IDMult", reward: "自动 I6D；复制速度 ×(Tickspeed 有效数量^0.25)" },
	31: { name: "IC7", desc: "Infinity Power 指数 ÷5（^0.5）；ADMult ×Replicanti^0.5", reward: "自动 I7D；复制器不被无限重置" },
	32: { name: "IC8", desc: "无限力量效果指数 ×0；星系效果数量 ×0.2；DB 效果数量 ×星系效果数量", reward: "自动 I8D；Infinity Power 效果 +0.5" },
}
function ADL_icId(n) { return ADL_IC_IDS[n - 1] }
function ADL_ic(n) { return inChallenge("ic", ADL_icId(n)) }
function ADL_icDone(n) { return hasChallenge("ic", ADL_icId(n)) }
// 是否处于任意挑战中（普通 C1–C13 或无限 IC1–IC8）；含 IC1 内同时生效的普通挑战。
// 用途：挑战中进行无限重置不获得 IP。
function ADL_inAnyChallenge() {
	for (let n = 1; n <= 13; n++) if (ADL_c(n)) return true
	for (let n = 1; n <= 8; n++) if (ADL_ic(n)) return true
	return false
}
// 目标：1e(308×n²) 反物质
function ADL_icGoal(n) { return new Decimal(10).pow(308 * n * n) }

// IC 挑战卡元数据（进/出都 fullReset；完成解锁对应自动化）
function ADL_icChallenge(n, goalText) {
	const id = ADL_IC_IDS[n - 1]
	return {
		name: "IC" + n,
		challengeDescription: ADL_IC_INFO[id].desc,
		goalDescription: "达到" + goalText + "反物质",
		rewardDescription: ADL_IC_INFO[id].reward,
		goal: ADL_icGoal(n),
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() {
			ADL_unlockAuto(100 + n)
			if (n === 2) ADL_unlockAuto(14)   // IC2 额外解锁自动 DS
		},
	}
}
// 已完成的普通挑战数（C1B 的 4^完成数 用）
function ADL_normalDone() {
	let n = 0
	for (const id of ADL_CH_IDS) if (hasChallenge("ch", id)) n++
	return n
}
// 本次无限经过秒数 / 本次无限中 DB 峰值（C3B / C13B 用）
function ADL_infElapsed() { return (player.a && player.a.infTimer) || 0 }
function ADL_resetInfTimer() {
	if (player.inf) player.inf.lastDuration = ADL_infElapsed()
	if (player.a) { player.a.infTimer = 0; player.a.peakDimBoost = new Decimal(0) }
}
// IU 统一开关：C13C 进行中全部失效（9 个 IU 效果函数都走这里）
function ADL_iuOn(id) {
	if (ADL_c(13)) return false
	return hasUpgrade("inf", id)
}
// C3C：买维度 / Tickspeed 后倍率降到 0.1%，每秒 +0.1%（上限 100%）
function ADL_c3Penalty() {
	if (!ADL_c(3)) return new Decimal(1)
	const since = Math.max(0, (player.timePlayed || 0) - ((player.a && player.a.lastBuy) || 0))
	return new Decimal(1).min(new Decimal(0.001).add(new Decimal(0.001).times(since)))
}

const ADL_CH_INFO = {
	11: { name: "c1", desc: "A1D 数量（按 effPcs）^0.5、A1D 效果数量 ×0.5", reward: "自动 A1D；AD Startcost ÷ 4^完成数" },
	12: { name: "c2", desc: "AD 倍率 ÷ 3^序号", reward: "自动 A2D；AD 倍率 ×(1+DB×0.1+TB×0.25+G×0.5)^2" },
	13: { name: "c3", desc: "买维度 / Tickspeed 后倍率降至 0.1%，每秒 +0.1%", reward: "自动 A3D；AD 倍率 ×(1+0.1×本次无限秒数)" },
	21: { name: "c4", desc: "维度 MultpP^0.75", reward: "自动 A4D；AD MultpP +0.1" },
	22: { name: "c5", desc: "AD 价格的 costPcs ×1.25", reward: "自动 A5D；AD Basecost ×0.95" },
	23: { name: "c6", desc: "A7D/A8D 倍率 ×0；DB/星系改吃 A6D 且价格 ×2", reward: "自动 A6D；DB/TB/G Basecost ×0.95" },
	31: { name: "c7", desc: "奇数维度数量（按 effPcs）^0.75、效果数量 ×0.5", reward: "自动 A7D；AD 倍率 ×(lg(100+AD数量))^2" },
	32: { name: "c8", desc: "DB/星系失效；献祭 = 现倍率 × 获得倍率", reward: "自动 A8D；献祭倍率 ×(1+献祭前 A8D 有效数量)^3" },
	33: { name: "c9", desc: "Tickspeed 有效数量 ×0.5（不取整）", reward: "自动 Tickspeed；Tickspeed MultpP +0.01" },
	41: { name: "c10", desc: "DB 效果失效，AD 价格 ÷ DBMult^2", reward: "自动 DB；DB 保留当前反物质数量" },
	42: { name: "c11", desc: "星系效果 ×0.2", reward: "自动星系；星系第一效果系数 +0.005" },
	43: { name: "c12", desc: "TB 第一效果 ×0、第二效果系数 −6", reward: "自动 TB；TB 保留 DB 数量" },
	51: { name: "c13", desc: "偶数 AD 倍率 ×0；奇数维度链式生成；IU 全失效", reward: "被动 IP/秒 + 无限次数获取（DB 峰值）" },
}
const ADL_CHALLENGES = {
	11: {
		name: "c1",
		challengeDescription: ADL_CH_INFO[11].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[11].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(1) },
	},
	12: {
		name: "c2",
		challengeDescription: ADL_CH_INFO[12].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[12].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(2) },
	},
	13: {
		name: "c3",
		challengeDescription: ADL_CH_INFO[13].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[13].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(3) },
	},
	21: {
		name: "c4",
		challengeDescription: ADL_CH_INFO[21].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[21].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(4) },
	},
	22: {
		name: "c5",
		challengeDescription: ADL_CH_INFO[22].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[22].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(5) },
	},
	23: {
		name: "c6",
		challengeDescription: ADL_CH_INFO[23].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[23].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(6) },
	},
	31: {
		name: "c7",
		challengeDescription: ADL_CH_INFO[31].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[31].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(7) },
	},
	32: {
		name: "c8",
		challengeDescription: ADL_CH_INFO[32].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[32].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(8) },
	},
	33: {
		name: "c9",
		challengeDescription: ADL_CH_INFO[33].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[33].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(9) },
	},
	41: {
		name: "c10",
		challengeDescription: ADL_CH_INFO[41].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[41].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(10) },
	},
	42: {
		name: "c11",
		challengeDescription: ADL_CH_INFO[42].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[42].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(11) },
	},
	43: {
		name: "c12",
		challengeDescription: ADL_CH_INFO[43].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[43].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(12) },
	},
	51: {
		name: "c13",
		challengeDescription: ADL_CH_INFO[51].desc,
		goalDescription: "达到1.79e308反物质",
		rewardDescription: ADL_CH_INFO[51].reward,
		goal: ADL_CH_GOAL,
		onEnter() { ADL_fullReset() },
		onExit() { ADL_fullReset() },
		onComplete() { ADL_unlockAuto(13) },
	},
}

// 挑战进出的完整重置（不给 IP / 无限次数，只重置计时）
function ADL_fullReset() {
	ADL_resetInfTimer()   // 先记录本次时长/峰值，再清 a 层（否则读到的是 startData 的 0）
	// keep milestones：本层重置不清里程碑（标记锁存在 player.adAmFree），避免下 tick done() 仍为真而重复弹「达成」窗
	layerDataReset("a", ["milestones"])
	player.points = new Decimal(0)
	updateBuyableTemp("a")
}


// @@ [03] 反物质层 A1D–A8D / Tkspd @@
// ============================================================
// 反物质层：8 个反物质维度（AM / A1D–A8D）+ 计数频率（Tkspd）
//
// 已定：
//   · A1D 生产反物质；A2D→A1D … A8D→A7D（每个维度只生产前一个）
//   · 8 个维度的产量都 × 计数频率（Tkspd）
//   · 价格：A[n]Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs / 5)^2)
//     其中 costpcs = 价格购买数（pricePcs，就是 ADL_pricePcs("a", 该维度按钮 id)）
//   · 每个维度的每一项都单独设常量 + 单独的价格函数，不共用参数表
// ============================================================

const ADL_DIM_COUNT = 8

// 「买满」循环的次数上限（防死循环的保险，不是玩法数值；正常每维只买几十次）
const ADL_BUYMAX_LIMIT = 2000

// 维度按钮 id：A1D–A4D = 11–14，A5D–A8D = 21–24（= 行×10 + 列）
function ADL_dimBuyableId(i) {
	return i <= 4 ? 10 + i : 20 + (i - 4)
}

// ---- C1–C13 效果量（供各计算函数调用；这里可以有幂，ADL_A<n>Dmult 内保持只有一处 pow）----
function ADL_dimMultpP(n) {
	switch (n) {
		case 1: return ADL_A1D_MultpP
		case 2: return ADL_A2D_MultpP
		case 3: return ADL_A3D_MultpP
		case 4: return ADL_A4D_MultpP
		case 5: return ADL_A5D_MultpP
		case 6: return ADL_A6D_MultpP
		case 7: return ADL_A7D_MultpP
		case 8: return ADL_A8D_MultpP
	}
	return new Decimal(1)
}
// C1B：Startcost ÷ 4^已完成普通挑战数
function ADL_ch1StartDiv() { return ADL_chDone(1) ? new Decimal(4).pow(ADL_normalDone()) : new Decimal(1) }
// C2C：该维倍率 ÷ 3^序号（序号 1..8）
function ADL_ch2Curse(n) { return ADL_c(2) ? new Decimal(3).pow(n) : new Decimal(1) }
// C2B：×(1 + DB×0.1 + TB×0.25 + G×0.5)^2
function ADL_ch2Reward() {
	if (!ADL_chDone(2)) return new Decimal(1)
	const b = new Decimal(1)
		.add(ADL_pcs("a", 32).times(0.1))   // DB（buyable 32）
		.add(ADL_pcs("a", 34).times(0.25))  // TB（buyable 34）
		.add(ADL_pcs("a", 33).times(0.5))   // G（buyable 33）
	return b.pow(2)
}
// C3B：×(1 + 0.1×本次无限秒数)
function ADL_ch3Reward() { return ADL_chDone(3) ? new Decimal(1).add(new Decimal(ADL_infElapsed()).times(0.1)) : new Decimal(1) }
// C4B：MultpP +0.1；C4C：MultpP^0.75（都作用在底数上）
function ADL_ch4Base(n) {
	let b = ADL_dimMultpP(n)
	if (ADL_chDone(4)) b = b.add(0.1)
	if (ADL_c(4)) b = b.pow(0.75)
	return b
}
// C7B：×(lg(100 + AD数量))^2
function ADL_ch7Reward() {
	if (!ADL_chDone(7)) return new Decimal(1)
	return ADL_totalDimAmt().add(100).log10().pow(2)
}
// C13C：偶数反物质维度倍率 ×0
function ADL_ch13Curse(n) { return (ADL_c(13) && n % 2 === 0) ? new Decimal(0) : new Decimal(1) }
// C10C：DB 效果失效，改为 ADcost ÷ DBMult^2（n 保留兼容调用点，不参与计算）
function ADL_ch10CostDiv(n) {
	if (!ADL_c(10)) return new Decimal(1)
	return ADL_dbMult().pow(2)
}

// ---------------- A1D ----------------
const ADL_A1D_MultpP = new Decimal(2.125)
const ADL_A1D_Startcost = new Decimal(10)
const ADL_A1D_Basecost = new Decimal("1e2")
const ADL_A1D_Basescale = new Decimal(3)

// A1Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs/7)^2)
function ADL_A1Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 11, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A1D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A1D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(1)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A1D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(1))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 1 维）= MultpP^effpcs
function ADL_A1Dmult() {
	const effpcs = ADL_effPcs("a", 11)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(1).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(1))                            // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(1))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(1))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A2D ----------------
const ADL_A2D_MultpP = new Decimal(2.25)
const ADL_A2D_Startcost = new Decimal(100)
const ADL_A2D_Basecost = new Decimal("1e3")
const ADL_A2D_Basescale = new Decimal(4)

function ADL_A2Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 12, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A2D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A2D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(2)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A2D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(2))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 2 维）= MultpP^effpcs
function ADL_A2Dmult() {
	const effpcs = ADL_effPcs("a", 12)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(2).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(2))                            // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(2))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(2))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A3D ----------------
const ADL_A3D_MultpP = new Decimal(2.375)
const ADL_A3D_Startcost = new Decimal("1e4")
const ADL_A3D_Basecost = new Decimal("1e4")
const ADL_A3D_Basescale = new Decimal(6)

function ADL_A3Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 13, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A3D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A3D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(3)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A3D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(3))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 3 维）= MultpP^effpcs
function ADL_A3Dmult() {
	const effpcs = ADL_effPcs("a", 13)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(3).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(3))                            // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(3))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(3))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A4D ----------------
const ADL_A4D_MultpP = new Decimal(2.5)
const ADL_A4D_Startcost = new Decimal("1e7")
const ADL_A4D_Basecost = new Decimal("1e6")
const ADL_A4D_Basescale = new Decimal(9)

function ADL_A4Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 14, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A4D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A4D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(4)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A4D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(4))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 4 维）= MultpP^effpcs
function ADL_A4Dmult() {
	const effpcs = ADL_effPcs("a", 14)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(4).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(4))                            // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(4))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(4))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A5D ----------------
const ADL_A5D_MultpP = new Decimal(2.625)
const ADL_A5D_Startcost = new Decimal("1e11")
const ADL_A5D_Basecost = new Decimal("1e9")
const ADL_A5D_Basescale = new Decimal(13)

function ADL_A5Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 21, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A5D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A5D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(5)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A5D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(5))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 5 维）= MultpP^effpcs
function ADL_A5Dmult() {
	const effpcs = ADL_effPcs("a", 21)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(5).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(5))                            // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(5))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(5))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A6D ----------------
const ADL_A6D_MultpP = new Decimal(2.75)
const ADL_A6D_Startcost = new Decimal("1e15")
const ADL_A6D_Basecost = new Decimal("1e12")
const ADL_A6D_Basescale = new Decimal(18)

function ADL_A6Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 22, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A6D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A6D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(6)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A6D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(6))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 6 维）= MultpP^effpcs
function ADL_A6Dmult() {
	const effpcs = ADL_effPcs("a", 22)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(6).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(6))                            // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(6))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(6))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A7D ----------------
const ADL_A7D_MultpP = new Decimal(2.875)
const ADL_A7D_Startcost = new Decimal("1e20")
const ADL_A7D_Basecost = new Decimal("1e15")
const ADL_A7D_Basescale = new Decimal(24)

function ADL_A7Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 23, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A7D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A7D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(7)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A7D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(7))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 7 维）= MultpP^effpcs
function ADL_A7Dmult() {
	const effpcs = ADL_effPcs("a", 23)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(7).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(7))                            // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(7))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(7))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// ---------------- A8D ----------------
const ADL_A8D_MultpP = new Decimal(3)
const ADL_A8D_Startcost = new Decimal("1e25")
const ADL_A8D_Basecost = new Decimal("1e20")
const ADL_A8D_Basescale = new Decimal(31)

function ADL_A8Dcost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 24, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_A8D_Startcost.div(ADL_ch1StartDiv()))   // C1B：Startcost ÷4^完成数

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_A8D_Basecost.times(ADL_chDone(5) ? 0.95 : 1).times(ADL_nerf11Mult(8)).pow(costpcs))   // C5B：Basecost ×0.95
	v = v.times(ADL_A8D_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu12Effect())   // IU1.2：价格 ÷(1+IP)
	v = v.div(ADL_ch10CostDiv(8))   // C10C：ADcost ÷ DBMult^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

// ADMult（第 8 维）= MultpP^effpcs
function ADL_A8Dmult() {
	const effpcs = ADL_effPcs("a", 24)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = 该维 MultpP × IPB1.2 效果；有底数的幂归乘除；其余倍率同样连乘）——
	v = v.times(ADL_ch4Base(8).times(ADL_ipb12Effect()).pow(effpcs))   // C4B MultpP+0.1 / C4C MultpP^0.75                   // MultpP：来源于该维有效购买数的倍率
		.times(ADL_dsMult())                                // DSMult：只乘 A8D
		.times(ADL_dbMult())                                // DBMult：所有维度共用
		.times(ADL_pu11Mult(8))                             // PU0.1：读该维自己的 effpcs
		.times(ADL_pu12Mult())                              // PU0.2：全体
		.times(ADL_powerMult())                             // ID 产的 Infinity Power：×max(1,power)^2.5
		.times(ADL_iu11Effect())                            // IU1.1：(log10(10+4×游玩分钟数))^2
		.times(ADL_iu23Effect())                            // IU2.3：IP^0.1 × (log10(100+IP))^2
		.div(ADL_ch2Curse(8))                        // C2C：倍率 ÷3^序号
		.times(ADL_c3Penalty())                       // C3C：买后降到 0.1%%、每秒 +0.1%%
		.times(ADL_ch2Reward())                       // C2B：(1+DB×0.1+TB×0.25+G×0.5)^2
		.times(ADL_ch3Reward())                       // C3B：(1+0.1×本次无限秒数)
		.times(ADL_ch7Reward())                       // C7B：(lg(100+AD数量))^2
		.times(ADL_ch13Curse(8))                     // C13C：偶数维度倍率 ×0
		.times(ADL_ic(7) ? ADL_repAmt().max(1).pow(0.5) : 1)   // IC7C：ADMult ×Rep^0.5

	// —— 第三步：乘方 ——
	if (ADL_ic(4)) v = v.pow(0.75)       // IC4C：ADMult^0.75
	if (ADL_icDone(4)) v = v.pow(1.05)   // IC4B：ADMult^1.05

	return v
}

// —— ④ 数量 ——
// 数量 = 有效购买数 + 上一维度生产出来的数量
//   · 有效购买数（effPcs）：买一次涨一点，带挑战/升级效果
//   · 生产累积：上一维度按产量持续灌进来的，存 player.a.prod1…prod8
//   注意：**数量不单独存储**，每次现算；买维度只涨购买次数（→ 有效购买数 → 数量）。
function ADL_dimProdAmt(i) {
	if (!player.a) return new Decimal(0)
	const v = player.a["prod" + i]
	return v === undefined ? new Decimal(0) : new Decimal(v)
}
function ADL_addProdAmt(i, x) {
	if (!player.a) return
	player.a["prod" + i] = ADL_dimProdAmt(i).add(x)
}
function ADL_dimAmt(i) {
	if (i < 1 || i > ADL_DIM_COUNT) return new Decimal(0)
	// 数量读效果 pcs：C1C/C7C 的数量与效果数量都走 effPcs 口径
	let v = ADL_effPcs("a", ADL_dimBuyableId(i)).add(ADL_dimProdAmt(i))
	// C1C：A1D 数量 ^0.5；C7C：奇数维度数量 ^0.75
	if (i === 1 && ADL_c(1)) v = v.pow(0.5)
	if (i % 2 === 1 && ADL_c(7)) v = v.pow(0.75)
	return v
}
// C7B：所有 A1D–A8D 有效数量总和（= log10(100+AD数量) 的输入）
function ADL_totalDimAmt() {
	let t = new Decimal(0)
	for (let i = 1; i <= ADL_DIM_COUNT; i++) t = t.add(ADL_dimAmt(i))
	return t
}

// —— 第 0 反物质维度 A0D（PU1.1 解锁）——
//   · 数量存 player.a.prod0（初值 1；解锁后不低于 1），没有 buyable，靠自产增长
//   · 自产：每 tick 数量 += 数量^0.5 × A0D倍率；**不吃 Tickspeed**
//   · A0D 倍率 = (DBMult × C2B × C3B × C7B × Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.5，IC4B 再 ^1.05
//     不吃 C3C 惩罚 / IC4C / 专属倍率（MultpP^effPcs / PU0.1 自己那项 / DSMult / IC7C）
//   · A0D 数量乘进 Tickspeed 倍率（见 ADL_tsMult）
function ADL_a0Unlocked() { return ADL_puHas(ADL_PU_UPG_PU21) }
function ADL_a0Amt() {
	if (!ADL_a0Unlocked() || !player.a) return new Decimal(0)
	const v = player.a.prod0
	return (v === undefined ? new Decimal(0) : new Decimal(v)).max(1)
}
function ADL_a0Mult() {
	// 【v0.1.93 YG 口径】A0D 倍率吃：维度提升 DBMult、C2B、C3B、C7B、无限力量 Power、
	//   PU0.1 第二个部分（全体项 1+0.1×8维总有效数）、PU0.2、IC4B、IU1.1、IU2.3；
	//   **不吃** C3C 惩罚 / IC4C / 专属倍率（MultpP^effPcs / PU0.1 自己那项 / DSMult / IC7C）。
	let v = new Decimal(1)
		.times(ADL_dbMult())          // 维度提升：DBMult
		.times(ADL_ch2Reward())       // C2B
		.times(ADL_ch3Reward())       // C3B
		.times(ADL_ch7Reward())       // C7B
		.times(ADL_powerMult())       // 无限力量 Power
		.times(ADL_pu12Mult())        // PU0.2：全体
		.times(ADL_iu11Effect())      // IU1.1
		.times(ADL_iu23Effect())      // IU2.3
	if (ADL_puHas(ADL_PU_UPG_PU11)) v = v.times(ADL_pu11AllFactor())   // PU0.1 第二个部分（全体项；需买 PU0.1）
	v = v.pow(0.5)                    // 全部以 ^0.5 效果作用于 A0D
	if (ADL_icDone(4)) v = v.pow(1.05)  // IC4B：与 A1D–A8D 同位置（^0.5 之后再 ^1.05）
	return v
}
// 自产：数量 += 数量^0.5 × A0D倍率 × diff（不吃 Tickspeed）
function ADL_a0Produce(diff) {
	if (!ADL_a0Unlocked() || !player.a) return
	const amt = ADL_a0Amt()
	const gain = amt.pow(0.5).times(ADL_a0Mult()).times(diff)
	const cur = player.a.prod0 === undefined ? new Decimal(1) : new Decimal(player.a.prod0)
	player.a.prod0 = cur.max(1).add(gain)
}

// —— 计数频率（Tkspd）——
// 与维度同构：MultpP = 1.13，价格 Startcost 1 / Basecost 20 / Basescale 3
const ADL_Tkspd_MultpP = new Decimal(1.13)
const ADL_Tkspd_Startcost = new Decimal(1)
const ADL_Tkspd_Basecost = new Decimal(20)
const ADL_Tkspd_Basescale = new Decimal(3)

function ADL_tsPcs() {
	return ADL_pcs("a", 31)
}

// Tkspd 效果 = Tkspd_upg_effect^effpcs（底数是星系加成后的 Tkspd_upg_effect）
// 星系为 0 时 Geffect1 = 0.015×(1+0)^1.5、Geffect2 = 1 → 底数 = MultpP + 0.015
function ADL_tsMult() {
	const effpcs = ADL_tsEffPcs()   // = 自己买的 Tkspd 有效购买数 + TB 的总效果

	// —— 第一步：加减 / 第二步：乘除（底数在 ADL_tsUpgEffect 里：MultpP + Geffect1，再 × Geffect2）——
	// Tkspd_upg_effect^effpcs 也是「来源倍率的幂」→ 归乘除
	let v = ADL_tsUpgEffect().pow(effpcs).times(ADL_iu22Effect())   // IU2.2：×2^(已完成挑战数)
	if (ADL_a0Unlocked()) v = v.times(ADL_a0Amt())             // A0D：Tickspeed 倍率 × A0D 数量（PU1.1 解锁后）

	// —— 第三步：乘方（暂无：Tkspd 效果就是这一项，没有「对最终结果」的乘方）——

	return v
}

// Tkspd 价格 = Startcost × Basecost^costpcs × Basescale^((costpcs/7)^2)
function ADL_tsCost(rawPcs) {
	const costpcs = ADL_pricePcs("a", 31, rawPcs)

	// —— 第一步：加减（暂无：价格没有加算来源，起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_Tkspd_Startcost)

	// —— 第二步：乘除（Basecost^costpcs、Basescale^((costpcs÷7)^2) 都是「作用于某个因子的乘方」→ 归乘除）——
	v = v.times(ADL_Tkspd_Basecost.times(ADL_nerf11TsMult()).pow(costpcs))   // Nerf1.1：TS Basecost ×3^(0.5+0.5×NG点)
	v = v.times(ADL_Tkspd_Basescale.pow(costpcs.div(7).pow(2)))
	v = v.times(ADL_iu31Effect())   // IU3.1：价格 ÷(log10(100+AM))^2

	// —— 第三步：乘方（暂无：价格没有「对最终结果」的乘方）——

	return v
}

function ADL_canBuyTs() {
	// 免费=不扣钱，但仍需「买得起」：反物质 ≥ 价格。否则按钮灰色、买满停在此级。
	return player.points.gte(ADL_tsCost())
}

// 买一次 Tkspd：扣钱 → 购买次数 +1（Tkspd 只加等级，不加任何"数量"）
function ADL_buyTsOnce() {
	const cost = ADL_tsCost()
	const free = ADL_amFreeBuy()
	if (player.points.lt(cost)) return false        // 免费=不扣钱，但仍需买得起
	if (!free) player.points = player.points.sub(cost)
	addBuyables("a", 31, new Decimal(1))
	if (player.a) player.a.lastBuy = player.timePlayed || 0   // C3C
	return true
}

function ADL_buyTs() {
	if (!ADL_buyTsOnce()) return
	updateBuyableTemp("a")
}

// 【v0.1.92 恢复用于批量购买】免费模式二分跳级：找「按当前反物质能买得起的最高购买数」，一次设置到位。
// 价格随 pcs 单调上升（底数 >1），二分 O(log pcs)，替代逐次循环 2000 次——C10B 免费 + 自动 DB
// 每 0.05s 重置维度后要重新买满，逐次循环是掉帧主因。
// 口径：costAt(n) = 买「第 n+1 个」的价格（costpcs=n）。买得起第 n+1 个 ⟺ costAt(n) ≤ AM。
//   所以目标 pcs = 最大满足 costAt(n) ≤ AM 的 n 再加 1（买到第 n+1 个）。
// 前置必须用 ADL_canBuyDim/Ts 保证 AM ≥ 首价（历史 bug：AM=0 时二分仍买入）。
const ADL_FREE_MAX_BOUND = 1e6
function ADL_freeMaxPcs(costAt, curPcs) {
	const points = player.points
	const affordable = (n) => costAt(n).lte(points)
	let lo = Math.floor(curPcs)          // 已买 pcs：视为「买得起」的起点
	let hi = lo + 1
	// 前置 ADL_canBuyDim 已保证 affordable(curPcs)（能买下一级）；
	// 若 affordable(curPcs+1) 为 false → 只能买这一个 → 目标 pcs = curPcs+1
	if (!affordable(hi)) return lo + 1
	let guard = 0
	while (affordable(hi) && guard++ < 64 && hi < ADL_FREE_MAX_BOUND) {
		lo = hi
		hi = Math.min(hi * 2, ADL_FREE_MAX_BOUND + 1)
	}
	while (lo + 1 < hi) {
		const mid = Math.floor((lo + hi) / 2)
		if (affordable(mid)) lo = mid
		else hi = mid
	}
	return lo + 1                        // 目标 pcs = 最大可买的「第 n+1 个」
}

// 按钮「价格」一行：免费与非免费都与实际购买同源 —— ADL_dimCost(i) / ADL_tsCost() 本身
// 就是「买下一级」的价格（pricePcs = 当前 pcs，buyOnce 用同一个值扣费/判定）。
// 注意不要再 +1：曾按「当前 pcs + 1」显示，比实际购买价格贵一级，造成显示与实际不符。免费模式不扣费，价格仅作参考。
function ADL_displayDimCost(i) {
	return ADL_dimCost(i)
}
function ADL_displayTsCost() {
	return ADL_tsCost()
}

// refresh=false 供自动化批量调用：本 tick 末尾统一刷一次 tmp，避免每维各刷全层
function ADL_buyMaxTs(refresh = true) {
	if (!ADL_canBuyTs()) return false
	// 免费模式：二分跳级一次设置到位（O(log pcs)），避免逐次循环（见 ADL_buyMaxDim 注释）
	if (ADL_amFreeBuy()) {
		const cur = ADL_tsPcs().toNumber()
		const target = ADL_freeMaxPcs((n) => ADL_tsCost(n), cur)
		if (target <= cur) return false
		setBuyableAmount("a", 31, new Decimal(target))
		if (player.a) player.a.lastBuy = player.timePlayed || 0
		if (refresh) updateBuyableTemp("a")
		return true
	}
	let bought = false
	let guard = 0
	while (guard++ < ADL_BUYMAX_LIMIT && ADL_buyTsOnce()) bought = true
	if (refresh && bought) updateBuyableTemp("a")
	return bought
}

// 维度倍率分发：1..8 → 各自的 ADMult 函数
function ADL_dimMult(i) {
	if (ADL_c(6) && i >= 7) return new Decimal(0)   // C6C：A7D / A8D 倍率 ×0
	switch (i) {
		case 1: return ADL_A1Dmult()
		case 2: return ADL_A2Dmult()
		case 3: return ADL_A3Dmult()
		case 4: return ADL_A4Dmult()
		case 5: return ADL_A5Dmult()
		case 6: return ADL_A6Dmult()
		case 7: return ADL_A7Dmult()
		case 8: return ADL_A8Dmult()
	}
	return new Decimal(1)
}

// —— 产量 ——
// 单维产量（每秒）= 该维数量 × 该维 ADMult × 计数频率
function ADL_dimProd(i) {
	if (i < 1 || i > ADL_DIM_COUNT) return new Decimal(0)
	return ADL_dimAmt(i).times(ADL_dimMult(i)).times(ADL_tsMult())
}

// 主资源产量：A1D 生产反物质（mod.js 的 getPointGen 调它）
function ADL_pointGen() {
	return ADL_dimProd(1)
}

// 维度链：A2D→A1D … A8D→A7D。
// 每个维度的产量都吃自己的 ADMult 与计数频率；同一 tick 内先算完全部增量再统一累加，
// 避免"同 tick 连锁加速"（A8D 的产出不会在同一 tick 里又被 A7D 拿去生产）。
// 产出累加进**下一维的生产累积**（数量 = 有效购买数 + 生产累积，见 ADL_dimAmt）。
function ADL_produceDims(diff) {
	const step = new Decimal(diff)
	const gains = []
	for (let i = 2; i <= ADL_DIM_COUNT; i++) {
		if (ADL_c(13) && i % 2 === 0) continue   // C13C：偶数维度不产出
		const target = ADL_c(13) ? i - 2 : i - 1 // C13C：奇数维度链式生成 A3D→A1D 等
		if (target < 1) continue
		gains.push([target, ADL_dimProd(i).times(step)])
	}
	// C13C：A1D 仍产反物质（ADL_pointGen 走 ADL_dimProd(1)，无需改这里）
	for (let k = 0; k < gains.length; k++) ADL_addProdAmt(gains[k][0], gains[k][1])
}

// —— 价格分发 ——
// 每个维度有自己独立的价格函数，这里只做 1..8 → 对应函数的转发
function ADL_dimCost(i, rawPcs) {
	switch (i) {
		case 1: return ADL_A1Dcost(rawPcs)
		case 2: return ADL_A2Dcost(rawPcs)
		case 3: return ADL_A3Dcost(rawPcs)
		case 4: return ADL_A4Dcost(rawPcs)
		case 5: return ADL_A5Dcost(rawPcs)
		case 6: return ADL_A6Dcost(rawPcs)
		case 7: return ADL_A7Dcost(rawPcs)
		case 8: return ADL_A8Dcost(rawPcs)
	}
	return null
}

// 反物质超过无限门槛后，AD / Tickspeed 的购买不再消耗反物质（严格大于，等于门槛时仍照常扣费）。
// 里程碑「达成一次即锁存」：达标时写 player.adAmFree（根字段，跨本层重置保留）；
// 效果读标记而非当前数值，故本层（a）重置后仍生效，只在更高层（inf / NG）重置时清除。
function ADL_amFreeBuy() {
	if (!player.adAmFree && player.points.gt(ADL_INF_THRESHOLD)) player.adAmFree = true
	return player.adAmFree === true
}

function ADL_canBuyDim(i) {
	const cost = ADL_dimCost(i)
	if (cost === null) return false
	// 免费=不扣钱，但仍需「买得起」：反物质 ≥ 价格。否则按钮灰色、买满停在此级。
	return player.points.gte(cost)
}

// 买一次维度：扣钱 → 购买次数 +1（原生 addBuyables）。
// 数量不单独加：数量 = 有效购买数 + 生产累积，购买次数涨了，数量自然跟着涨。
// 单次购买（不刷 tmp）：买成功返回 true。供「买满」循环内部使用，避免每次购买都重算全层 tmp
function ADL_buyDimOnce(i) {
	const cost = ADL_dimCost(i)
	if (cost === null) return false
	const free = ADL_amFreeBuy()
	if (player.points.lt(cost)) return false        // 免费=不扣钱，但仍需买得起
	if (!free) player.points = player.points.sub(cost)
	addBuyables("a", ADL_dimBuyableId(i), new Decimal(1))
	if (player.a) player.a.lastBuy = player.timePlayed || 0   // C3C
	return true
}

function ADL_buyDim(i) {
	if (!ADL_buyDimOnce(i)) return
	updateBuyableTemp("a")
}

// refresh=false 供自动化批量调用：本 tick 末尾统一刷一次 tmp，避免每维各刷全层
function ADL_buyMaxDim(i, refresh = true) {
	if (!ADL_canBuyDim(i)) return false
	const id = ADL_dimBuyableId(i)
	// 免费模式（AM > 门槛，不扣钱）：二分找目标 pcs 一次写入，O(log pcs) 替代逐次循环。
	// C10B 下 DB 重置不清 AM → 免费 + 自动 DB 每 0.05s 买一次 → 维度反复从 0 买满，是掉帧主因。
	if (ADL_amFreeBuy()) {
		const cur = ADL_pcs("a", id).toNumber()
		const target = ADL_freeMaxPcs((n) => ADL_dimCost(i, n), cur)
		if (target <= cur) return false
		setBuyableAmount("a", id, new Decimal(target))
		if (player.a) player.a.lastBuy = player.timePlayed || 0   // C3C
		if (refresh) updateBuyableTemp("a")
		return true
	}
	// 非免费：逐次购买并扣累计价格（二分无法直接算累计扣费）
	let bought = false
	let guard = 0
	while (guard++ < ADL_BUYMAX_LIMIT && ADL_buyDimOnce(i)) bought = true
	if (refresh && bought) updateBuyableTemp("a")
	return bought
}

// —— 一键买满（所有维度 + Tickspeed）——
// 用引擎原生 `buyMaxBuyable(layer, id)`（js/utils.js:93）：它会转发到各购买项自己的 `buyMax`，
// 并在返回时刷新 tmp。DB / 星系是重置项，故意不含在内。
function ADL_canBuyMaxAny() {
	for (let i = 1; i <= ADL_DIM_COUNT; i++) {
		if (ADL_canBuyDim(i)) return true
	}
	return ADL_canBuyTs()
}

function ADL_buyMaxAll() {
	for (let i = 1; i <= ADL_DIM_COUNT; i++) buyMaxBuyable("a", ADL_dimBuyableId(i))
	buyMaxBuyable("a", 31)
}

// @@ [04] DS 献祭 @@
// ============================================================
// 维度献祭 / Dimensional Sacrifice / DS
//
//   · 效果：把第 1–7 反物质维度的**生产累积清零**（A8D 不受影响）
//   · 保留：A1D–A7D 的**购买次数不动**（价格不回落）
//           → 数量 = 有效购买数 + 生产累积，所以献祭后数量降到「有效购买数」
//   · 收益：DSMult = ( log10(A1D数量) ÷ 7 )^2，取献祭**前**的 A1D 数量
//   · 生效：A8Dmult × DSMult（只乘第 8 维倍率，见 ADL_A8Dmult）
//   · 条件：有 A8D（数量 > 0）且本次 DSMult > 当前 DSMult；不满足就是不能点，无额外提示
//
//   DSMult 存 player.a.dsMult（当前生效的献祭倍率，初值 **1**）；
//   初值必须为 1：DSMult 是乘在 A8Dmult 上的因子，若初值 0，A8D 在首次献祭前产量恒为 0，
//   而首次献祭又要求「倍率高于当前」，会死锁。取 1 也等价于"倍率 <1 的献祭永远不会被允许"。
//   A8D 上一维不存在，prod8 永远为 0，数量只由自己的有效购买数决定。
// ============================================================

const ADL_DS_LogDivisor = new Decimal(7)   // 公式里的 ÷7
const ADL_DS_Exponent = new Decimal(2)      // 公式里的 ^2

// 当前生效的献祭倍率（上一次献祭得到的值；没献祭过是 1）
function ADL_dsMult() {
	if (!player.a) return new Decimal(1)
	const v = player.a.dsMult
	return v === undefined ? new Decimal(1) : new Decimal(v)
}

// 本次献祭能拿到的倍率 = (log10(A1D数量) ÷ 7)^2
// 用献祭前的 A1D 数量算；A1D 数量为 0 时 log10 无意义，直接返回 0
function ADL_dsMultGain() {
	const amt = ADL_dimAmt(1)
	if (amt.lte(0)) return new Decimal(0)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（q^2 —— 有底数 q、指数是常量 2 → 归乘除）——
	const q = amt.log10().div(ADL_DS_LogDivisor)
	v = v.times(q.pow(ADL_DS_Exponent))
	if (ADL_ic(2)) v = v.times(ADL_dimAmt(1).pow(0.25))     // IC2C：×A1D^0.25
	if (ADL_icDone(2)) v = v.times(ADL_dimAmt(1).pow(0.02)) // IC2B：×A1D^0.02

	// —— 第三步：乘方（暂无）——

	return v
}

// 能否献祭：要有 A8D，且本次倍率严格高于当前倍率
function ADL_canSacrifice() {
	if (ADL_dimAmt(8).lte(0)) return false
	if (ADL_c(8)) return ADL_dsMultGain().gt(1)   // C8C：相乘制，只要本次获得倍率 >1 即可
	return ADL_dsMultGain().gt(ADL_dsMult())
}

// 执行献祭：记下新倍率 → 清空 A1D–A7D 的生产累积（购买次数保留）
function ADL_doSacrifice() {
	if (!ADL_canSacrifice()) return

	let gain = ADL_dsMultGain()
	// C8B：献祭倍率 × (1 + 献祭前 A8D 有效数量)^3（必须在清数量之前算）
	if (ADL_chDone(8)) gain = gain.times(ADL_dimAmt(8).add(1).pow(3))
	// C8C：现倍率 × 获得倍率（否则替换为本次获得倍率）
	if (ADL_c(8)) gain = ADL_dsMult().times(gain)

	if (ADL_c(8)) {
		// C8C：献祭重置所有维度 —— A1D–A8D 的购买次数 + 生产累积全清（A8D 也清）
		// Tkspd / DB / 星系 不在「维度」内，保持不动。gain 已在上面用献祭前的数据算好。
		for (let i = 1; i <= 8; i++) {
			if (!player.a) break
			player.a.buyables[ADL_dimBuyableId(i)] = new Decimal(0)
			player.a["prod" + i] = new Decimal(0)
		}
	} else if (!ADL_icDone(2)) {
		// 普通献祭：只清 A1D–A7D 生产累积；购买次数（→ 有效购买数 → 数量的一部分）不动，A8D 不动
		// IC2B：DS 不重置任何东西
		for (let i = 1; i <= 7; i++) {
			if (player.a) player.a["prod" + i] = new Decimal(0)
		}
	}

	player.a.dsMult = gain
	player.a.dsCount = new Decimal(player.a.dsCount || 0).add(1)
}

// @@ [05] 自动化（挑战解锁，NG 不重置） @@
// ============================================================
// 自动化：完成 C1B–C13B 时永久解锁对应开关。
//   · 解锁状态存 player.auto.owned，开关存 player.auto.enabled（auto 层不参与 NG 重置）
//   · 挑战的倍率奖励仍由 ADL_chDone() 提供，NG 后随 ch 层一起失效
//   · C1B–C8B 自动 A1D–A8D、C9B 自动 Tkspd、C10B 自动 DB、
//     C11B 自动 G、C12B 自动 TB、C13B 被动 IP
//   每 0.25 秒一轮；DB > TB > G 优先级，每轮只执行一个。
// ============================================================

const ADL_AUTO_INFO = {
	1:  { name: "自动购买 A1D",  desc: "每轮买满 A1D" },
	2:  { name: "自动购买 A2D",  desc: "每轮买满 A2D" },
	3:  { name: "自动购买 A3D",  desc: "每轮买满 A3D" },
	4:  { name: "自动购买 A4D",  desc: "每轮买满 A4D" },
	5:  { name: "自动购买 A5D",  desc: "每轮买满 A5D" },
	6:  { name: "自动购买 A6D",  desc: "每轮买满 A6D" },
	7:  { name: "自动购买 A7D",  desc: "每轮买满 A7D" },
	8:  { name: "自动购买 A8D",  desc: "每轮买满 A8D" },
	9:  { name: "自动购买 Tickspeed", desc: "每轮买满 Tickspeed" },
	10: { name: "自动维度提升",   desc: "可买时自动执行 DB" },
	11: { name: "自动星系",       desc: "可买时自动执行 G" },
	12: { name: "自动时间膨胀",   desc: "可买时自动执行 TB（优先于 G）" },
	13: { name: "被动 IP 生成",   desc: "每秒自动获得 IP（自动化，跨 NG 保留）" },
	14: { name: "自动维度献祭",   desc: "可献祭时自动执行 DS（IC2 奖励）" },
	101: { name: "自动 I1D", desc: "花 IP 买满 I1D" },
	102: { name: "自动 I2D", desc: "花 IP 买满 I2D" },
	103: { name: "自动 I3D", desc: "花 IP 买满 I3D" },
	104: { name: "自动 I4D", desc: "花 IP 买满 I4D" },
	105: { name: "自动 I5D", desc: "花 IP 买满 I5D" },
	106: { name: "自动 I6D", desc: "花 IP 买满 I6D" },
	107: { name: "自动 I7D", desc: "花 IP 买满 I7D" },
	108: { name: "自动 I8D", desc: "花 IP 买满 I8D" },
}
const ADL_AUTO_IDS = { 9: "ts", 10: "db", 11: "g", 12: "tb", 13: "ip", 14: "ds" }
const ADL_AUTO_CLICK_IDS = [0, 62, 63, 71, 72, 73, 81, 82, 83]   // 101–108 的 clickable id

// 挑战序号 → 自动化 key
function ADL_autoId(n) {
	if (n >= 1 && n <= 8) return "a" + n
	if (n >= 101 && n <= 108) return "i" + (n - 100)
	return ADL_AUTO_IDS[n] || ""
}

// 解锁来源：1–13 = 普通挑战；14 = IC2（自动 DS）；101–108 = IC1–IC8
function ADL_autoDone(n) {
	if (n === 14) return ADL_icDone(2)
	if (n >= 101 && n <= 108) return ADL_icDone(n - 100)
	return ADL_chDone(n)
}

// 自动化开关在 auto 层的 clickable id
function ADL_autoClickId(n) {
	if (n === 14) return 61
	if (n >= 101 && n <= 108) return ADL_AUTO_CLICK_IDS[n - 100]
	return ADL_chId(n)
}

// 完成挑战时调用：永久登记解锁（NG 清 ch 层也不会掉）
function ADL_unlockAuto(n) {
	const id = ADL_autoId(n)
	if (!id || !player.auto) return
	if (!player.auto.owned) player.auto.owned = {}
	if (!player.auto.enabled) player.auto.enabled = {}
	if (!player.auto.owned[id]) {
		player.auto.owned[id] = 1
		if (player.auto.enabled[id] === undefined) player.auto.enabled[id] = 1   // 默认开
	}
}

// 已解锁判定；顺带把「挑战已完成但还没登记」的旧存档补上
function ADL_autoOwned(n) {
	const id = ADL_autoId(n)
	if (!id || !player.auto) return false
	if (player.auto.owned && player.auto.owned[id]) return true
	if (ADL_autoDone(n)) {
		ADL_unlockAuto(n)
		return true
	}
	return false
}

function ADL_autoActive(n) {
	if (!ADL_autoOwned(n)) return false
	return player.auto.enabled[ADL_autoId(n)] !== 0
}

function ADL_toggleAuto(n) {
	if (!ADL_autoOwned(n)) return
	const id = ADL_autoId(n)
	player.auto.enabled[id] = player.auto.enabled[id] === 0 ? 1 : 0
}

// 自动化开关：id 用对应挑战 id，让引擎按 3 列排版（11–13 / 21–23 / 31–33 / 41–43 / 51）
function ADL_autoClickable(n) {
	const info = ADL_AUTO_INFO[n]
	const src = n === 14 ? "IC2" : (n >= 101 ? "IC" + (n - 100) : "c" + n)
	return {
		title: info.name,
		unlocked() { return ADL_autoOwned(n) },
		canClick() { return ADL_autoOwned(n) },
		display() { return ADL_autoActive(n) ? "已开启" : "已关闭" },
		tooltip() {
			return info.desc + "<br>来源：完成 " + src +
				"<br>解锁永久保留（NG 不清）；挑战倍率奖励 NG 后失效。"
		},
		onClick() { ADL_toggleAuto(n) },
		style() { return { "height": "70px", "font-size": "12px" } },
	}
}

const ADL_AUTO_INTERVAL = 0.05       // 重置类 / DS / ID 自动化的检查间隔（秒）
const ADL_AUTO_RESET_LIMIT = 1000    // 单轮 DB/TB/G 每种最多购买次数（防死循环）

function ADL_autoTick(diff) {
	if (!player.a) return
	// IC2C：只能自动献祭，间隔 = 0.2 × max(1, DS次数) 秒（其它自动化全部停摆）
	if (ADL_ic(2)) {
		player.a.ic2Timer = (player.a.ic2Timer || 0) + diff
		const interval = new Decimal(0.2).times(new Decimal(1).max(player.a.dsCount || 0)).toNumber()
		if (player.a.ic2Timer >= interval) {
			player.a.ic2Timer = 0
			ADL_doSacrifice()
		}
		return
	}

	// 维度 / Tkspd 买满：每帧执行，本 tick 末尾统一刷一次 tmp（各维传 refresh=false）
	let autoBought = false
	for (let i = 1; i <= 8; i++) {
		if (ADL_autoActive(i) && ADL_buyMaxDim(i, false)) autoBought = true
	}
	if (ADL_autoActive(9) && ADL_buyMaxTs(false)) autoBought = true
	if (autoBought) updateBuyableTemp("a")

	player.a.autoTimer = (player.a.autoTimer || 0) + diff
	if (player.a.autoTimer < ADL_AUTO_INTERVAL) return
	player.a.autoTimer -= ADL_AUTO_INTERVAL

	// DB / TB / G：按 G > TB > DB 优先级，各自买到买不起为止。
	// 购买会重置维度（G 还清 DB/TB，TB 清 DB），所以高优先级买成就轮不到低优先级。
	const resetAuto = [
		[11, ADL_canBuyG, ADL_buyG],
		[12, ADL_canBuyTB, ADL_buyTB],
		[10, ADL_canBuyDB, ADL_buyDB],
	]
	for (const [id, can, buy] of resetAuto) {
		if (!ADL_autoActive(id)) continue
		let guard = 0
		while (guard++ < ADL_AUTO_RESET_LIMIT && can()) buy()
	}

	// IC2B：自动 DS（可献祭时执行一次）
	if (ADL_autoActive(14) && ADL_canSacrifice()) ADL_doSacrifice()

	// IC1B–IC8B：自动 I1D–I8D（花 IP 买满，单维每 tick 上限 1000 次）
	for (let i = 1; i <= 8; i++) {
		if (!ADL_autoActive(100 + i)) continue
		let guard = 0
		while (ADL_buyId(i) && guard++ < 1000) { /* 买满 */ }
	}
}

// @@ [06] DB 提升 @@
// ============================================================
// 维度提升 / Dimension Boost / DB
//
//   · 重置范围：**所有维度 + Tickspeed + 反物质 + DSMult**
//       维度：A1D–A8D 的购买次数与生产累积都清 → 数量归零、价格回到 Startcost
//       Tkspd：购买次数清零
//       反物质：归 0（由 ADL_antiStall 保底补到能买 1 个 A1D，见下）
//       DSMult：回到初值 1（献祭倍率不跨 DB）
//   · 保留：DB 自己的购买次数（→ DBMult）、TB 次数、星系次数、dsCount
//   · 收益：DBMult = MultpP^effpcs（DB 的有效购买数）
//   · 生效：ADMult × DBMult（8 个维度的倍率全部乘上，见各 ADL_A<n>Dmult）
//   · 花费：**A8D**（不是反物质）。数量 ≥ DBcost 才能买
//   · 价格：DBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
//       线性项与平方项都用**价格购买数**（pricePcs）；Scalebase 0.1
// ============================================================

const ADL_DB_BUYABLE_ID = 32          // 购买项 id（与 Tkspd 的 31 同一行）
const ADL_DB_MultpP = new Decimal(3)
const ADL_DB_Startcost = new Decimal(2)
const ADL_DB_Basecost = new Decimal(1.25)
const ADL_DB_Scalebase = new Decimal(0.2)

// DBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
function ADL_dbCost() {
	const costpcs = ADL_pricePcs("a", ADL_DB_BUYABLE_ID)

	// —— 第一步：加减（三项相加；平方项里的乘与幂都是「加减来源的内部构成」→ 全归加减）——
	let v = new Decimal(0).add(ADL_DB_Startcost.add(ADL_DB_Basecost.times(ADL_chDone(6) ? 0.95 : 1).times(costpcs)))   // C6B：Basecost ×0.95
	v = v.add(ADL_DB_Scalebase.times(costpcs).pow(2))

	// —— 第二步：乘除 ——
	v = v.times(ADL_c(6) ? 2 : 1)   // C6C：价格 ×2（界面/门槛/扣款统一读这里）

	// —— 第三步：乘方（暂无）——

	return v
}

// DBMult = MultpP^effpcs（乘在所有维度倍率上）
function ADL_dbMult() {
	const effpcs = ADL_effPcs("a", ADL_DB_BUYABLE_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（底数 = DBMultpP × IPB1.1 效果；有底数的幂归乘除）——
	v = v.times(ADL_DB_MultpP.times(ADL_ipb11Effect()).pow(effpcs))

	// —— 第三步：乘方（暂无）——

	return v
}

// 花的是 A8D（C6C 改吃 A6D）；C8C 中 DB 失效
function ADL_canBuyDB() {
	if (ADL_c(8)) return false
	const need = ADL_c(6) ? 6 : 8
	return ADL_dimAmt(need).gte(ADL_dbCost())
}

// —— a 层的重置（DB / 星系 / TB 共用）——
// 用引擎原生 `layerDataReset(layer, keep)`（js/game.js:140）：
//   · 148 行 Vue.set 把 buyables 换成**新对象**，153 行 layOver 只覆盖新对象，
//     158–160 行再把 keep 里存的**旧对象引用**装回 → keep:["buyables"] 能原生保留全部购买次数（已达成效果）。
//   · dsCount 是 startData 字段（row1.js:67），必须一起 keep，否则会被 layOver 复原成 0。
//   · 引擎没有「只保留某几个 buyable」的原生 API，所以保留全部后，再用原生 setBuyableAmount
//     把本次重置范围内、不该留的 id 清零（js/utils/easyAccess.js:37）。
// 反物质不归 layerDataReset 管（本层 startData 没有 points），手动归 0，由 ADL_antiStall 兜底补回。
// a 层 buyable 的**数字** id（引擎会往 buyables 对象注入 layer/rows/cols 等非数字键，
// 必须滤掉——旧版 Number("rows")=NaN 会让 setBuyableAmount 在 buyables 上塞 "NaN" 垃圾键）
function ADL_aBuyableIds() {
	const out = []
	const def = layers && layers.a && layers.a.buyables
	if (!def) return out
	for (const id in def) {
		if (!/^\d+$/.test(id)) continue
		out.push(Number(id))
	}
	return out
}

// a 层重置（DB / 星系 / TB 共用）。keepBuyableIds = 要保留次数的 buyable id（1–3 个）。
// 用引擎原生 layerDataReset 复用旧 buyables 对象（快路径，避免 layOver 深拷贝），再逐个清零不在 keep 里的 id。
function ADL_resetLayerA(keepBuyableIds, keepAM) {
	// keep milestones / infTimer / peakDimBoost：C3B 的「本次无限秒数」与 C13B 的「本次无限 DB 峰值」跨普通重置保留；
	//   只有无限重置 / 挑战进出走 ADL_resetInfTimer() 才清零
	// keep buyables：复用旧对象（引擎快路径），下面只清零本次重置范围内的 id
	layerDataReset("a", ["buyables", "dsCount", "milestones", "infTimer", "peakDimBoost"])

	const ids = ADL_aBuyableIds()
	for (let i = 0; i < ids.length; i++) {
		if (keepBuyableIds.indexOf(ids[i]) >= 0) continue
		setBuyableAmount("a", ids[i], new Decimal(0))
	}

	if (!keepAM) player.points = new Decimal(0)
	updateBuyableTemp("a")
}

// DB 的重置范围：所有维度 + Tkspd + 反物质 + DSMult
// 保留：DB 自己的次数（32）、TB 次数（34）、星系次数（33）、献祭次数（dsCount）
function ADL_doDBReset() {
	// C13B：追踪本次无限期间 DB 峰值（在重置前取，清 a 层后读不到）
	const dbNow = ADL_pcs("a", ADL_DB_BUYABLE_ID)
	if (player.a && dbNow.gt(player.a.peakDimBoost || 0)) player.a.peakDimBoost = dbNow
	// DB 不重置 TB：TB 次数随 DB / G 一起保留
	ADL_resetLayerA([ADL_DB_BUYABLE_ID, ADL_TB_BUYABLE_ID, ADL_G_BUYABLE_ID], ADL_chDone(10))   // C10B：只 DB 保留 AM
}

// 买一次 DB：扣 A8D → DB 购买次数 +1（→ DBMult）→ 重置所有维度 / Tkspd / 反物质 / DSMult
// 注：A8D 随后也会被重置清零（"重置所有维度"），所以扣款的实际效果等价于"门槛检查"；
//     这里仍然先扣，是为了语义完整、以及以后若把 A8D 排除出重置范围时行为仍然正确。
function ADL_buyDB() {
	if (!ADL_canBuyDB()) return
	const cost = ADL_dbCost()
	setBuyableAmount("a", ADL_dimBuyableId(ADL_c(6) ? 6 : 8), ADL_dimAmt(ADL_c(6) ? 6 : 8).sub(cost))
	addBuyables("a", ADL_DB_BUYABLE_ID, new Decimal(1))
	// 不在这里刷 tmp：紧接着的 ADL_doDBReset → ADL_resetLayerA 末尾已刷一次，
	// 买前那次是重复的（自动 DB 高频触发时白白多刷一遍全层 tmp）。ADL_dimAmt 走 player 不依赖 tmp。
	ADL_doDBReset()
}

// @@ [07] 星系 G @@
// ============================================================
// 星系 / Galaxy / G
//
//   · 重置范围：**反物质维度（A1D–A8D，购买次数 + 生产累积） + Tickspeed + DS + DB**
//       DS：dsMult 归 1（献祭次数 dsCount 只统计，保留）
//       DB：购买次数归 0 → DBMult 归 1
//       反物质：归 0（由 ADL_antiStall 补回能买 1 个 A1D 的钱，不会死锁）
//   · 保留：星系自己的购买次数、反物质
//   · 花费：**A8D**（与 DB 同）；A8D 数量 ≥ Gcost 才能买
//   · 价格：Gcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
//       4.1 + 4.5 × costpcs + (0.8 × costpcs)^2  (Startcost 4.1 / Basecost 4.5 / Scalebase 0.8)
//       两项都用**价格购买数**（与 DB 同口径；当前 pricePcs = pcs，数值无差别）
//   · 效果（没有 MultpP）：
//       Geffect1 = 0.015 × (1 + G)^1.5
//       Geffect2 = 1.01^G
//       Tkspd_upg_effect = (TkspdMultP + Geffect1) × Geffect2     ← TkspdMultP = 1.13
//       Tkspd 效果 = Tkspd_upg_effect ^ (Tkspd 的有效购买数)
// ============================================================

const ADL_G_BUYABLE_ID = 33          // 购买项 id（第 3 行：31 Tkspd / 32 DB / 33 星系）
const ADL_G_Startcost = new Decimal(4.1)
const ADL_G_Basecost = new Decimal(4.5)
const ADL_G_Scalebase = new Decimal(0.8)
const ADL_G_Eff1Coef = new Decimal(0.015)  // Geffect1 的系数
const ADL_G_Eff1Exp = new Decimal(1.5)   // Geffect1 的指数 (1+G)^1.5
const ADL_G_Eff2Base = new Decimal(1.01)   // Geffect2 的底数

// 星系数量（效果读有效购买数；当前 effPcs = pcs）
function ADL_gPcs() {
	return ADL_effPcs("a", ADL_G_BUYABLE_ID)
}

// Gcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
function ADL_gCost() {
	const costpcs = ADL_pricePcs("a", ADL_G_BUYABLE_ID)

	// —— 第一步：加减（三项相加；平方项里的乘与幂都是「加减来源的内部构成」→ 全归加减）——
	let v = new Decimal(0).add(ADL_G_Startcost.add(ADL_G_Basecost.times(ADL_chDone(6) ? 0.95 : 1).times(costpcs)))   // C6B：Basecost ×0.95
	v = v.add(ADL_G_Scalebase.times(costpcs).pow(2))

	// —— 第二步：乘除 ——
	v = v.times(ADL_c(6) ? 2 : 1)   // C6C：价格 ×2

	// —— 第三步：乘方（暂无）——

	return v
}

// Geffect1 = 0.015 × (1 + G)^1.5
function ADL_geffect1() {
	let G = ADL_gPcs()
	if (ADL_c(11)) G = G.times(0.2)   // C11C：计算加成时 G ×0.2

	// —— 第一步：加减（系数 0.015 + C11B 的 0.005；底数 1 + G）——
	let v = new Decimal(1)
	let coef = ADL_G_Eff1Coef.add(ADL_chDone(11) ? 0.005 : 0)   // C11B：系数 +0.005
	let base = new Decimal(1).add(G)

	// —— 第二步：乘除（(1+G)^1.5 是「作用于该因子的乘方」→ 归乘除）——
	v = v.times(coef.times(base.pow(ADL_G_Eff1Exp)))

	// —— 第三步：乘方（暂无：没有「对最终结果」的乘方）——

	return v
}

// Geffect2 = 1.01^G
function ADL_geffect2() {
	let G = ADL_gPcs()
	if (ADL_c(11)) G = G.times(0.2)   // C11C

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（1.01^G —— 有底数 1.01、指数是星系数 → 归乘除）——
	v = v.times(ADL_G_Eff2Base.add(ADL_icDone(3) ? 0.005 : 0).pow(G))

	// —— 第三步：乘方（暂无）——

	return v
}

// Tkspd_upg_effect = (TkspdMultP + Geffect1) × Geffect2
function ADL_tsUpgEffect() {
	// —— 第一步：加减 ——
	let v = new Decimal(0).add(ADL_Tkspd_MultpP.add(ADL_chDone(9) ? 0.01 : 0).add(ADL_geffect1()))   // C9B：MultpP +0.01

	// —— 第二步：乘除 ——
	v = v.times(ADL_geffect2())
	if (ADL_ic(3)) v = v.times(new Decimal(1.1).pow(ADL_gPcs()))   // IC3C：×1.1^G

	// —— 第三步：乘方（在 ADL_tsMult 里对 effpcs 做）——

	return v
}

// 花的是 A8D（C6C 改吃 A6D）；C8C 中星系失效
function ADL_canBuyG() {
	if (ADL_c(8)) return false
	const need = ADL_c(6) ? 6 : 8
	return ADL_dimAmt(need).gte(ADL_gCost())
}

// 星系的重置范围：所有维度 + Tkspd + DS + DB + 反物质
// 保留：星系自己的次数（33）、献祭次数（dsCount）
function ADL_doGalaxyReset() {
	ADL_resetLayerA([ADL_G_BUYABLE_ID])
}

// 买一次星系：扣 A8D → 星系次数 +1 → 重置维度 / Tkspd / DS / DB / **TB**（反物质与星系次数保留）
function ADL_buyG() {
	if (!ADL_canBuyG()) return
	const cost = ADL_gCost()
	setBuyableAmount("a", ADL_dimBuyableId(ADL_c(6) ? 6 : 8), ADL_dimAmt(ADL_c(6) ? 6 : 8).sub(cost))
	addBuyables("a", ADL_G_BUYABLE_ID, new Decimal(1))
	// tmp 刷新交给 ADL_doGalaxyReset → ADL_resetLayerA（避免重复刷全层）
	ADL_doGalaxyReset()
}

// @@ [08] TB 计数频率强化 @@
// ============================================================
// 计数频率强化 / Tickspeed Boost / TB
//
//   · 解锁：达成「1 NG 点」里程碑后才出现（ADL_ngMilestone1()）
//   · 花费：**A8D**（数量 ≥ TBcost），与 DB / 星系同一套重置价格公式
//       TBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
//       Startcost 3 / Basecost 2 / Scalebase 0.4
//   · 重置范围：**DB 及 DB 之前的一切** —— 维度（购买次数 + 生产累积）、Tkspd、DS、DB 次数、反物质归 0；
//       保留 TB 自己、星系、献祭次数。→ 层级顺序：DS < DB < TB < 星系
//   · **会被星系（G）重置**（G 的重置范围含 TB）
//   · **没有 MultpP**；效果直接加在「Tkspd 的有效购买数」上：
//       第一效果 = 4 × TB 有效购买数
//       第二效果 = 10 × (TB 有效购买数)^0.75
//       Tkspd 效果 = Tkspd_upg_effect ^ (Tkspd 有效购买数 + 第一效果 + 第二效果)
// ============================================================

const ADL_TB_BUYABLE_ID = 34          // 购买项 id（页面排在 DB 32 与星系 33 之间）
const ADL_TB_Startcost = new Decimal(3)
const ADL_TB_Basecost = new Decimal(2)
const ADL_TB_Scalebase = new Decimal(0.4)
const ADL_TB_Eff1Coef = new Decimal(4)     // 第一效果系数
const ADL_TB_Eff2Coef = new Decimal(10)    // 第二效果系数
const ADL_TB_Eff2Exp = new Decimal(0.75)    // 第二效果的指数

function ADL_tbPcs() {
	return ADL_pcs("a", ADL_TB_BUYABLE_ID)
}

// inf 层里程碑 12：TB 购买数达到 30 后，TB 重置保留反物质数量。
// 锁存标记 adTbKeepAM 存 player 根字段（TB 次数会被星系 / 无限重置清零，故必须锁存）；NG 重置时清。
const ADL_TB_KEEP_AM_THRESHOLD = new Decimal(30)
function ADL_tbKeepAM() {
	if (!player.adTbKeepAM && ADL_tbPcs().gte(ADL_TB_KEEP_AM_THRESHOLD)) player.adTbKeepAM = true
	return player.adTbKeepAM === true
}

// TB 有效购买数（效果读它；当前 = pcs）
function ADL_tbEffPcs() {
	return ADL_effPcs("a", ADL_TB_BUYABLE_ID)
}

// TBcost = Startcost + Basecost × costpcs + (Scalebase × costpcs)^2
function ADL_tbCost() {
	const costpcs = ADL_pricePcs("a", ADL_TB_BUYABLE_ID)

	// —— 第一步：加减（三项相加；平方项里的乘与幂都是「加减来源的内部构成」→ 全归加减）——
	let v = new Decimal(0).add(ADL_TB_Startcost.add(ADL_TB_Basecost.times(ADL_chDone(6) ? 0.95 : 1).times(costpcs)))   // C6B：Basecost ×0.95
	v = v.add(ADL_TB_Scalebase.times(costpcs).pow(2))

	// —— 第二步：乘除（暂无）——

	// —— 第三步：乘方（暂无）——

	return v
}

// 第一效果 = 4 × TB 有效购买数
function ADL_tbEff1() {
	if (ADL_c(12)) return new Decimal(0)   // C12C：第一效果失效
	const tb = ADL_tbEffPcs()

	// —— 第一步：加减（TB 第一效果的系数：4 + IU1.3 的 2）——
	let v = new Decimal(1)
	let coef = ADL_TB_Eff1Coef.add(ADL_iu13TBExtra())   // IU1.3：系数 +2

	// —— 第二步：乘除 ——
	v = v.times(coef.times(tb))

	// —— 第三步：乘方（暂无）——

	return v
}

// 第二效果 = 10 × (TB 有效购买数)^0.75
function ADL_tbEff2() {
	const tb = ADL_tbEffPcs()

	// —— 第一步：加减（第二效果的系数：10 − C12C 的 6）——
	let v = new Decimal(1)
	let coef = ADL_TB_Eff2Coef.sub(ADL_c(12) ? 6 : 0)   // C12C：系数 −6

	// —— 第二步：乘除（TB^0.75 是「作用于该因子的乘方」→ 归乘除）——
	v = v.times(coef.times(tb.pow(ADL_TB_Eff2Exp)))

	// —— 第三步：乘方（暂无：没有「对最终结果」的乘方）——

	return v
}

// 总效果（按钮上显示的就是它）：第一效果 + 第二效果 = 加给 Tkspd 有效购买数的量
function ADL_tbEffect() {
	return ADL_tbEff1().add(ADL_tbEff2())
}

// Tkspd 的效果指数 = 自己买的数量 + TB 的总效果
function ADL_tsEffPcs() {
	let v = ADL_effPcs("a", 31).add(ADL_tbEffect())
	if (ADL_c(9)) v = v.times(0.5)   // C9C：有效购买数 ×0.5（不取整）
	if (ADL_ic(3)) v = v.pow(0.75)   // IC3C：有效数量 ^0.75
	return v
}

function ADL_canBuyTB() {
	if (!ADL_ngMilestone1()) return false
	return ADL_dimAmt(8).gte(ADL_tbCost())
}

// 单次购买（不刷 tmp）：扣 A8D → TB 次数 +1
function ADL_buyTBOnce() {
	if (!ADL_canBuyTB()) return false
	setBuyableAmount("a", ADL_dimBuyableId(8), ADL_dimAmt(8).sub(ADL_tbCost()))
	addBuyables("a", ADL_TB_BUYABLE_ID, new Decimal(1))
	return true
}

function ADL_buyTB() {
	if (!ADL_buyTBOnce()) return
	// tmp 刷新交给 ADL_doTBReset → ADL_resetLayerA（避免重复刷全层）
	ADL_doTBReset()
}

// TB 的重置范围：DB 及 DB 之前的一切；保留 TB 自己、星系、献祭次数
function ADL_doTBReset() {
	// C12B：TB 保留 DB 数量（其它重置照旧：清维度 / Tkspd / DS / 反物质）
	const keep = [ADL_TB_BUYABLE_ID, ADL_G_BUYABLE_ID]
	if (ADL_chDone(12)) keep.push(ADL_DB_BUYABLE_ID)
	// inf 层里程碑 12：TB 购买数达到 30 后，TB 重置保留反物质数量（与 C12B 保留 DB 可叠加）
	ADL_resetLayerA(keep, ADL_tbKeepAM())
}

// @@ [09] PU 永久升级 @@
// ============================================================
// 永久升级 / Permanent Upgrade / PU
//
//   PU0.1（升级 id 11，价格 1e69 反物质）
//       效果：所有维度的倍率 × (1 + 0.25 × 自己的有效购买数)^2 × (1 + 0.1 × 总有效购买数)
//       「自己的」= 该维度自己的 effPcs（A1D 用 A1D 的、A8D 用 A8D 的）
//   PU0.2（升级 id 12，价格 1.79e308 反物质）
//       效果：所有反物质维度的倍率 × (log10(历史最高反物质))^0.75
//       倍率写在按钮描述里（随历史最高反物质实时变）
//
//   买一次永久生效：存档在 player.pu.upgrades（引擎原生 upgrades 数组），
//   而 DB / 星系等重置只动 a 层（layerDataReset("a")）→ PU 的购买状态不会被清。
//   花费走引擎原生 currencyInternalName: "points"，即 player.points（反物质）。
//   历史最高反物质存 player.maxPoints —— player 根字段（mod.js 的 addedPlayerData），
//   不属于任何层，所以任何 layerDataReset 都碰不到它。
// ============================================================

const ADL_PU_UPG_PU11 = 11
const ADL_PU_UPG_PU12 = 12
const ADL_PU_UPG_PU21 = 21          // PU1.1：解锁第 0 反物质维度 A0D
const ADL_PU11_Price = new Decimal("1e69")
const ADL_PU12_Price = new Decimal("1.79e308")
const ADL_PU21_Price = new Decimal("1e85")   // PU1.1：1e85 IP（花 player.inf.points）
const ADL_PU11_Coef = new Decimal(0.25)     // (1 + 0.25 × effpcs)
const ADL_PU11_Exp = new Decimal(2)        // ^2
const ADL_PU11_TotalCoef = new Decimal(0.1)  // 1 + 0.1 × 同种维度的总有效购买数
const ADL_PU12_Exp = new Decimal(0.75)      // (log10(历史最高反物质))^0.75

// —— PU 显示名（PU1.1/1.2 → PU0.1/0.2，PU2.1/2.2 → PU1.1/1.2）——
// 只改显示名，**存档 id 与函数名一律不动**（player.pu.upgrades 里存的是 11/12/21/22）：
//   id 11 = PU0.1（原名 PU1.1，效果函数 ADL_pu11Mult）  ← 函数名保留历史命名，勿改，会牵连 8 个维度倍率
//   id 12 = PU0.2（原名 PU1.2，效果函数 ADL_pu12Effect / ADL_pu12Mult）
//   id 21 = PU1.1（已实装：花 1e85 IP 解锁 A0D；ADL_a0Unlocked / ADL_a0Amt / ADL_a0Mult）
//   id 22 = PU1.2（占位，价格/效果待 YG 给定）
const ADL_PU_DISPLAY_NAMES = { "11": "PU0.1", "12": "PU0.2", "21": "PU1.1", "22": "PU1.2" }

function ADL_puDisplayName(id) {
	const k = String(id)
	return ADL_PU_DISPLAY_NAMES[k] || ("PU" + k)
}

// 买过某个 PU 没有（存档里可能是数字也可能是字符串，统一按字符串比）
function ADL_puHas(id) {
	if (!player.pu || !Array.isArray(player.pu.upgrades)) return false
	for (let i = 0; i < player.pu.upgrades.length; i++) {
		if (String(player.pu.upgrades[i]) === String(id)) return true
	}
	return false
}

// —— 历史最高反物质（player 根字段，永不重置）——
function ADL_maxPoints() {
	if (!player || player.maxPoints === undefined) return new Decimal(0)
	return new Decimal(player.maxPoints)
}

// 每 tick 在 a 层 update() 里调用：只涨不跌
function ADL_trackMaxPoints() {
	if (!player || !player.points) return
	if (player.points.gt(ADL_maxPoints())) player.maxPoints = new Decimal(player.points)
}

// 同种维度的总有效购买数（「有效」= effPcs）
// 目前只有反物质维度这一种 → A1D–A8D 的 effPcs 全部相加；以后有了别的维度族再加分支
function ADL_dimTotalEffPcs() {
	let total = new Decimal(0)
	for (let i = 1; i <= ADL_DIM_COUNT; i++) {
		total = total.add(ADL_effPcs("a", ADL_dimBuyableId(i)))
	}
	return total
}

// 8 个无限维度（ID1–ID8，buyable 21–28）的有效购买数总和（供 PU0.1 全体项用）
function ADL_idTotalEffPcs() {
	let total = new Decimal(0)
	for (let i = 1; i <= 8; i++) {
		total = total.add(ADL_effPcs("inf", 20 + i))
	}
	return total
}

// PU0.1 的第二项：1 + 0.1 × 同种维度的总有效购买数
// （8 个反物质维度共用这一项；没买 PU0.1 时也要能算，供界面显示用）
function ADL_pu11AllFactor() {
	const total = ADL_dimTotalEffPcs()

	// —— 第一步：加减（1 + 0.1 × 总有效数，乘法在加数里）——
	const v = new Decimal(1).add(ADL_PU11_TotalCoef.times(total))

	return v
}

// PU0.1：所有维度的倍率 × (1 + 0.25 × 自己的有效购买数)^2 × (1 + 0.1 × 同种维度的总有效购买数)
function ADL_pu11Mult(i) {
	if (!ADL_puHas(ADL_PU_UPG_PU11)) return new Decimal(1)

	const effpcs = ADL_effPcs("a", ADL_dimBuyableId(i))

	// —— 第一步：加减（自己那项：1 + 0.25 × 自己的 effpcs）——
	let v = new Decimal(1)
	const selfBase = new Decimal(1).add(ADL_PU11_Coef.times(effpcs))

	// —— 第二步：乘除（selfBase^2 是「作用于该因子的乘方」→ 归乘除；全体那项也是乘除）——
	v = v.times(selfBase.pow(ADL_PU11_Exp))
	v = v.times(ADL_pu11AllFactor())

	// —— 第三步：乘方（暂无：没有「对最终结果」的乘方）——

	return v
}

// PU0.1 对无限维度：与反物质维度同款两项 —— (1+0.25×该ID effpcs)^2 × (1+0.1×8个ID effpcs总和)
// 需买 PU0.1；系数沿用 ADL_PU11_* 常量，8 个 ID 共用同一个全体项。
function ADL_pu11IdMult(i) {
	if (!ADL_puHas(ADL_PU_UPG_PU11)) return new Decimal(1)
	if (i < 1 || i > 8) return new Decimal(1)

	const effpcs = ADL_effPcs("inf", 20 + i)
	const selfBase = new Decimal(1).add(ADL_PU11_Coef.times(effpcs))
	const allBase = new Decimal(1).add(ADL_PU11_TotalCoef.times(ADL_idTotalEffPcs()))

	return selfBase.pow(ADL_PU11_Exp).times(allBase)
}

// PU0.2 的「效果值」= (log10(历史最高反物质))^0.75（不管买没买，按钮上显示的就是这个数）
function ADL_pu12Effect() {
	const best = ADL_maxPoints()
	if (best.lte(0)) return new Decimal(0)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（(log10(历史最高反物质))^0.75 —— 有底数（log10 的结果）、指数 0.75 → 归乘除）——
	v = v.times(best.log10().pow(ADL_PU12_Exp))

	// —— 第三步：乘方（暂无）——

	return v
}

// PU0.2：所有反物质维度的倍率 × (log10(历史最高反物质))^0.75（没买则 ×1）
function ADL_pu12Mult() {
	if (!ADL_puHas(ADL_PU_UPG_PU12)) return new Decimal(1)
	return ADL_pu12Effect()
}

// @@ [10] 保底 Anti-stall @@
// ============================================================
// 保底 / Anti-stall
//
//   条件：**没有 A1D（数量 = 0）且反物质不足以买 1 个 A1D**
//   动作：把反物质补到正好能买 1 个 A1D 的价格（不做别的，玩家仍需自己点）
//
//   用途：DB 会把反物质归 0、维度全清，没有它就会卡死在"没钱也没产量"。
//   每 tick 在 a 层 update() 里先跑，所以任何清零后最多一帧就恢复。
// ============================================================
function ADL_antiStall() {
	if (!player.a) return
	if (ADL_dimAmt(1).gt(0)) return          // 还有 A1D 就不干预
	const cost = ADL_A1Dcost()
	if (player.points.lt(cost)) player.points = cost
}

// @@ [11] NG / 里程碑 / Nerf @@
// ============================================================
// 新游戏 / New Game / NG
//
//   收益：每次 NG 重置 **+1 个 NG 点**（ADL_NG_GAIN = 1，不是公式；YG 原话「获得一个NG点」）
//   重置范围：**只保留** 统计（stat）/ 永久升级（pu）/ 新游戏（ng），
//             其余所有已注册层（反物质 a、挑战 ch、无限 inf、复制品 rep、无限挑战 ic、自动化 auto）
//             一律用引擎原生 `layerDataReset` 复原到各自 startData()。
//   反物质 player.points 不属于任何层数据，单独归 0；下一 tick 由 ADL_antiStall 补回 1 个 A1D 的价钱。
//   player 根字段（timePlayed / maxPoints）与调试用的 player.devSpeed 不归任何层管 → 天然保留。
//
//   NG 点是 ng 层的原生重置资源 player.ng.points（ng 为 type:"static"）：
//   收益由引擎 doReset("ng") 调 addPoints 入账（game.js:165），范围重置放在 ng.onPrestige；
//   只有 NG 自己会重置本层，所以 NG 点永不因其它重置减少。
//   **门槛**：已购买 PU 数 ≥ 需求数；需求数初值 = 当前已解锁 PU 数，每次 NG 后 += 本次新解锁的 PU 数。
// ============================================================

const ADL_NG_GAIN = new Decimal(1)                       // 每次 NG 重置获得的 NG 点
const ADL_NG_KEEP_LAYERS = ["stat", "pu", "ng", "auto"]          // 只保留这四层

// NG 点（ng 层原生资源 player.ng.points，初值 0；永不因其它重置减少）
// 兼容未跑过 fixOldSave 迁移的旧存档：仍读 ngPoints，迁移后该字段会被删掉
function ADL_ngPoints() {
	if (!player.ng) return new Decimal(0)
	if (player.ng.points !== undefined) return new Decimal(player.ng.points)
	if (player.ng.ngPoints !== undefined) return new Decimal(player.ng.ngPoints)
	return new Decimal(0)
}

// 会被 NG 重置清空的层：所有已注册层 − 保留层 − 树页（tree-tab 不是玩法层）
function ADL_ngResetLayers() {
	const out = []
	for (const id in layers) {
		if (ADL_NG_KEEP_LAYERS.indexOf(id) >= 0) continue
		if (id.indexOf("tree") === 0) continue
		out.push(id)
	}
	return out
}

// NG 门槛：**已购买的 PU 数量 ≥ 重置需求数**。
//   · 需求数初值 = 首次计算时已解锁的 PU 数量（当前 2：PU0.1 / PU0.2）。
//   · 每次 NG 之后，若新解锁了 PU（NG1 解锁 PU1.1 / PU1.2 共 2 个），
//     需求数 += 新增的 PU 个数 → 下次 NG 要买到更多 PU。
//   · 价格待定的 PU 也计入：PU1.1 / PU1.2 解锁后
//     需求从 2 抬到 4，而它们买不了 → 当前会卡住第二次 NG，等 YG 给价格。
//   动态枚举而不是写死 id：以后再加 PU 会自动被算进去。

// 当前已解锁的 PU id（**不按价格过滤**，与下面 ADL_puGateIds 的用途区分）
function ADL_puUnlockedIds() {
	const out = []
	const upg = layers.pu && layers.pu.upgrades
	if (!upg) return out
	for (const id in upg) {
		// 引擎 layerSupport 会给 upgrades 对象注入 rows / cols 等非升级属性，必须滤掉
		if (!/^\d+$/.test(id)) continue
		const u = upg[id]
		const visible = (typeof u.unlocked === "function") ? !!u.unlocked() : (u.unlocked !== false)
		if (visible) out.push(id)
	}
	return out
}

// 已定价的 PU id（工具函数；NG 门槛不再用它，但保留给界面/自检）
function ADL_puGateIds() {
	const out = []
	const ids = ADL_puUnlockedIds()
	for (let i = 0; i < ids.length; i++) {
		const u = layers.pu.upgrades[ids[i]]
		const cost = (typeof u.cost === "function") ? u.cost() : u.cost
		if (cost === undefined || cost === null) continue
		if (!isFinite(Number(cost.toString()))) continue     // Infinity = 价格待定
		out.push(ids[i])
	}
	return out
}

// 重置需求数：存 ng 层的普通字段，NG 不重置 ng 层 → 只增不减。
// 惰性初始化（初值 0 = 还没算过），因为 startData() 调用时 layers.pu 可能还没注册完。
// 同步是幂等的：只有「已解锁 PU 数比上次记录的多」时才加。
function ADL_ngRequiredPUs() {
	if (!player.ng) return new Decimal(0)
	const cur = ADL_puUnlockedIds().length
	if (player.ng.puRequirement === undefined || player.ng.puRequirement === 0) {
		player.ng.puRequirement = cur
		player.ng.seenPUs = cur
		return new Decimal(cur)
	}
	const seen = (player.ng.seenPUs === undefined) ? cur : player.ng.seenPUs
	if (cur > seen) {
		player.ng.puRequirement += cur - seen
		player.ng.seenPUs = cur
	}
	return new Decimal(player.ng.puRequirement)
}

// 已购买且已解锁的 PU 数量（待定价 PU 买不了，所以现在最多只有 2）
function ADL_ngPurchasedPUs() {
	const ids = ADL_puUnlockedIds()
	let n = 0
	for (let i = 0; i < ids.length; i++) if (ADL_puHas(ids[i])) n++
	return new Decimal(n)
}

// 还差哪些 PU 没买（界面提示用；空数组 = 门槛已满足）
function ADL_ngMissingPUs() {
	const need = ADL_ngRequiredPUs().sub(ADL_ngPurchasedPUs())
	if (need.lte(0)) return []
	const out = []
	const ids = ADL_puUnlockedIds()
	for (let i = 0; i < ids.length; i++) {
		if (ADL_puHas(ids[i])) continue
		out.push(ids[i])
		if (new Decimal(out.length).gte(need)) break
	}
	return out
}

// NG 门槛：已购买 PU 数 >= 需求数
function ADL_canNG() {
	if (!player.ng) return false
	const need = ADL_ngRequiredPUs()
	return need.gt(0) && ADL_ngPurchasedPUs().gte(need)
}

// 执行 NG 的**范围重置**：由 ng 层的 onPrestige 调用（game.js:189-192，在 addPoints 之前）。
// +1 NG 点由引擎原生 doReset("ng") 在 onPrestige 之后 addPoints 入账，这里只负责清层。
function ADL_doNGReset() {
	if (!player.ng) return false

	// 无限次数永不重置：NG 清 inf 层前先存，重置后还原
	const savedInfTimes = ADL_infTimes()

	// 最高层重置：里程碑锁存标记都清除
	player.adAmFree = false
	player.adIdFree = false
	player.adTbKeepAM = false

	const ids = ADL_ngResetLayers()
	for (let i = 0; i < ids.length; i++) {
		layerDataReset(ids[i])
		// 层数据复原不会清 activeChallenge（引擎只在 rowReset 里清），这里跟着清，避免重置后卡在挑战里
		if (player[ids[i]] && player[ids[i]].activeChallenge !== undefined) {
			player[ids[i]].activeChallenge = null
		}
	}

	// 还原无限次数（inf 层已被清，直接写回 player.inf）
	if (player.inf) player.inf.times = savedInfTimes

	player.points = new Decimal(0)     // 反物质归 0（下一 tick 保底补回 1 个 A1D 的价钱）
	updateBuyableTemp("a")

	return true
}

// —— NG 里程碑 ——
// NG 点是里程碑的解锁条件，里程碑决定新内容是否生效；NG 点永不减少 → 里程碑只增不减。
// 【里程碑 1】1 NG 点：
//     · 无限（inf）/ 复制品（rep）/ 无限挑战（ic）三个层级开始显示
//     · Nerf1.1 / Nerf1.2 开始生效
//     · PU1.1 / PU1.2 开始显示
const ADL_NG_MILESTONE_1 = new Decimal(1)

function ADL_ngMilestone1() {
	return ADL_ngPoints().gte(ADL_NG_MILESTONE_1)
}

// —— Nerf（削弱）：NG 解锁的反向效果，达成「1 NG 点」里程碑后开始生效 ——
// 注意：Nerf 编号与 PU 编号是两套东西（Nerf1.1 ≠ PU1.1）。

// Nerf1.1：**AD / Tickspeed 的 Basecost 变大**
//   AD Basecost'  = Basecost × (5 × 2^序号)^(0.5 + 0.5 × NG点)，序号 = 维度序号（A1D = 1 … A8D = 8）
//   Ts Basecost'  = Basecost × 3^(0.5 + 0.5 × NG点)
//   未达成里程碑 → ×1（= Nerf 未生效，价格与原来完全一致）
function ADL_nerf11Mult(i) {
	if (!ADL_ngMilestone1()) return new Decimal(1)

	// —— 第一步：加减（5 × 2^序号）——
	let v = new Decimal(0).add(new Decimal(5).times(new Decimal(2).pow(i)))

	// —— 第二步：乘除（底数 v、指数 0.5 + 0.5×NG点 —— 有底数的幂归乘除）——
	v = v.pow(new Decimal(0.5).add(ADL_ngPoints().times(0.5)))

	// —— 第三步：乘方（暂无）——

	return v
}

// Tickspeed 的 Nerf1.1 Basecost 倍率：3^(0.5 + 0.5 × NG点)
function ADL_nerf11TsMult() {
	if (!ADL_ngMilestone1()) return new Decimal(1)
	return new Decimal(3).pow(new Decimal(0.5).add(ADL_ngPoints().times(0.5)))
}

// Nerf1.2：**降低 IP 获取**
//   IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG 点))
//   分母越大 → 指数越小 → 一次无限拿到的 IP 越少（这就是"降低"）
//   NG 点 = 0 时退化成 10^(log10(AM) ÷ 300)，也就是"没有被削弱"的原式。
//   由无限层使用：ADL_infGain() → 本函数。
// Nerf1.3：**星系的价格购买数 ×1.11**（NG1 里程碑后）
//   实现在 ADL_pricePcs：layer=a 且 id=33(星系) → costPcs ×1.11
//   未达成里程碑 → ×1（= Nerf 未生效，价格与原来完全一致）
const ADL_INF_IPGainBase = new Decimal(300)      // 分母底数
const ADL_INF_IPGainNGCoef = new Decimal(20)     // 每个 NG 点加多少分母

function ADL_infIPGain() {
	const am = (player && player.points) ? player.points : new Decimal(0)
	if (am.lte(0)) return new Decimal(0)
	// 任何挑战中（普通 / 无限）进行无限重置都不获得 IP；重置本身照常执行。
	if (ADL_inAnyChallenge()) return new Decimal(0)

	// —— 第一步：加减（分母 = 300 + 20 × NG 点）——
	let v = new Decimal(1)
	const divisor = ADL_INF_IPGainBase.add(ADL_INF_IPGainNGCoef.times(ADL_ngPoints()))

	// —— 第二步：乘除（10^指数 —— 有底数 10 → 归乘除；再乘 IPB1.3 效果 2^effPcs）——
	const exp = am.log10().div(divisor)
	v = v.times(new Decimal(10).pow(exp).times(ADL_ipb13Effect()))

	// —— 第三步：乘方（暂无）——

	return v
}

// @@ [12] 无限 I / IP @@
// ============================================================
// 无限 / Infinity / I
//
//   重置范围：**AM 层（a）的所有内容** —— 维度（购买次数 + 生产累积）、Tkspd、DS（dsMult/dsCount）、
//             DB 次数、星系次数，以及反物质本身归 0。
//             **不重置挑战层（ch）**；其它层（rep / ic / pu / ng / stat / auto）也一概不动。
//   收益：IP（无限点数）= ADL_infIPGain() = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))
//         —— 也就是 Nerf1.2 的公式；反物质取**重置前**的值；不取整（公式本身就是小数）。
//   门槛：**当前反物质 ≥ 1.79e308** 才能重置（ADL_INF_THRESHOLD）。
//   触发：inf 层 type:"normal" + 原生 prestige-button → doReset("inf")；
//         收益由 getResetGain() 钩子给出，范围由 onPrestige() 做，resetsNothing 跳过引擎那套
//         会误清 ch 层、且把反物质写成 10 的 rowReset 链（同 NG 的处理）。
//   可见性：达成「1 NG 点」里程碑后才显示（row2.js 的 layerShown）。
//   存档：IP 在 player.inf.points（inf 层自己的 startData 字段）。
//         NG 的重置范围是「除 stat/pu/ng 以外所有层」→ 含 inf，所以 NG 会把 IP 清掉（层级链 NG > I > AM）。
// ============================================================

// 无限重置门槛：当前反物质 ≥ 1.79e308
const ADL_INF_THRESHOLD = new Decimal("1.79e308")

// IP（无限点数）
function ADL_infPoints() {
	if (!player.inf || player.inf.points === undefined) return new Decimal(0)
	return new Decimal(player.inf.points)
}

// 本次无限可得 IP（= Nerf1.2 之后的 IP 收益公式）
function ADL_infGain() {
	return ADL_infIPGain()
}

// 无限门槛：当前反物质 ≥ 1.79e308（按钮会自动跟着灰显/点亮）
function ADL_canInf() {
	if (!player.inf || !player.points) return false
	return new Decimal(player.points).gte(ADL_INF_THRESHOLD)
}

// 引擎原生重置的 onPrestige 钩子：只做「重置范围」，IP 入账由引擎 addPoints 负责。
// 注意：不动 activeChallenge（挑战层不重置，进行中的挑战不该被打断）；
//       inf 层自身不在这里复原，否则会抹掉本次要入账的 IP 与已买的 IU / IPB / ID。
function ADL_onInfPrestige(gain) {
	if (!player.inf) return

	// 更高层重置：清除 a 层「AM 免费」里程碑的锁存标记（inf 是本层，adIdFree 保留）
	player.adAmFree = false

	player.inf.times = ADL_infTimes().add(ADL_infTimesGain())   // 本次无限获得的次数（C13B 可放大）
	ADL_resetInfTimer()   // 先记录本次时长/峰值，再清 a 层
	layerDataReset("a")                    // 维度次数 / 生产累积 / dsMult / dsCount / Tkspd / DB / 星系 全部回 startData
	player.points = new Decimal(0)
	updateBuyableTemp("a")

	// ID 等级保留（layerDataReset("a") 不动 inf 层）；数量回到价格次数、Infinity Power 清零（照旧版）
	player.inf.power = new Decimal(0)
	for (let i = 1; i <= 8; i++) ADL_idSetAmt(i, ADL_pcs("inf", 20 + i))

	// 复制品：默认在无限重置时清数量与计时（升级等级保留）；IC7B 完成后保留
	if (player.rep && !ADL_icDone(7)) {
		player.rep.points = new Decimal(0)
		player.rep.timer = 0
	}
	if (player.a) { player.a.lastBuy = 0 }   // C3C：下次购买从 0.1% 起算
}

// 兼容入口：老代码 / sim 里的 ADL_doInfReset() 转发到引擎原生 doReset("inf")，
// 真正流程是 prestige-button → doReset → onPrestige（范围）→ addPoints（IP 入账）。
function ADL_doInfReset() {
	if (!player.inf || typeof doReset !== "function") return false
	doReset("inf")
	return true
}

// @@ [13] 无限维度 ID1–ID8 @@
// ============================================================
// 无限维度 / Infinity Dimensions / ID1–ID8（数值照旧版，写法按新版）
//   · 常量逐维展开（与 A1D–A8D 同写法）：multpP = 15/20/…/50；start/base/scale 照旧版表。
//   · 价格 = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
//   · 效果 = MultpP^effPcs × (lg(10+Rep))^3（Rep 因子）
//       IC1B：×log10(Tickspeed 效果)；IC6C：Rep 因子改为除数
//   · 产量 = amt × IDMult（不吃 Tickspeed）
//   · 链式生产：ID8→ID7→…→ID1→Infinity Power（player.inf.power）
//   · 购买：花 IP，价格次数 +1 且数量 +1；无限重置时等级保留、数量回到价格次数、power 清零。
// ============================================================


// ---------------- ID1 ----------------
const ADL_ID1_MultpP = new Decimal(15)
const ADL_ID1_Startcost = new Decimal("1e8")
const ADL_ID1_Basecost = new Decimal("1e3")
const ADL_ID1_Basescale = new Decimal(4)

// ID1cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID1cost() {
	const pricePcs = ADL_pricePcs("inf", 21)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID1_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID1_Basecost.pow(pricePcs))
	v = v.times(ADL_ID1_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID1mult = MultpP^effPcs
function ADL_ID1mult() {
	const effPcs = ADL_effPcs("inf", 21)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID1_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID2 ----------------
const ADL_ID2_MultpP = new Decimal(20)
const ADL_ID2_Startcost = new Decimal("1e11")
const ADL_ID2_Basecost = new Decimal("2e4")
const ADL_ID2_Basescale = new Decimal(10)

// ID2cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID2cost() {
	const pricePcs = ADL_pricePcs("inf", 22)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID2_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID2_Basecost.pow(pricePcs))
	v = v.times(ADL_ID2_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID2mult = MultpP^effPcs
function ADL_ID2mult() {
	const effPcs = ADL_effPcs("inf", 22)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID2_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID3 ----------------
const ADL_ID3_MultpP = new Decimal(25)
const ADL_ID3_Startcost = new Decimal("1e16")
const ADL_ID3_Basecost = new Decimal("1e6")
const ADL_ID3_Basescale = new Decimal(30)

// ID3cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID3cost() {
	const pricePcs = ADL_pricePcs("inf", 23)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID3_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID3_Basecost.pow(pricePcs))
	v = v.times(ADL_ID3_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID3mult = MultpP^effPcs
function ADL_ID3mult() {
	const effPcs = ADL_effPcs("inf", 23)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID3_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID4 ----------------
const ADL_ID4_MultpP = new Decimal(30)
const ADL_ID4_Startcost = new Decimal("1e25")
const ADL_ID4_Basecost = new Decimal("1e8")
const ADL_ID4_Basescale = new Decimal(100)

// ID4cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID4cost() {
	const pricePcs = ADL_pricePcs("inf", 24)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID4_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID4_Basecost.pow(pricePcs))
	v = v.times(ADL_ID4_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID4mult = MultpP^effPcs
function ADL_ID4mult() {
	const effPcs = ADL_effPcs("inf", 24)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID4_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID5 ----------------
const ADL_ID5_MultpP = new Decimal(35)
const ADL_ID5_Startcost = new Decimal("1e40")
const ADL_ID5_Basecost = new Decimal("3e12")
const ADL_ID5_Basescale = new Decimal(400)

// ID5cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID5cost() {
	const pricePcs = ADL_pricePcs("inf", 25)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID5_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID5_Basecost.pow(pricePcs))
	v = v.times(ADL_ID5_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID5mult = MultpP^effPcs
function ADL_ID5mult() {
	const effPcs = ADL_effPcs("inf", 25)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID5_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID6 ----------------
const ADL_ID6_MultpP = new Decimal(40)
const ADL_ID6_Startcost = new Decimal("1e100")
const ADL_ID6_Basecost = new Decimal("1e16")
const ADL_ID6_Basescale = new Decimal("2.5e3")

// ID6cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID6cost() {
	const pricePcs = ADL_pricePcs("inf", 26)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID6_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID6_Basecost.pow(pricePcs))
	v = v.times(ADL_ID6_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID6mult = MultpP^effPcs
function ADL_ID6mult() {
	const effPcs = ADL_effPcs("inf", 26)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID6_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID7 ----------------
const ADL_ID7_MultpP = new Decimal(45)
const ADL_ID7_Startcost = new Decimal("1e150")
const ADL_ID7_Basecost = new Decimal("1e24")
const ADL_ID7_Basescale = new Decimal("4e4")

// ID7cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID7cost() {
	const pricePcs = ADL_pricePcs("inf", 27)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID7_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID7_Basecost.pow(pricePcs))
	v = v.times(ADL_ID7_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID7mult = MultpP^effPcs
function ADL_ID7mult() {
	const effPcs = ADL_effPcs("inf", 27)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID7_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID8 ----------------
const ADL_ID8_MultpP = new Decimal(50)
const ADL_ID8_Startcost = new Decimal("1e240")
const ADL_ID8_Basecost = new Decimal("1e30")
const ADL_ID8_Basescale = new Decimal("1e6")

// ID8cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADL_ID8cost() {
	const pricePcs = ADL_pricePcs("inf", 28)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADL_ID8_Startcost)

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADL_ID8_Basecost.pow(pricePcs))
	v = v.times(ADL_ID8_Basescale.pow(pricePcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID8mult = MultpP^effPcs
function ADL_ID8mult() {
	const effPcs = ADL_effPcs("inf", 28)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^effPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADL_ID8_MultpP.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}

// 无限维度倍率分发：1..8 → 各自的 IDMult，再乘复制品倍率 (lg(10+Rep))^3
function ADL_idMult(i) {
	let base = new Decimal(1)
	switch (i) {
		case 1: base = ADL_ID1mult(); break
		case 2: base = ADL_ID2mult(); break
		case 3: base = ADL_ID3mult(); break
		case 4: base = ADL_ID4mult(); break
		case 5: base = ADL_ID5mult(); break
		case 6: base = ADL_ID6mult(); break
		case 7: base = ADL_ID7mult(); break
		case 8: base = ADL_ID8mult(); break
	}
	// IC6C：Rep 效果改为降低 IDMult（IC8C 的 ID倍率×0 已移除，改为无限力量指数×0）
	let v = ADL_ic(6) ? base.div(ADL_repMult()) : base.times(ADL_repMult())
	// PU0.1：ID 也吃与反物质维度同款两项倍率（需买 PU0.1）
	v = v.times(ADL_pu11IdMult(i))
	// IC1B：ID 倍率 × log10(Tickspeed 效果)；条件 = IC1 已完成 且 该 ID 的自动化开启。
	// IC1 完成状态用 auto 层 i1 的解锁标记判定（跨 NG 保留，NG 清 ic 层也不会掉）。
	if (ADL_autoOwned(101) && ADL_autoActive(100 + i)) v = v.times(ADL_tsMult().log10())
	return v
}

// 无限维度价格分发：1..8 → 各自的 IDcost 函数
function ADL_idCost(i) {
	switch (i) {
		case 1: return ADL_ID1cost()
		case 2: return ADL_ID2cost()
		case 3: return ADL_ID3cost()
		case 4: return ADL_ID4cost()
		case 5: return ADL_ID5cost()
		case 6: return ADL_ID6cost()
		case 7: return ADL_ID7cost()
		case 8: return ADL_ID8cost()
	}
	return new Decimal(Infinity)
}

// 无限维度数量（amt）：生产累积，存 player.inf.idAmt1..8（扁平字段，照旧版）
function ADL_idAmt(i) {
	if (i < 1 || i > 8) return new Decimal(0)
	const v = player.inf && player.inf["idAmt" + i]
	return v === undefined ? new Decimal(0) : new Decimal(v)
}

function ADL_idSetAmt(i, v) {
	if (!player.inf) return
	player.inf["idAmt" + i] = v
}

// 单维产量（每秒）= 数量(amt) × IDMult
function ADL_idProd(i) {
	if (i < 1 || i > 8) return new Decimal(0)
	return ADL_idAmt(i).times(ADL_idMult(i))
}

// Infinity Power（ID 链的产物）
function ADL_infPower() {
	if (!player.inf || player.inf.power === undefined) return new Decimal(0)
	return new Decimal(player.inf.power)
}

// powerMult = max(1, Infinity Power)^2.5（IC7C 指数 ÷5 → 0.5；IC8C 指数 ×0；IC8B 指数 +0.5）
function ADL_powerMult() {
	let exp = new Decimal(2.5)
	// —— 第一步：加减 ——
	if (ADL_icDone(8)) exp = exp.add(0.5)   // IC8B：指数 +0.5
	// —— 第二步：乘除 ——
	if (ADL_ic(7)) exp = exp.div(5)   // IC7C：指数 ÷5（2.5→0.5）
	if (ADL_ic(8)) exp = exp.times(0)  // IC8C：指数 ×0（无限力量效果归 1）
	return new Decimal(1).max(ADL_infPower()).pow(exp)
}

// 链式生产：ID8→ID7→…→ID1→Infinity Power。
// 同一 tick 内先算完所有增量再统一累加，避免「同 tick 连锁加速」（与 AM 维度链同口径）。
function ADL_idProduce(diff) {
	const step = new Decimal(diff)
	const gains = {}
	for (let i = 8; i >= 1; i--) {
		const gain = ADL_idProd(i).times(step)
		if (!gain.gt(0)) continue
		const target = i === 1 ? "power" : i - 1
		gains[target] = (gains[target] || new Decimal(0)).add(gain)
	}
	for (let i = 1; i <= 8; i++) {
		if (gains[i] && gains[i].gt(0)) ADL_idSetAmt(i, ADL_idAmt(i).add(gains[i]))
	}
	if (gains.power && gains.power.gt(0)) player.inf.power = ADL_infPower().add(gains.power)
}

// IP 超过无限里程碑门槛后，买 ID 不再消耗 IP（严格大于，等于门槛仍照常扣费）。
// 里程碑「达成一次即锁存」：达标时写 player.adIdFree（根字段）；
// 效果读标记，本层（inf）重置不清除，只在更高层（NG）重置时清除。
const ADL_ID_FREE_THRESHOLD = new Decimal("1e1000")
function ADL_idFreeBuy() {
	if (!player.adIdFree && ADL_infPoints().gt(ADL_ID_FREE_THRESHOLD)) player.adIdFree = true
	return player.adIdFree === true
}
function ADL_canBuyId(i) {
	return ADL_idFreeBuy() || ADL_infPoints().gte(ADL_idCost(i))
}

// 买一个 ID：花 IP → 价格次数 +1（只改 buyable）→ 数量 +1（amt）
// 写法：effPcs = pricePcs = pcs（当前无变化项）。
function ADL_buyId(i) {
	if (i < 1 || i > 8) return false
	const cost = ADL_idCost(i)
	const free = ADL_idFreeBuy()
	if (!player.inf || !player.inf.points) return false
	if (!free && player.inf.points.lt(cost)) return false
	const id = 20 + i
	if (!free) player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("inf", id, ADL_pcs("inf", id).add(1))
	ADL_idSetAmt(i, ADL_idAmt(i).add(1))
	updateBuyableTemp("inf")
	return true
}

// @@ [14] 复制品 Rep @@
// ============================================================
// 复制品 / Replicanti / Rep（数值照旧版，写法按新版四类口径 + 三段式）
//   · 资源 = player.rep.points（初值 1）；player.rep.timer = 秒累加器
//   · 两条升级花 IP：11 = 复制间隔（间隔 ×0.95^pcs），12 = 复制能力（能力 = 1 + pcs%）
//   · 价格：11 = 10^(70 + 16×pcs + (pcs÷7)^2)；12 = 10^(70 + 8×pcs + 0.2×(pcs÷7)^1.5)
//   · 间隔 = 2 × (1 + 0.01×lg(1+Rep)) × 2^(lg(1+Rep)/500) × 0.95^pcs
//   · 能力 = 1 + pcs/100；每 interval 秒 Rep 数量 × 能力
//   · Rep 倍率 = (lg(10+Rep))^3，乘进每个 ID 的倍率（ADL_idMult）
//   · 无限重置清 Rep 数量与计时（等级保留）；IC7B 完成后不清
// ============================================================

const ADL_REP_INTERVAL_ID = 11
const ADL_REP_POWER_ID = 12

function ADL_repAmt() {
	if (!player.rep || player.rep.points === undefined) return new Decimal(1)
	return new Decimal(player.rep.points).max(1)   // 数量下限 1（重置后为 0 时也按 1 计）
}

// 价格（花 IP）：指数按三段式构造，有底数的幂全归乘除步
function ADL_repCost(id) {
	const pcs = ADL_pricePcs("rep", id)

	// —— 第一步：加减（指数的常数项 + 线性项）——
	let v = new Decimal(1)
	const expBase = id === ADL_REP_INTERVAL_ID
		? new Decimal(70).add(pcs.times(16))
		: new Decimal(70).add(pcs.times(8))

	// —— 第二步：乘除（(pcs÷7)^n 与 10^指数 都归乘除）——
	const divPart = pcs.div(7)
	const tail = id === ADL_REP_INTERVAL_ID
		? divPart.pow(2)
		: new Decimal(0.2).times(divPart.pow(1.5))
	const exp = expBase.add(tail)
	v = v.times(new Decimal(10).pow(exp))

	// —— 第三步：乘方（暂无）——

	return v
}

// 复制间隔（秒）= 2 × (1+0.01×lg(1+Rep)) × 2^(lg(1+Rep)/500) × 0.95^pcs
function ADL_repInterval() {
	const lr = new Decimal(1).add(ADL_repAmt()).log10()

	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const base = new Decimal(1).add(lr.times(0.01))

	// —— 第二步：乘除（有底数的幂全在这里）——
	v = v.times(new Decimal(2).times(base))
		.times(new Decimal(2).pow(lr.div(500)))
		.times(new Decimal(0.95).pow(ADL_effPcs("rep", ADL_REP_INTERVAL_ID)))
	if (ADL_icDone(6)) v = v.div(ADL_tsEffPcs().pow(0.25).max(1))   // IC6B：复制速度 ×Ts有效数量^0.25（间隔取倒数）

	// —— 第三步：乘方（暂无）——

	return v
}

// 复制能力 = 1 + pcs/100
function ADL_repPower() {
	// —— 第一步：加减 ——
	const v = new Decimal(1).add(ADL_effPcs("rep", ADL_REP_POWER_ID).div(100))

	// —— 第二步：乘除 ——
	// 暂无

	// —— 第三步：乘方 ——
	// 暂无

	return v
}

// 复制品倍率 = (lg(10+Rep))^3，乘进每个 ID 的倍率
function ADL_repMult() {
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	const base = new Decimal(10).add(ADL_repAmt()).log10()

	// —— 第二步：乘除（有底数的幂归乘除）——
	v = v.times(base.pow(3))

	// —— 第三步：乘方（暂无）——

	return v
}

// 每 interval 秒 Rep 数量 × 能力（guard 防止极端小间隔死循环）
function ADL_repTick(diff) {
	if (!player.rep) return
	player.rep.timer = (player.rep.timer || 0) + diff
	let guard = 0
	const interval = ADL_repInterval().toNumber()
	while (player.rep.timer >= interval && guard++ < 1000) {
		player.rep.timer -= interval
		player.rep.points = ADL_repAmt().times(ADL_repPower())
	}
	if (guard >= 1000) player.rep.timer = 0
}

// 买复制品升级：花 IP → pcs +1（口径 effPcs = pricePcs = pcs）
function ADL_buyRep(id) {
	if (id !== ADL_REP_INTERVAL_ID && id !== ADL_REP_POWER_ID) return false
	const cost = ADL_repCost(id)
	if (!player.rep || !player.inf || !player.inf.points || player.inf.points.lt(cost)) return false
	player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("rep", id, ADL_pcs("rep", id).add(1))
	updateBuyableTemp("rep")
	return true
}

// @@ [15] IPB1.1–1.3 @@
// ============================================================
// 无限升级 / Infinity Buyable / IPB1.1–1.3
//   · 花 IP 购买，buyable id 11 / 12 / 13（inf 层已无 clickable，重置按钮走原生 prestige-button）
//   · 四类口径：pricePcs = ADL_pricePcs("inf", id)；effPcs = ADL_effPcs("inf", id)
//   · IPB1.1：DBMult 的**底数** × (1 + 0.2 × effPcs^0.75)
//   · IPB1.2：ADMult 的**底数** × (1 + 0.15 × effPcs)
//   · IPB1.3：IP gain × 2^effPcs
// ============================================================

const ADL_IPB11_ID = 11
const ADL_IPB12_ID = 12
const ADL_IPB13_ID = 13
const ADL_IPB11_Coef = new Decimal(0.2)
const ADL_IPB11_Exp = new Decimal(0.75)
const ADL_IPB12_Coef = new Decimal(0.15)
const ADL_IPB12_Exp = new Decimal(1)   // 线性：effPcs^1 = effPcs
const ADL_IPB13_Base = new Decimal(2)
const ADL_IPB13_PriceBase = new Decimal(16)
const ADL_IPB13_PriceExp = new Decimal(1.1)

// IPB1.1 效果 = 1 + 0.2 × effPcs^0.75（DBMult 底数的倍率）
function ADL_ipb11Effect() {
	const effPcs = ADL_effPcs("inf", ADL_IPB11_ID)

	// —— 第一步：加减（1 + 加数；加数内部的乘与幂属于该加数的构成 → 归加减）——
	let v = new Decimal(1).add(ADL_IPB11_Coef.times(effPcs.pow(ADL_IPB11_Exp)))

	// —— 第二步：乘除（暂无）——

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.1 价格 = 6^(1 + costPcs)
function ADL_ipb11Cost() {
	const costPcs = ADL_pricePcs("inf", ADL_IPB11_ID)

	// —— 第一步：加减（底数 6 是常数、指数 1+costPcs 是加减来源 → 归加减）——
	let v = new Decimal(1)
	const base = new Decimal(6)
	const exp = new Decimal(1).add(costPcs)

	// —— 第二步：乘除（base^exp —— 有底数的幂 → 归乘除）——
	v = v.times(base.pow(exp))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.2 效果 = 1 + 0.15 × effPcs（ADMult 底数的倍率）
function ADL_ipb12Effect() {
	const effPcs = ADL_effPcs("inf", ADL_IPB12_ID)

	// —— 第一步：加减（1 + 加数；加数内部的乘与幂属于该加数的构成 → 归加减）——
	let v = new Decimal(1).add(ADL_IPB12_Coef.times(effPcs.pow(ADL_IPB12_Exp)))

	// —— 第二步：乘除（暂无）——

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.2 价格 = 10^(costPcs^2)
function ADL_ipb12Cost() {
	const costPcs = ADL_pricePcs("inf", ADL_IPB12_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（10^(costPcs²) —— 底数 10、指数是 costPcs² → 归乘除）——
	v = v.times(new Decimal(10).pow(costPcs.pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.3 效果 = 2^effPcs（乘在 IP gain 上）
function ADL_ipb13Effect() {
	const effPcs = ADL_effPcs("inf", ADL_IPB13_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（2^effPcs —— 有底数 2 → 归乘除）——
	v = v.times(ADL_IPB13_Base.pow(effPcs))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.3 价格 = 16^(costPcs^1.1)
function ADL_ipb13Cost() {
	const costPcs = ADL_pricePcs("inf", ADL_IPB13_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（16^(costPcs^1.1) —— 底数 16 → 归乘除）——
	v = v.times(ADL_IPB13_PriceBase.pow(costPcs.pow(ADL_IPB13_PriceExp)))

	// —— 第三步：乘方（暂无）——

	return v
}

// 买一个 IPB：花 IP → 价格次数 +1（只改 buyable；effPcs = pricePcs = pcs，无需额外字段）
function ADL_buyIpb(n) {
	let cost
	if (n === 1) cost = ADL_ipb11Cost()
	else if (n === 2) cost = ADL_ipb12Cost()
	else if (n === 3) cost = ADL_ipb13Cost()
	else return false
	if (!player.inf || !player.inf.points || player.inf.points.lt(cost)) return false
	const id = 10 + n
	player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("inf", id, ADL_pcs("inf", id).add(1))
	updateBuyableTemp("inf")
	return true
}


// @@ [16] IU1.1–3.3 @@
// ============================================================
// 无限升级 / Infinity Upgrade / IU1.1–3.3
//   · 固定价格、一次性买断 → TMT 原生 upgrades（player.inf.upgrades）
//   · 9 个效果函数都返回「乘数/加数」，未购买时返回 1（乘）/ 0（加）
//   · 接入点：ADMult / ADcost / TB 第一效果 / effPcs / Tkspd / Tkspd 价格 / DB·TB·G Startcost / 自动无限次数
// ============================================================

const ADL_IU11_PRICE = new Decimal(100)
const ADL_IU12_PRICE = new Decimal(325)
const ADL_IU13_PRICE = new Decimal(2880)
const ADL_IU21_PRICE = new Decimal(666)
const ADL_IU22_PRICE = new Decimal(4444)
const ADL_IU23_PRICE = new Decimal(114514)
const ADL_IU31_PRICE = new Decimal(9961)
const ADL_IU32_PRICE = new Decimal("1e233")
const ADL_IU33_PRICE = new Decimal("1e8")

const ADL_IU11_ID = 11
const ADL_IU12_ID = 12
const ADL_IU13_ID = 13
const ADL_IU21_ID = 21
const ADL_IU22_ID = 22
const ADL_IU23_ID = 23
const ADL_IU31_ID = 31
const ADL_IU32_ID = 32
const ADL_IU33_ID = 33

// 无限次数（player.inf.times，每次无限重置 +1；IU3.3 还会自动加）
function ADL_infTimes() {
	if (!player.inf || player.inf.times === undefined) return new Decimal(0)
	return new Decimal(player.inf.times)
}

// 本次无限可获得的无限次数：C13B 完成后 = max(1, 本次无限最高 DB^0.5)，否则 1（IU3.3 的输入）
function ADL_infTimesGain() {
	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)
	const base = new Decimal(1)

	// —— 第二步：乘除（有底数的幂归乘除）——
	v = v.times(base)
	if (ADL_chDone(13)) {
		const peak = (player.a && player.a.peakDimBoost) || new Decimal(0)
		v = peak.pow(0.5).max(1)
	}

	// —— 第三步：乘方（暂无）——

	return v
}

// C13B 的被动 IP 属于自动化（开关开启即生效，跨 NG 保留）
// 每秒 IP = 可获得IP × 0.01% / (log10(1e10 + 可获得IP))^2；
// 本函数返回「系数」，由引擎 passiveGeneration 按 resetGain(=ADL_infGain()) × 系数 × diff 入账。
function ADL_ch13PassiveIPRate() {
	if (!ADL_autoActive(13)) return new Decimal(0)
	const gain = ADL_infGain()
	// —— 第一步：加减（1e10 + 可获得 IP）——
	const base = new Decimal("1e10").add(gain)
	// —— 第二步：乘除（0.0001 ÷ (log10(base))^2）——
	return new Decimal(0.0001).div(base.log10().pow(2))
}

// 已完成的挑战数（IU2.2 的输入）= 普通挑战完成数 + 2 × 无限挑战完成数。
// 每个 IC 完成视为 2 个额外普通挑战完成数（YG 2026-11-29）。
function ADL_completedChallenges() {
	let n = 0
	const ch = player.ch && player.ch.challenges
	if (ch) {
		for (const id in ch) {
			if (!/^\d+$/.test(id)) continue
			n += Number(ch[id]) || 0
		}
	}
	const ic = player.ic && player.ic.challenges
	if (ic) {
		for (const id in ic) {
			if (!/^\d+$/.test(id)) continue
			n += 2 * (Number(ic[id]) || 0)
		}
	}
	return n
}

// IU1.1 效果（乘进 ADMult）= (log10(10 + 4 × 游玩分钟数))^2
function ADL_iu11Effect() {
	if (!ADL_iuOn(ADL_IU11_ID)) return new Decimal(1)
	// —— 第一步：加减（10 + 4 × 游玩分钟数）——
	let v = new Decimal(1)
	const minutes = new Decimal(player.timePlayed || 0).div(60)
	const base = new Decimal(10).add(minutes.times(4))
	// —— 第二步：乘除（log10 是函数不是幂；结果的 ^2 有底数 → 同归乘除）——
	v = v.times(base.log10().pow(2))
	// —— 第三步：乘方（暂无）——
	return v
}

// IU1.2 效果（乘进 AD 价格）= 1 / (1 + IP)
function ADL_iu12Effect() {
	if (!ADL_iuOn(ADL_IU12_ID)) return new Decimal(1)
	// —— 第一步：加减（1 + IP）——
	let v = new Decimal(1)
	const base = new Decimal(1).add(ADL_infPoints())
	// —— 第二步：乘除（IP 无幂，直接除）——
	v = v.div(base)
	// —— 第三步：乘方（暂无）——
	return v
}

// IU1.3 加成（加到 TB 第一效果系数）= +2
function ADL_iu13TBExtra() {
	return ADL_iuOn(ADL_IU13_ID) ? new Decimal(2) : new Decimal(0)
}

// IU2.1 效果（加到 AD 的 effPcs）= 2 × log10(1 + 无限次数)
function ADL_iu21Effect() {
	if (!ADL_iuOn(ADL_IU21_ID)) return new Decimal(0)
	// —— 第一步：加减（1 + 无限次数）——
	let v = new Decimal(1)
	const base = new Decimal(1).add(ADL_infTimes())
	// —— 第二步：乘除（log10 是函数不是幂 → 归乘除）——
	v = v.times(base.log10()).times(2)
	// —— 第三步：乘方（暂无）——
	return v
}

// IU2.2 效果（乘进 Tkspd）= 2^(已完成挑战数)
function ADL_iu22Effect() {
	if (!ADL_iuOn(ADL_IU22_ID)) return new Decimal(1)
	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)
	// —— 第二步：乘除（2^完成数 —— 有底数 → 归乘除）——
	v = v.times(new Decimal(2).pow(ADL_completedChallenges()))
	// —— 第三步：乘方（暂无）——
	return v
}

// IU2.3 效果（乘进 ADMult）= IP^0.1 × (log10(100 + IP))^2
function ADL_iu23Effect() {
	if (!ADL_iuOn(ADL_IU23_ID)) return new Decimal(1)
	const ip = ADL_infPoints()
	// —— 第一步：加减（100 + IP）——
	let v = new Decimal(1)
	const base = new Decimal(100).add(ip)
	// —— 第二步：乘除（IP^0.1 有底数 → 归乘除；log10 再平方 → 有底数的幂归乘除）——
	v = v.times(ip.pow(new Decimal(0.1)).times(base.log10().pow(2)))
	// —— 第三步：乘方（暂无）——
	return v
}

// IU3.1 效果（乘进 Tkspd 价格）= 1 / (log10(100 + 当前反物质))^2
function ADL_iu31Effect() {
	if (!ADL_iuOn(ADL_IU31_ID)) return new Decimal(1)
	const am = (player && player.points) ? new Decimal(player.points) : new Decimal(0)
	// —— 第一步：加减（100 + 当前反物质）——
	let v = new Decimal(1)
	const base = new Decimal(100).add(am)
	// —— 第二步：乘除（log10 结果再平方 → 有底数的幂归乘除）——
	const divisor = base.log10().pow(2)
	v = v.div(divisor)
	// —— 第三步：乘方（暂无）——
	return v
}

// IU3.2 效果（加进 DB / TB / G 的有效购买数）= 0.1 × (log10(IP))^0.25
// IP=0 时 log10 无意义（负无穷）→ 返回 0（中性加项），与「有效数量 +0」一致。
function ADL_iu32Effect() {
	if (!ADL_iuOn(ADL_IU32_ID)) return new Decimal(0)
	const ip = ADL_infPoints()
	if (ip.lte(1)) return new Decimal(0)   // log10(IP) ≤ 0 时幂无正实意义，按 0 处理
	// —— 第二步：乘除（0.1 × (log10 IP)^0.25，有底数的幂归乘除）——
	return new Decimal(0.1).times(ip.log10().pow(new Decimal(0.25)))
}

// IU3.3 每秒自动获得的无限次数 = 本次无限可获得的无限次数（ADL_infTimesGain，含 C13B 的 DB 峰值^0.5）× 1%
function ADL_iu33Effect() {
	if (!ADL_iuOn(ADL_IU33_ID)) return new Decimal(0)
	return ADL_infTimesGain().times(new Decimal(0.01))
}


// @@ [17] 调试倍速 @@
// ============================================================
// 测试用 · 游戏倍速 / Game Speed（调试工具，不是玩法内容，不计入平衡）
//
//   直接复用引擎原生 `player.devSpeed`（js/game.js:419：`if (player.devSpeed) diff *= player.devSpeed`），
//   不自己改主循环、也不改任何产量公式 —— 所以倍速下所有机制（维度链、DS、DB、星系、保底）
//   走的都是同一套代码，测试结果与正常速度一致。
//
//   · 界面：统计页下方的「测试倍速」按钮组；快捷键 `[` 减速 / `]` 加速 / `0` 复位 1×
//   · 提示：devSpeed ≠ 1 时引擎右上角浮层会自动显示「Dev Speed: Nx」（systemComponents.js:108）
//   · 存档：devSpeed 存在 player 里，**会跟着存档一起保存**；不想带着就点「1×」或按 0
//   · 同时会加速「游玩时间」统计（引擎 addTime(diff) 吃的是同一个 diff），这是预期行为
//   · 不支持 0×（暂停）：引擎写的是 `if (player.devSpeed)`，0 是假值会被直接忽略；
//     想暂停请用系统暂停，或把倍速调到最小的 0.01 让时间几乎不动
// ============================================================

// 可选倍速档位（按钮与快捷键共用这一份，改档位只改这里）
const ADL_SPEED_PRESETS = [1, 2, 5, 10, 20, 50, 100, 1000]

// 当前倍速（引擎约定：不存在或为 1 时按 1 处理；存成普通 number，避免 number×Decimal 的类型问题）
function ADL_devSpeed() {
	if (!player || !player.devSpeed) return 1
	return Number(player.devSpeed)
}

// 设置倍速：clamp 到 [0.01, 1e6]，避免 0（引擎会忽略）和离谱大的值把一帧算爆
function ADL_setDevSpeed(x) {
	const n = Number(x)
	player.devSpeed = isFinite(n) ? Math.min(1e6, Math.max(0.01, n)) : 1
}

// 当前倍速落在档位表的第几档（不在档位上时取不超过它的最高档）
function ADL_speedIndex() {
	const cur = ADL_devSpeed()
	let idx = 0
	for (let i = 0; i < ADL_SPEED_PRESETS.length; i++) {
		if (ADL_SPEED_PRESETS[i] <= cur + 1e-9) idx = i
	}
	return idx
}

// 快捷键用：dir > 0 升一档，dir < 0 降一档（到头就停）
function ADL_stepDevSpeed(dir) {
	const idx = ADL_speedIndex()
	const next = Math.min(ADL_SPEED_PRESETS.length - 1, Math.max(0, idx + (dir > 0 ? 1 : -1)))
	ADL_setDevSpeed(ADL_SPEED_PRESETS[next])
}

// 统计页的「测试倍速」按钮定义（side.js 用，id = 11 + 档位序号）
// 当前档位标 ✓。注意 ✓ 必须放在 **title** 里：引擎的 clickable 模板里 title 读 tmp（每次刷新会
// 触发重渲染），display 读 layers（函数实时调但不产生响应式依赖），放在 display 里会卡着不刷新。
function ADL_speedClickable(i) {
	const preset = ADL_SPEED_PRESETS[i]
	const isCurrent = function () { return Math.abs(ADL_devSpeed() - preset) <= 1e-9 }
	return {
		title: function () { return "×" + preset + (isCurrent() ? " ✓" : "") },
		tooltip: "把游戏倍速设为 ×" + preset + "（测试用；会写进存档，按 0 复位）",
		display: function () { return "" },
		canClick: function () { return true },
		onClick: function () { ADL_setDevSpeed(preset) },
	}
}


