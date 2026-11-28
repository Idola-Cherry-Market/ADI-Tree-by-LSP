/* row2.js —— 树第 2 行：无限 I / 复制品 Rep / 无限挑战 IC
 *
 * 结构（v0.1.2）：
 *   displayRow 1：position 0 无限 `inf` / 1 复制品 `rep` / 2 无限挑战 `ic`
 *
 * 机制内容尚为零：IP 收益、复制间隔/能力、IC 目标与奖励都待 YG 给定。
 * type:"none" 的层节点必须自带 tooltip（否则显示「0 undefined」）。
 */

// ---------------- 无限 / Infinity / I ----------------
// 重置 AM 层的所有内容（不重置挑战层），换 IP；收益公式 = Nerf1.2 的 IP gain（见 core.js 无限段）
addLayer("inf", {
	name: "无限",
	symbol: "I",
	color: "#c9a34e",   // 土黄（YG 2026-11-27 指定）
	row: 1,
	displayRow: 1,
	position: 0,
	branches: ["rep"],
	type: "none",
	tooltip: "无限 · 重置反物质层，换 IP",

	// 1 NG 点里程碑后才显示（YG 2026-11-27）
	layerShown() { return ADL_ngMilestone1() },

	startData() {
		// points = IP（无限点数）；NG 会重置整个 inf 层，所以 IP 在 NG 后归 0（层级链 NG > I > AM）
		return { unlocked: true, points: new Decimal(0) }
	},

	clickables: {
		11: {
			title: "无限重置",
			tooltip: function () {
				return "门槛：当前反物质 ≥ 1.79e308<br>" +
					"重置 <b>反物质层（AM）</b>的所有内容：8 个维度（购买次数 + 生产累积）、Tkspd、DS、DB、星系，反物质归 0<br>" +
					"<b>不重置</b>挑战层（ch）；复制品 / 无限挑战 / PU / NG 也不动<br>" +
					"收益：IP = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))"
			},
			display: function () {
				return "+" + format(ADL_infGain()) + " IP\n重置反物质层"
			},
			canClick: function () { return ADL_canInf() },
			onClick: function () { ADL_doInfReset() },
		},
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>无限</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"<b>IP（无限点数）：" + format(ADL_infPoints()) + "</b><br>" +
						"本次无限可得：" + format(ADL_infGain()) + " IP<br>" +
						"<i>IP 的用途待 YG 给定（目前只累计）</i>" +
						"</div>"
				}],
				"blank",
				["clickable", 11],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"<b>重置</b>：反物质层（AM）全部内容 —— 维度（购买次数 + 生产累积）、Tkspd、DS、DB、星系、反物质<br>" +
						"<b>不重置</b>：挑战（C）/ 复制品（Rep）/ 无限挑战（IC）/ 永久升级（PU）/ 新游戏（NG）<br>" +
						"IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))<br>" +
						"—— NG 点越多，同一次无限拿到的 IP 越少（Nerf1.2）。" +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note"><b>门槛</b>：当前反物质 ≥ 1.79e308' +
						(ADL_canInf() ? "　<b>已满足</b>" : "　未满足") + "<br>" +
						"<i>当前反物质：" + format(player.points) + "</i>" +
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
