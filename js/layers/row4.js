/* row4.js —— 树第 4 行：永恒 E
 *
 * displayRow 3：position 0 永恒 `e`。树链：… → I → E（inf.branches 加 "e"，见 row2.js）。
 * 重置级别 / 保留级别 = 7（高于 I=6），见 core-ng.js 的 ADI_RESET_LEVELS。
 *
 * EP gain = 9^(lg(IP)/300)，门槛 IP ≥ 1e308；NG2 后显示；永恒次数 player.e.times（初值 1）。
 * 升级 / 详细说明待 YG 给定。
 */
addLayer("e", {
	name: "永恒",
	symbol: "E",
	color: "#b06ad6",   // 紫
	row: 1,
	displayRow: 3,
	position: 0,
	branches: [],       // E 是链顶，无下游分支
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
		return { unlocked: true, points: new Decimal(0), times: new Decimal(1) }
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
