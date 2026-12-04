/* core-inf.js —— 无限层：IP / ID1–ID8 / IPB1.1–1.3 / IU1.1–3.3
 * 从 core.js 拆出（2026-12-01，原 @@ [12] [13] [15] [16]）；函数名与数值不变，仅物理位置变化。
 * 所有 core-*.js 必须在 ui-text/side/row1/row2/row3/tree 之前加载；顺序见 js/mod.js 的 modFiles。
 */

// @@ [12] 无限 I / IP @@
// ============================================================
// 无限 / Infinity / I
//
//   重置范围：**AM 层（a）的所有内容** —— 维度（购买次数 + 生产累积）、Tkspd、DS（dsMult/dsCount）、
//             DB 次数、星系次数，以及反物质本身归 0。
//             **不重置挑战层（ch）**；其它层（rep / ic / pu / ng / stat / auto）也一概不动。
//   收益：IP（无限点数）= ADI_infIPGain() = 10^(log10(当前反物质) ÷ (300 + 20 × NG点^2))
//         —— 也就是 Nerf1.2 的公式；反物质取**重置前**的值；不取整（公式本身就是小数）。
//   门槛：**当前反物质 ≥ 1.79e308** 才能重置（ADI_INF_THRESHOLD）。
//   触发：inf 层 type:"normal" + 原生 prestige-button → doReset("inf")；
//         收益由 getResetGain() 钩子给出，范围由 onPrestige() 做，resetsNothing 跳过引擎那套
//         会误清 ch 层、且把反物质写成 10 的 rowReset 链（同 NG 的处理）。
//   可见性：达成「1 NG 点」里程碑后才显示（row2.js 的 layerShown）。
//   存档：IP 在 player.inf.points（inf 层自己的 startData 字段）。
//         NG 的重置范围是「除 stat/pu/ng/auto 以外所有层」→ 含 inf，所以 NG 会把 IP 清掉（层级链 NG > I > AM）。
// ============================================================

// 无限重置门槛：当前反物质 ≥ 1.79e308
const ADI_INF_THRESHOLD = new Decimal("1.79e308")

// CC5B 奖励：ID Basecost^0.9（永久；挑战因子先进 Nerf2.2 乘方）
function ADI_cc5IdBase(b) { return ADI_ccDone(5) ? new Decimal(b).pow(0.9) : new Decimal(b) }

// IP（无限点数）
function ADI_infPoints() {
	if (!player.inf || player.inf.points === undefined) return new Decimal(0)
	return new Decimal(player.inf.points)
}

// 本次无限可得 IP（= Nerf1.2 之后的 IP 收益公式）
function ADI_infGain() {
	return ADI_infIPGain()
}

// 无限门槛：当前反物质 ≥ 1.79e308（按钮会自动跟着灰显/点亮）
function ADI_canInf() {
	if (!player.inf || !player.points) return false
	return new Decimal(player.points).gte(ADI_INF_THRESHOLD)
}

// 引擎原生重置的 onPrestige 钩子：只做「重置范围」，IP 入账由引擎 addPoints 负责。
// 注意：不动 activeChallenge（挑战层不重置，进行中的挑战不该被打断）；
//       inf 层自身不在这里复原，否则会抹掉本次要入账的 IP 与已买的 IU / IPB / ID。
function ADI_onInfPrestige(gain) {
	if (!player.inf) return

	// 更高层重置：清除 a 层「AM 免费」里程碑的锁存标记（inf 是本层，adiIdFree 保留）
	player.adiAmFree = false

	player.inf.times = ADI_infTimes().add(ADI_infTimesGain())   // 本次无限获得的次数（C13B 可放大）
	ADI_resetInfTimer()   // 先记录本次时长/峰值，再清 a 层
	layerDataReset("a")                    // 维度次数 / 生产累积 / dsMult / dsCount / Tkspd / DB / 星系 全部回 startData
	player.points = new Decimal(0)
	updateBuyableTemp("a")
	// 重置链 I 在最高级：连带清 Ctn 全部（CP+CD+res）；core-ctn.js 在 core-inf.js 之前加载，函数已定义
	if (typeof ADI_resetCtnContent === "function") ADI_resetCtnContent(6)   // 重置级别 I=6

	// ID 等级保留（layerDataReset("a") 不动 inf 层）；数量回到价格次数、Infinity Power 清零（照旧版）
	player.inf.power = new Decimal(0)
	for (let i = 1; i <= 8; i++) ADI_idSetAmt(i, ADI_pcs("inf", 20 + i))

	// 复制品：默认在无限重置时清数量与计时（升级等级保留）；IC8B 完成后保留
	if (player.rep && !ADI_icDone(8)) {
		player.rep.points = new Decimal(0)
		player.rep.timer = 0
	}
	if (player.a) { player.a.lastBuy = 0 }   // C3C：下次购买从 0.1% 起算
}

// 兼容入口：老代码 / sim 里的 ADI_doInfReset() 转发到引擎原生 doReset("inf")，
// 真正流程是 prestige-button → doReset → onPrestige（范围）→ addPoints（IP 入账）。
function ADI_doInfReset() {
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
const ADI_ID1_MultpP = new Decimal(15)
const ADI_ID1_Startcost = new Decimal("1e8")
const ADI_ID1_Basecost = new Decimal("1e3")
const ADI_ID1_Basescale = new Decimal(4)

// ID1cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID1cost() {
	const id1CostPcs = ADI_pricePcs("inf", 21)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID1_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID1_Basecost)).pow(id1CostPcs))
	v = v.times(ADI_ID1_Basescale.pow(id1CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID1mult = MultpP^effPcs
function ADI_ID1mult() {
	const id1EffPcs = ADI_effPcs("inf", 21)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id1EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID1_MultpP).pow(id1EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID2 ----------------
const ADI_ID2_MultpP = new Decimal(20)
const ADI_ID2_Startcost = new Decimal("1e11")
const ADI_ID2_Basecost = new Decimal("2e4")
const ADI_ID2_Basescale = new Decimal(10)

// ID2cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID2cost() {
	const id2CostPcs = ADI_pricePcs("inf", 22)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID2_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID2_Basecost)).pow(id2CostPcs))
	v = v.times(ADI_ID2_Basescale.pow(id2CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID2mult = MultpP^effPcs
function ADI_ID2mult() {
	const id2EffPcs = ADI_effPcs("inf", 22)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id2EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID2_MultpP).pow(id2EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID3 ----------------
const ADI_ID3_MultpP = new Decimal(25)
const ADI_ID3_Startcost = new Decimal("1e16")
const ADI_ID3_Basecost = new Decimal("1e6")
const ADI_ID3_Basescale = new Decimal(30)

// ID3cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID3cost() {
	const id3CostPcs = ADI_pricePcs("inf", 23)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID3_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID3_Basecost)).pow(id3CostPcs))
	v = v.times(ADI_ID3_Basescale.pow(id3CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID3mult = MultpP^effPcs
function ADI_ID3mult() {
	const id3EffPcs = ADI_effPcs("inf", 23)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id3EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID3_MultpP).pow(id3EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID4 ----------------
const ADI_ID4_MultpP = new Decimal(30)
const ADI_ID4_Startcost = new Decimal("1e25")
const ADI_ID4_Basecost = new Decimal("1e8")
const ADI_ID4_Basescale = new Decimal(100)

// ID4cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID4cost() {
	const id4CostPcs = ADI_pricePcs("inf", 24)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID4_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID4_Basecost)).pow(id4CostPcs))
	v = v.times(ADI_ID4_Basescale.pow(id4CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID4mult = MultpP^effPcs
function ADI_ID4mult() {
	const id4EffPcs = ADI_effPcs("inf", 24)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id4EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID4_MultpP).pow(id4EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID5 ----------------
const ADI_ID5_MultpP = new Decimal(35)
const ADI_ID5_Startcost = new Decimal("1e40")
const ADI_ID5_Basecost = new Decimal("3e12")
const ADI_ID5_Basescale = new Decimal(400)

// ID5cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID5cost() {
	const id5CostPcs = ADI_pricePcs("inf", 25)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID5_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID5_Basecost)).pow(id5CostPcs))
	v = v.times(ADI_ID5_Basescale.pow(id5CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID5mult = MultpP^effPcs
function ADI_ID5mult() {
	const id5EffPcs = ADI_effPcs("inf", 25)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id5EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID5_MultpP).pow(id5EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID6 ----------------
const ADI_ID6_MultpP = new Decimal(40)
const ADI_ID6_Startcost = new Decimal("1e100")
const ADI_ID6_Basecost = new Decimal("1e16")
const ADI_ID6_Basescale = new Decimal("2.5e3")

// ID6cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID6cost() {
	const id6CostPcs = ADI_pricePcs("inf", 26)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID6_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID6_Basecost)).pow(id6CostPcs))
	v = v.times(ADI_ID6_Basescale.pow(id6CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID6mult = MultpP^effPcs
function ADI_ID6mult() {
	const id6EffPcs = ADI_effPcs("inf", 26)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id6EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID6_MultpP).pow(id6EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID7 ----------------
const ADI_ID7_MultpP = new Decimal(45)
const ADI_ID7_Startcost = new Decimal("1e150")
const ADI_ID7_Basecost = new Decimal("1e24")
const ADI_ID7_Basescale = new Decimal("4e4")

// ID7cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID7cost() {
	const id7CostPcs = ADI_pricePcs("inf", 27)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID7_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID7_Basecost)).pow(id7CostPcs))
	v = v.times(ADI_ID7_Basescale.pow(id7CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID7mult = MultpP^effPcs
function ADI_ID7mult() {
	const id7EffPcs = ADI_effPcs("inf", 27)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id7EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID7_MultpP).pow(id7EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}
// ---------------- ID8 ----------------
const ADI_ID8_MultpP = new Decimal(50)
const ADI_ID8_Startcost = new Decimal("1e240")
const ADI_ID8_Basecost = new Decimal("1e30")
const ADI_ID8_Basescale = new Decimal("1e6")

// ID8cost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_ID8cost() {
	const id8CostPcs = ADI_pricePcs("inf", 28)

	// —— 第一步：加减（暂无：价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(ADI_ID8_Startcost))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(ADI_cc5IdBase(ADI_ID8_Basecost)).pow(id8CostPcs))
	v = v.times(ADI_ID8_Basescale.pow(id8CostPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// ID8mult = MultpP^effPcs
function ADI_ID8mult() {
	const id8EffPcs = ADI_effPcs("inf", 28)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（MultpP^id8EffPcs 是「来源倍率的幂」→ 归乘除）——
	v = v.times(ADI_nerf24IdMultpP(ADI_ID8_MultpP).pow(id8EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}

// 无限维度倍率分发：1..8 → 各自的 IDMult，再乘复制品倍率 (lg(10+Rep))^3
function ADI_idMult(i) {
	let base = new Decimal(1)
	switch (i) {
		case 1: base = ADI_ID1mult(); break
		case 2: base = ADI_ID2mult(); break
		case 3: base = ADI_ID3mult(); break
		case 4: base = ADI_ID4mult(); break
		case 5: base = ADI_ID5mult(); break
		case 6: base = ADI_ID6mult(); break
		case 7: base = ADI_ID7mult(); break
		case 8: base = ADI_ID8mult(); break
	}
	// IC6C：Rep 效果改为降低 IDMult（IC7C 的 ID倍率×0 已移除，改为无限力量指数×0）
	let v = ADI_ic(6) ? base.div(ADI_repMult()) : base.times(ADI_repMult())
	// PU0.1：ID 也吃与反物质维度同款两项倍率（需买 PU0.1）
	v = v.times(ADI_pu11IdMult(i))
	v = v.times(ADI_cu32IdMult())   // CU3.2：×(Ts有效数量)^(0.5+0.02×星系)
	v = v.times(ADI_eu11IdMult())   // EU1.1：×lg(100+当前EP)^2
	// IC1B：ID 倍率 × log10(Tickspeed 效果)；条件 = IC1 已完成 且 该 ID 的自动化开启。
	// IC1 完成状态用 auto 层 i1 的解锁标记判定（跨 NG 保留，NG 清 ic 层也不会掉）。
	if (ADI_autoOwned(101) && ADI_autoActive(100 + i)) v = v.times(ADI_tsMult().log10())
	return v
}

// 无限维度价格分发：1..8 → 各自的 IDcost 函数
function ADI_idCost(i) {
	switch (i) {
		case 1: return ADI_ID1cost()
		case 2: return ADI_ID2cost()
		case 3: return ADI_ID3cost()
		case 4: return ADI_ID4cost()
		case 5: return ADI_ID5cost()
		case 6: return ADI_ID6cost()
		case 7: return ADI_ID7cost()
		case 8: return ADI_ID8cost()
	}
	return new Decimal(Infinity)
}

// PU2.2 用：ID1–ID3 原价格公式在给定 q 处的值（q 走 ADI_pricePcs 的同一套变换）
function ADI_idRawCostAt(i, q) {
	const info = i === 1
		? { start: ADI_ID1_Startcost, base: ADI_ID1_Basecost, scale: ADI_ID1_Basescale }
		: i === 2
			? { start: ADI_ID2_Startcost, base: ADI_ID2_Basecost, scale: ADI_ID2_Basescale }
			: { start: ADI_ID3_Startcost, base: ADI_ID3_Basecost, scale: ADI_ID3_Basescale }
	const costPcs = ADI_pricePcs("inf", 20 + i, q)
	return ADI_nerf22Start(info.start)
		.times(ADI_nerf22Base(ADI_cc5IdBase(info.base)).pow(costPcs))
		.times(info.scale.pow(costPcs.div(7).pow(2)))
}

// 无限维度数量（amt）：生产累积，存 player.inf.idAmt1..8（扁平字段，照旧版）
function ADI_idAmt(i) {
	if (i < 1 || i > 8) return new Decimal(0)
	const v = player.inf && player.inf["idAmt" + i]
	return v === undefined ? new Decimal(0) : new Decimal(v)
}

function ADI_idSetAmt(i, v) {
	if (!player.inf) return
	player.inf["idAmt" + i] = v
}

// 单维产量（每秒）= 数量(amt) × IDMult
function ADI_idProd(i) {
	if (i < 1 || i > 8) return new Decimal(0)
	return ADI_idAmt(i).times(ADI_idMult(i))
}

// Infinity Power（ID 链的产物）
function ADI_infPower() {
	if (!player.inf || player.inf.power === undefined) return new Decimal(0)
	return new Decimal(player.inf.power)
}

// powerMult = max(1, Infinity Power)^2.5（IC8C 指数 ÷5 → 0.5；IC7C 指数 ×0；IC7B 指数 +0.5）
function ADI_powerMult() {
	let exp = new Decimal(2.5)
	// —— 第一步：加减 ——
	if (ADI_icDone(7)) exp = exp.add(0.5)   // IC7B：指数 +0.5
	// —— 第二步：乘除 ——
	if (ADI_ic(8)) exp = exp.div(5)   // IC8C：指数 ÷5（2.5→0.5）
	if (ADI_ic(7)) exp = exp.times(0)  // IC7C：指数 ×0（无限力量效果归 1）
	return new Decimal(1).max(ADI_infPower()).pow(exp)
}

// 链式生产：ID8→ID7→…→ID1→Infinity Power。
// 同一 tick 内先算完所有增量再统一累加，避免「同 tick 连锁加速」（与 AM 维度链同口径）。
function ADI_idProduce(diff) {
	const step = new Decimal(diff)
	const gains = {}
	for (let i = 8; i >= 1; i--) {
		const gain = ADI_idProd(i).times(step)
		if (!gain.gt(0)) continue
		const target = i === 1 ? "power" : i - 1
		gains[target] = (gains[target] || new Decimal(0)).add(gain)
	}
	for (let i = 1; i <= 8; i++) {
		if (gains[i] && gains[i].gt(0)) ADI_idSetAmt(i, ADI_idAmt(i).add(gains[i]))
	}
	if (gains.power && gains.power.gt(0)) player.inf.power = ADI_infPower().add(gains.power)
}

// IP 超过无限里程碑门槛后，买 ID 不再消耗 IP（严格大于，等于门槛仍照常扣费）。
// 里程碑「达成一次即锁存」：达标时写 player.adiIdFree（根字段）；
// 效果读标记，本层（inf）重置不清除，只在更高层（NG）重置时清除。
const ADI_ID_FREE_THRESHOLD = new Decimal("1e1000")
function ADI_idFreeBuy() {
	if (!player.adiIdFree && ADI_infPoints().gt(ADI_ID_FREE_THRESHOLD)) player.adiIdFree = true
	return player.adiIdFree === true
}
function ADI_canBuyId(i) {
	return ADI_idFreeBuy() || ADI_infPoints().gte(ADI_idCost(i))
}

// 买一个 ID：花 IP → 价格次数 +1（只改 buyable）→ 数量 +1（amt）
function ADI_buyId(i) {
	if (i < 1 || i > 8) return false
	const cost = ADI_idCost(i)
	const free = ADI_idFreeBuy()
	if (!player.inf || !player.inf.points) return false
	if (!free && player.inf.points.lt(cost)) return false
	const id = 20 + i
	if (!free) player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("inf", id, ADI_pcs("inf", id).add(1))
	ADI_idSetAmt(i, ADI_idAmt(i).add(1))
	updateBuyableTemp("inf")
	return true
}


// @@ [15] IPB1.1–1.3 @@
// ============================================================
// 无限升级 / Infinity Buyable / IPB1.1–1.3
//   · 花 IP 购买，buyable id 11 / 12 / 13（inf 层已无 clickable，重置按钮走原生 prestige-button）
//   · 四类口径：pricePcs = ADI_pricePcs("inf", id)；effPcs = ADI_effPcs("inf", id)
//   · IPB1.1：DBMult 的**底数** × (1 + 0.2 × effPcs^0.75)
//   · IPB1.2：ADMult 的**底数** × (1 + 0.15 × effPcs)
//   · IPB1.3：IP gain × 2^effPcs
//   · IPB1.4（NG2 解锁）：IP gain × (log10(100+Inf Power))^(0.5×effPcs)
// ============================================================

const ADI_IPB11_ID = 11
const ADI_IPB12_ID = 12
const ADI_IPB13_ID = 13
const ADI_IPB14_ID = 14
const ADI_IPB11_Coef = new Decimal(0.2)
const ADI_IPB11_Exp = new Decimal(0.75)
const ADI_IPB12_Coef = new Decimal(0.15)
const ADI_IPB12_Exp = new Decimal(1)   // 线性：effPcs^1 = effPcs
const ADI_IPB13_Base = new Decimal(2)
const ADI_IPB13_PriceBase = new Decimal(16)
const ADI_IPB13_PriceExp = new Decimal(1.1)
const ADI_IPB14_PriceStart = new Decimal("1e110")
const ADI_IPB14_PriceBase = new Decimal("1e5")
const ADI_IPB14_PriceExp = new Decimal(1.25)
const ADI_IPB14_PriceTailBase = new Decimal(4)

// IPB1.1 效果 = 1 + 0.2 × effPcs^0.75（DBMult 底数的倍率）
function ADI_ipb11Effect() {
	const ipb11EffPcs = ADI_effPcs("inf", ADI_IPB11_ID)

	// —— 第一步：加减（1 + 加数；加数内部的乘与幂属于该加数的构成 → 归加减）——
	let v = new Decimal(1).add(ADI_IPB11_Coef.times(ipb11EffPcs.pow(ADI_IPB11_Exp)))

	// —— 第二步：乘除（暂无）——

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.1 价格 = 6^(1 + costPcs)
function ADI_ipb11Cost() {
	const ipb11CostPcs = ADI_pricePcs("inf", ADI_IPB11_ID)

	// —— 第一步：加减（底数 6 是常数、指数 1+ipb11CostPcs 是加减来源 → 归加减）——
	let v = new Decimal(1)
	const base = new Decimal(6)
	const exp = new Decimal(1).add(ipb11CostPcs)

	// —— 第二步：乘除（base^exp —— 有底数的幂 → 归乘除）——
	v = v.times(base.pow(exp))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.2 效果 = 1 + 0.15 × effPcs（ADMult 底数的倍率）
function ADI_ipb12Effect() {
	const ipb12EffPcs = ADI_effPcs("inf", ADI_IPB12_ID)

	// —— 第一步：加减（1 + 加数；加数内部的乘与幂属于该加数的构成 → 归加减）——
	let v = new Decimal(1).add(ADI_IPB12_Coef.times(ipb12EffPcs.pow(ADI_IPB12_Exp)))

	// —— 第二步：乘除（暂无）——

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.2 价格 = 10^(costPcs^2)
function ADI_ipb12Cost() {
	const ipb12CostPcs = ADI_pricePcs("inf", ADI_IPB12_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（10^(costPcs²) —— 底数 10、指数是 costPcs² → 归乘除）——
	v = v.times(new Decimal(10).pow(ipb12CostPcs.pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.3 效果 = 2^effPcs（乘在 IP gain 上）
function ADI_ipb13Effect() {
	const ipb13EffPcs = ADI_effPcs("inf", ADI_IPB13_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（2^ipb13EffPcs —— 有底数 2 → 归乘除）——
	v = v.times(ADI_IPB13_Base.add(ADI_eb12BaseAdd()).pow(ipb13EffPcs))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.3 价格 = 16^(costPcs^1.1)
function ADI_ipb13Cost() {
	const ipb13CostPcs = ADI_pricePcs("inf", ADI_IPB13_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除（16^(ipb13CostPcs^1.1) —— 底数 16 → 归乘除）——
	v = v.times(ADI_IPB13_PriceBase.pow(ipb13CostPcs.pow(ADI_IPB13_PriceExp)))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.4 效果 = (log10(100+Inf Power))^(0.5×effPcs)（乘在 IP gain 上）
function ADI_ipb14Effect() {
	if (!ADI_ngMilestone2()) return new Decimal(1)   // NG2 解锁前不生效
	const ipb14EffPcs = ADI_effPcs("inf", ADI_IPB14_ID)
	if (ipb14EffPcs.lte(0)) return new Decimal(1)   // 未购买时不生效

	// —— 第一步：加减（暂无）——

	// —— 第二步：乘除（log10(100+Inf Power)^(0.5×effPcs) —— 底数已算出 → 归乘除）——
	const base = new Decimal(100).add(ADI_infPower()).log10()
	const v = new Decimal(1).times(base.pow(ipb14EffPcs.times(0.5)))

	// —— 第三步：乘方（暂无）——

	return v
}

// IPB1.4 价格 = 1e110 × (1e5)^costPcs × 4^(costPcs^1.25)
function ADI_ipb14Cost() {
	const ipb14CostPcs = ADI_pricePcs("inf", ADI_IPB14_ID)

	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)

	// —— 第二步：乘除 ——
	v = v.times(ADI_IPB14_PriceStart)
		.times(ADI_IPB14_PriceBase.pow(ipb14CostPcs))
		.times(ADI_IPB14_PriceTailBase.pow(ipb14CostPcs.pow(ADI_IPB14_PriceExp)))

	// —— 第三步：乘方（暂无）——

	return v
}

// 买一个 IPB：花 IP → 价格次数 +1（只改 buyable；effPcs = pricePcs = pcs，无需额外字段）
function ADI_buyIpb(n) {
	let cost
	if (n === 1) cost = ADI_ipb11Cost()
	else if (n === 2) cost = ADI_ipb12Cost()
	else if (n === 3) cost = ADI_ipb13Cost()
	else if (n === 4) cost = ADI_ipb14Cost()
	else return false
	if (!player.inf || !player.inf.points || player.inf.points.lt(cost)) return false
	const id = 10 + n
	player.inf.points = player.inf.points.sub(cost)
	setBuyableAmount("inf", id, ADI_pcs("inf", id).add(1))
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

const ADI_IU11_PRICE = new Decimal(100)
const ADI_IU12_PRICE = new Decimal(325)
const ADI_IU13_PRICE = new Decimal(2880)
const ADI_IU21_PRICE = new Decimal(666)
const ADI_IU22_PRICE = new Decimal(4444)
const ADI_IU23_PRICE = new Decimal(114514)
const ADI_IU31_PRICE = new Decimal("1e270")
const ADI_IU32_PRICE = new Decimal("1e233")
const ADI_IU33_PRICE = new Decimal("1e8")

const ADI_IU11_ID = 11
const ADI_IU12_ID = 12
const ADI_IU13_ID = 13
const ADI_IU21_ID = 21
const ADI_IU22_ID = 22
const ADI_IU23_ID = 23
const ADI_IU31_ID = 31
const ADI_IU32_ID = 32
const ADI_IU33_ID = 33

// 无限次数（player.inf.times，每次无限重置 +1；IU3.3 还会自动加）
function ADI_infTimes() {
	if (!player.inf || player.inf.times === undefined) return new Decimal(0)
	return new Decimal(player.inf.times)
}

// 本次无限可获得的无限次数：C13B 完成后 = max(1, 本次无限最高 DB^0.5)，否则 1（IU3.3 的输入）
function ADI_infTimesGain() {
	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)
	const base = new Decimal(1)

	// —— 第二步：乘除（有底数的幂归乘除）——
	v = v.times(base)
	if (ADI_chDone(13)) {
		const peak = (player.a && player.a.peakDimBoost) || new Decimal(0)
		v = peak.pow(0.5).max(1)
	}

	// —— 第三步：乘方（暂无）——

	return v
}

// C13B 的被动 IP 属于自动化（开关开启即生效，跨 NG 保留）
// 每秒 IP = 可获得IP × 0.01% / (log10(1e10 + 可获得IP))^2；
// 本函数返回「系数」，由引擎 passiveGeneration 按 resetGain(=ADI_infGain()) × 系数 × diff 入账。
function ADI_ch13PassiveIPRate() {
	if (!ADI_autoActive(13)) return new Decimal(0)
	const gain = ADI_infGain()
	// —— 第一步：加减（1e10 + 可获得 IP）——
	const base = new Decimal("1e10").add(gain)
	// —— 第二步：乘除（0.0001 ÷ (log10(base))^2）——
	return new Decimal(0.0001).div(base.log10().pow(2))
}

// 已完成的挑战数（IU2.2 的输入）= 普通挑战完成数 + 2 × 无限挑战完成数 + 1 × CC 完成数。
// 每个 IC 完成视为 2 个额外普通挑战完成数（YG 2026-11-29）；每个 CC 完成视为 1 个（YG 2026-12-03）。
function ADI_completedChallenges() {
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
	// YG 2026-12-03：每个完成的 CC 视为 1 个普通挑战完成数（IU2.2 同样计入）
	const cc = player.cc && player.cc.challenges
	if (cc) {
		for (const id in cc) {
			if (!/^\d+$/.test(id)) continue
			n += Number(cc[id]) || 0
		}
	}
	return n
}

// IU1.1 效果（乘进 ADMult）= (log10(10 + 4 × 游玩分钟数))^2
function ADI_iu11Effect() {
	if (!ADI_iuOn(ADI_IU11_ID)) return new Decimal(1)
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
function ADI_iu12Effect() {
	if (!ADI_iuOn(ADI_IU12_ID)) return new Decimal(1)
	// —— 第一步：加减（1 + IP）——
	let v = new Decimal(1)
	const base = new Decimal(1).add(ADI_infPoints())
	// —— 第二步：乘除（IP 无幂，直接除）——
	v = v.div(base)
	// —— 第三步：乘方（暂无）——
	return v
}

// IU1.3 加成（加到 TB 第一效果系数）= +2
function ADI_iu13TBExtra() {
	return ADI_iuOn(ADI_IU13_ID) ? new Decimal(2) : new Decimal(0)
}

// IU2.1 效果（加到 AD 的 effPcs）= 2 × log10(1 + 无限次数)
function ADI_iu21Effect() {
	if (!ADI_iuOn(ADI_IU21_ID)) return new Decimal(0)
	// —— 第一步：加减（1 + 无限次数）——
	let v = new Decimal(1)
	const base = new Decimal(1).add(ADI_infTimes())
	// —— 第二步：乘除（log10 是函数不是幂 → 归乘除）——
	v = v.times(base.log10()).times(2)
	// —— 第三步：乘方（暂无）——
	return v
}

// IU2.2 效果（乘进 Tkspd）= 2^(已完成挑战数)
function ADI_iu22Effect() {
	if (!ADI_iuOn(ADI_IU22_ID)) return new Decimal(1)
	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)
	// —— 第二步：乘除（2^完成数 —— 有底数 → 归乘除）——
	v = v.times(new Decimal(2).pow(ADI_completedChallenges()))
	// —— 第三步：乘方（暂无）——
	return v
}

// IU2.3 效果（乘进 ADMult）= IP^0.1 × (log10(100 + IP))^2
function ADI_iu23Effect() {
	if (!ADI_iuOn(ADI_IU23_ID)) return new Decimal(1)
	const ip = ADI_infPoints()
	// —— 第一步：加减（100 + IP）——
	let v = new Decimal(1)
	const base = new Decimal(100).add(ip)
	// —— 第二步：乘除（IP^0.1 有底数 → 归乘除；log10 再平方 → 有底数的幂归乘除）——
	v = v.times(ip.pow(new Decimal(0.1)).times(base.log10().pow(2)))
	// —— 第三步：乘方（暂无）——
	return v
}

// IU3.1 效果（加进 Tkspd 有效购买数）= 8 × 星系有效购买数（未买则加 0）
function ADI_iu31Effect() {
	if (!ADI_iuOn(ADI_IU31_ID)) return new Decimal(0)
	// —— 第二步：乘除（8 × 星系有效数量）——
	return new Decimal(8).times(ADI_effPcs("a", 33))
}

// IU3.2 效果（加进 DB / TB / G 的有效购买数）= 0.4 × (log10(10 + IP))^0.4
function ADI_iu32Effect() {
	if (!ADI_iuOn(ADI_IU32_ID)) return new Decimal(0)
	const ip = ADI_infPoints()
	// —— 第一步：加减（10 + IP）——
	const base = new Decimal(10).add(ip)
	// —— 第二步：乘除（0.4 × (log10(10+IP))^0.4，有底数的幂归乘除）——
	return new Decimal(0.4).times(base.log10().pow(new Decimal(0.4)))
}

// IU3.3 每秒自动获得的无限次数 = 本次无限可获得的无限次数（ADI_infTimesGain，含 C13B 的 DB 峰值^0.5）× 1%
function ADI_iu33Effect() {
	if (!ADI_iuOn(ADI_IU33_ID)) return new Decimal(0)
	return ADI_infTimesGain().times(new Decimal(0.01))
}


