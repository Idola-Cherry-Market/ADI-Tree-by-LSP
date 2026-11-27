/* side.js —— 侧边栏层（不挂树上：row:"side"，不进 TREE_LAYERS）
 *
 * 侧边栏顺序由 position 决定（与 YG 给定的顺序一致）：
 *   1 统计 Stat / 2 自动化 Auto / 3 新游戏 NG / 4 永久升级 PU
 *
 * 命名三要素见 docs/GLOSSARY.md 第 1 节；改显示名时层 id 不动（存档字段绑定）。
 *
 * 当前状态：页面骨架。四层都是 type:"none"（无本层资源），只有标题、占位说明和「说明」页，
 * 没有任何数值、公式、按钮——等 YG 逐层给定内容后再改成对应类型（ng/pu 会用原生 prestige/static）。
 *
 * 排版约定：长文本包 <div class="side-note">（mod.css 里给了宽度上限并允许换行），
 * 否则引擎的 flex 列布局会按 max-content 撑开、文字被右边缘裁掉。
 */

// ---------------- 统计 / statistic / Stat ----------------
addLayer("stat", {
	name: "统计",
	symbol: "Stat",
	color: "#6f8fbf",
	row: "side",
	position: 1,
	type: "none",
	// type:"none" 的层没有 points/resource，侧边栏节点默认会显示「0 undefined」，必须自带 tooltip
	tooltip: "统计 · 只读数据页（无机制）",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>统计</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"反物质：" + format(player.points) + "<br>" +
						"每秒产量：" + format(getPointGen()) + " / 秒<br>" +
						"游玩时间：" + formatTime(player.timePlayed) +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note"><i>本页只读展示，不含机制。</i></div>'
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_stat() }],
			],
		},
	},
})

// ---------------- 自动化 / Automation / Auto ----------------
addLayer("auto", {
	name: "自动化",
	symbol: "Auto",
	color: "#9b6fd6",
	row: "side",
	position: 2,
	type: "none",
	tooltip: "自动化 · 内容待定",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>自动化</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"待 YG 给定：要放哪些自动化开关（自动购买 / 自动重置等），<br>" +
						"各自的解锁条件与代价。" +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note"><i>开关项会做成 TMT 原生 clickable；登记进 GLOSSARY 后再写。</i></div>'
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_auto() }],
			],
		},
	},
})

// ---------------- 新游戏 / New Game / NG ----------------
addLayer("ng", {
	name: "新游戏",
	symbol: "NG",
	color: "#3fb98f",
	row: "side",
	position: 3,
	type: "none",   // 待内容确定后改 static/prestige（需要 baseResource + requires/nextAt 数值）
	tooltip: "新游戏 · 重置链待定",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>新游戏</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"待 YG 给定：<br>" +
						"重置需求（需要多少 PU / 多少反物质）<br>" +
						"重置范围（清哪些层、保留哪些）<br>" +
						"NG 点收益、里程碑" +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note"><i>数值定了再决定类型：static / prestige，重置链交给引擎原生 doReset。</i></div>'
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_ng() }],
			],
		},
	},
})

// ---------------- 永久升级 / Permanent Upgrade / PU ----------------
addLayer("pu", {
	name: "永久升级",
	symbol: "PU",
	color: "#d8a93f",
	row: "side",
	position: 4,
	type: "none",
	tooltip: "永久升级 · 清单待定",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>永久升级</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"待 YG 给定：升级清单，一格一个升级——<br>" +
						"编号、标题、价格、货币层、效果公式。" +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note"><i>编号用 PU&lt;行&gt;.&lt;列&gt;（如 PU1.1），id = 行×10+列；<br>' +
						"效果写进 core.js，说明页同步。</i></div>"
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_pu() }],
			],
		},
	},
})
