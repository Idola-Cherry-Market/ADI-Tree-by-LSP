/* row1.js —— 树第 1 行：反物质 AM / 挑战 C
 *
 * 结构（v0.1.2）：
 *   displayRow 0：position 0 反物质 `a` / position 1 挑战 `ch`
 *   `a` 是主资源层（反物质 = player.points），`ch` 是挑战层（挑战挂在这里）
 *
 * 机制内容尚为零：产量、目标值、限制、奖励都待 YG 给定。
 * type:"none" 的层节点不带 points/resource，节点提示必须自带 tooltip（否则会显示「0 undefined」）。
 */

// ---------------- 反物质 / Antimatter / AM ----------------
addLayer("a", {
	name: "反物质",
	symbol: "AM",
	color: "#b9a8ff",
	row: 0,
	displayRow: 0,
	position: 0,
	// 树连线（引擎 canvas 按 branches 画直线，纯视觉，可随时改）
	branches: ["ch", "inf"],
	type: "none",
	tooltip: "反物质 · 主资源层（机制待定）",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>反物质</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">' +
						"反物质：" + format(player.points) + "<br>" +
						"每秒产量：" + format(getPointGen()) + " / 秒" +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">待 YG 给定：<br>' +
						"· 反物质产量公式<br>" +
						"· 本层的购买项 / 重置项（价格、效果）" +
						"</div>"
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_a() }],
			],
		},
	},
})

// ---------------- 挑战 / Challenge / C ----------------
addLayer("ch", {
	name: "挑战",
	symbol: "C",
	color: "#d17b7b",
	row: 0,
	displayRow: 0,
	position: 1,
	type: "none",
	tooltip: "挑战 · 清单待定",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note"><h2>挑战</h2></div>'
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note">待 YG 给定：<br>' +
						"· 挑战清单（编号 C1、C2…）<br>" +
						"· 每个挑战的目标值<br>" +
						"· 进行中的限制（CnC）<br>" +
						"· 完成奖励（CnB）" +
						"</div>"
				}],
				"blank",
				["display-text", function () {
					return '<div class="side-note"><i>清单到手后用 TMT 原生 challenges 网格；' +
						"目标走 goal，进出重置挂 onEnter/onExit。</i></div>"
				}],
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_ch() }],
			],
		},
	},
})
