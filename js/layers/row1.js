/* row1.js —— 树第 1 行：反物质 AM / 挑战 C
 *
 * 结构：
 *   displayRow 0：position 0 反物质 `a` / position 1 挑战 `ch`
 *   `a` 是主资源层（反物质 = player.points），`ch` 是挑战层（挑战挂在这里）
 *
 * 反物质层：8 个反物质维度（A1D–A8D）+ 计数频率（Tkspd）。
 *   产量：A1D 产反物质，A2D→A1D … A8D→A7D；全部 × 计数频率。
 *   价格与计数频率效果的**数值仍待 YG 给定**，未给时按钮禁用、界面显示「待定」。
 * type:"none" 的层节点不带 points/resource，节点提示必须自带 tooltip（否则会显示「0 undefined」）。
 */

// 维度按钮：id = 11/12/13/14（第 1 行）+ 21/22/23/24（第 2 行）
const ADL_DIM_BUYABLES = {}
for (let i = 1; i <= 8; i++) {
	const dim = i
	const id = i <= 4 ? 10 + i : 20 + (i - 4)
	ADL_DIM_BUYABLES[id] = {
		title: "第" + dim + "反物质维度",
		tooltip: function () {
			const to = dim === 1 ? "反物质" : "A" + (dim - 1) + "D"
			return "A" + dim + "D：生产 " + to + " · 已购 " + formatWhole(ADL_pcs("a", id)) + " 次"
		},
		cost: function () { return ADL_dimCost(dim) },
		canAfford: function () { return ADL_canBuyDim(dim) },
		buy: function () { ADL_buyDim(dim) },
		buyMax: function () { ADL_buyMaxDim(dim) },
		display: function () {
			const cost = ADL_displayDimCost(dim)
			return "数量 " + format(ADL_dimAmt(dim)) +
				"\n倍率 ×" + format(ADL_dimMult(dim)) +
				"\n产量 " + format(ADL_dimProd(dim)) + "/s" +
				"\n价格 " + (cost === null ? "待定" : format(cost)) + (ADL_amFreeBuy() ? "（下一级价格，免费）" : "")
		},
	}
}

// ---------------- 反物质 / Antimatter / AM ----------------
addLayer("a", {
	name: "反物质",
	symbol: "AM",
	color: "#8fd97a",   // 浅绿
	row: 0,
	displayRow: 0,
	position: 0,
	// 树连线（引擎 canvas 按 branches 画直线，纯视觉，可随时改）
	branches: ["ch", "inf"],
	type: "none",
	tooltip: "反物质",

	layerShown() { return true },

	// 快捷键：M = 一键买满（引擎原生 hotkeys，按键处理在 js/utils.js 的 document.onkeydown）
	// 说明文字会出现在「信息 → 快捷键」里；在输入框打字时引擎会自动屏蔽
	hotkeys: [
		{
			key: "m",
			description: "M：一键买满（所有维度 + Tickspeed）",
			onPress() { ADL_buyMaxAll() },
		},
	],

	// 里程碑：反物质超过无限门槛后 AD / Tickspeed 免费购买（数值判定，与 ADL_amFreeBuy 同源；永久不倒退）
	milestones: {
		11: {
			requirementDescription: "反物质 > 1.79e308",
			effectDescription: "购买 A1D–A8D / Tickspeed 不再消耗反物质（仍需反物质 ≥ 价格才能买）",
			tooltip: "严格大于门槛才生效；等于门槛时仍照常扣费。免费只免花费，不免价格门槛——反物质不足时按钮照样灰、买满照样停。",
			done() { return ADL_amFreeBuy() },
		},
	},

	startData() {
		// 生产累积存 prod1…prod8；数量不单独存（= 有效购买数 + 生产累积，见 core.js 的 ADL_dimAmt）
		// dsMult = 上一次维度献祭拿到的倍率（初值 1 = 未献祭；0 会让 A8D 停产，见 core.js 注释）
		// dsCount = 献祭次数（只做统计）
		const d = { unlocked: true, dsMult: new Decimal(1), dsCount: new Decimal(0),
			infTimer: 0, lastBuy: 0, autoTimer: 0, peakDimBoost: new Decimal(0),   // C3B/C3C/C13B/自动购买用
			prod0: new Decimal(1) }   // A0D 数量（PU1.1 解锁后 ≥1；没有 buyable，靠自产增长）
		for (let i = 1; i <= 8; i++) d["prod" + i] = new Decimal(0)
		return d
	},

	// 维度链生产：A2D→A1D … A8D→A7D（A1D 产反物质走 getPointGen）
	update(diff) {
		ADL_trackMaxPoints()     // 历史最高反物质（PU1.2 与统计页用；先记，避免把保底补的钱算进历史）
		ADL_antiStall()          // 保底：没有 A1D 又买不起 A1D 时把反物质补到 1 个 A1D 的价
		ADL_a0Produce(diff)      // A0D 自产：数量 += 数量^0.5 × A0D倍率（PU1.1 解锁后；不吃 Tickspeed）
		ADL_produceDims(diff)
		player.a.infTimer = (player.a.infTimer || 0) + diff   // 本次无限经过秒数（C3B）
		ADL_repTick(diff)        // 复制品 tick：每 interval 秒数量 × 复制能力（在 AM 层 update 驱动）
		ADL_autoTick(diff)       // 自动购买：维度每帧买满 / 重置类每 0.05s 按 G>TB>DB 买满
	},

	buyables: Object.assign(ADL_DIM_BUYABLES, {
		// 计数频率：买等级，效果乘在 8 个维度的产量上（价格与每级效果待 YG）
		31: {
			title: "Tickspeed 计数频率",
			// 单独一行放在所有维度上方，所以加宽（引擎会用这里的 style 覆盖按钮宽度）
			style: { width: "330px" },
			tooltip: function () {
				return "A1D–A8D 的产量 × 计数频率 · 已购 " + formatWhole(ADL_tsPcs()) + " 次<br>" +
					"每买 1 个有效购买数 ×Tkspd_upg_effect = ×" + format(ADL_tsUpgEffect())
			},
			cost: function () { return ADL_tsCost() },
			canAfford: function () { return ADL_canBuyTs() },
			buy: function () { ADL_buyTs() },
			buyMax: function () { ADL_buyMaxTs() },
			display: function () {
				return "等级 " + formatWhole(ADL_tsPcs()) +
					"\n每个有效购买数 ×" + format(ADL_tsUpgEffect()) +
					"\n当前计数频率 ×" + format(ADL_tsMult()) +
					"\n价格 " + format(ADL_displayTsCost()) + (ADL_amFreeBuy() ? "（下一级价格，免费）" : "")
			},
		},
		// 维度提升：买一次就重置所有维度 / Tkspd / 反物质 / DSMult，换来 DBMult（乘在所有维度倍率上）
		32: {
			title: "维度提升",
			tooltip: function () {
				return "花费 A8D<br>" +
					"重置维度 / Tkspd / DS / 反物质<br>" +
					"保留 DB / TB / 星系次数<br>" +
					"增强所有维度<br>" +
					"DBcost = 2 + 1.25 × costpcs + (0.2 × costpcs)^2<br>" +
					"已提升 " + formatWhole(ADL_pcs("a", 32)) + " 次"
			},
			cost: function () { return ADL_dbCost() },
			canAfford: function () { return ADL_canBuyDB() },
			buy: function () { ADL_buyDB() },
			display: function () {
				return "等级 " + formatWhole(ADL_pcs("a", 32)) +
					"\n花费 " + format(ADL_dbCost()) + " A8D"
			},
		},
		// 计数频率强化（TB）：NG1 解锁；花 A8D；重置 DB 及 DB 之前的一切；效果加在 Tkspd 有效数量上
		// 页面位置排在 DB(32) 与星系(33) 之间，所以 id 用 34
		34: {
			title: "TB 计数频率强化",
			unlocked: function () { return ADL_ngMilestone1() },
			tooltip: function () {
				return "解锁：达成「1 NG 点」里程碑<br>" +
					"花费 A8D；重置 <b>DB 及 DB 之前</b>的一切（维度 / Tkspd / DS / DB 次数 / 反物质）<br>" +
					"会被星系重置<br>" +
					"TBcost = 3 + 2 × costpcs + (0.4 × costpcs)^2<br>" +
					"第一效果：Tkspd 有效数量 +4 × TB 有效数量<br>" +
					"第二效果：Tkspd 有效数量 +10 × TB 有效数量^0.75<br>" +
					"已买 " + formatWhole(ADL_tbPcs()) + " 次<br>" +
					(ADL_tbKeepAM() ? "<b>里程碑已达成：TB 重置保留反物质</b>" : "里程碑：TB 买满 30 次 → TB 重置保留反物质（" + formatWhole(ADL_tbPcs()) + "/30）")
			},
			cost: function () { return ADL_tbCost() },
			canAfford: function () { return ADL_canBuyTB() },
			buy: function () { ADL_buyTB() },
			display: function () {
				return "等级 " + formatWhole(ADL_tbPcs()) +
					"\n总效果 +" + format(ADL_tbEffect()) + " Tkspd有效数" +
					"\n花费 " + format(ADL_tbCost()) + " A8D"
			},
		},
		// 星系：买一次重置维度 / Tkspd / DS / DB / TB（反物质保留），提升 Tkspd 的底数
		33: {
			title: "G 星系",
			tooltip: function () {
				return "花费 A8D<br>" +
					"重置之前所有内容</b><br>" +
					"Geffect1 = 0.015 × (1+G)^1.5<br>" +
					"Geffect2 = 1.01^G<br>" +
					"Tkspd_upg_effect = (1.13 + Geffect1) × Geffect2<br>" +
					"Tkspd 效果 = Tkspd_upg_effect ^ effpcs<br>" +
					"Gcost = 4.1 + 4.5 × costpcs + (0.8 × costpcs)^2<br>" +
					"已有 " + formatWhole(ADL_gPcs()) + " 个星系"
			},
			cost: function () { return ADL_gCost() },
			canAfford: function () { return ADL_canBuyG() },
			buy: function () { ADL_buyG() },
			display: function () {
				return "等级 " + formatWhole(ADL_gPcs()) +
					"\n花费 " + format(ADL_gCost()) + " A8D" 
			},
		},
	}),

	// 维度献祭（DS）：清 A1D–A7D 生产累积，换 A8D 倍率（公式见 core.js 的 ADL_dsMultGain）
	// 文案只显示「本次倍率 / 当前倍率」；条件不满足时按钮直接不可点（引擎自动置灰）
	clickables: {
		// 一键买满：用引擎 buyMaxBuyable 把所有维度 + Tkspd 买到买不起为止
		12: {
			title: "一键买满",
			tooltip: function () {
				return "把所有反物质维度和 Tickspeed 一键买到买不起为止<br>"
			},
			display: function () {
				return "维度 + Tkspd\n买到买不起"
			},
			canClick: function () { return ADL_canBuyMaxAny() },
			onClick: function () { ADL_buyMaxAll() },
		},
		11: {
			title: "维度献祭 DS",
			tooltip: function () {
				return "清零 A1D–A7D 的生产累积（购买次数保留），获得 DSMult<br>" +
					"DSMult = (log10(A1D数量) ÷ 7)^2<br>" +
					"条件：有 A8D 且本次倍率高于当前倍率"
			},
			display: function () {
				return "本次 ×" + format(ADL_dsMultGain()) +
					"\n当前 ×" + format(ADL_dsMult())
			},
			canClick: function () { return ADL_canSacrifice() },
			onClick: function () { ADL_doSacrifice() },
		},
	},

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note">' +
						"反物质：" + format(player.points) + "<br>" +
						"每秒产量：" + format(getPointGen()) + " / 秒<br>" +
						"维度提升倍率 DBMult：×" + format(ADL_dbMult()) + "<br>" +
						"献祭倍率 DSMult：×" + format(ADL_dsMult()) + "<br>" +
						"星系：" + formatWhole(ADL_gPcs()) + " 个" +
						// 只有开了测试倍速才显示，平时不占地方
						(ADL_devSpeed() !== 1 ? "<br><b>测试倍速：×" + format(ADL_devSpeed()) + "</b>" : "") +
						"</div>"
				}],
				"blank",
				// A0D 显示块（PU1.1 解锁后显示数量/倍率）在左，Tickspeed 按钮居中，右侧一键买满
				["row", [
					["display-text", function () {
						if (!ADL_a0Unlocked()) return '<div class="side-note" style="width:120px;text-align:center;color:#888">A0D<br>PU1.1 解锁</div>'
						return '<div class="side-note" style="width:120px;text-align:center">' +
							"<b>A0D 第零维度</b><br>" +
							"数量 " + format(ADL_a0Amt()) + "<br>" +
							"倍率 ×" + format(ADL_a0Mult()) + "<br>" +
							"<i>自产，不吃 Ts</i></div>"
					}],
					["buyable", 31],
					["clickable", 12],
				]],
				["blank", 14],
				// 8 个维度：4 列 × 2 行
				["row", [["buyable", 11], ["buyable", 12], ["buyable", 13], ["buyable", 14]]],
				["row", [["buyable", 21], ["buyable", 22], ["buyable", 23], ["buyable", 24]]],
				// 与维度隔开：DS / DB / TB / 星系 四个重置项单独一行（TB 夹在 DB 与星系之间）
				["blank", 26],
				["row", [["clickable", 11], ["buyable", 32], ["buyable", 34], ["buyable", 33]]],
				"blank",
				"milestones",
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
	color: "#b8e8a6",   // 比 AM 更浅的绿（YG 指定）
	row: 0,
	displayRow: 0,
	position: 1,
	type: "none",
	tooltip: "普通挑战 C1–C13 · 目标 1.79e308 反物质",

	layerShown() { return true },

	startData() {
		return { unlocked: true }
	},

	challenges: ADL_CHALLENGES,

	tabFormat: {
		"主页": {
			content: [
				["display-text", function () {
					return '<div class="side-note">已完成 <b>' + ADL_normalDone() + ' / 13</b>' +
						(player.ch.activeChallenge ? '　当前：c' + ADL_chNum(player.ch.activeChallenge) : '') +
						'</div>'
				}],
				"blank",
				"challenges",
			],
		},
		"说明": {
			content: [
				["display-text", function () { return ADL_ui_text_ch() }],
			],
		},
	},
})

