/* row4.js —— 树第 4 行：永恒 E / 永恒研究 ER / 永恒挑战 EC / 时间膨胀 Dlt
 *
 * displayRow 3：position 0 永恒 `e` / 1 永恒研究 `er` / 2 永恒挑战 `ec` / 3 时间膨胀 `dlt`。
 * 树链：… → I → E（inf.branches 加 "e"，见 row2.js）；右侧三项为 E 的支线（YG 2026-12-02 指定）。
 * 重置级别 / 保留级别 = 7（高于 I=6），见 core-ng.js 的 ADI_RESET_LEVELS。
 *
 * EP gain = 9^(lg(IP)/300)，门槛 IP ≥ 1e308；NG2 后显示；永恒次数 player.e.times（初值 0）。
 * ER / EC / Dlt 为骨架占位层，内容与公式待 YG 给定。
 */
// 永恒升级 EU（YG 2026-12-03）：价格单位均为 EP
const ADI_EU_INFO = {
	11: { title: "EU1.1", desc: "IDMult × 当前 EP", cost: new Decimal(5) },
	12: { title: "EU1.2", desc: "EP gain × 永恒次数", cost: new Decimal(300) },
	13: { title: "EU1.3", desc: "可用 IP 买 A8D（pcs 倍率 1）", cost: new Decimal("1e14") },
	21: { title: "EU2.1", desc: "永恒次数获取 × lg(100+无限次数)", cost: new Decimal(32768) },
	22: { title: "EU2.2", desc: "TD 倍率 × 游玩时间(h) × 永恒次数", cost: new Decimal("1e8") },
	23: { title: "EU2.3", desc: "Inf Buyable pcs +(lg(100+EP))^0.75", cost: new Decimal("1e25") },
}
function ADI_eUpgrades() {
	const out = {}
	for (const id in ADI_EU_INFO) {
		const info = ADI_EU_INFO[id]
		out[id] = {
			title: info.title,
			description: info.desc,
			cost: info.cost,
			tooltip() { return info.desc + "；价格 " + format(info.cost) + " EP" },
		}
	}
	return out
}

// 永恒购买项 EB（YG 2026-12-03）：花 EP，价格随购买数增长
const ADI_EB_INFO = {
	31: { title: "EBuyable1.1", desc: "EP gain ×3^(pcs^0.9)",
	      cost() { return new Decimal(32).pow(ADI_ebPcs(1)) } },
	32: { title: "EBuyable1.2", desc: "IPB1.3 底数 +0.05×pcs^0.5",
	      cost() { return new Decimal(10).pow(ADI_ebPcs(2).pow(2)) } },
	33: { title: "EBuyable1.3", desc: "免费 Ts 升级 ×(1+0.1×pcs)",
	      cost() { return new Decimal(10).pow(ADI_ebPcs(3).times(5).add(new Decimal(2).pow(ADI_ebPcs(3).div(5)))) } },
}
function ADI_eBuyables() {
	const out = {}
	for (const id in ADI_EB_INFO) {
		const info = ADI_EB_INFO[id]
		const i = id - 30
		out[id] = {
			title: info.title,
			tooltip() { return info.desc + "；价格 " + format(info.cost()) + " EP" },
			cost() { return info.cost() },
			canAfford() { return ADI_eternityPoints().gte(info.cost()) },
			buy() {
				const cost = info.cost()
				if (ADI_eternityPoints().lt(cost)) return
				player.e.points = ADI_eternityPoints().sub(cost)
				addBuyables("e", id, new Decimal(1))
				updateBuyableTemp("e")
			},
			display() {
				return info.desc + "\n等级 " + formatWhole(ADI_ebPcs(i)) +
					"\n价格 " + format(info.cost()) + " EP"
			},
		}
	}
	return out
}

addLayer("e", {
	name: "永恒",
	symbol: "E",
	color: "#b06ad6",   // 紫
	row: 1,
	displayRow: 3,
	position: 0,
	branches: ["er", "ec", "dlt"],   // E 是层级链顶；右侧三项为支线（纯视觉连线）
	type: "normal",
	tooltip: "永恒",
	resource: "EP",
	baseResource: "IP",

	// 原生 prestige：EP gain = 9^(lg(IP)/300)，门槛 IP ≥ 1e308
	getResetGain() { return ADI_eternityGain() },
	getNextAt() { return ADI_E_IP_THRESHOLD },
	canReset() { return ADI_canEternity() },
	baseAmount() { return ADI_infPoints() },
	requires: ADI_E_IP_THRESHOLD,
	exponent: new Decimal(1),
	resetsNothing: true,
	onPrestige() { ADI_onEternityPrestige() },
	prestigeButtonText() {
		return "永恒重置<br>+" + format(ADI_eternityGain()) + " EP（当前 " + format(ADI_eternityPoints()) + "）<br>" +
			(ADI_canEternity() ? "条件已满足" : "门槛：IP ≥ 1e308")
	},

	// NG2 后显示
	layerShown() { return ADI_ngMilestone2() },

	// 时间维度 TD：每 tick 产出时间碎片（参数待定），碎片给 Tickspeed 效果 pcs 加成
	update(diff) { ADI_tdProduce(diff) },

	upgrades: ADI_eUpgrades(),

	buyables: Object.assign((function () {
		const out = {}
		for (let i = 1; i <= ADI_TD_COUNT; i++) {
			out[ADI_tdBuyableId(i)] = {
				title: "第" + i + "时间维度",
				tooltip: function () { return "有效购买数：" + format(ADI_effPcs("e", ADI_tdBuyableId(i))) },
				cost: function () { return ADI_tdCost(i) },
				canAfford: function () { return ADI_timeShards().gte(ADI_tdCost(i)) },
				buy: function () {
					const cost = ADI_tdCost(i)
					if (ADI_timeShards().lt(cost)) return
					player.e.shards = ADI_timeShards().sub(cost)
					addBuyables("e", ADI_tdBuyableId(i), new Decimal(1))
					updateBuyableTemp("e")
				},
				buyMax: function () {
					let guard = 0
					while (this.canAfford() && guard++ < 1000) this.buy()
				},
				display: function () {
					return "数量 " + format(ADI_tdAmt(i)) +
						"\n倍率 ×" + format(ADI_tdMult(i)) +
						"\n产量 " + format(ADI_tdProd(i)) + "/s" +
						"\n价格 " + format(ADI_tdCost(i)) + " 碎片"
				},
			}
		}
		return out
	})(), ADI_eBuyables()),

	startData() {
		const d = { unlocked: true, points: new Decimal(0), times: new Decimal(0), shards: new Decimal(0) }
		for (let i = 1; i <= ADI_TD_COUNT; i++) d["tdProd" + i] = new Decimal(0)
		return d
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					const color = layers.e.color
					return '<div class="side-note">' +
						"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" +
						format(ADI_eternityPoints()) + "</b> 永恒点数（EP）<br>" +
					"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" +
					formatWhole(ADI_eternityTimes()) + "</b> 永恒次数<br>" +
					"时间碎片：<b>" + format(ADI_timeShards()) + "</b>（TD 产出，参数待定）<br>" +
					"Tickspeed 效果 pcs + (lg(10+碎片))^0.85 = " + format(ADI_tsShardEffPcs()) + "<br>" +
					"EP gain = 9^(lg(IP)/300)；门槛 IP ≥ 1e308" +
					"</div>"
				}],
				"blank",
				"prestige-button",
				"blank",
				["row", [1, 2, 3, 4].map(function (i) { return ["buyable", ADI_tdBuyableId(i)] })],
				["row", [5, 6, 7, 8].map(function (i) { return ["buyable", ADI_tdBuyableId(i)] })],
				"blank",
				["row", [31, 32, 33].map(function (id) { return ["buyable", id] })],
				"blank",
				"upgrades",
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_e() }]],
		},
	},
})

// ---------------- 永恒研究 ER 6×6（YG 2026-12-03）----------------
// 36 个节点按 TMT 原生网格 id = row*10+col（11..16 / 21..26 / … / 61..66）；
// 显式写 rows/cols 保证严格矩形，不被 setRowCol 推断改掉。
// 永恒定理 ET 与全部价格/效果待 YG 给定，先设为不可购买（canAfford:false）的中性占位。
function ADI_erId(i, j) { return i * 10 + j }
function ADI_erResearchUpgrades() {
	const out = { rows: 6, cols: 6 }
	for (let i = 1; i <= 6; i++) {
		for (let j = 1; j <= 6; j++) {
			const id = ADI_erId(i, j)
			out[id] = {
				title: "ER" + i + "." + j,
				description: "永恒定理 / 效果待定",
				fullDisplay() { return "ER" + i + "." + j + "<br>待定" },
				cost: new Decimal("1e999"),
				canAfford: false,
				unlocked() { return true },
				tooltip() { return "永恒研究 ER" + i + "." + j + "：价格与效果待 YG 给定" },
			}
		}
	}
	return out
}

// ER 主页上方 4 个 ET 购买项：分别消耗 AM / IP / CP / EP，价格待定（先不可购买）
function ADI_erEtBuyables() {
	const resources = ["AM", "IP", "CP", "EP"]
	const out = {}
	for (let i = 1; i <= 4; i++) {
		const res = resources[i - 1]
		out[10 + i] = {
			title: "ET ← " + res,
			tooltip() { return "消耗 " + res + " 购买永恒定理；价格待定" },
			cost: new Decimal("1e999"),
			canAfford: false,
			buy() { /* 参数待定 */ },
			display() { return "永恒定理 ET\n消耗 " + res + "\n价格待定" },
		}
	}
	return out
}

// ---------------- E 右侧三层的骨架占位（YG 2026-12-02 指定）----------------
// 三项都只搭骨架：type:"none" 自带 tooltip、NG2 显示、主页占位说明 + 说明页；公式/内容待 YG 给定。
const ADI_E_SIDE_LAYERS = [
	{ id: "er",  name: "永恒研究", symbol: "ER",  color: "#d59ac4", position: 1, text: ADI_ui_text_er },
	{ id: "ec",  name: "永恒挑战", symbol: "EC",  color: "#c99ad6", position: 2, text: ADI_ui_text_ec },
	{ id: "dlt", name: "时间膨胀", symbol: "Dlt", color: "#a89ad6", position: 3, text: ADI_ui_text_dlt },
]
for (const def of ADI_E_SIDE_LAYERS) {
	const isER = def.id === "er"
	addLayer(def.id, {
		name: def.name,
		symbol: def.symbol,
		color: def.color,
		row: 1,
		displayRow: 3,
		position: def.position,
		type: "none",
		tooltip: def.name,
		layerShown() { return ADI_ngMilestone2() },
		startData() { return isER ? { unlocked: true, points: new Decimal(0) } : { unlocked: true } },
		upgrades: isER ? ADI_erResearchUpgrades() : undefined,
		buyables: isER ? ADI_erEtBuyables() : undefined,
		tabFormat: {
			"主页": {
				style: isER ? {
					"max-height": "calc(100vh - 150px)",
					"min-width": "520px",
					"overflow-x": "auto",
					"overflow-y": "auto",
					"-webkit-overflow-scrolling": "touch",
					"overscroll-behavior": "contain",
					"padding-right": "6px",
				} : undefined,
				content: isER ? [
					["display-text", function () {
						return '<div class="side-note">永恒研究（ER）<br>永恒定理 ET：<b>' +
							format(ADI_eternityTheorems()) + '</b>（来源待定）<br>6×6 永恒研究表：价格/效果待定</div>'
					}],
					"blank",
					["row", [1, 2, 3, 4].map(function (i) { return ["buyable", 10 + i] })],
					"blank",
					"upgrades",
				] : [["display-text", function () {
					return '<div class="side-note">' + def.name + '（' + def.symbol + '）<br>内容待定，由 YG 后续给定。</div>'
				}]],
			},
			"说明": {
				content: [["display-text", function () { return def.text() }]],
			},
		},
	})
}
