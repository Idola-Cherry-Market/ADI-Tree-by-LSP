/* core-dlt.js —— 时间膨胀 Dlt / dt / DP / DltU1.1–2.3 / dtB1.1–1.3 */

const ADI_DLT_ID = 11
const ADI_DLT_DT_IP_REQUIREMENT = new Decimal("1.79e308")   // Dlt 内开始生产 dt 的 IP 门槛
function ADI_inDlt() { return inChallenge("dlt", ADI_DLT_ID) }

// DP（膨胀点数）：层资源 points 存 dt，DP 存 player.dlt.dp
function ADI_dltPoints() {
	return (player.dlt && player.dlt.dp !== undefined) ? new Decimal(player.dlt.dp) : new Decimal(0)
}
function ADI_dltDt() {
	return (player.dlt && player.dlt.points !== undefined) ? new Decimal(player.dlt.points) : new Decimal(0)
}
function ADI_dltPeakDt() {
	return (player.dlt && player.dlt.peakDt !== undefined) ? new Decimal(player.dlt.peakDt) : new Decimal(0)
}
function ADI_dltEff(id) { return ADI_effPcs("dlt", id) }

// —— Dlt 升级 U1.1–U2.3 ——
const ADI_DLTU_DEFS = [
	{ id: 11, title: "DltU1.1", cost: new Decimal(1000),   desc: "根据峰值 dt 增加全体 AD（含 A0D）倍率", effectStr: () => "×" + format(ADI_dltU11Mult()) },
	{ id: 12, title: "DltU1.2", cost: new Decimal("1e6"),  desc: "根据峰值 dt 增加 ET 总量",           effectStr: () => "+" + format(ADI_dltU12Add()) },
	{ id: 13, title: "DltU1.3", cost: new Decimal("1e8"),  desc: "根据 TD 总有效购买数增加 dt 生产",   effectStr: () => "×" + format(ADI_dltU13Mult()) },
	{ id: 21, title: "DltU2.1", cost: new Decimal("1e13"), desc: "Dlt 内 AD（含 A0D）与 Tickspeed ^1.5（膨胀前生效）", effectStr: () => "^" + format(ADI_dltU21Exp()) },
	{ id: 22, title: "DltU2.2", cost: new Decimal("1e19"), desc: "根据峰值 dt 增加 IP 获取",           effectStr: () => "×" + format(ADI_dltU22Mult()) },
	{ id: 23, title: "DltU2.3", cost: new Decimal("1e28"), desc: "DB、TB、星系基础价格增长 ×0.9", effectStr: () => "×" + format(ADI_dltU23Scale()) },
]
function ADI_dltuHas(id) { return hasUpgrade("dlt", id) }
function ADI_dltUEffect(id) {
	const d = ADI_DLTU_DEFS.find(function (x) { return x.id === Number(id) })
	return d && ADI_dltuHas(d.id)
}
function ADI_dltU() {
	return (player && player.dlt && player.dlt.upgrades) ? player.dlt.upgrades : []
}
function ADI_dltU11Mult() {
	if (!ADI_dltUEffect(11)) return new Decimal(1)
	const peak = ADI_dltPeakDt()
	if (peak.lte(0)) return new Decimal(1)
	return peak.pow(ADI_inDlt() ? 2000 : 800)
}
function ADI_dltU12Add() {
	if (!ADI_dltUEffect(12)) return new Decimal(0)
	const peak = ADI_dltPeakDt()
	return peak.lte(1) ? new Decimal(0) : peak.log10().times(2)
}
function ADI_dltU13Mult() { return ADI_dltUEffect(13) ? ADI_tdEffTotal() : new Decimal(1) }
function ADI_dltU21Exp() { return (ADI_inDlt() && ADI_dltUEffect(21)) ? new Decimal(1.5) : new Decimal(1) }
function ADI_dltU22Mult() {
	if (!ADI_dltUEffect(22)) return new Decimal(1)
	const peak = ADI_dltPeakDt()
	if (peak.lte(0)) return new Decimal(1)
	return peak.pow(ADI_inDlt() ? 150 : 50)
}
function ADI_dltU23Scale() { return ADI_dltUEffect(23) ? new Decimal(0.9) : new Decimal(1) }

function ADI_dltUpgrades() {
	const out = {}
	for (const d of ADI_DLTU_DEFS) {
		out[d.id] = {
			title: d.title,
			description: function () { return d.desc },
			cost: d.cost,
			currencyDisplayName: "dt",
			effectDisplay: d.effectStr,
		}
	}
	return out
}

// —— Dlt 购买项 B1.1–B1.3 ——
const ADI_DTB_DEFS = [
	{ id: 11, title: "dtB1.1", desc: "根据有效购买数增加 DP 获取",                         cost: (p) => new Decimal(25).pow(p).times(new Decimal(3).pow(p.div(ADI_costScaleDiv()).pow(1.5))) },
	{ id: 12, title: "dtB1.2", desc: "根据有效购买数增加 dt 生产",                         cost: (p) => new Decimal(10).pow(p).times(new Decimal(2).pow(p.div(ADI_costScaleDiv()).pow(1.5))) },
	{ id: 13, title: "dtB1.3", desc: "根据有效购买数和最高 dt 增加星系有效购买数",          cost: (p) => new Decimal(1024).pow(p.div(ADI_costScaleDiv()).pow(2)) },
]
function ADI_dltCost(id, rawPcs) {
	const d = ADI_DTB_DEFS.find(function (x) { return x.id === Number(id) })
	if (!d) return new Decimal(Infinity)
	return d.cost(ADI_costPcs("dlt", id, rawPcs))
}
function ADI_buyDtBOnce(id) {
	const cost = ADI_dltCost(id)
	if (ADI_dltDt().lt(cost)) return false
	player.dlt.points = ADI_dltDt().sub(cost)
	addBuyables("dlt", id, new Decimal(1))
	return true
}

function ADI_buyDtB(id) {
	if (!ADI_buyDtBOnce(id)) return false
	updateBuyableTemp("dlt")
	return true
}
function ADI_buyMaxDtB(id, refresh = true) {
	return ADI_bulkBuy(
		"dlt", id, ADI_pcs("dlt", id), ADI_dltDt(),
		(n) => ADI_dltCost(id, n),
		(spent) => { player.dlt.points = ADI_dltDt().sub(spent) },
		false, refresh
	)
}
function ADI_dtBuyables() {
	const out = {}
	for (const d of ADI_DTB_DEFS) {
		out[d.id] = {
			title: d.title,
			cost() { return ADI_dltCost(d.id) },
			canAfford() { return ADI_dltDt().gte(ADI_dltCost(d.id)) },
			buy() { ADI_buyDtB(d.id) },
			buyMax() { ADI_buyMaxDtB(d.id) },
			display() {
				let cur
				if (d.id === 11) cur = "×" + format(new Decimal(3).pow(ADI_dltEff(11)))
				else if (d.id === 12) cur = "×" + format(new Decimal(2).pow(ADI_dltEff(12)))
				else cur = "+" + format(ADI_dltGalaxyPcsAdd())
				return d.desc + "\n等级 " + formatWhole(ADI_pcs("dlt", d.id)) +
					"\n有效购买数 " + format(ADI_dltEff(d.id)) +
					"\n当前：" + cur +
					"\n价格 " + format(ADI_dltCost(d.id)) + " dt"
			},
		}
	}
	return out
}

// —— dt 速率 / DP 结算 / Dlt 挑战 ——
function ADI_dltDpMult() { return new Decimal(3).pow(ADI_dltEff(11)) }
function ADI_dltDtRate() {
	if (!ADI_inDlt()) return new Decimal(0)
	if (ADI_infPoints().lt(ADI_DLT_DT_IP_REQUIREMENT)) return new Decimal(0)   // IP 未达 1.79e308 不生产 dt
	return ADI_dltPoints().times(new Decimal(2).pow(ADI_dltEff(12))).times(ADI_dltU13Mult()).pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：dt 速率与 Nerf2.3 同指数
}
// dtB1.3：G effPcs += 5×(1+0.1×eff13)×[log(log(峰值dt))]^6；整体<0（即 log(log(peak))≤0，peak≤10）时为 0
function ADI_dltGalaxyPcsAdd() {
	const peak = ADI_dltPeakDt()
	if (peak.lte(1)) return new Decimal(0)            // log10(peak)≤0，二次 log 无定义
	const inner = peak.log10().log10()                 // log(log(峰值dt))，显示层 log 即 log10
	if (inner.lte(0)) return new Decimal(0)            // 整体小于 0 时为 0
	return new Decimal(5).times(new Decimal(1).add(ADI_dltEff(13).times(0.1))).times(inner.pow(6))
}
// 可得 DP 速率（每秒可得 DP 的 5%）：DPgain × dtB1.1倍率 × 0.05
// DPgain = (lg(IP) ÷ 30)^1.5 × 9^(lg(EPgain)^0.5)（YG 2026-12-19）
function ADI_dltDpGain() { return ADI_dltDpBase().times(ADI_dltDpMult()).times(0.05) }
function ADI_dltTick(diff) {
	if (!ADI_inDlt() || !player.dlt) return
	// YG 2026-12-18：DP 改为每秒 += 可得DP的5%（持续累积，不再永恒重置时覆盖）
	player.dlt.dp = ADI_dltPoints().add(ADI_dltDpGain().times(diff))
	const rate = ADI_dltDtRate()
	if (rate.lte(0)) return
	player.dlt.points = ADI_dltDt().add(rate.times(diff))
	if (player.dlt.points.gt(ADI_dltPeakDt())) player.dlt.peakDt = player.dlt.points
}
function ADI_dltExp(v, exp) {
	if (!ADI_inDlt() || v.lte(0)) return v
	// 维度倍率与 Tickspeed 传 exp=0.75；IP/CP/EP gain 走默认 0.85
	return new Decimal(10).pow(v.log10().pow(exp === undefined ? 0.85 : exp))
}
// DPgain = (lg(IP) ÷ 30)^1.5 × 9^(lg(EPgain)^0.5)（YG 2026-12-19）；IP≤0 或 EPgain≤1 时按 0（避免 lg 非正）
function ADI_dltDpBase() {
	const ip = ADI_infPoints()
	const epGain = ADI_eternityGain()
	if (ip.lte(0) || epGain.lte(1)) return new Decimal(0)
	const ipPart = ip.log10().div(30)
	return ipPart.pow(1.5).times(new Decimal(9).pow(epGain.log10().pow(0.5)))
}
// YG 2026-12-18：DP 不再在永恒重置时一次性结算，改为 dltTick 每秒累积；保留此函数做兼容（按 1 秒累积）
function ADI_dltSettle() {
	if (!ADI_inDlt()) return
	player.dlt.dp = ADI_dltPoints().add(ADI_dltDpGain())
}
const ADI_DLT_CHALLENGES = {
	[ADI_DLT_ID]: {
		name: "时间膨胀",
		challengeDescription: "所有维度倍率、Tickspeed，以及 IP/CP/EP 的获取都会随时间膨胀变慢，数值越高削弱越明显；DP 每秒累积可得DP的5%，仅在 Dlt 中由 DP 生产 dt",
		goalDescription: "达到1.79e308 IP",
		rewardDescription: "Dlt 内每秒按当前 EP 产量累积可得DP的 5%",
		goal: ADI_CH_GOAL,
		currencyInternalName: "points",
		currencyLayer: "inf",
		currencyDisplayName: "IP",
		style: { width: "260px", height: "130px", borderRadius: "8px" },
		fullDisplay: () => "",
		canComplete: () => false,
		onEnter() { ADI_erResetToNormal(); ADI_ecReset(); ADI_dltResetTimer() },
		onExit() { ADI_erResetToNormal(); ADI_ecReset(); ADI_dltResetTimer() },
	},
}
function ADI_dltResetTimer() {
	if (!player.dlt) return
	player.dlt.points = new Decimal(0)
}
