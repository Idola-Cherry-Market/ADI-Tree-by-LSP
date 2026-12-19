/* row4.js —— 树第 4 行：永恒 E `e` / 永恒研究 `er` / 永恒挑战 `ec` / 时间膨胀 `dlt`（displayRow 3）
 * 公式与数据定义见 core-eternity.js / core-er.js / core-challenges.js / core-dlt.js。
 */

addLayer("e", {
	name: "永恒",
	symbol: "E",
	color: "#b06ad6",   // 紫
	row: 1,
	displayRow: 3,
	position: 0,
	branches: ["er", "ec", "dlt"],
	type: "normal",
	tooltip: "永恒",
	resource: "EP",
	baseResource: "IP",

	getResetGain() { return ADI_eternityGain() },
	getNextAt() { return ADI_E_IP_THRESHOLD },
	canReset() { return ADI_canEternity() },
	baseAmount() { return ADI_infPoints() },
	requires: ADI_E_IP_THRESHOLD,
	exponent: new Decimal(1),
	resetsNothing: true,
	onPrestige() { ADI_onEternityPrestige() },
	prestigeButtonText() {
		return "永恒重置<br>+" + format(ADI_eternityGain()) + " EP"
	},

	layerShown() { return ADI_eternityRowShown() },
	update(diff) { ADI_tdProduce(diff) },

	// 永恒里程碑按永恒次数从小到大排列（YG 2026-12-19）；id 与存档映射保持不变，
	// 显示顺序由 tabFormat 里的 milestones data 数组显式指定。
	milestones: {
		11: {
			requirementDescription: "永恒次数达到 1",
			effectDescription: "连续挑战的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(1) },
		},
		12: {
			requirementDescription: "永恒次数达到 2",
			effectDescription: "挑战的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(2) },
		},
		13: {
			requirementDescription: "永恒次数达到 4",
			effectDescription: "无限挑战的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(4) },
		},
		14: {
			requirementDescription: "永恒次数达到 7",
			effectDescription: "连续升级的保留级别提升到 E；自动购买 CD 和 CPB",
			done() { return ADI_eternityTimes().gte(7) },
		},
		19: {
			requirementDescription: "永恒次数达到 10",
			effectDescription: "反物质（AM）里程碑的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(10) },
		},
		15: {
			requirementDescription: "永恒次数达到 15",
			effectDescription: "无限升级的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(15) },
		},
		20: {
			requirementDescription: "永恒次数达到 20",
			effectDescription: "连续（Ctn）里程碑的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(20) },
		},
		16: {
			requirementDescription: "永恒次数达到 25",
			effectDescription: "连续次数的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(25) },
		},
		21: {
			requirementDescription: "永恒次数达到 40",
			effectDescription: "无限（I）里程碑的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(40) },
		},
		17: {
			requirementDescription: "永恒次数达到 50",
			effectDescription: "无限次数的保留级别提升到 E",
			done() { return ADI_eternityTimes().gte(50) },
		},
		18: {
			requirementDescription: "永恒次数达到 100",
			effectDescription: "被动生成 CP 和连续次数（公式同 C13B 被动 IP）",
			done() { return ADI_eternityTimes().gte(100) },
		},
	},

	upgrades: ADI_eUpgrades(),
	buyables: Object.assign(ADI_tdBuyables(), ADI_eBuyables()),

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
						"你拥有 <b style=\"color:" + color + ";font-size:1.6em\">" +
						format(ADI_timeShards()) + "</b> 时间碎片，转换为 <b style=\"color:" + color + ";font-size:1.6em\">" +
						format(ADI_tsShardEffPcs()) + "</b> 个计数频率升级，当前系数 = " + format(ADI_tsShardCoef()) +
						"</div>"
				}],
				"blank",
				"prestige-button",
				// 按永恒次数从小到大显示：1,2,4,7,10,15,20,25,40,50,100（id 见各行）
				["milestones", [11, 12, 13, 14, 19, 15, 20, 16, 21, 17, 18]],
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

// 永恒研究两张嵌入表：不在树里显示，只在 ER 子页面渲染网格
for (const tableId of ["ert1", "ert2"]) {
	const def = ADI_ER_TABLES[tableId]
	addLayer(tableId, {
		name: def.title,
		symbol: "ER" + tableId.slice(-1),
		color: "#d59ac4",
		row: 1,
		type: "none",
		layerShown() { return false },
		startData() { return { unlocked: true } },
		upgrades: ADI_erGrid(tableId),
		// 用 er-table 组件渲染（v-for + 稳定 key）：按钮 DOM 不随每帧重建，只 diff 文本/class，玩家可正常点击
		tabFormat: [
			["er-table", tableId],
		],
	})
}

// 永恒研究 ER
addLayer("er", {
	name: "永恒研究",
	symbol: "ER",
	color: "#d59ac4",
	row: 1,
	displayRow: 3,
	position: 1,
	type: "none",
	tooltip: "永恒研究",
	layerShown() { return ADI_eternityRowShown() },
	startData() {
		return {
			unlocked: true,
			points: new Decimal(0),
			presets: {},
			curScene: undefined,
		}
	},
	buyables: ADI_erEtBuyables(),
	clickables: ADI_ER_CLICKABLES,
	tabFormat: {
		"主页": {
			style: {
				"max-height": "calc(100vh - 150px)",
				"overflow-x": "auto",
				"overflow-y": "auto",
				"-webkit-overflow-scrolling": "touch",
				"overscroll-behavior": "contain",
				"padding-right": "6px",
			},
			content: [
				["display-text", function () {
					return '<div class="side-note">永恒研究（ER）<br>' + ADI_erEtBanner() +
						'每个研究 = 所在行内容增强所在列内容<br>' +
						'左=行内容　上=列内容　右=行挑战　下=列挑战<br>' +
						'两张研究表在上方子页面；表2 为表1 的转置</div>'
				}],
				"blank",
				["row", [1, 2, 3, 4].map(function (i) { return ["buyable", 10 + i] })],
				"blank",
				["clickable", 11],
				"blank",
				["display-text", function () { return ADI_erPresetButtonsHtml() }],
			],
		},
		"永恒研究表1": { embedLayer: "ert1" },
		"永恒研究表2": { embedLayer: "ert2" },
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_er() }]],
		},
	},
})

// 永恒挑战 EC
addLayer("ec", {
	name: "永恒挑战",
	symbol: "EC",
	color: "#c99ad6",
	row: 1,
	displayRow: 3,
	position: 2,
	type: "none",
	tooltip: "永恒挑战",
	layerShown() { return ADI_eternityRowShown() },
	startData() { return ADI_ecStartData() },
	update() {
		ADI_ecTrackPeak()
		ADI_ec2ForceSacrifice()
	},
	challenges: ADI_EC_CHALLENGES,
	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note">永恒挑战（EC）：已完成 <b>' + ADI_ecDoneCount() + ' / 11</b>' +
						(player.ec && player.ec.activeChallenge ? '　当前：EC' + ADI_ecNum(player.ec.activeChallenge) : '') +
						'<br>挑战内最高 A1D 倍率：' + format(ADI_ec1Peak()) + '</div>'
				}],
				"blank",
				"challenges",
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_ec() }]],
		},
	},
})

// 时间膨胀 Dlt
addLayer("dlt", {
	name: "时间膨胀",
	symbol: "Dlt",
	color: "#a89ad6",
	row: 1,
	displayRow: 3,
	position: 3,
	type: "none",
	tooltip: "时间膨胀",
	layerShown() { return ADI_eternityRowShown() },
	startData() {
		return {
			unlocked: true,
			points: new Decimal(0),
			dp: new Decimal(0),
			peakDt: new Decimal(0),
		}
	},
	update(diff) { ADI_dltTick(diff) },
	upgrades: ADI_dltUpgrades(),
	buyables: ADI_dtBuyables(),
	challenges: ADI_DLT_CHALLENGES,
	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note">时间膨胀（Dlt）：DP <b>' + format(ADI_dltPoints()) + '</b>' +
						(ADI_inDlt() ? '　<b style="color:#a89ad6">膨胀中</b>' : '　（未进入）') +
						'<br>dt <b>' + format(ADI_dltDt()) + '</b>　+ ' + format(ADI_dltDtRate()) + '/s　峰值 ' + format(ADI_dltPeakDt()) +
						'<br>—— 挑战卡说明（点下方卡片进入/退出，可随时退出）——' +
						'<br>限制：所有维度倍率/Tickspeed 从 10^x 变 10^(x^0.75)；IP/CP/EP gain 从 10^x 变 10^(x^0.85)' +
						'<br>目标：进入膨胀（可随时退出）' +
						'<br>结算：DPgain = (lg(IP)÷30)^1.5 × 9^(lg(EPgain)^0.5)；DP 每秒 += DPgain×3^effPcs(dtB1.1)×0.05（持续累积）' +
						'<br>dt：Dlt 内 IP ≥ 1.79e308 才开始生产</div>'
				}],
				"blank",
				"challenges",
				"blank",
				["row", [11, 12, 13].map(function (i) { return ["buyable", i] })],
				"blank",
				["row", [11, 12, 13].map(function (i) { return ["upgrade", i] })],
				["row", [21, 22, 23].map(function (i) { return ["upgrade", i] })],
			],
		},
		"说明": {
			content: [["display-text", function () { return ADI_ui_text_dlt() }]],
		},
	},
})
