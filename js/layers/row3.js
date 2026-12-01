/* row3.js —— 树第 3 行：连续 Ctn
 *
 * displayRow 1（新插入的一行）：position 0 连续 `ctn`
 * 树链：a(AM) → ctn(Ctn) → inf(I)；inf/rep/ic 已顺移到 displayRow 2。
 *
 * type:"normal"：原生 prestige-button → doReset("ctn") → onPrestige（清 AM 层）→ addPoints（CP 入账）。
 * 主页重置按钮上方按 YG 要求只显示「你拥有[X]连续点数。」。
 */

addLayer("ctn", {
	name: "连续",
	symbol: "Ctn",
	color: "#7ac9d9",   // 青蓝
	row: 1,
	displayRow: 1,
	position: 0,
	branches: ["inf"],  // AM → Ctn → I
	type: "normal",
	tooltip: "连续",
	resource: "CP",
	baseResource: "A8D效果数量",

	// 原生 prestige：getResetGain 覆写为 CP gain；门槛 A8DeffPcs > 1
	getResetGain() { return ADI_ctnGain() },
	getNextAt() { return new Decimal(1) },
	canReset() { return ADI_canCtn() },
	baseAmount() { return ADI_effPcs("a", 24) },
	requires: new Decimal(1),
	exponent: new Decimal(1),
	resetsNothing: true,          // 引擎 rowReset 会误清，范围交给 onPrestige
	onPrestige() { ADI_onCtnPrestige() },
	prestigeButtonText() {
		return "连续重置<br>+" + format(ADI_ctnGain()) + " CP（当前 " + format(ADI_ctnPoints()) + "）<br>" +
			(ADI_canCtn() ? "条件已满足" : "门槛：A8D 效果数量 > 1")
	},

	layerShown() { return true },

	startData() {
		// points = CP（本层原生资源）；res1..4 = 四个 CD 各自产出的资源量
		const d = { unlocked: true, points: new Decimal(0) }
		for (let i = 1; i <= ADI_CD_COUNT; i++) d["res" + i] = new Decimal(0)
		return d
	},

	// 四个独立 CD：每 tick 各自产出自己的资源（不链式）
	update(diff) { ADI_cdProduce(diff) },

	buyables: {
		11: ADI_cdBuyableDef(1),
		12: ADI_cdBuyableDef(2),
		13: ADI_cdBuyableDef(3),
		14: ADI_cdBuyableDef(4),
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					const color = layers.ctn.color
					return "你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" +
						format(ADI_ctnPoints()) + "</b> 连续点数。"
				}],
				"blank",
				"prestige-button",
				"blank",
				["row", [
					["buyable", 11], ["buyable", 12],
				]],
				["row", [
					["buyable", 13], ["buyable", 14],
				]],
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_ctn() }]],
		},
	},
})

// 四个 CD 的 buyable 定义（共用工厂，id 与常量索引 i=1..4 对应）
function ADI_cdBuyableDef(i) {
	return {
		title: ADI_CD_INFO[i - 1].name,
		tooltip: function () {
			return "花连续点购买；产出 " + ADI_CD_INFO[i - 1].resource +
				"<br>有效购买数：" + format(ADI_effPcs("ctn", ADI_cdBuyableId(i)))
		},
		cost: function () { return ADI_cdCost(i) },
		canAfford: function () { return ADI_canBuyCd(i) },
		buy: function () { ADI_buyCd(i) },
		buyMax: function () { ADI_buyMaxCd(i) },
		display: function () {
			return "等级 " + formatWhole(ADI_pcs("ctn", ADI_cdBuyableId(i))) +
				"\n当前：×" + format(ADI_cdMult(i)) +
				"\n" + ADI_CD_INFO[i - 1].resource + " " + format(ADI_cdRes(i)) +
				"\n价格 " + format(ADI_cdCost(i)) + " CP"
		},
	}
}
