/* core-eternity.js —— [20] 永恒 E 层
 *
 * YG 2026-12-02：永恒 Eternity / E 层，重置级别与保留级别都高于 I（框架级别 7）。
 * 资源 = 永恒点 EP（player.e.points）；永恒次数 = player.e.times（初值 0，每次 E 重置 +1）。
 *   · EP gain = 9^(lg(IP)/300) × EU1.2 × EPB1.1，门槛 IP ≥ 1e308
 *   · onPrestige 清 I 及以下全部（所有游戏层），保留 NG 侧栏四层；times 本层累加、只有 NG 清
 *   · 永恒层级整行：NG2 且当前 IP 达到 1.79e308 后显示；ET 可用 AM / IP / CP / EP 购买（er 层 buyable 11–14）
 */
const ADI_E_RESET_LEVEL = "e"
const ADI_E_IP_THRESHOLD = new Decimal("1e308")   // 永恒重置门槛：IP ≥ 1e308
const ADI_ETERNITY_ROW_IP_THRESHOLD = new Decimal("1.79e308")

// 永恒层级整行显示条件：NG2 且当前 IP 达到 1.79e308；本次 NG 内达成后锁存
function ADI_eternityRowShown() {
	if (player && player.adiERowUnlocked === true) return true
	return ADI_ngMilestone2() && ADI_infPoints().gte(ADI_ETERNITY_ROW_IP_THRESHOLD)
}

// 本层资源：永恒点 EP
function ADI_eternityPoints() {
	return (player && player.e && player.e.points) ? new Decimal(player.e.points) : new Decimal(0)
}

// 永恒次数（player.e.times，初值 0）：保留级别 E(7)，本层重置累加，只有 NG 清
function ADI_eternityTimes() {
	if (!player.e || player.e.times === undefined) return new Decimal(0)
	return new Decimal(player.e.times)
}

// 本次永恒重置获得的永恒次数 = 1 × EU2.1
function ADI_eternityTimesGain() {
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	// —— 第二步：乘除 ——
	v = v.times(ADI_euEffect(21))
	return v
}

// 时间维度 TD / 时间碎片 TS / 永恒定理 ET
const ADI_TD_COUNT = 8
// 与 AD 同布局：TD1–TD4 用 11–14，TD5–TD8 用 21–24（按钮排成 2 行 × 4 列）
function ADI_tdBuyableId(i) { return i <= 4 ? 10 + i : 20 + (i - 4) }
// YG 2026-12-03 给定：T1D–T8D 的 Start / Base / Scale / MultpP
const ADI_TD_INFO = [
	{ start: new Decimal(10),   base: new Decimal(5),     scale: new Decimal(2),    multpP: new Decimal(3) },
	{ start: new Decimal(32),   base: new Decimal(16),    scale: new Decimal(4),    multpP: new Decimal(4) },
	{ start: new Decimal(500),  base: new Decimal(125),   scale: new Decimal(10),   multpP: new Decimal(5) },
	{ start: new Decimal(1e4),  base: new Decimal(2.7e3), scale: new Decimal(32),   multpP: new Decimal(6) },
	{ start: new Decimal(1e7),  base: new Decimal(1e4),   scale: new Decimal(100),  multpP: new Decimal(7) },
	{ start: new Decimal(1e12), base: new Decimal(1e10),  scale: new Decimal(625),  multpP: new Decimal(8) },
	{ start: new Decimal(1e25), base: new Decimal(1e15),  scale: new Decimal(5000), multpP: new Decimal(9) },
	{ start: new Decimal(1e50), base: new Decimal(1e20),  scale: new Decimal(1e5),  multpP: new Decimal(10) },
]
function ADI_timeShards() {
	if (!player.e || player.e.shards === undefined) return new Decimal(0)
	return new Decimal(player.e.shards)
}
// TD 总有效购买数（DltU1.3 用）
function ADI_tdEffTotal() {
	let s = new Decimal(0)
	for (let i = 1; i <= ADI_TD_COUNT; i++) s = s.add(ADI_effPcs("e", ADI_tdBuyableId(i)))
	return s
}

function ADI_tdProdAmt(i) { return (player.e && player.e["tdProd" + i]) ? new Decimal(player.e["tdProd" + i]) : new Decimal(0) }
function ADI_tdAddProdAmt(i, x) {
	if (!player.e) return
	const key = "tdProd" + i
	player.e[key] = ADI_tdProdAmt(i).add(x)
}
// ER1.3.5（DB→TD）倍率：最终 DB MultpP（含 CC2B/IPB1.1/ER2.2.3 加成）^(DB 有效购买数^0.25)。
// 显示为实际公式同源（曾误用 dbDimMult^√DBeffPcs 导致按钮显示天文倍率但 TD 没吃到）。
function ADI_er135Mult() {
	return ADI_dbFinalMultpP().pow(ADI_effPcs("a", ADI_DB_BUYABLE_ID).pow(0.25))
}
function ADI_tdAmt(i) {
	let v = ADI_effPcs("e", ADI_tdBuyableId(i)).add(ADI_tdProdAmt(i))
	if (ADI_erHas(1, 35)) v = v.times(ADI_er135Mult())   // ER1.3.5（DB→TD）：MultpP^(DB effPcs^0.5) 对 TD 生效
	return v
}
// TD 倍率 = MultpP^effPcs × EU2.2 / 产量 = 数量 × 倍率（数量 0 时倍率=1）
function ADI_tdMult(i) {
	if (ADI_ec(9) && i >= 6) return new Decimal(0)
	let mp = ADI_TD_INFO[i - 1].multpP
	if (ADI_erHas(1, 25)) mp = mp.times(new Decimal("1e100").add(ADI_dsMult()).log10().log10())
	let v = mp.pow(ADI_effPcs("e", ADI_tdBuyableId(i))).times(ADI_euEffect(22))
	v = v.times(ADI_ec11MultReward("e", ADI_tdBuyableId(i)))   // EC11B：在整体指数之前生效
	if (ADI_ec(7)) v = v.pow(0.01)
	v = v.times(ADI_ec7Reward())
	v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：与 Nerf2.3 同指数，在整体指数/膨胀前
	return ADI_ec11DimOut("e", ADI_tdBuyableId(i), v)
}
function ADI_tdProd(i) { return ADI_tdAmt(i).times(ADI_tdMult(i)) }

// TD 价格 = Start × Base^costPcs × Scale^((costPcs/costScaleDiv)^2)，花 EP
function ADI_tdRawCostAt(i, q) {
	const info = ADI_TD_INFO[i - 1]
	const costPcs = ADI_costPcs("e", ADI_tdBuyableId(i), q)
	return ADI_dimStdCost(ADI_nerf22Start(info.start), ADI_nerf22Base(info.base), info.scale, costPcs)
}
function ADI_tdCost(i) { return ADI_tdRawCostAt(i, ADI_pcs("e", ADI_tdBuyableId(i))) }
function ADI_canBuyTd(i) { return ADI_eternityPoints().gte(ADI_tdCost(i)) }
function ADI_buyTdOnce(i) {
	const cost = ADI_tdCost(i)
	if (ADI_eternityPoints().lt(cost)) return false
	player.e.points = ADI_eternityPoints().sub(cost)
	addBuyables("e", ADI_tdBuyableId(i), new Decimal(1))
	return true
}
function ADI_buyTd(i) {
	if (!ADI_buyTdOnce(i)) return false
	updateBuyableTemp("e")
	return true
}
function ADI_buyMaxTd(i, refresh = true) {
	const id = ADI_tdBuyableId(i)
	return ADI_bulkBuy(
		"e", id, ADI_pcs("e", id), ADI_eternityPoints(), (q) => ADI_tdRawCostAt(i, q),
		(spent) => { player.e.points = ADI_eternityPoints().sub(spent) },
		false, refresh
	)
}
// 链式生产（YG 2026-12-03）：TD8→TD7→…→TD1→时间碎片。
// 与 AD / ID 共用 ADI_chainSettle 快照口径，禁止同 tick 连锁。
function ADI_tdProduce(diff) {
	if (!player.e) return
	ADI_chainSettle(
		diff,
		ADI_TD_COUNT,
		(i) => ADI_tdProd(i),
		(i) => i === 1 ? 0 : i - 1,
		ADI_tdAddProdAmt,
		(gain) => { player.e.shards = ADI_timeShards().add(gain) }
	)
}
// 时间碎片项（YG 2026-12-19）：[12 + ER1.4.5] × (lg(10 + 时间碎片))^0.8 × EPB1.3；TS=0 时为 0。
// 该项就是「转换为」的计数频率升级数，加进 Tickspeed 的 effPcs。
// 时间碎片系数 [12 + ER1.4.5]（ER1.4.5 = 3×TB_effPcs^0.25）；抽出来供说明页显示当前值
function ADI_tsShardCoef() {
	return ADI_erHas(1, 45) ? new Decimal(12).add(new Decimal(1.5).times(ADI_tbEffPcs().pow(0.25))) : new Decimal(12)
}
function ADI_tsShardEffPcs() {
	// 0 碎片时不加成：否则公式在 0 处不为 0，会白送 Tickspeed 一级（基础机制回归会全动）
	if (ADI_timeShards().lte(0)) return new Decimal(0)
	// —— 第一步：加减 ——
	const coef = ADI_tsShardCoef()
	let v = new Decimal(10).add(ADI_timeShards())
	// —— 第二步：乘除 ——
	v = v.log10()
	// —— 第三步：乘方 ——
	v = v.pow(0.8).times(coef).times(ADI_ebEffect(33))
	return v
}

// ===================== 永恒升级 EU / 购买项 EPB =====================
// 一条 = 一个升级：效果、价格、标题与描述都在同一个表项里（改一个 EU 只改一条）。
// neutral = 未购买时 effect() 的返回值（乘性给 1、加性给 0、开关型给 false）。
const ADI_EU_DEFS = [
	{
		id: 11, title: "EU1.1", cost: new Decimal(1), neutral: new Decimal(1),
		desc: "根据当前 EP 增加 CD、ID 倍率以及 CP、IP 获取",
		effect: function () { return ADI_eternityPoints().add(50).log10().pow(3) },
	},
	{
		id: 12, title: "EU1.2", cost: new Decimal(8), neutral: new Decimal(1),
		desc: "根据永恒次数增加 EP 获取",
		effect: function () { return ADI_eternityTimes().times(0.5).add(1).pow(3) },
	},
	{
		id: 13, title: "EU1.3", cost: new Decimal("1e14"), neutral: false,
	desc: "根据当前 IP 增加 A8D 的有效购买数",
		effect: function () { return true },
		effectDisplay() { return "+" + format(ADI_eu13A8EffPcs()) },   // YG 2026-12-08：按钮显示当前 effPcs 加值
	},
	{
		id: 21, title: "EU2.1", cost: new Decimal(32768), neutral: new Decimal(1),
		desc: "根据无限次数增加永恒次数获取",
		effect: function () { return new Decimal(100).add(ADI_infTimesEff()).log10() },
	},
	{
		id: 22, title: "EU2.2", cost: new Decimal("1e8"), neutral: new Decimal(1),
		desc: "根据游玩时间和永恒次数增加 TD 倍率",
		effect: function () { return new Decimal(player.timePlayed || 0).div(3600).times(ADI_eternityTimes()) },
	},
	{
		id: 23, title: "EU2.3", cost: new Decimal("1e25"), neutral: new Decimal(0),
		desc: "根据 EP 增加无限层 Buyable 的有效购买数",
		effect: function () { return new Decimal(10000).add(ADI_eternityPoints()).log10().pow(0.5).times(5) },
	},
]

// 永恒购买项 EPB（花 EP，价格随购买数增长）；每条 effect 用 effPcs、cost 用 costPcs，id = 31..33
const ADI_EB_DEFS = [
	{
		id: 31, title: "EPB1.1", desc: "根据有效购买数增加 EP 获取",
		effect: function () {
			const base = ADI_erHas(1, 15) ? new Decimal(3.4) : new Decimal(3)   // ER1.5 追加：EPB1.1 底数 +0.6
			return base.pow(ADI_ebPcs(31).pow(0.9))
		},
		cost: function (rawPcs) { const pcs = rawPcs === undefined ? ADI_ebCostPcs(31) : ADI_costPcs("e", 31, rawPcs); return new Decimal(25).pow(pcs).times(new Decimal(13).pow(pcs.div(ADI_costScaleDiv()).pow(1.5))) },
	},
	{
		id: 32, title: "EPB1.2", desc: "根据有效购买数增加 IPB1.3 底数",
		effect: function () { return new Decimal(0.05).times(ADI_ebPcs(32).pow(0.5)) },
		cost: function (rawPcs) { const pcs = rawPcs === undefined ? ADI_ebCostPcs(32) : ADI_costPcs("e", 32, rawPcs); return new Decimal(50).pow(pcs).times(new Decimal("1e4").pow(pcs.div(ADI_costScaleDiv()).pow(2))) },
	},
	{
		id: 33, title: "EPB1.3", desc: "根据有效购买数增加时间碎片效果系数",
		effect: function () { return ADI_ebPcs(33).times(0.1).add(1) },
		cost: function (rawPcs) {
			const pcs = rawPcs === undefined ? ADI_ebCostPcs(33) : ADI_costPcs("e", 33, rawPcs)
			return new Decimal(10).pow(pcs.times(2.5).add(new Decimal("1.2").pow(pcs.div(ADI_costScaleDiv()))))
		},
	},
]

function ADI_euDef(id) { for (let i = 0; i < ADI_EU_DEFS.length; i++) if (ADI_EU_DEFS[i].id === Number(id)) return ADI_EU_DEFS[i]; return null }
function ADI_ebDef(id) { for (let i = 0; i < ADI_EB_DEFS.length; i++) if (ADI_EB_DEFS[i].id === Number(id)) return ADI_EB_DEFS[i]; return null }

// EU 是否已购买（原生 upgrades）
function ADI_euHas(id) { return hasUpgrade("e", id) }
// 统一取值入口：未购买返回该条目的 neutral（乘 1 / 加 0 / false）
function ADI_euEffect(id) {
	const d = ADI_euDef(id)
	if (!d) return new Decimal(0)
	return ADI_euHas(d.id) ? d.effect() : d.neutral
}
// EPB 效果与价格（id = 31..33）
function ADI_ebPcs(id) { return ADI_effPcs("e", id) }
// 3 个 EPB 的有效购买数总和（2.5.5 的「EPB有效数量总和」）
function ADI_ebPcsSum() {
	let sum = new Decimal(0)
	for (let id = 31; id <= 33; id++) sum = sum.add(ADI_ebPcs(id))
	return sum
}
function ADI_ebCostPcs(id) { return ADI_costPcs("e", id) }
function ADI_ebEffect(id) { const d = ADI_ebDef(id); return d ? d.effect() : new Decimal(1) }
function ADI_ebCost(id, rawPcs) { const d = ADI_ebDef(id); return d ? d.cost(rawPcs) : new Decimal(Infinity) }
function ADI_buyEbOnce(id) {
	const cost = ADI_ebCost(id)
	if (ADI_eternityPoints().lt(cost)) return false
	player.e.points = ADI_eternityPoints().sub(cost)
	addBuyables("e", id, new Decimal(1))
	return true
}

function ADI_buyEb(id) {
	if (!ADI_buyEbOnce(id)) return false
	updateBuyableTemp("e")
	return true
}
function ADI_buyMaxEb(id, refresh = true) {
	return ADI_bulkBuy(
		"e", id, ADI_pcs("e", id), ADI_eternityPoints(), (n) => ADI_ebCost(id, n),
		(spent) => { player.e.points = ADI_eternityPoints().sub(spent) },
		false, refresh
	)
}
// EP gain = 9^(lg(IP)/300) × EU1.2 × EPB1.1
function ADI_eternityGain() {
	const ip = ADI_infPoints()
	if (ip.lte(0)) return new Decimal(0)
	// —— 第二步：乘除 ——
	let v = new Decimal(9).pow(ip.log10().div(300))
	v = v.times(ADI_euEffect(12)).times(ADI_ebEffect(31))
	if (ADI_erHas(2, 51)) v = v.times(new Decimal(3).add(ADI_erEffCount()).pow(3))   // ER5.1（直接→E）：×(5+ER有效数量)^4
	if (ADI_erHas(1, 55)) v = v.times(new Decimal(4).pow(ADI_gPcs().pow(0.5)))   // ER5.5（G→E）：×4^(星系有效数量^0.5)（YG 2026-12-21）
	if (ADI_erHas(1, 65)) v = v.times(ADI_repBonusAmt().log10().pow(5))   // ER6.5（Rep→E）：EPgain ×(lg(Rep))^3（YG 2026-12-21）
	v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：EPgain 与 Nerf2.3 同指数，在膨胀前
	return ADI_dltExp(v)   // Dlt：10^x → 10^(x^0.85)
}

// 门槛：IP ≥ 1e308
function ADI_canEternity() { return ADI_infPoints().gte(ADI_E_IP_THRESHOLD) }

// 永恒重置要清的层：按同级保留判定——只有保留级别 < E(7) 的层才清。
// 清 a / ctn / cc / inf / rep / ic / ch；保留侧栏四层、e 自身与 E 同级的 er/ec/dlt、tree*。
function ADI_eResetLayers() {
	const out = []
	for (const id in layers) {
		if (id.indexOf("tree") === 0) continue
		if (!ADI_isResetBy(id, ADI_E_RESET_LEVEL)) continue
		out.push(id)
	}
	return out
}

// E 级重置时同层内部要保留的字段：永恒次数 15（里程碑 id 15）把 IU/CU 保留级别提到 E(7)，
// 于是 E 重置虽然清 ctn/inf 层，却保留它们的 upgrades（其余字段照常清）。
// 永恒次数 25/50：把 ctnTimes/infTimes 保留级别提到 E，E 重置保留 times。
function ADI_eResetKeep(id) {
	const keep = []
	// 永恒里程碑：AM/Ctn/I 三层里程碑数组的保留级别提到 E 后，E 重置不再清对应 milestones
	if (id === "a") {
		if (!ADI_isResetBy("aMilestones", ADI_E_RESET_LEVEL)) keep.push("milestones")
	}
	if (id === "ctn") {
		if (!ADI_isResetBy("cu", ADI_E_RESET_LEVEL)) keep.push("upgrades")
		if (!ADI_isResetBy("ctnTimes", ADI_E_RESET_LEVEL)) keep.push("times")
		if (!ADI_isResetBy("ctnMilestones", ADI_E_RESET_LEVEL)) keep.push("milestones")
	}
	if (id === "inf") {
		if (!ADI_isResetBy("iu", ADI_E_RESET_LEVEL)) keep.push("upgrades")
		if (!ADI_isResetBy("infTimes", ADI_E_RESET_LEVEL)) keep.push("times")
		if (!ADI_isResetBy("infMilestones", ADI_E_RESET_LEVEL)) keep.push("milestones")
	}
	return keep
}

// E 级重置内容（永恒重置 / EC、Dlt 挑战进出 / ER 重置预设共用）：
// 清 I 及以下全部层，清锁存标记与时间碎片；不含 EP 入账、永恒次数、DP 结算与 ER 预设恢复。
function ADI_eResetContent() {
	const ids = ADI_eResetLayers()
	for (let i = 0; i < ids.length; i++) {
		layerDataReset(ids[i], ADI_eResetKeep(ids[i]))
		if (player[ids[i]] && player[ids[i]].activeChallenge !== undefined) {
			player[ids[i]].activeChallenge = null
		}
	}
	// 锁存标记：E 高于 I，全部清除
	player.adiAmFree = false
	player.adiIdFree = false
	player.adiDbKeepG = false
	player.points = new Decimal(0)
	updateBuyableTemp("a")
	// YG 2026-12-07：时间碎片属于 E 级内容，任何 E 级重置都清
	if (player.e) player.e.shards = new Decimal(0)
	// YG 2026-12-08：TD 链式生产累积保留级别 = I(6)，E 级重置(7)清；主动购买数 buyables 随 e 层(E)同级保留不清
	if (player.e && ADI_isResetBy("tdAmt", ADI_E_RESET_LEVEL)) {
		for (let i = 1; i <= ADI_TD_COUNT; i++) player.e["tdProd" + i] = new Decimal(0)
	}
}

function ADI_eUpgrades() {
	const out = {}
	for (const d of ADI_EU_DEFS) {
		out[d.id] = {
			title: d.title,
			description: d.desc,
			cost: d.cost,
			effectDisplay() {
				if (typeof d.effectDisplay === "function") return d.effectDisplay()
				if (d.neutral === false) return ADI_euHas(d.id) ? "已激活" : "未激活"
				if (new Decimal(d.neutral).eq(0)) return "+" + format(ADI_euEffect(d.id))
				return "×" + format(ADI_euEffect(d.id))
			},
		}
	}
	return out
}

function ADI_eBuyables() {
	const out = {}
	for (const d of ADI_EB_DEFS) {
		out[d.id] = {
			title: d.title,
			cost() { return d.cost() },
			canAfford() { return ADI_eternityPoints().gte(d.cost()) },
			buy() { ADI_buyEb(d.id) },
			buyMax() { ADI_buyMaxEb(d.id) },
			display() {
				const cur = d.id === 32 ? "+" : "×"
				return d.desc + "\n等级 " + formatWhole(ADI_ebPcs(d.id)) +
					"\n当前：" + cur + format(ADI_ebEffect(d.id)) +
					"\n价格 " + format(d.cost()) + " EP"
			},
		}
	}
	return out
}

function ADI_tdBuyables() {
	const out = {}
	for (let i = 1; i <= ADI_TD_COUNT; i++) {
		const id = ADI_tdBuyableId(i)
		out[id] = ADI_dimBuyableDef({
			title: "第" + i + "时间维度",
			cost: () => ADI_tdCost(i),
			canAfford: () => ADI_canBuyTd(i),
			buy: () => ADI_buyTd(i),
			buyMax: () => ADI_buyMaxTd(i),
			amount: () => ADI_tdAmt(i),
			mult: () => ADI_tdMult(i),
			prod: () => ADI_tdProd(i),
			priceUnit: " EP",
		})
	}
	return out
}

// 引擎原生 onPrestige：调 E 级重置内容；EP 入账由引擎 addPoints 负责。
function ADI_onEternityPrestige() {
	// YG 2026-12-18：DP 改为 dltTick 每秒累积，不再在 E 重置时一次性结算（不覆盖）
	const oldTimes = ADI_eternityTimes()
	const timesGain = ADI_eternityTimesGain()

	ADI_eResetContent()

	player.e.times = oldTimes.add(timesGain)
	// YG 2026-12-18：所有重置 ER 的行为统一恢复到正常值（清空研究 + 返还 ET），不再自动读取 none 预设
	if (player.er) ADI_erResetToNormal()
}
