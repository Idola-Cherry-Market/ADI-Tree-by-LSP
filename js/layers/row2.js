/* row2.js —— 树第 2 行：无限 I / 复制品 Rep / 无限挑战 IC
 *
 * 结构（v0.1.2）：
 *   displayRow 1：position 0 无限 `inf` / 1 复制品 `rep` / 2 无限挑战 `ic`
 *
 * 机制内容尚为零：IP 收益、复制间隔/能力、IC 目标与奖励都待 YG 给定。
 * type:"none" 的层节点必须自带 tooltip（否则显示「0 undefined」）。
 */

// ---------------- 无限 / Infinity / I ----------------
addLayer("inf", {
	name: "无限",
	symbol: "I",
	color: "#c9a34e",   // 土黄（YG 2026-11-27 指定）
	row: 1,
	displayRow: 1,
	position: 0,
	branches: ["rep"],
	type: "none",
	tooltip: "无限 · 机制待定",

	// 1 NG 点里程碑后才显示（YG 2026-11-27）
	layerShown() { return ADL_ngMilestone1() },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>无限</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">待 YG 给定：<br>' +
						"· 无限的重置门槛<br>" +
						"· 无限点数（IP）收益公式<br>" +
						"· 无限升级清单<br>" +
						"· 无限维度的数据" +
						"</div>"
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_inf() }],
			],
		},
	},
})

// ---------------- 复制品 / Replicanti / Rep ----------------
addLayer("rep", {
	name: "复制品",
	symbol: "Rep",
	color: "#87ceeb",   // 天蓝（YG 指定）
	row: 1,
	displayRow: 1,
	position: 1,
	branches: ["ic"],
	type: "none",
	tooltip: "复制品 · 机制待定",
	// "Rep" 三个字母在 100px 圆里贴着边，略缩字号（纯排版）
	nodeStyle: { "font-size": "30px" },

	// 1 NG 点里程碑后才显示（YG 2026-11-27）
	layerShown() { return ADL_ngMilestone1() },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>复制品</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">待 YG 给定：<br>' +
						"· 复制间隔与复制能力的公式<br>" +
						"· 升级项（价格 / 效果）<br>" +
						"· 复制品数量参与哪些计算" +
						"</div>"
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_rep() }],
			],
		},
	},
})

// ---------------- 无限挑战 / Infinity Challenge / IC ----------------
addLayer("ic", {
	name: "无限挑战",
	symbol: "IC",
	color: "#e2c57f",   // 比 I 更浅的土黄（YG 指定）
	row: 1,
	displayRow: 1,
	position: 2,
	type: "none",
	tooltip: "无限挑战 · 清单待定",

	// 1 NG 点里程碑后才显示（YG 2026-11-27）
	layerShown() { return ADL_ngMilestone1() },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>无限挑战</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">待 YG 给定：<br>' +
						"· IC 清单与目标值<br>" +
						"· 进行中的限制（ICnC）<br>" +
						"· 完成奖励（ICnB）" +
						"</div>"
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_ic() }],
			],
		},
	},
})
