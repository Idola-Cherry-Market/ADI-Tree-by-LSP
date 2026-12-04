/* core.js —— 通用基础：四类数量口径（ADI_pcs / ADI_effPcs / ADI_pricePcs）
 *
 * 2026-12-01 拆分：原单一 core.js 按层拆成 9 个文件，函数名/数值一律不变，只改物理位置。
 *   文件                 原 @@ 段
 *   core.js              [01] 四类数量口径（通用基础，最先加载）
 *   core-challenges.js   [02] 挑战 / IC 元数据与判定
 *   core-pu.js           [09] PU 永久升级
 *   core-ng.js           [11] NG / 里程碑 / Nerf
 *   core-a.js            [03][04][06][07][08][10] 反物质层 / DS / DB / G / TB / 保底
 *   core-ctn.js          [18][19] 连续层 / CP gain / 4 个独立 CD
 *   core-auto.js         [05] QoL（Quality of Life，原自动化；层 id 仍 auto）
 *   core-inf.js          [12][13][15][16] 无限 / ID / IPB / IU
 *   core-rep.js          [14] 复制品
 *   core-eternity.js     [20] 永恒 E / TD / ET
 *   core-stat.js         [17] 调试倍速
 * 加载顺序由 js/mod.js 的 modFiles 决定；test/sim.js 的 LAYER_FILES 必须同序。
 * Ctrl+F 搜 @@ 编号可跨文件定位；数值真相仍在各 core-*.js 里，说明页与文档与之一致。
 *
 * 铁律：
 *   1. 这里的每个数值、每个指数都由 YG 给定，不许「为了平衡」改。
 *   2. 一个公式只在这一个地方实现；ui-text.js 的说明页文字、docs-ai/GAME-MECHANICS.md 都必须与这里一致。
 *   3. 公式改了，说明页同步改（以代码为准，不反问「以哪个为准」）。
 */

// @@ [01] 四类数量口径 @@
// ============================================================
// 四类数量（命名与用途不可混用）
//
//   ① 购买次数   purchase  / pcs       买了几次。引擎字段 player[layer].buyables[id]，只增不减（重置清零）。
//                                      只用来定位"买到第几个"，不直接进价格或效果公式。
//   ② 有效购买数 effective / effPcs    = pcs 依次经过「先加减 → 后乘除 → 再乘方」。**用于升级 / 效果计算**。
//   ③ 价格购买数 price     / pricePcs  = pcs 依次经过「先加减 → 后乘除 → 再乘方」。**用于价格增长**。
//   ④ 数量       amount    / amt       维度实际持有数量。**用于维度生产**（生产公式只认它）。
//
// 三个 pcs**必须分开取**——以后会加"增加有效购买数"和"降低价格购买数"的效果。
//
// 写法铁律：
//   · ②③ 允许自造函数，但**变化项不许再包函数**——加/减/乘/除/乘方直接写在函数体里
//   · 顺序固定：先做完所有加减 → 再做所有乘除 → 最后做乘方（除非 YG 另有说明）
//   · 升级（upgrades）的效果同样按这个顺序算
//
// 与 TMT 原生能力的关系（查过引擎，结论见 docs-ai/TMT-functions.md）：
//   · ① 读：原生 `getBuyableAmount(layer, id)`；写：`setBuyableAmount` / `addBuyables`
//     （写的是 pcs；写完要 `updateBuyableTemp(layer)` 刷 tmp，否则效果显示是旧值）
//   · ②③ 引擎没有对应物——这是本项目唯一必须自造的部分
//   · ④ 数量不是 buyable 的等级，**不能**塞进 buyables 字段，各层自存（如 player.a.amt1…）
//   · 效果读值可用原生 `buyableEffect(layer, id)`（读 tmp 里算好的 effect）
//   · 等级上限用原生 `purchaseLimit`；"买得起"判定走层内 `canAfford` 钩子
// ============================================================

// ① 购买次数：走 TMT 原生读取（别直接摸 player[layer].buyables）
function ADI_pcs(layer, id) {
	if (!player[layer] || !player[layer].buyables) return new Decimal(0)
	const n = getBuyableAmount(layer, id)
	return n === undefined ? new Decimal(0) : new Decimal(n)
}

// ② 有效购买数：pcs 起算，先加减 → 后乘除 → 再乘方
function ADI_effPcs(layer, id) {
	let v = new Decimal(0).add(ADI_pcs(layer, id))
	// IC6C：复制品两个升级的效果购买数固定 10
	if (layer === "rep" && ADI_ic(6)) v = new Decimal(10)

	// —— 第一步：加减（增加/减少有效购买数的效果都写在这一段，直接写表达式，不包函数）——
	// Continuum（QoL 开关）：A1D–A8D / Tickspeed 的有效购买数取 max(已购, 由当前 AM 反解的 pcs)
	if (layer === "a" && ((id >= 11 && id <= 24) || id === 31)) v = v.max(ADI_continuumRealPcs(layer, id))
	// 时间碎片：Tickspeed 效果 pcs + (lg(10 + Time Shards))^0.85
	if (layer === "a" && id === 31) v = v.add(ADI_tsShardEffPcs())
	// EU2.3：Inf Buyable 效果 pcs + (lg(100+EP))^0.75
	if (layer === "inf" && id >= 11 && id <= 13) v = v.add(ADI_eu23InfBuyablePcsAdd())
	// CC1 奖励：AD 按前一种维度数量获得额外 effPcs（价格公式同 AM，此方式 costpcs×5）
	if (layer === "a" && id >= 11 && id <= 24 && ADI_ccDone(1)) {
		v = v.add(ADI_cc1PrevDimPcs(id <= 14 ? id - 10 : id - 16))
	}
	// IU2.1：所有反物质维度（A1D–A8D，buyable 11–24）的 effPcs + 2×log10(1 + 无限次数)
	if (layer === "a" && id >= 11 && id <= 24 && ADI_iuOn(21)) v = v.add(ADI_iu21Effect())
	// IU3.2：DB / TB / G（buyable 32/34/33）的 effPcs + 0.4×(log10(10 + IP))^0.4
	if (layer === "a" && (id === 32 || id === 33 || id === 34)) v = v.add(ADI_iu32Effect())
	// PU2.1：星系（33）的 effPcs + log10(Rep)/300
	if (layer === "a" && id === 33) v = v.add(ADI_pu31GalaxyPcsAdd())
	// PU2.2：按 AM 反推 ID1–ID3 / TD1–TD3 的额外 effPcs
	if (layer === "inf" && id >= 21 && id <= 23) v = v.add(ADI_pu32IdExtraPcs(id - 20))
	if (layer === "e" && id >= 11 && id <= 13) v = v.add(ADI_pu32TdExtraPcs(id - 10))

	// —— 第二步：乘除 ——
	// C1C：A1D 效果数量 ×0.5；C7C：奇数维度（A1D/A3D/A5D/A7D）效果数量 ×0.5
	if (layer === "a" && id === 11 && ADI_c(1)) v = v.times(0.5)
	if (layer === "a" && (id === 11 || id === 13 || id === 21 || id === 23) && ADI_c(7)) v = v.times(0.5)
	// IC2C：DB/G/TB 有效数量 ×0.25；IC7C：DB 有效数量 × 星系有效数量
	if (layer === "a" && (id === 32 || id === 33 || id === 34) && ADI_ic(2)) v = v.times(0.25)
	// IC7C：星系（33）效果数量 ×0.3
	if (layer === "a" && id === 33 && ADI_ic(7)) v = v.times(0.3)
	// CC4C：星系有效数量 ×lg(10+CP) 后 ^0.25（有底数的幂归乘除）
	if (layer === "a" && id === 33 && ADI_cc(4)) {
		const cp = (typeof ADI_ctnPoints === "function" ? ADI_ctnPoints() : new Decimal(0)).add(10)
		v = v.times(cp.log10()).pow(0.25)
	}
	if (layer === "a" && id === 32 && ADI_ic(7)) v = v.times(ADI_effPcs("a", 33))
	// IC5B：DB / TB / G 的效果购买数 ×1.05
	if (layer === "a" && (id === 32 || id === 33 || id === 34) && ADI_icDone(5)) v = v.times(1.05)
	// CC5C：IPB 四个升级 + ID1–ID8 的效果数量 ×0.25
	if (layer === "inf" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 28)) && ADI_cc(5)) v = v.times(0.25)
	// Nerf2.1：2 NG 点里程碑后，所有 buyable 的效果购买数 ÷(1 + 0.025 × NG点)
	if (ADI_ngMilestone2()) v = v.div(new Decimal(1).add(ADI_ngPoints().times(0.025)))

	// —— 第三步：乘方 ——
	// CC1C：A1D–A8D 的效果购买数 ^0.6
	if (layer === "a" && id >= 11 && id <= 24 && ADI_cc(1)) v = v.pow(0.6)

	return v
}

// ③ 价格购买数：pcs 起算，先加减 → 后乘除 → 再乘方
function ADI_pricePcs(layer, id, rawOverride) {
	let v = new Decimal(0).add(rawOverride === undefined ? ADI_pcs(layer, id) : new Decimal(rawOverride))

	// —— 第一步：加减 ——
	// 暂无

	// —— 第二步：乘除 ——
	// C5C：所有反物质维度的价格购买数 ×1.25（作用于 costPcs，不是把价格整体 ^1.25）
	if (layer === "a" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 24)) && ADI_c(5)) v = v.times(1.25)
	// IC5C：DB / TB / G 的价格购买数 ×1.5
	if (layer === "a" && (id === 32 || id === 33 || id === 34) && ADI_ic(5)) v = v.times(1.5)
	// Nerf1.3：星系（33）的价格购买数 ×1.11（仅 NG1 生效；NG2 起被 Nerf2.1 取代而失效）
	if (layer === "a" && id === 33 && ADI_ngMilestone1() && !ADI_ngMilestone2()) v = v.times(1.11)
	// Nerf2.1：2 NG 点里程碑后，所有 buyable 的价格购买数 ×(1 + 0.025 × NG点)
	if (ADI_ngMilestone2()) v = v.times(new Decimal(1).add(ADI_ngPoints().times(0.025)))

	// —— 第三步：乘方 ——
	// 暂无

	return v
}

// ④ 数量：各层自己在 startData 里存字段（如 player.a.amt1…amt8），
//    生产公式必须读数量，不能拿 pcs 当数量用。

