/* core.js —— 通用基础：四类数量口径 / 规则表引擎 / 通用二分买满 / 曲线反解
 *
 *   文件                 原 @@ 段
 *   core.js              [01] 四类数量口径、规则引擎、通用 buyMax、曲线反解（最先加载）
 *   core-challenges.js   [02] C / IC / CC / EC 元数据、判定与挑战状态
 *   core-pu.js           [09] PU 永久升级
 *   core-ng.js           [11] NG / 里程碑 / Nerf / 重置与保留框架
 *   core-a.js            [03][04][06][07][08][10] 反物质层 / DS / DB / G / TB / 保底
 *   core-ctn.js          [18][19] 连续层 / CP gain / CD / CPB / CU
 *   core-auto.js         [05] QoL（Quality of Life，原自动化；层 id 仍 auto）
 *   core-inf.js          [12][13][15][16] 无限 / IP / ID / IPB / IU
 *   core-rep.js          [14] 复制品
 *   core-eternity.js     [20] 永恒 E / EP / TD / EU / EPB
 *   core-er.js           永恒定理 ET / 永恒研究表 ER / 场景预设
 *   core-dlt.js          时间膨胀 Dlt / dt / DP / DltU / dtB
 *   core-stat.js         [17] 调试倍速
 *
 * 铁律：
 *   1. 这里的每个数值、每个指数都由 YG 给定，不许「为了平衡」改。
 *   2. 一个公式只在这一个地方实现；ui-text.js 的说明页文字、docs-ai/GAME-MECHANICS.md 都必须与这里一致。
 *   3. 公式改了，说明页同步改（以代码为准，不反问「以哪个为准」）。
 *
 * ── 怎么给某个 buyable 加 / 改「有效购买数 / 价格购买数」的效果 ──
 *   1. 选择器：在 ADI_SEL 里找现成的（aDims / aDbTbG / aG / infId …），没有就加一行；
 *   2. 规则：往对应数组里加一行（这就是全部改动，不需要改 ADI_effPcs / ADI_costPcs）
 *        ADI_EFF_ADDS   —— 第一步：加减（含 max / set）
 *        ADI_EFF_MULS   —— 第二步：乘除
 *        ADI_EFF_POWS   —— 幂阶段（乘方）
 *        ADI_COST_MULS  —— 价格购买数的乘除段
 *      { name: "唯一名", who: "选择器", op: "add|max|set|mul|div|pow", when: 可选条件, fn: (ctx) => 数值 }
 *      ctx = { layer, id, pcs, dim }（dim = 维度序号，A1D/A1D? ID1/TD1 都是 1）
 *   3. 顺序：数组决定阶段（先加减→后乘除→再乘方），数组内顺序就是应用顺序；
 *   4. 写完跑 `node test/sim.js`：会检查选择器是否存在、op 是否放对阶段、哪条规则从未命中。
 */

// 四类数量（不可混用）：
//   ① pcs      购买次数 = player[layer].buyables[id]（只增不减，重置清零），只用来定位「买到第几个」
//   ② effPcs   有效购买数：pcs 依次「加减 → 乘除 → 乘方」，用于升级/效果
//   ③ costPcs  价格购买数：pcs 先加 Nerf3.2 的 extracost，再走乘除规则，用于价格增长
//   ④ amt      数量 = effPcs + 生产累积，只有它进生产公式
// 引擎没有 ②③，必须自造；① 读写走 getBuyableAmount / setBuyableAmount / addBuyables，写完要 updateBuyableTemp；
// ④ 各层自存（如 player.a.prod1…8），不能塞进 buyables。

// ===================== 选择器（唯一真源）=====================
// 只在这里写层名和 id；规则表里只出现选择器名，所以「改了哪个 buyable」只需要改这一处。
const ADI_SEL = {
	all:      () => true,
	aDims:    (L, id) => L === "a" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 24)),   // A1D–A8D
	a1D:      (L, id) => L === "a" && id === 11,
	aOddDims: (L, id) => L === "a" && (id === 11 || id === 13 || id === 21 || id === 23),   // A1D/A3D/A5D/A7D
	aTs:      (L, id) => L === "a" && id === 31,
	aDimsTs:  (L, id) => L === "a" && (((id >= 11 && id <= 14) || (id >= 21 && id <= 24)) || id === 31),
	aTb:      (L, id) => L === "a" && id === 34,
	aDbTbG:   (L, id) => L === "a" && (id === 32 || id === 33 || id === 34),
	aDb:      (L, id) => L === "a" && id === 32,
	aG:       (L, id) => L === "a" && id === 33,
	infIpb123:(L, id) => L === "inf" && id >= 11 && id <= 13,
	infIpb:   (L, id) => L === "inf" && id >= 11 && id <= 14,   // IPB1.1–1.4（不含 ID）
	infIpbId: (L, id) => L === "inf" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 28)), // IPB1.1–1.4 + ID1–ID8
	infId123: (L, id) => L === "inf" && id >= 21 && id <= 23,
	eTd123:   (L, id) => L === "e" && id >= 11 && id <= 13,
	eTd1:     (L, id) => L === "e" && id === 11,
	a8d:      (L, id) => L === "a" && id === 24,
	// EC9B：四类维度的全部 buyable（A/ID/TD 1–8、CD 1–4）
	ec9Dims:  (L, id) => (L === "a" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 24))) ||
	                     (L === "inf" && id >= 21 && id <= 28) ||
	                     (L === "e" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 24))) ||
	                     (L === "ctn" && id >= 11 && id <= 14),
	repUpg:   (L) => L === "rep",
	cdCtnb:   (L, id) => L === "ctn" && ((id >= 11 && id <= 14) || (id >= 21 && id <= 25)),   // CD1–CD4 + CPB1–CPB5（ER1.33）
	ctnCpb41: (L, id) => L === "ctn" && id === 24,   // CPB4.1（IU3.4：costPcs ÷1.05）
}

// ===================== 有效购买数（effPcs）规则 =====================
// 一条 = 一个效果；数组内顺序 = 应用顺序（与旧实现的 if 顺序逐一对应，改数值只改 fn 返回的东西）。
const ADI_EFF_ADDS = [
	// IC6C：复制品两个升级的效果购买数 = 现等级 + 20
	{ name: "ic6c.add20", who: "repUpg", op: "add", when: () => ADI_ic(6), fn: () => new Decimal(20) },
	// Continuum（QoL 开关）：取 max(已购, 由当前反物质反解的 pcs)
	{ name: "continuum.max", who: "aDimsTs", op: "max", fn: (c) => ADI_continuumRealPcs(c.layer, c.id) },
	// 时间碎片：Tickspeed 的 effPcs + [12 + ER1.4.5]×(lg(10 + 时间碎片))^0.8×EPB1.3
	{ name: "timeShards.ts", who: "aTs", op: "add", fn: () => ADI_tsShardEffPcs() },
	// EU2.3：Inf Buyable 的 effPcs + 5×(lg(10000+EP))^0.5
	{ name: "eu23.ipb", who: "infIpb123", op: "add", fn: () => ADI_euEffect(23) },
	// CC1 奖励：AD 按「前一种维度数量」反解额外 effPcs（价格公式同 AM，此方式 costPcs×5）
	{ name: "cc1.prevDim", who: "aDims", op: "add", when: () => ADI_ccDone(1), fn: (c) => ADI_cc1PrevDimPcs(c.dim) },
	// IU2.1：所有反物质维度的 effPcs + 1.5×(log10(1 + 无限次数))^1.5
	{ name: "iu21.dims", who: "aDims", op: "add", when: () => ADI_iuOn(21), fn: () => ADI_iu21Effect() },
	// IU3.2：DB / TB / G 的 effPcs + 2×(log10(10 + IP))^0.25
	{ name: "iu32.dbTbG", who: "aDbTbG", op: "add", fn: () => ADI_iu32Effect() },
	// PU2.1：星系的 effPcs + log10(Rep)^0.5/10
	{ name: "pu31.galaxy", who: "aG", op: "add", fn: () => ADI_pu31GalaxyPcsAdd() },
	// ER3.3（DB→Ctn）：CD 与 CPB 的 effPcs + DB effPcs×0.06（YG 2026-12-08；原 DBMult^0.08 已移除）
	{ name: "er1.33.cdCtnb", who: "cdCtnb", op: "add", when: () => ADI_erHas(1, 33), fn: () => new Decimal(0.6).times(ADI_effPcs("a", 32).pow(0.5)) },
	// PU2.2：按 AM 反推 ID1–ID3 / TD1–TD3 的额外 effPcs
	{ name: "pu32.id", who: "infId123", op: "add", fn: (c) => ADI_pu32IdExtraPcs(c.dim) },
	{ name: "pu32.td", who: "eTd123", op: "add", fn: (c) => ADI_pu32TdExtraPcs(c.dim) },
	// ER5.3（E→DB）：DB 的有效购买数 + (lg(20+永恒次数))^5
	{ name: "er2.53.db", who: "aDb", op: "add", when: () => ADI_erHas(2, 53), fn: () => new Decimal(14).times(ADI_eternityPoints().add("1e16").log10().pow(0.5)) },
	// ER2.33（Ctn→DB）：DB 的有效购买数 + 连续次数^0.75（YG 2026-12-08；原 MultpP ×(3+连续次数) 已移除）
	{ name: "er2.33.db", who: "aDb", op: "add", when: () => ADI_erHas(2, 33), fn: () => ADI_cResBonus(0).add(100).log10().pow(0.5) },
	// ER4.4（Inf→TB）：IU1.3/2.1/3.2 对 TB 再生效一次（IU1.3 在 ADI_tbEff1 里再加一次系数）
	{ name: "er2.44.tb", who: "aTb", op: "add", when: () => ADI_erHas(2, 44), fn: () => ADI_iu21Effect().add(ADI_iu32Effect()).times(1) },
	// ER5.4（E→TB）：TB 有效购买数 +lg(1e10+EP)^0.75
	{ name: "er2.54.tb", who: "aTb", op: "add", when: () => ADI_erHas(2, 54), fn: () => new Decimal(9).times(ADI_eternityPoints().add("1e10").log10().pow(0.5)) },
	// ER5.2（G→AM）：Tickspeed 有效购买数 + 星系有效数量^1.5（YG 2026-12-08：原 2×星系^2）
	{ name: "er5.2.ts", who: "aTs", op: "add", when: () => ADI_erHas(1, 52), fn: () => new Decimal(4).times(ADI_gPcs()) },
	// ER5.4（G→TB）：复制品升级的有效购买数 + 2×星系有效数量
	{ name: "er5.4.rep", who: "repUpg", op: "add", when: () => ADI_erHas(1, 54), fn: () => ADI_gPcs() },
	// ER2.45（E→G）：G 的有效购买数 +3.5×lg(10+无限次数)（无限次数走效果值口径）
	{ name: "er2.45.g", who: "aG", op: "add", when: () => ADI_erHas(2, 45), fn: () => new Decimal(2).times(ADI_infTimesEff().add(10).log10()) },
	// ER4.3（TB→AM）：所有 AD 的 effPcs + 0.5×TB
	{ name: "er1.42.ad", who: "aDims", op: "add", when: () => ADI_erHas(1, 42), fn: () => new Decimal(0.5).times(ADI_tbEffPcs()) },
	// EC4B/EC6B/EC8B：有效购买数 + 挑战中最高主动购买数 ×0.1（永久）
	{ name: "ec4.dbEff", who: "aDb", op: "add", fn: () => ADI_ecBuyableReward(4, "peakDbPcs") },
	{ name: "ec6.tbEff", who: "aTb", op: "add", fn: () => ADI_ecBuyableReward(6, "peakTbPcs") },
	{ name: "ec8.gEff", who: "aG", op: "add", fn: () => ADI_ecBuyableReward(8, "peakGPcs") },
	// EC5B：ID 与 IPB（1.1–1.4）的 effPcs +0.15×(lg(挑战内最高IP))^0.5
	{ name: "ec5.idIpbEff", who: "infIpbId", op: "add", fn: () => ADI_ec5EffAdd() },
	// EC9B：四类维度每维 effPcs + 该维挑战内最高 effPcs ×0.05（永久）
	{ name: "ec9.dimEff", who: "ec9Dims", op: "add", fn: (c) => ADI_ec9EffAdd(c.layer, c.id) },
	// EC10B：RepU 每维 effPcs + 3×该维挑战内最高 effPcs^0.5（永久）
	{ name: "ec10.repEff", who: "repUpg", op: "add", fn: (c) => ADI_ec10EffAdd(c.id) },
	// EU1.3：A8D effPcs += 3×(按当前 IP 用原 A8D 价格公式反解的购买数)
	{ name: "eu13.a8d", who: "a8d", op: "add", when: () => ADI_euEffect(13), fn: () => ADI_eu13A8EffPcs() },
	// dtB1.3：星系 effPcs += 5×(1+0.1×eff13)×[log(log(峰值dt))]^6，整体<0 时为 0
	{ name: "dlt13.galaxy", who: "aG", op: "add", fn: () => ADI_dltGalaxyPcsAdd() },
]

const ADI_EFF_MULS = [
	// C1C：A1D 效果数量 ×0.66 / C7C：奇数维度（A1D/A3D/A5D/A7D）×0.75
	{ name: "c1c.a1D", who: "a1D", op: "mul", when: () => ADI_c(1), fn: () => new Decimal(0.66) },
	{ name: "c7c.oddDims", who: "aOddDims", op: "mul", when: () => ADI_c(7), fn: () => new Decimal(0.75) },
	// IC2C：DB/G/TB 有效数量 ×0.2
	{ name: "ic2c.dbTbG", who: "aDbTbG", op: "mul", when: () => ADI_ic(2), fn: () => new Decimal(0.2) },
	// IC7C：星系效果数量 ^0.5；DB 的 effPcs × 星系 effPcs
	{ name: "ic7c.galaxy", who: "aG", op: "pow", when: () => ADI_ic(7), fn: () => new Decimal(0.5) },
	// CC4C：星系有效数量 ×lg(10+CP) 后 ^0.25（有底数的幂归乘除，所以拆成两步、都留在本段）
	{
		name: "cc4c.galaxy", who: "aG", op: "mul", when: () => ADI_cc(4),
		fn: () => ADI_cResBonus(0).add(10).log10(),
	},
	{ name: "cc4c.galaxyPow", who: "aG", op: "pow", when: () => ADI_cc(4), fn: () => new Decimal(0.25) },
	{ name: "ic7c.dbByGalaxy", who: "aDb", op: "mul", when: () => ADI_ic(7), fn: () => ADI_effPcs("a", 33) },
	// IC5B：DB / TB / G 的效果购买数 ×1.05
	{ name: "ic5b.dbTbG", who: "aDbTbG", op: "mul", when: () => ADI_icDone(5), fn: () => new Decimal(1.05) },
	// CC5C：IPB 四个升级 + ID1–ID8 的效果数量 ×0.25
	{ name: "cc5c.ipbId", who: "infIpbId", op: "mul", when: () => ADI_cc(5), fn: () => new Decimal(0.25) },
	// ER1.2（直接→AM）：A8D 的 effPcs ×1.1
	{ name: "er12.a8d", who: "a8d", op: "mul", when: () => ADI_erHas(1, 12), fn: () => new Decimal(1.04) },
	// ER2.1（直接→AM）：Tickspeed 的 effPcs ×1.25
	{ name: "er21.ts", who: "aTs", op: "mul", when: () => ADI_erHas(2, 21), fn: () => new Decimal(1.04) },
// Nerf2.1：2 NG 点里程碑后，所有 buyable 的效果购买数 ÷(1 + 0.02 × NG点)
	{
		name: "nerf21.all", who: "all", op: "div", when: () => ADI_ngMilestone2(),
	fn: () => new Decimal(1).add(ADI_ngPoints().times(0.02)),
	},
	// EC5C：IPB（1.1–1.4）的 effPcs ×0.25（挑战内）
	{ name: "ec5c.ipbEff", who: "infIpb", op: "mul", when: () => ADI_ec(5), fn: () => new Decimal(0.05) },
]

const ADI_EFF_POWS = [
	// CC1C：A1D–A8D 的效果购买数 ^0.6
	{ name: "cc1c.dims", who: "aDims", op: "pow", when: () => ADI_cc(1), fn: () => new Decimal(0.6) },
]

// ===================== 价格购买数（costPcs）规则 =====================
const ADI_COST_MULS = [
	// C5C：所有反物质维度的价格购买数 ×1.4（作用于 costPcs，不是把价格整体 ^1.4）
	{ name: "c5c.dims", who: "aDims", op: "mul", when: () => ADI_c(5), fn: () => new Decimal(1.4) },
	// IC5C：DB / TB / G 的价格购买数 ×1.5
	{ name: "ic5c.dbTbG", who: "aDbTbG", op: "mul", when: () => ADI_ic(5), fn: () => new Decimal(1.5) },
	// Nerf1.3：星系价格购买数 ×1.08（仅 NG1；NG2 起被 Nerf2.1 取代）
	{ name: "nerf13.galaxy", who: "aG", op: "mul", when: () => ADI_ngMilestone1() && !ADI_ngMilestone2(), fn: () => new Decimal(1.08) },
// Nerf2.1：所有 buyable 的价格购买数 ×(1 + 0.02 × NG点)
	{
		name: "nerf21.costAll", who: "all", op: "mul", when: () => ADI_ngMilestone2(),
	fn: () => new Decimal(1).add(ADI_ngPoints().times(0.02)),
	},
	// IU3.4：CPB4.1 的价格购买数 ÷1.05（买了 IU3.4 后）
	{ name: "iu34.cpb41CostPcs", who: "ctnCpb41", op: "div", when: () => ADI_iuOn(34), fn: () => new Decimal(1.05) },
	// EC10C：RepU 价格 pcs ×3（挑战内）
	{ name: "ec10.repCostPcs", who: "repUpg", op: "mul", when: () => ADI_ec(10), fn: () => new Decimal(3) },
]

// ① 购买次数：走 TMT 原生读取（别直接摸 player[layer].buyables）
// ER1.1（表1 1.1）：所有价格超增长的 (costPcs/7) 改为 (costPcs/8)（YG 2026-12-12：原 /10 → /8）
function ADI_costScaleDiv() { return ADI_erHas(1, 11) ? new Decimal(8) : new Decimal(7) }

// ── 通用批量买满（YG 2026-12-08）────────────────────────────────────────────
// 口径：二分找「买满后目标购买数 target」，使买最后一格（第 target 个，pcs=target-1）的价格 ≤ 余额。
// 扣费只算这最贵的一次（前面各级累计忽略不计）；免费模式不扣费但仍要买得起。
// costAt(n) = 买第 n+1 个的价格（n = 当前已购数）；balance = 余额（Decimal）；free = 是否免费。
// 返回 { target, spent, bought }：target=买满后 pcs，spent=实际扣费，bought=是否买到。
const ADI_BUYMAX_LIMIT = 1e10    // DB/TB/G 逐次买满与免费上限（防死循环）
const ADI_FREE_MAX_BOUND = 1e10
const ADI_BULK_MAX_BOUND = 1e10  // 二分搜索上界（防价格增长极慢时无限扩张）
function ADI_bulkMax(costAt, curPcs, balance, free) {
	const cur = Math.floor(typeof curPcs.toNumber === "function" ? curPcs.toNumber() : Number(curPcs))
	const points = new Decimal(balance)
	// affordable(n) = 买到第 n 个后，这最后一格（pcs=n-1 时）的价格 ≤ 余额
	const affordable = (n) => n > cur && new Decimal(costAt(n - 1)).lte(points)
	// 连第 1 格都买不起 → 不买
	if (!affordable(cur + 1)) return { target: cur, spent: new Decimal(0), bought: false }
	// 指数扩张：lo 已知 affordable，找第一个不 affordable 的 hi
	let lo = cur + 1, step = 1, probe = cur + 2, guard = 0
	while (probe <= ADI_BULK_MAX_BOUND && affordable(probe) && guard++ < 64) {
		lo = probe
		step *= 2
		probe = cur + 1 + step
	}
	let hi = Math.min(probe, ADI_BULK_MAX_BOUND + 1)
	// 二分最大 affordable 的 target
	while (lo + 1 < hi) {
		const mid = Math.floor((lo + hi) / 2)
		if (affordable(mid)) lo = mid
		else hi = mid
	}
	const target = lo
	const lastCost = new Decimal(costAt(target - 1))
	return { target: target, spent: free ? new Decimal(0) : lastCost, bought: true }
}

// 免费模式二分跳级：costAt(n) = 买第 n+1 个的价格；balance = 可用余额（默认 AM）。
function ADI_freeMaxPcs(costAt, curPcs, balance) {
	const points = balance === undefined ? player.points : balance
	const affordable = (n) => costAt(n).lte(points)
	let lo = Math.floor(curPcs)
	let hi = lo + 1
	if (!affordable(lo)) return curPcs
	if (!affordable(hi)) return lo + 1
	let guard = 0
	while (affordable(hi) && guard++ < 64 && hi < ADI_FREE_MAX_BOUND) {
		lo = hi
		hi = Math.min(hi * 2, ADI_FREE_MAX_BOUND + 1)
	}
	while (lo + 1 < hi) {
		const mid = Math.floor((lo + hi) / 2)
		if (affordable(mid)) lo = mid
		else hi = mid
	}
	return lo + 1
}

// 通用单调 buyMax 写入：free 走 ADI_freeMaxPcs，否则走 ADI_bulkMax（只扣最贵一次）
function ADI_bulkBuy(layer, id, curPcs, balance, costAt, spendFn, free, refresh = true, onBought = null) {
	const cur = typeof curPcs.toNumber === "function" ? curPcs.toNumber() : Number(curPcs)
	if (free) {
		const target = ADI_freeMaxPcs(costAt, cur, balance)
		if (target <= cur) return false
		setBuyableAmount(layer, id, new Decimal(target))
	} else {
		const r = ADI_bulkMax(costAt, cur, balance, false)
		if (!r.bought) return false
		spendFn(r.spent)
		setBuyableAmount(layer, id, new Decimal(r.target))
	}
	if (onBought) onBought()
	if (refresh) updateBuyableTemp(layer)
	return true
}

// ── 链式维度通用结算（AD / ID / TD 共用）──────────────────────────────────
// 同一个 tick 内只读 tick 开始时的数量：先按各维产量收集全部增量，再统一写回。
// targetAt(i) 返回目标维度序号；0 = 主产物出口（ID→Infinity Power / TD→时间碎片）；null = 不产出。
// 这样三条链都禁止同 tick 连锁，避免「TD2 刚产出的 TD1 立刻又产碎片」这类口径分叉。
function ADI_chainSettle(diff, count, prodAt, targetAt, addProd, addOut) {
	const step = new Decimal(diff)
	const gains = []
	for (let i = count; i >= 1; i--) {
		const target = targetAt(i)
		if (target === null || target === undefined) continue
		let gain = prodAt(i).times(step)
		if (!(gain instanceof Decimal)) gain = new Decimal(gain)
		if (!gain.gt(0)) continue
		gains.push({ target: target, gain: gain })
	}
	for (let k = 0; k < gains.length; k++) {
		const g = gains[k]
		if (g.target === 0) {
			if (addOut) addOut(g.gain)
		} else {
			addProd(g.target, g.gain)
		}
	}
}

// 链式维度按钮统一工厂：AD / ID / TD 的「数量 / 倍率 / 产量 / 价格」展示与购买入口同源。
function ADI_dimBuyableDef(o) {
	return {
		title: o.title,
		cost: function () { return o.cost() },
		canAfford: function () { return o.canAfford() },
		buy: function () { o.buy() },
		buyMax: function () { o.buyMax() },
		display: function () {
			const cost = o.cost()
			return "数量 " + format(o.amount()) +
				"\n倍率 ×" + format(o.mult()) +
				"\n产量 " + format(o.prod()) + "/s" +
				"\n价格 " + (cost === null ? "待定" : format(cost) + (o.priceUnit || ""))
		},
	}
}

// 通用二次超增长价格骨架：Startcost × Basecost^costPcs × Basescale^((costPcs ÷ costScaleDiv)^2)
function ADI_dimStdCost(startCost, baseCost, baseScale, costPcs) {
	return new Decimal(startCost)
		.times(new Decimal(baseCost).pow(costPcs))
		.times(new Decimal(baseScale).pow(costPcs.div(ADI_costScaleDiv()).pow(2)))
}

// ── 通用 log10 空间二次曲线反解（Continuum / CC1 / EU1.3 共用）──────────────
let ADI_CURVE_CACHE = {}
function ADI_continuumClearCache() { ADI_CURVE_CACHE = {} }
function ADI_decimalKey(d) { return d ? d.sign + ":" + d.mag + ":" + d.layer : "0" }

function ADI_curveFit(costAt, priceFactor) {
	if (!priceFactor || !priceFactor.isFinite() || priceFactor.lte(0)) return null
	const c0 = costAt(0), c1 = costAt(1), c2 = costAt(2)
	if (!c0 || !c1 || !c2 || !c0.isFinite() || !c1.isFinite() || !c2.isFinite()) return null
	const l0 = c0.log10(), l1 = c1.log10(), l2 = c2.log10()
	const a = l2.minus(l1.times(2)).plus(l0).div(2)
	const b = l1.minus(l0).minus(a)
	return { a: a, b: b, c: l0, priceFactor: priceFactor }
}
function ADI_curveSolve(currency, curve) {
	if (!currency || currency.lte(0) || !curve) return new Decimal(0)
	const M = currency.log10()
	let q
	if (curve.a.eq(0)) {
		if (curve.b.lte(0)) return new Decimal(0)
		q = M.minus(curve.c).div(curve.b)
	} else {
		const disc = curve.b.times(curve.b).minus(curve.a.times(4).times(curve.c.minus(M)))
		if (disc.lt(0)) return new Decimal(0)
		q = curve.b.neg().plus(disc.sqrt()).div(curve.a.times(2))
	}
	if (!q.isFinite() || q.lt(0)) return new Decimal(0)
	return q.div(curve.priceFactor).max(0)
}
function ADI_curveRealPcs(currency, costAt, priceFactor) {
	return ADI_curveSolve(currency, ADI_curveFit(costAt, priceFactor))
}
function ADI_curveCached(key, currency, costAt, priceFactor) {
	const valueKey = key + "|" + ADI_decimalKey(currency)
	if (ADI_CURVE_CACHE[valueKey] !== undefined) return ADI_CURVE_CACHE[valueKey]
	const curveKey = key + "|curve"
	if (ADI_CURVE_CACHE[curveKey] === undefined) ADI_CURVE_CACHE[curveKey] = ADI_curveFit(costAt, priceFactor)
	const value = ADI_curveSolve(currency, ADI_CURVE_CACHE[curveKey])
	ADI_CURVE_CACHE[valueKey] = value
	return value
}

function ADI_pcs(layer, id) {
	if (!player[layer] || !player[layer].buyables) return new Decimal(0)
	const n = getBuyableAmount(layer, id)
	return n === undefined ? new Decimal(0) : new Decimal(n)
}

// 维度序号（A1D / ID1 / TD1 都是 1）；CC1 / PU2.2 需要。
// 只影响规则里的 ctx.dim，其它地方一律用 id。
function ADI_dimIndex(layer, id) {
	if (layer === "a" && id >= 11 && id <= 24) return id <= 14 ? id - 10 : id - 16
	if (layer === "inf" && id >= 21 && id <= 28) return id - 20
	if (layer === "e" && id >= 11 && id <= 24) return id <= 14 ? id - 10 : id - 16
	if (layer === "ctn" && id >= 11 && id <= 14) return id - 10
	return null
}

// 规则自检（加载时跑一次）：名字唯一、选择器存在、op 合法、op 与阶段匹配。
// 这样「把乘除规则贴进乘方数组」「选择器拼错」会在加载时就炸，而不是静默不生效。
function ADI_validateRules() {
	const OPS = ["add", "mul", "div", "max", "pow", "set"]
	const all = ADI_EFF_ADDS.concat(ADI_EFF_MULS, ADI_EFF_POWS, ADI_COST_MULS)
	const seen = {}
	for (const r of all) {
		if (!r.name) throw new Error("ADI 规则缺 name")
		if (seen[r.name]) throw new Error("ADI 规则重名：" + r.name)
		seen[r.name] = 1
		if (!ADI_SEL[r.who]) throw new Error("ADI 规则 " + r.name + " 的选择器不存在：" + r.who)
		if (OPS.indexOf(r.op) < 0) throw new Error("ADI 规则 " + r.name + " 的 op 非法：" + r.op)
		if (typeof r.fn !== "function") throw new Error("ADI 规则 " + r.name + " 缺 fn")
	}
	const inPows = ADI_EFF_POWS.map((r) => r.op).join(",")
	if (inPows !== "pow") throw new Error("ADI_EFF_POWS 里只能放 op:pow 的规则，实际：" + inPows)
	if (ADI_EFF_ADDS.some((r) => r.op === "mul" || r.op === "div")) throw new Error("ADI_EFF_ADDS 里不能放乘除规则")
	if (ADI_COST_MULS.some((r) => r.op === "add" || r.op === "set")) throw new Error("ADI_COST_MULS 里不能放加减规则")
	return all.length
}

// 通用执行器：选择器 → 条件 → 应用。规则顺序即数组顺序。
function ADI_applyRules(v, ctx, rules) {
	for (let i = 0; i < rules.length; i++) {
		const r = rules[i]
		if (!ADI_SEL[r.who](ctx.layer, ctx.id)) continue
		if (r.when && !r.when(ctx)) continue
		const x = r.fn(ctx)
		if (r.op === "add") v = v.add(x)
		else if (r.op === "mul") v = v.times(x)
		else if (r.op === "div") v = v.div(x)
		else if (r.op === "max") v = v.max(x)
		else if (r.op === "pow") v = v.pow(x)
		else if (r.op === "set") v = new Decimal(x)
		r.hits = (r.hits | 0) + 1   // 体检：sim 会报告从未命中的规则
	}
	return v
}

// ② 有效购买数：pcs 起算，先加减 → 后乘除 → 再乘方
function ADI_effPcs(layer, id) {
	id = Number(id)   // 引擎注入的 buyable.id 是字符串
	const ctx = { layer, id, pcs: ADI_pcs(layer, id), dim: ADI_dimIndex(layer, id) }
	let v = new Decimal(0).add(ctx.pcs)

	// —— 第一步：加减 ——
	v = ADI_applyRules(v, ctx, ADI_EFF_ADDS)
	// —— 第二步：乘除 ——
	v = ADI_applyRules(v, ctx, ADI_EFF_MULS)
	// —— 第三步：乘方 ——
	v = ADI_applyRules(v, ctx, ADI_EFF_POWS)

	return v
}

// ③ 价格购买数：pcs 起算 → 先加 Nerf3.2 extracost → 再走乘除规则（目前只有乘除段）
function ADI_costPcs(layer, id, rawOverride) {
	id = Number(id)   // 同 effPcs：引擎注入的 buyable.id 是字符串
	const ctx = { layer, id, pcs: rawOverride === undefined ? ADI_pcs(layer, id) : new Decimal(rawOverride), dim: ADI_dimIndex(layer, id) }
	let v = new Decimal(0).add(ctx.pcs)

	// —— Nerf3.2（NG3）：所有 Buyable 的 costPcs 先添加 extracost = 0.01×costPcs^1.5，在 costPcs 倍率之前生效 ——
	v = v.add(ADI_nerf32ExtraCost(v))

	// —— 第二步：乘除 ——
	v = ADI_applyRules(v, ctx, ADI_COST_MULS)

	return v
}

// 调试/文档用：列出某个 buyable 当前会吃到哪些规则（不进主循环，别在 update 里调）
function ADI_rulesFor(layer, id) {
	id = Number(id)
	const out = []
	for (const r of ADI_EFF_ADDS) if (ADI_SEL[r.who](layer, id)) out.push("eff+" + r.name)
	for (const r of ADI_EFF_MULS) if (ADI_SEL[r.who](layer, id)) out.push("eff×" + r.name)
	for (const r of ADI_EFF_POWS) if (ADI_SEL[r.who](layer, id)) out.push("eff^" + r.name)
	for (const r of ADI_COST_MULS) if (ADI_SEL[r.who](layer, id)) out.push("cost×" + r.name)
	return out
}

// 体检：规则总数 + 从未命中的规则（sim 长跑后调用；控制台也可以直接敲 ADI_ruleStats()）
function ADI_ruleStats() {
	const all = ADI_EFF_ADDS.concat(ADI_EFF_MULS, ADI_EFF_POWS, ADI_COST_MULS)
	const zero = []
	for (const r of all) if (!r.hits) zero.push(r.name)
	return { total: all.length, zero: zero }
}

// 被动生成系数：C13B 被动 IP 与 CC4B 被动 CP 共用；永恒次数达到 7（id 14）被动连续次数另按 IU3.3 口径。
// 每秒获得量 = 本次可获得量 × 0.01 ÷ lg(1e10 + 本次可获得量)。
function ADI_passiveRate(gain) {
	return new Decimal(0.01).div(new Decimal("1e10").add(gain).log10())
}

// 加载时自检一次：选择器拼错 / 规则重名 / op 放错阶段，都在进游戏前炸掉
ADI_validateRules()
