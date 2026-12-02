/* row4.js —— 树第 4 行：永恒 E（占位骨架）
 *
 * displayRow 3：position 0 永恒 `e`。树链：… → I → E（inf.branches 加 "e"，见 row2.js）。
 * 重置级别 / 保留级别 = 7（高于 I=6），见 core-ng.js 的 ADI_RESET_LEVELS。
 *
 * 占位骨架：gain / 门槛 / 升级 / 文案全部「内容待定」，prestige 按钮灰显。
 *   layerShown 显示条件也待 YG 给定，当前始终显示以便看到占位层。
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
	baseResource: "待定",

	// 原生 prestige 骨架：gain 恒 0、canReset 恒 false → 按钮灰显
	getResetGain() { return ADI_eternityGain() },
	getNextAt() { return new Decimal(0) },
	canReset() { return ADI_canEternity() },
	baseAmount() { return new Decimal(0) },
	requires: new Decimal(0),
	exponent: new Decimal(1),
	resetsNothing: true,
	onPrestige() { ADI_onEternityPrestige() },
	prestigeButtonText() {
		return "永恒重置<br>内容待定<br>（收益公式与门槛待定）"
	},

	// 显示条件待 YG 给定，当前始终显示
	layerShown() { return true },

	startData() {
		return { unlocked: true, points: new Decimal(0) }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					const color = layers.e.color
					return '<div class="side-note">' +
						"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" +
						format(ADI_eternityPoints()) + "</b> 永恒点数（EP）<br>" +
						"内容待定：收益公式 / 门槛 / 升级 / 说明由 YG 后续给定" +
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
