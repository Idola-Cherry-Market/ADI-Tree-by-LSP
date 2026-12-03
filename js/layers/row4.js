/* row4.js —— 树第 4 行：永恒 E / 永恒研究 ER / 永恒挑战 EC / 时间膨胀 Dlt
 *
 * displayRow 3：position 0 永恒 `e` / 1 永恒研究 `er` / 2 永恒挑战 `ec` / 3 时间膨胀 `dlt`。
 * 树链：… → I → E（inf.branches 加 "e"，见 row2.js）；右侧三项为 E 的支线（YG 2026-12-02 指定）。
 * 重置级别 / 保留级别 = 7（高于 I=6），见 core-ng.js 的 ADI_RESET_LEVELS。
 *
 * EP gain = 9^(lg(IP)/300)，门槛 IP ≥ 1e308；NG2 后显示；永恒次数 player.e.times（初值 0）。
 * ER / EC / Dlt 为骨架占位层，内容与公式待 YG 给定。
 */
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

	buyables: (function () {
		const out = {}
		for (let i = 1; i <= ADI_TD_COUNT; i++) {
			out[ADI_tdBuyableId(i)] = {
				title: "TD" + i,
				tooltip: "时间碎片购买；产出/价格参数待定",
				cost: function () { return ADI_tdCost(i) },
				canAfford: function () { return ADI_timeShards().gte(ADI_tdCost(i)) },
				buy: function () {
					const cost = ADI_tdCost(i)
					if (ADI_timeShards().lt(cost)) return
					player.e.shards = ADI_timeShards().sub(cost)
					addBuyables("e", ADI_tdBuyableId(i), new Decimal(1))
					updateBuyableTemp("e")
				},
				display: function () {
					return "TD" + i + "\n等级 " + formatWhole(ADI_tdPcs(i)) +
						"\n价格 " + format(ADI_tdCost(i)) + " 碎片"
				},
			}
		}
		return out
	})(),

	startData() {
		return { unlocked: true, points: new Decimal(0), times: new Decimal(0), shards: new Decimal(0) }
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
				["row", [1, 2, 3, 4, 5, 6].map(function (i) { return ["buyable", ADI_tdBuyableId(i)] })],
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_e() }]],
		},
	},
})

// ---------------- 时间研究 TR 6×6（YG 2026-12-03）----------------
// 36 个节点按 TMT 原生网格 id = row*10+col（11..16 / 21..26 / … / 61..66）；
// 时间定理与全部价格/效果待 YG 给定，先设为不可购买（canAfford:false）的中性占位。
function ADI_trId(i, j) { return i * 10 + j }
function ADI_timeResearchUpgrades() {
	const out = {}
	for (let i = 1; i <= 6; i++) {
		for (let j = 1; j <= 6; j++) {
			const id = ADI_trId(i, j)
			out[id] = {
				title: "TR" + i + "." + j,
				description: "时间定理 / 效果待定",
				cost: new Decimal("1e999"),
				canAfford: false,
				unlocked() { return true },
				tooltip() { return "时间研究 " + i + "." + j + "：价格与效果待 YG 给定" },
			}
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
		upgrades: isER ? ADI_timeResearchUpgrades() : undefined,
		tabFormat: {
			"主页": {
				content: isER ? [
					["display-text", function () {
						return '<div class="side-note">永恒研究（ER）<br>时间定理：<b>' +
							format(ADI_timeTheorems()) + '</b>（来源待定）<br>6×6 时间研究表：价格/效果待定</div>'
					}],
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
