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

	startData() {
		return { unlocked: true, points: new Decimal(0), times: new Decimal(0) }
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
						"EP gain = 9^(lg(IP)/300)；门槛 IP ≥ 1e308" +
						"</div>"
				}],
				"blank",
				"prestige-button",
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_e() }]],
		},
	},
})

// ---------------- E 右侧三层的骨架占位（YG 2026-12-02 指定）----------------
// 三项都只搭骨架：type:"none" 自带 tooltip、NG2 显示、主页占位说明 + 说明页；公式/内容待 YG 给定。
const ADI_E_SIDE_LAYERS = [
	{ id: "er",  name: "永恒研究", symbol: "ER",  color: "#d59ac4", position: 1, text: ADI_ui_text_er },
	{ id: "ec",  name: "永恒挑战", symbol: "EC",  color: "#c99ad6", position: 2, text: ADI_ui_text_ec },
	{ id: "dlt", name: "时间膨胀", symbol: "Dlt", color: "#a89ad6", position: 3, text: ADI_ui_text_dlt },
]
for (const def of ADI_E_SIDE_LAYERS) {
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
		startData() { return { unlocked: true } },
		tabFormat: {
			"主页": {
				content: [["display-text", function () {
					return '<div class="side-note">' + def.name + '（' + def.symbol + '）<br>内容待定，由 YG 后续给定。</div>'
				}]],
			},
			"说明": {
				content: [["display-text", function () { return def.text() }]],
			},
		},
	})
}
