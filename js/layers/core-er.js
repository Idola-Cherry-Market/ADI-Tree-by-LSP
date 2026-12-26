/* core-er.js —— 永恒定理 ET / 永恒研究表 ER / 场景预设 */

// ET 总量（YG 2026-12-06）：4 个 ET Buyable 的有效数量总和 + DltU1.2（实时导出）
function ADI_eternityTheorems() {
	let v = new Decimal(0)
	for (let i = 11; i <= 14; i++) v = v.add(ADI_effPcs("er", i))
	v = v.add(ADI_dltU12Add())   // DltU1.2：ET 总数 +2×lg(峰值dt)
	return v
}
// 已花费 ET 存在 player.er.points；可用 ET = 总量 − 已花费
function ADI_etSpent() {
	if (!player.er || player.er.points === undefined) return new Decimal(0)
	return new Decimal(player.er.points)
}
function ADI_etAvailable() { return ADI_eternityTheorems().sub(ADI_etSpent()) }

// ET 四种购买项（er 层 buyable 11–14）：资源、价格、扣费同表管理
const ADI_ET_DEFS = [
	{
		id: 11, resName: "AM",
		amt: function () { return (player && player.points) ? new Decimal(player.points) : new Decimal(0) },
		spend: function (cost) { player.points = ADI_etResAmt(1).sub(cost) },
		cost: function (pcs) { return new Decimal(10).pow(new Decimal(30000).add(pcs.times(5000).div(ADI_costScaleDiv())).times(pcs)) },
	},
	{
		id: 12, resName: "IP",
		amt: function () { return ADI_infPoints() },
		spend: function (cost) { player.inf.points = ADI_infPoints().sub(cost) },
		cost: function (pcs) { return new Decimal(10).pow(new Decimal(90).add(pcs.times(10).div(ADI_costScaleDiv())).times(pcs)) },
	},
	{
		id: 13, resName: "CP",
		amt: function () { return ADI_ctnPoints() },
		spend: function (cost) { player.ctn.points = ADI_ctnPoints().sub(cost) },
		cost: function (pcs) { return new Decimal(10).pow(new Decimal(40).add(pcs.times(4).div(ADI_costScaleDiv())).times(pcs)) },
	},
	{
		id: 14, resName: "EP",
		amt: function () { return ADI_eternityPoints() },
		spend: function (cost) { player.e.points = ADI_eternityPoints().sub(cost) },
		cost: function (pcs) { return new Decimal(64).pow(pcs.div(ADI_costScaleDiv()).pow(1.5)) },
	},
]
const ADI_ET_RESOURCES = ADI_ET_DEFS.map(function (d) { return d.resName })

function ADI_etDef(i) { return ADI_ET_DEFS[i - 1] }
function ADI_etBuyableId(i) { return 10 + i }
function ADI_etResourceName(i) { const d = ADI_etDef(i); return d ? d.resName : "" }
function ADI_etResAmt(i) { const d = ADI_etDef(i); return d ? d.amt() : new Decimal(0) }
function ADI_etCost(i, rawPcs) { const d = ADI_etDef(i); return d ? d.cost(ADI_costPcs("er", ADI_etBuyableId(i), rawPcs)) : new Decimal(1) }
function ADI_etCanBuy(i) { return ADI_etResAmt(i).gte(ADI_etCost(i)) }

function ADI_buyMaxEt(i, refresh = true) {
	const d = ADI_etDef(i)
	if (!d || !player.er) return false
	const id = ADI_etBuyableId(i)
	return ADI_bulkBuy("er", id, ADI_pcs("er", id), ADI_etResAmt(i), (q) => ADI_etCost(i, q), d.spend, false, refresh)
}

function ADI_buyEtOnce(i) {
	const d = ADI_etDef(i)
	if (!d || !player.er) return false
	const cost = ADI_etCost(i)
	if (ADI_etResAmt(i).lt(cost)) return false
	d.spend(cost)
	const id = ADI_etBuyableId(i)
	setBuyableAmount("er", id, ADI_pcs("er", id).add(1))
	return true
}

function ADI_buyEt(i) {
	if (!ADI_buyEtOnce(i)) return false
	updateBuyableTemp("er")
	return true
}

function ADI_erEtBuyables() {
	const out = {}
	for (let i = 1; i <= ADI_ET_DEFS.length; i++) {
		const res = ADI_etResourceName(i)
		out[ADI_etBuyableId(i)] = {
			title: "ET ← " + res,
			cost() { return ADI_etCost(i) },
			canAfford() { return ADI_etCanBuy(i) },
			buy() { ADI_buyEt(i) },
			buyMax() { ADI_buyMaxEt(i) },
			display() { return "根据购买数增加永恒定理\n当前：+1\n价格 " + format(ADI_etCost(i)) + " " + res },
		}
	}
	return out
}

// 跨层连乘因子（表2 2.2 / 3.2 与 RepU ER2.36 共用）
function ADI_erA2to7Product() {
	let v = new Decimal(1)
	for (let i = 2; i <= 7; i++) v = v.times(ADI_dimAmt(i))
	return v
}
function ADI_erCtn5Product() {
	let v = ADI_cResBonus(0)
	for (let i = 1; i <= 4; i++) v = v.times(ADI_cResBonus(i))
	return v
}

// 永恒研究 ER 两页表（表2 为表1 的转置）
const ADI_ER_TABLES = {
	ert1: {
		title: "永恒研究表1",
		rows: ["直接", "DS", "DB", "TB", "G", "Rep"],
		cols: ["直接", "AM", "Ctn", "Inf", "E"],
	},
	ert2: {
		title: "永恒研究表2",
		rows: ["直接", "AM", "Ctn", "Inf", "E"],
		cols: ["直接", "DS", "DB", "TB", "G", "Rep"],
	},
}

const ADI_ER_NODES = {
	ert1: {
		// 第1行（直接行）
		11: { base: 1,  desc: "所有的价格超增长由(costpcs/7)改为(costpcs/8)" },
		12: { base: 2,  desc: "A8D effPcs ×1.04" },
		13: { base: 5,  desc: "连续维度每级倍率 ×2.5" },
		14: { base: 8,  desc: "IPgain 中 NG 点系数 −8" },
		15: { base: 12, desc: "EPB1.1 效果底数 +0.4" },
		// 第1列（直接列）第2~6行
		21: { base: 3,  desc: "DS gain ×(A8D effPcs)^(DB有效数量)" },
		31: { base: 4,  desc: "DB Basescale*0.8" },
		41: { base: 5,  desc: "TB Basescale*0.8" },
		51: { base: 10, desc: "G 第一效果底数 +0.025" },
		61: { base: 15, desc: "复制能力最终值 ^2（当前显示 ^2 带来的倍率=平方前底数）" },
		// 第2行（DS 行）
		22: { base: 6,  desc: "A1D–A7D 倍率 ×DSMult^0.06" },
		23: { base: 8,  desc: "CPgain公式的底数*log(log(1e10+DSMult))" },
		24: { base: 14, desc: "ID 每级倍率*(log(1e1024+DSmult))^0.25" },
		25: { base: 20, desc: "TD 每级倍率*log(log(1e100+DSMult))" },
		// 第3行（DB 行）
		32: { base: 7,  desc: "DBMult 效果^2对 Tickspeed 生效" },
		33: { base: 12, desc: "CD和CPB effpcs +0.4*DB effpcs^0.5" },
		34: { base: 18, desc: "IPgain ×3^DB" },
		35: { base: 24, desc: "最终DB MultpP^(DB有效数量^0.25)对TD生效" },
		// 第4行（TB 行）
		42: { base: 10, desc: "所有 AD effPcs +TB有效数量" },
		43: { base: 15, desc: "CPgain ×2.5^TB" },
		44: { base: 27, desc: "Inf PWR 指数 +0.2×TB^0.25" },
		45: { base: 38, desc: "Time Shards 系数 + 1.5*TB^0.25" },
		// 第5行（G 行）
		52: { base: 16, desc: "Tickspeed upg +2*星系有效数量" },
		53: { base: 21, desc: "CD倍率 ×TsUpgEffect^(0.05*G有效数量)" },
		54: { base: 30, desc: "复制品升级 effPcs +0.75*星系有效数量" },
		55: { base: 40, desc: "EPgain ×4^(星系有效数量^0.5)" },
		// 第6行（Rep 行）
		62: { base: 18, desc: "ADcost ÷ Rep^3" },
		63: { base: 25, desc: "CPgain公式中的A8D+25×(lg复制品)^0.5" },
		64: { base: 60, desc: "复制品提供的ID倍率 * 复制品 ^0.02" },
		65: { base: 78, desc: "EPgain ×(lg(Rep))^5" },
	},
	ert2: {
		// 第1行（直接行）
		11: { base: 2,  desc: "无限次数获取*星系数量" },
		12: { base: 3,  desc: "DSMult ^1.06" },
		13: { base: 5,  desc: "DBMult ^1.5" },
		14: { base: 10, desc: "TB 第一效果系数 +3" },
		15: { base: 12, desc: "G Basescale*0.8" },
		16: { base: 14, desc: "复制速度 ×2880" },
		// 第1列（直接列）第2~5行
		21: { base: 4,  desc: "Tickspeed upg ×1.04" },
		31: { base: 6,  desc: "连续升级所有 log() ×2" },
		41: { base: 8,  desc: "ID 每级倍率 ×5" },
		51: { base: 9,  desc: "EPgain ×(3+ER购买数)^3" },
		// 第2列（AM）第2~5行
		22: { base: 6,  desc: "DSMult ×(A2D–A7D 数量连乘)^0.003" },
		32: { base: 7,  desc: "DSMult ×(Ctn 五资源连乘)^7" },
		42: { base: 13, desc: "Inf PWR的倍率^3对DS生效" },
		52: { base: 18, desc: "DSMult × T1Damt^(18*(log(10+Time Shards转换的Tickspeed upg))" },
		// 第3列（DB）第2~5行
		23: { base: 8,  desc: "DB 每级倍率 × (1+星系第一效果)" },
		33: { base: 11, desc: "DB 有效购买数+log(100+CP)^0.5" },
		43: { base: 16, desc: "DB Startcost −2×lg(10+IP)^0.75" },
		53: { base: 25, desc: "DB 有效购买数 +15*lg(1e16+EP)^0.5" },
		// 第4列（TB）第2~5行
		24: { base: 16, desc: "TB Startcost −2×Tickspeed upg^0.75" },
		34: { base: 18, desc: "TB 第二效果系数 +0.5*CPB总有效购买数^0.5" },
		44: { base: 20, desc: "IU1.3/2.1/3.2 对 TB 再生效一次" },
		54: { base: 33, desc: "TB effPcs +10*lg(1e10+EP)^0.5" },
		// 第5列（E）第2~5行
		25: { base: 17, desc: "G 第一效果指数 +0.04×(lg(lg(1e10+AM)))^1.5" },
		35: { base: 22, desc: "G Startcost −2*所有CD和CPB有效购买数总和" },
		45: { base: 35, desc: "G 有效数量 +lg(10+无限次数)" },
		55: { base: 50, desc: "G 第二效果底数 +0.002×EPB有效数量总和^0.25" },
		// 第6列（Rep）第2~5行
		26: { base: 21, desc: "复制速度 ×Tickspeed upg^0.75" },
		36: { base: 30, desc: "RepU价格/(Ctn5种资源乘积)" },
		46: { base: 49, desc: "复制能力和复制速度 *7^(Inf PWR 指数)" },
		56: { base: 69, desc: "RepU 价格 ÷ EP^69" },
	},
}

function ADI_erData(tableId, id) {
	const map = ADI_ER_NODES[tableId]
	return map ? map[id] : undefined
}
function ADI_erHas(table, id) {
	if (typeof hasUpgrade !== "function") return false
	return hasUpgrade(table === 1 ? "ert1" : "ert2", id)
}
function ADI_erForEachId(fn) {
	for (const tableId of ["ert1", "ert2"]) {
		const def = ADI_ER_TABLES[tableId]
		const tableNum = tableId === "ert1" ? 1 : 2
		for (let i = 1; i <= def.rows.length; i++) {
			for (let j = 1; j <= def.cols.length; j++) fn(tableNum, i * 10 + j)
		}
	}
}
function ADI_erBoughtCount() {
	if (typeof hasUpgrade !== "function") return 0
	let n = 0
	ADI_erForEachId((t, id) => { if (ADI_erHas(t, id)) n++ })
	return n
}
function ADI_erEffPcs(table, id) { return ADI_erHas(table, id) ? new Decimal(1) : new Decimal(0) }
function ADI_erEffCount() {
	let n = new Decimal(0)
	ADI_erForEachId((t, id) => { n = n.add(ADI_erEffPcs(t, id)) })
	return n
}

// ER 递增项 = (已购ER数 × (1 + 0.025×NG点)) × (0.25 + 0.01×...)
function ADI_erExtraCost() {
	const n = new Decimal(ADI_erBoughtCount())
		.times(new Decimal(1).add(new Decimal(0.025).times(ADI_ngPoints())))
	return n.times(new Decimal(0.25).add(n.times(0.01)))
}
// EC 加价：在 EC 中时每个 ER + (2 + 0.5×EC序号)
function ADI_erEcSurcharge() {
	if (!player.ec || player.ec.activeChallenge === null || player.ec.activeChallenge === undefined) return new Decimal(0)
	const n = ADI_ecNum(player.ec.activeChallenge)
	if (!(n >= 1)) return new Decimal(0)
	return new Decimal(2).add(new Decimal(0.5).times(n))
}
function ADI_erCost(base) { return new Decimal(base).add(ADI_erEcSurcharge()) }
// YG 2026-12-16：ER 节点简称统一为 ER[表序号].[行号].[列号]（如 ER1.5.1），按钮/说明页/文档/断言同源
function ADI_erNodeName(tableId, i, j) { return "ER" + (tableId === "ert1" ? "1" : "2") + "." + i + "." + j }

// 不显示「当前效果」行的节点（YG 2026-12-19）：常量型或用户指定不显示。
// ER1.1.1–1.1.5、ER1.3.1–1.5.1（ert1 的 11–15 / 31,41,51）；
// ER2.2.1–2.4.1、ER2.1.4–2.1.6、ER2.4.4（ert2 的 21,31,41 / 14,15,16 / 44）。
const ADI_ER_NOW_HIDDEN = {
	ert1: [11, 12, 13, 14, 15, 31, 41, 51],
	ert2: [21, 31, 41, 14, 15, 16, 44],
}
function ADI_erShowNow(tableId, id) {
	const list = ADI_ER_NOW_HIDDEN[tableId]
	return !(list && list.indexOf(id) >= 0)
}

// 乘方型研究的「当前效果」= 乘方后 ÷ 乘方前 = 该研究带来的倍率增量（YG 2026-12-21）。
// 生效值 dbDimMult/dsMult 里已内置该乘方（core-a.js），故用 final^(1-1/exp) 反推增量，
// 保证公式与显示同源、且不重复乘方。未购买时该研究不生效，返回 1。
function ADI_erPowGain(tableId, id) {
	const exp = id === 12 ? 1.06 : 1.5
	if (!ADI_erHas(tableId, id)) return new Decimal(1)
	const final = id === 12 ? ADI_dsMult() : ADI_dbDimMult()
	return final.pow(new Decimal(1).sub(new Decimal(1).div(exp)))
}

// ER 节点当前效果（显示在 ER 按钮上）：按节点返回该效果当前的数值文本。
// 与 desc 同源，desc 是公式说明，这里是实时数值；改公式时两处都要同步。
function ADI_erEffectNow(tableId, id) {
	const D = (x) => new Decimal(x)
	const pcsA = (bid) => ADI_pcs("a", bid)
	const effA = (bid) => ADI_effPcs("a", bid)
	const t1 = {
		11: "s=8",
		12: "×1.04",
		13: "×2.5",
		14: "−4",
		15: "+0.4",
		21: () => "×" + format(effA(24).pow(effA(ADI_DB_BUYABLE_ID))),
		22: () => "×" + format(ADI_dsMult().pow(0.06)),
		23: () => "×" + format(ADI_er123CpBaseMult()),
		24: () => "×" + format(D("1e1024").add(ADI_dsMult()).log10().pow(0.25)),
		25: () => "×" + format(D("1e100").add(ADI_dsMult()).log10().log10()),
		31: "×0.8",
		32: () => "×" + format(ADI_dbDimMult().pow(2)),
		33: () => "+" + format(D(0.4).times(effA(ADI_DB_BUYABLE_ID).pow(0.5))),
		34: () => "×" + format(D(3).pow(pcsA(ADI_DB_BUYABLE_ID))),
		35: () => "×" + format(ADI_er135Mult()),   // ER1.3.5：与实际 TD 公式同源（MultpP^√DBeffPcs），不是 dbDimMult
		41: "×0.8",
		42: () => "+" + format(ADI_tbEffPcs()),
		43: () => "×" + format(D(2.5).pow(ADI_tbEffPcs())),
		44: () => "+" + format(D(0.2).times(ADI_powerTbPcs().pow(0.25))),
		45: () => "+" + format(new Decimal(1.5).times(ADI_tbEffPcs().pow(0.25))),
		51: "+0.025",
		52: () => "+" + format(D(2).times(ADI_gPcs())),
		53: () => "×" + format(ADI_er153Mult()),   // ER1.5.3：显示计算后的倍率 TsUpgEffect^(0.21×G)，与实际 CD 公式同源
		54: () => "+" + format(ADI_gPcs().times(0.75)),
		55: () => "×" + format(D(4).pow(ADI_gPcs().pow(0.5))),
		61: () => "×" + format(ADI_er161BeforeSquare()),   // ER1.6.1：只显示 ^2 带来的倍率=平方前的底数（不含 ×7.5，未 ^2），与实际公式同源
		62: () => "÷" + format(ADI_repAmt().pow(3)),
		63: () => "+" + format(ADI_er163Add()),
		64: () => "×" + format(ADI_repAmt().pow(0.02)),
		65: () => "×" + format(ADI_repAmt().log10().pow(5)),
	}
	const t2 = {
		11: () => "×" + format(ADI_gPcs()),
		12: () => "×" + format(ADI_erPowGain("ert2", 12)),   // ER2.1.2：^1.06 带来的增量倍率（乘方后÷乘方前）
		13: () => "×" + format(ADI_erPowGain("ert2", 13)),   // ER2.1.3：^1.5 带来的增量倍率（乘方后÷乘方前）
		14: "+3",
		15: "×0.8",
		16: "×2880",
		21: "×1.04",
		22: () => "×" + format(ADI_erA2to7Product().pow(0.003)),
		23: () => "×" + format(ADI_geffect1().add(1)),
		24: () => "−" + format(D(2).times(ADI_tsEffPcs().pow(0.75))),
		25: () => "+" + format(D(0.04).times(D("1e10").add(player.points || 0).log10().log10().pow(1.5))),
		26: () => "×" + format(ADI_tsEffPcs().pow(0.75)),
		31: "×2",
		32: () => "×" + format(ADI_erCtn5Product().pow(7)),
		33: () => "+" + format(D(100).add(ADI_ctnPoints()).log10().pow(0.5)),
		34: () => "+" + format(D(0.5).times(ADI_cbOnlySum().pow(0.5))),
		35: () => "−" + format(ADI_cbEffPcsSum().times(2)),
		36: () => "÷" + format(ADI_erCtn5Product()),
		41: "×5",
		42: () => "×" + format(ADI_powerMult().pow(3)),
		43: () => "−" + format(D(2).times(D(10).add(ADI_infPoints()).log10().pow(0.75))),
		44: () => "+" + format(ADI_iu13TBExtra()),
		45: () => "+" + format(D(10).add(ADI_infTimes()).log10()),
		46: () => "×" + format(D(7).pow(ADI_powerExp())),
		51: () => "×" + format(D(3).add(ADI_erEffCount()).pow(3)),
		52: () => "×" + format(ADI_tdAmt(1).pow(D(18).times(D(10).add(ADI_tsShardEffPcs()).log10()))),
		53: () => "+" + format(D(15).times(D("1e16").add(ADI_eternityPoints()).log10().pow(0.5))),
		54: () => "+" + format(D(10).times(D("1e10").add(ADI_eternityPoints()).log10().pow(0.5))),
		55: () => "+" + format(D(0.002).times(ADI_ebPcsSum().pow(0.25))),
		56: () => "÷" + format(ADI_eternityPoints().pow(69)),
	}
	const m = tableId === "ert1" ? t1 : t2
	const v = m[id]
	if (v === undefined) return "—"
	return typeof v === "function" ? v() : v
}

function ADI_erGrid(layerId) {
	const def = ADI_ER_TABLES[layerId]
	const out = { rows: def.rows.length, cols: def.cols.length }
	for (let i = 1; i <= def.rows.length; i++) {
		for (let j = 1; j <= def.cols.length; j++) {
			const who = def.rows[i - 1], what = def.cols[j - 1]
			const id = i * 10 + j
			const r1 = ADI_erData(layerId, id)
			if (r1) {
				out[id] = {
					title: ADI_erNodeName(layerId, i, j),
					description: r1.desc,
					cost() { return ADI_erCost(r1.base).add(ADI_erExtraCost()) },
					currencyInternalName: "points",
					currencyLayer: "er",
					currencyDisplayName: "ET",
					unlocked() { return true },
					tooltip() { return "价格：" + format(r1.base) + " +" + format(ADI_erExtraCost()) },
				}
			} else {
				out[id] = {
					title: ADI_erNodeName(layerId, i, j),
					description: who + " 增强 " + what,
					cost: new Decimal("1e999"),
					canAfford: false,
					unlocked() { return true },
					tooltip() { return "价格与效果数值待 YG 给定" },
				}
			}
		}
	}
	return out
}

const ADI_ER_EC_BY_NAME = {
	"AM": 1, "DS": 2, "Ctn": 3, "DB": 4, "Inf": 5, "TB": 6, "E": 7, "G": 8,
	"直接列": 9, "Rep": 10, "直接行": 11,
}
function ADI_erEcName(name, kind) {
	const key = (name === "直接") ? ("直接" + (kind === "row" ? "行" : "列")) : name
	const n = ADI_ER_EC_BY_NAME[key]
	return n === undefined ? "EC?" : "EC" + n
}

function ADI_erNodeBase(tableId, id) {
	const d = ADI_erData(tableId, id)
	return d ? d.base : undefined
}
function ADI_erNodeCost(tableId, id) {
	const base = ADI_erNodeBase(tableId, id)
	if (base === undefined) return null
	return ADI_erCost(base).add(ADI_erExtraCost())
}
function ADI_erBuyResearch(tableId, id) {
	if (typeof hasUpgrade === "function" && hasUpgrade(tableId, id)) return false
	if (!player[tableId] || !player.er) return false
	const cost = ADI_erNodeCost(tableId, id)
	if (cost === null || ADI_etAvailable().lt(cost)) return false
	player.er.points = ADI_etSpent().add(cost)
	player[tableId].upgrades.push(Number(id))
	needCanvasUpdate = true
	// YG 2026-12-18：预设不再随购买自动保存，只能用主页按钮手动保存/读取
	return true
}

const ADI_ER_CLICKABLES = {
	11: {
		title: "重置永恒研究",
		display: "清空当前场景的 ER 并返还 ET<br>（相当于一次无收益永恒）",
		tooltip: "清空所有已购 ER 并全额返还 ET（恢复到 ER 正常值）；同时执行一次 E 级重置（清 I 及以下、不给 EP、不涨永恒次数、不结算 Dlt）。手动保存的预设不受影响。",
		unlocked() { return true },
		canClick() { return true },
		onClick() { ADI_erResetPreset() },
	},
}

function ADI_erEtBanner() {
	return '<div style="text-align:center;font-size:18px;margin-bottom:8px">你当前拥有 ' +
		'<b style="color:#d59ac4;font-size:26px">' + format(ADI_etAvailable()) + '</b> 个 ET</div>'
}

function ADI_erTableHtml(tableId) {
	const def = ADI_ER_TABLES[tableId]
	const cellW = 180, gap = 4
	const style = "border-collapse:separate;border-spacing:" + gap + "px;margin:0 auto;"
	const corner = 'border:0;text-align:center;color:var(--muted-foreground);font-size:12px;font-weight:400;'
	const lab = 'border:0;text-align:center;font-size:12px;font-weight:500;'
	let h = ADI_erEtBanner()
	h += '<table style="' + style + '">'
	h += '<tr><td style="' + corner + '"></td>'
	for (const c of def.cols) h += '<td style="' + lab + '">' + c + '</td>'
	h += '<td style="' + corner + '"></td></tr>'
	for (let i = 1; i <= def.rows.length; i++) {
		const r = def.rows[i - 1]
		h += '<tr><td style="' + lab + '">' + r + '</td>'
		for (let j = 1; j <= def.cols.length; j++) {
			const id = i * 10 + j
			const bought = typeof hasUpgrade === "function" && hasUpgrade(tableId, id)
			const upgDef = ADI_ER_TABLES[tableId].rows && layers[tableId].upgrades[id]
			const nodeCost = ADI_erNodeCost(tableId, id)
			const afford = !bought && nodeCost !== null && ADI_etAvailable().gte(nodeCost)
			const cls = "upg " + tableId + (bought ? " bought" : (afford ? " can" : " locked"))
			const detail = upgDef && upgDef.description ? upgDef.description : ""
			const nameLine = '<span style="font-size:12px;color:var(--muted-foreground);display:block;margin-bottom:2px">' +
				ADI_erNodeName(tableId, i, j) + '</span>'
			const price = nodeCost !== null
				? ("<br><span style=\"font-size:12px;color:var(--muted-foreground)\">价格：" + format(ADI_erCost(ADI_erNodeBase(tableId, id))) +
					" +" + format(ADI_erExtraCost()) + "</span>") : ""
			const nowLine = ADI_erData(tableId, id) && ADI_erShowNow(tableId, id)
				? ("<br><span style=\"font-size:12px;color:var(--muted-foreground)\">当前：" + ADI_erEffectNow(tableId, id) + "</span>") : ""
			h += '<td style="padding:0"><button id="upgrade-' + tableId + '-' + id + '" class="' + cls +
				'" style="width:' + cellW + 'px;min-height:120px;border-radius:25%;border:2px solid;font-size:13px;line-height:1.35;padding:6px;overflow:visible;" onclick="ADI_erBuyResearch(\'' + tableId + '\',' + id + ')">' +
				nameLine + detail + nowLine + price + '</button></td>'
		}
		h += '<td style="' + lab + '">' + ADI_erEcName(r, "row") + '</td></tr>'
	}
	h += '<tr><td style="' + corner + '"></td>'
	for (const c of def.cols) h += '<td style="' + lab + '">' + ADI_erEcName(c, "col") + '</td>'
	h += '<td style="' + corner + '"></td></tr>'
	return h
}

// —— ER 场景预设（AM / IP / CP / EP / EC1–EC11 / Dlt）——
// key "none" 沿用存档映射，显示名改为 AM；ip/cp/ep 为新增的三组预设。
const ADI_ER_PRESET_KEY_LIST = ["none", "ip", "cp", "ep", "ec1", "ec2", "ec3", "ec4", "ec5", "ec6", "ec7", "ec8", "ec9", "ec10", "ec11", "dlt"]
function ADI_erPresetKeys() { return ADI_ER_PRESET_KEY_LIST.slice() }
function ADI_erPresetLabel(key) {
	if (key === "none") return "AM"
	if (key === "ip") return "IP"
	if (key === "cp") return "CP"
	if (key === "ep") return "EP"
	if (key === "dlt") return "Dlt"
	return "EC" + String(key).slice(2)
}
function ADI_erSceneKey() {
	if (ADI_inDlt()) return "dlt"
	if (player.ec && player.ec.activeChallenge !== null && player.ec.activeChallenge !== undefined) {
		return "ec" + ADI_ecNum(player.ec.activeChallenge)
	}
	return "none"
}
function ADI_erPresetBlank() { return { t1: [], t2: [], spent: new Decimal(0) } }
function ADI_erPresetSnapshot() {
	return {
		t1: (player.ert1 && player.ert1.upgrades) ? player.ert1.upgrades.slice() : [],
		t2: (player.ert2 && player.ert2.upgrades) ? player.ert2.upgrades.slice() : [],
		spent: ADI_etSpent(),
	}
}
function ADI_erPresetApply(snap) {
	if (!snap) return
	player.ert1.upgrades = []
	player.ert2.upgrades = []
	const list = []
	for (const t of ["ert1", "ert2"]) {
		const ids = snap[t === "ert1" ? "t1" : "t2"] || []
		for (const id of ids) {
			const base = ADI_erNodeBase(t, Number(id))
			if (base !== undefined) list.push({ t, id: Number(id), base: new Decimal(base) })
		}
	}
	list.sort(function (a, b) { return a.base.cmp(b.base) })
	const total = ADI_eternityTheorems()
	let spent = new Decimal(0)
	for (const it of list) {
		const cost = ADI_erNodeCost(it.t, it.id)
		if (cost === null) continue
		if (total.sub(spent).lt(cost)) continue
		player[it.t].upgrades.push(it.id)
		spent = spent.add(cost)
	}
	player.er.points = spent
	needCanvasUpdate = true
}
function ADI_erPresetSaveKey(key) {
	if (!player.er || ADI_erPresetKeys().indexOf(key) < 0) return
	player.er.presets = player.er.presets || {}
	player.er.presets[key] = ADI_erPresetSnapshot()
}
function ADI_erPresetLoadKey(key) {
	if (!player.er || ADI_erPresetKeys().indexOf(key) < 0) return
	player.er.presets = player.er.presets || {}
	if (player.er.presets[key] === undefined) player.er.presets[key] = ADI_erPresetBlank()
	// YG 2026-12-26：读取预设前先执行一次永恒重置（E 级重置内容：清 I 及以下、不给 EP、不涨永恒次数、ER 还原正常值）
	ADI_erResetPreset()
	ADI_erPresetApply(player.er.presets[key])
}
function ADI_erPresetButtonsHtml() {
	const btnStyle = "padding:4px 10px;border-radius:8px;border:1px solid var(--muted-foreground);background:transparent;color:inherit;cursor:pointer;font-size:12px;"
	let h = '<div style="max-width:660px;margin:0 auto 6px">'
	h += '<div style="text-align:center;font-size:13px;color:var(--muted-foreground);margin-bottom:4px">'
	h += 'ER 预设：保存=记录当前 ER；读取=先执行一次永恒重置（清 I 及以下、不给 EP、不涨永恒次数），再按当前 ET 从便宜到贵买回（仅手动；进出 EC/Dlt 会重置 ER）</div>'
	h += '<table style="border-collapse:separate;border-spacing:4px;margin:0 auto;font-size:12px">'
	const keys = ADI_erPresetKeys()
	for (let i = 0; i < keys.length; i += 2) {
		h += '<tr>'
		for (let j = 0; j < 2; j++) {
			const key = keys[i + j]
			if (key === undefined) { h += '<td></td>'; continue }
			const snap = player.er && player.er.presets ? player.er.presets[key] : undefined
			const count = snap ? ((snap.t1 || []).length + (snap.t2 || []).length) : 0
			const active = player.er && player.er.curScene === key
			h += '<td style="border:1px solid var(--muted-foreground);border-radius:8px;padding:3px 6px;white-space:nowrap">'
			h += '<span style="font-weight:600;margin-right:6px">' + ADI_erPresetLabel(key) + (active ? ' ✓' : '') + '</span>'
			h += '<span style="color:var(--muted-foreground);margin-right:6px">已存 ' + count + ' 项</span>'
			h += '<button style="' + btnStyle + '" onclick="ADI_erPresetSaveKey(\'' + key + '\')">保存预设</button> '
			h += '<button style="' + btnStyle + '" onclick="ADI_erPresetLoadKey(\'' + key + '\')">读取预设</button>'
			h += '</td>'
		}
		h += '</tr>'
	}
	h += '</table></div>'
	return h
}
// YG 2026-12-18：ER 正常值 = 清空所有 ER 研究 + 全额返还 ET（er.points 归零）。
// 凡重置 ER 都走这里，保证不多不少；不碰手动保存的 presets 存档。
function ADI_erResetToNormal() {
	if (!player.er) return
	if (player.ert1) player.ert1.upgrades = []
	if (player.ert2) player.ert2.upgrades = []
	player.er.points = new Decimal(0)
	needCanvasUpdate = true
}
function ADI_erResetPreset() {
	ADI_erResetToNormal()
	ADI_ecReset()
}
