/* core-ng.js —— 新游戏 NG、NG 里程碑、Nerf1.1 / 1.2 / 1.3 / 2.1
 * 从 core.js 拆出（2026-12-01，原 @@ [11]）；函数名与数值不变，仅物理位置变化。
 * 所有 core-*.js 必须在 ui-text/side/row1/row2/row3/tree 之前加载；顺序见 js/mod.js 的 modFiles。
 */

// @@ [11] NG / 里程碑 / Nerf @@
// ============================================================
// 新游戏 / New Game / NG
//
//   收益：每次 NG 重置 **+1 个 NG 点**（ADI_NG_GAIN = 1，不是公式；YG 原话「获得一个NG点」）
//   重置范围：**只保留** 统计（stat）/ 永久升级（pu）/ 新游戏（ng）/ QoL（auto），
//             其余所有已注册层（反物质 a、挑战 ch、无限 inf、复制品 rep、无限挑战 ic、QoL auto）
//             一律用引擎原生 `layerDataReset` 复原到各自 startData()。
//   反物质 player.points 不属于任何层数据，单独归 0；下一 tick 由 ADI_antiStall 补回 1 个 A1D 的价钱。
//   player 根字段（timePlayed / maxPoints）与调试用的 player.devSpeed 不归任何层管 → 天然保留。
//
//   NG 点是 ng 层的原生重置资源 player.ng.points（ng 为 type:"static"）：
//   收益由引擎 doReset("ng") 调 addPoints 入账（game.js:165），范围重置放在 ng.onPrestige；
//   只有 NG 自己会重置本层，所以 NG 点永不因其它重置减少。
//   **门槛**：已购买 PU 数 ≥ 需求数；需求按 NG 次数逐档给定（YG 每次指定：第一次 2 / 第二次 4 / 第三次 6 / 第四次 9）。
// ============================================================

const ADI_NG_GAIN = new Decimal(1)                       // 每次 NG 重置获得的 NG 点
const ADI_NG_KEEP_LAYERS = ["stat", "pu", "ng", "auto"]          // 只保留这四层
// NG 门槛逐档由 YG 指定；索引 = 已完成的 NG 次数（当前 NG 点数）。超出表尾则沿用最后一档，直到 YG 给下一档。
const ADI_NG_REQUIREMENTS = [2, 4, 6, 9]

// NG 点（ng 层原生资源 player.ng.points，初值 0；永不因其它重置减少）
// 兼容未跑过 fixOldSave 迁移的旧存档：仍读 ngPoints，迁移后该字段会被删掉
function ADI_ngPoints() {
	if (!player.ng) return new Decimal(0)
	if (player.ng.points !== undefined) return new Decimal(player.ng.points)
	if (player.ng.ngPoints !== undefined) return new Decimal(player.ng.ngPoints)
	return new Decimal(0)
}

// 会被 NG 重置清空的层：所有已注册层 − 保留层 − 树页（tree-tab 不是玩法层）
function ADI_ngResetLayers() {
	const out = []
	for (const id in layers) {
		if (ADI_NG_KEEP_LAYERS.indexOf(id) >= 0) continue
		if (id.indexOf("tree") === 0) continue
		out.push(id)
	}
	return out
}

// NG 门槛：**已购买的 PU 数量 ≥ 重置需求数**。
//   · 需求数初值 = 首次计算时已解锁的 PU 数量（当前 2：PU0.1 / PU0.2）。
//   · 每次 NG 之后，若新解锁了 PU（NG1 解锁 PU1.1 / PU1.2 共 2 个），
//     需求数 += 新增的 PU 个数 → 下次 NG 要买到更多 PU。
//   · 价格待定的 PU 也计入：PU1.1 / PU1.2 解锁后
//     需求从 2 抬到 4，而它们买不了 → 当前会卡住第二次 NG，等 YG 给价格。
//   动态枚举而不是写死 id：以后再加 PU 会自动被算进去。

// 当前已解锁的 PU id（**不按价格过滤**，与下面 ADI_puGateIds 的用途区分）
function ADI_puUnlockedIds() {
	const out = []
	const upg = layers.pu && layers.pu.upgrades
	if (!upg) return out
	for (const id in upg) {
		// 引擎 layerSupport 会给 upgrades 对象注入 rows / cols 等非升级属性，必须滤掉
		if (!/^\d+$/.test(id)) continue
		const u = upg[id]
		const visible = (typeof u.unlocked === "function") ? !!u.unlocked() : (u.unlocked !== false)
		if (visible) out.push(id)
	}
	return out
}

// 已定价的 PU id（工具函数；NG 门槛不再用它，但保留给界面/自检）
function ADI_puGateIds() {
	const out = []
	const ids = ADI_puUnlockedIds()
	for (let i = 0; i < ids.length; i++) {
		const u = layers.pu.upgrades[ids[i]]
		const cost = (typeof u.cost === "function") ? u.cost() : u.cost
		if (cost === undefined || cost === null) continue
		if (!isFinite(Number(cost.toString()))) continue     // Infinity = 价格待定
		out.push(ids[i])
	}
	return out
}

// 重置需求数：按已完成 NG 次数查表（YG 逐档指定），不再按已解锁 PU 数自增。
// player.ng.puRequirement / seenPUs 保留为旧存档字段，不再参与计算。
function ADI_ngRequiredPUs() {
	if (!player.ng) return new Decimal(0)
	const done = Math.floor(ADI_ngPoints().toNumber())
	const idx = Math.max(0, Math.min(done, ADI_NG_REQUIREMENTS.length - 1))
	return new Decimal(ADI_NG_REQUIREMENTS[idx])
}

// 已购买且已解锁的 PU 数量（待定价 PU 买不了，所以现在最多只有 2）
function ADI_ngPurchasedPUs() {
	const ids = ADI_puUnlockedIds()
	let n = 0
	for (let i = 0; i < ids.length; i++) if (ADI_puHas(ids[i])) n++
	return new Decimal(n)
}

// 还差哪些 PU 没买（界面提示用；空数组 = 门槛已满足）
function ADI_ngMissingPUs() {
	const need = ADI_ngRequiredPUs().sub(ADI_ngPurchasedPUs())
	if (need.lte(0)) return []
	const out = []
	const ids = ADI_puUnlockedIds()
	for (let i = 0; i < ids.length; i++) {
		if (ADI_puHas(ids[i])) continue
		out.push(ids[i])
		if (new Decimal(out.length).gte(need)) break
	}
	return out
}

// NG 门槛：已购买 PU 数 >= 需求数
function ADI_canNG() {
	if (!player.ng) return false
	const need = ADI_ngRequiredPUs()
	return need.gt(0) && ADI_ngPurchasedPUs().gte(need)
}

// 执行 NG 的**范围重置**：由 ng 层的 onPrestige 调用（game.js:189-192，在 addPoints 之前）。
// +1 NG 点由引擎原生 doReset("ng") 在 onPrestige 之后 addPoints 入账，这里只负责清层。
function ADI_doNGReset() {
	if (!player.ng) return false

	// 最高层重置：里程碑锁存标记都清除
	player.adiAmFree = false
	player.adiIdFree = false
	player.adiDbKeepG = false

	const ids = ADI_ngResetLayers()
	for (let i = 0; i < ids.length; i++) {
		layerDataReset(ids[i])
		// 层数据复原不会清 activeChallenge（引擎只在 rowReset 里清），这里跟着清，避免重置后卡在挑战里
		if (player[ids[i]] && player[ids[i]].activeChallenge !== undefined) {
			player[ids[i]].activeChallenge = null
		}
	}

	// 无限次数不再永久保留：NG 清 inf 层时随 player.inf.times 一起归零（YG 2026-12-01 定）

	player.points = new Decimal(0)     // 反物质归 0（下一 tick 保底补回 1 个 A1D 的价钱）
	updateBuyableTemp("a")

	return true
}

// —— NG 里程碑 ——
// NG 点是里程碑的解锁条件，里程碑决定新内容是否生效；NG 点永不减少 → 里程碑只增不减。
// 【里程碑 1】1 NG 点：
//     · 无限（inf）/ 复制品（rep）/ 无限挑战（ic）三个层级开始显示
//     · Nerf1.1 / Nerf1.2 / Nerf1.3 开始生效（Nerf1.3 只在 NG1 生效，NG2 起失效）
//     · PU1.1 / PU1.2 开始显示
// 【里程碑 2】2 NG 点：
//     · Nerf2.1 开始生效；同时 Nerf1.3 失效（两者互斥）
const ADI_NG_MILESTONE_1 = new Decimal(1)
const ADI_NG_MILESTONE_2 = new Decimal(2)

function ADI_ngMilestone1() {
	return ADI_ngPoints().gte(ADI_NG_MILESTONE_1)
}

function ADI_ngMilestone2() {
	return ADI_ngPoints().gte(ADI_NG_MILESTONE_2)
}

// —— 重置级别 / 保留级别通用框架（YG 2026-12-02 定）——
// 级别链：AD/Tickspeed(0) — DS(1) — Ctn(2) — DB(3) — TB(4) — G(5) — I(6) — E(7)。
// "重置级别" = 该重置属于哪一级；"保留级别" = 该层级/机制的内容能扛到哪一级。
// 初始：每个层级/机制的保留级别 = 自己的重置级别（只被本级及更高级重置清）。
// 判定：高重置清低层所有内容 → resetLevel >= 目标的保留级别时才清除。
const ADI_RESET_LEVELS = {
	ad: 0, ts: 0, ds: 1, ctn: 2, db: 3, tb: 4, g: 5, i: 6, e: 7,
	// 三种「次数」机制的保留级别与所属层级相同（YG 2026-12-02 定）
	ctnTimes: 2,   // 连续次数：Ctn 重置时累加（不清），DB 及以上清
	infTimes: 6,   // 无限次数：I 重置时累加（不清），E 及以上清
	eTimes: 7,     // 永恒次数：E 重置时累加（不清），NG 清
	// 侧栏四层（YG 2026-12-02 定）：重置级别 / 保留级别都视为 99，不参与 0–7 的层级链。
	// NG 点仍是唯一例外：只有 NG 自己能改（+1），任何层级重置都碰不到。
	ng: 99, pu: 99, auto: 99, stat: 99,
	// 三类挑战的保留级别 = 无限层级 I(6)（YG 2026-12-03）：I 重置不清，E(7)/NG 仍清。
	ch: 6, ic: 6, cc: 6,
	// 支线层沿用所属主层级（YG 2026-12-02「同级保留」）：ER/EC/Dlt 跟 E=7。
	er: 7, ec: 7, dlt: 7,
}
// 各层级/机制的初始保留级别（= 重置级别）；目前只有 Ctn 会被里程碑动态提升
function ADI_baseKeepLevel(id) {
	return ADI_RESET_LEVELS[id] === undefined ? 0 : ADI_RESET_LEVELS[id]
}

// 当前保留级别：Ctn 由两个里程碑实时提升（当前 CP 判定，掉回门槛以下则回退）
//   100 CP     → 保留级别提到 TB(4)
//   1e10 CP    → 保留级别提到 G(5)
//   CC4 完成  → 保留级别提到 I(6)（与无限层级相同）
// DB / TB：C10B → DB 提到 TB(4)；inf 里程碑1（DB≥75）→ DB 提到 G(5)；C12B → TB 提到 G(5)
function ADI_keepLevel(id) {
	const base = ADI_baseKeepLevel(id)
	if (id === "ctn") {
		if (typeof ADI_ccDone === "function" && ADI_ccDone(4)) return 6
		const cp = ADI_ctnPoints ? ADI_ctnPoints() : new Decimal(0)
		if (cp.gte(ADI_CTN_KEEP_MILESTONE_2)) return 5
		if (cp.gte(ADI_CTN_KEEP_MILESTONE_1)) return 4
		return base
	}
	// C10B：DB 保留级别 → TB(4)；inf 里程碑1（DB≥75）→ G(5)
	if (id === "db") {
		if (typeof ADI_dbKeepGMilestone === "function" && ADI_dbKeepGMilestone()) return 5
		if (typeof ADI_chDone === "function" && ADI_chDone(10)) return 4
	}
	// C12B：TB 保留级别 → G(5)
	if (id === "tb" && typeof ADI_chDone === "function" && ADI_chDone(12)) return 5
	return base
}

// 本次重置（resetLevel）是否会清掉目标（id）的内容
// YG 2026-12-02：同级不清——只有重置级别**严格高于**保留级别才清该内容。
// 旧口径 >= 会让本层重置清掉自己的内容（如 Ctn 重置清 CP/CD/res/升级）；改为 > 后同级内容保留。
function ADI_isResetBy(id, resetLevel) {
	return resetLevel > ADI_keepLevel(id)
}

const ADI_CTN_KEEP_MILESTONE_1 = new Decimal(100)
const ADI_CTN_KEEP_MILESTONE_2 = new Decimal("1e10")

// —— Nerf（削弱）：NG 解锁的反向效果，达成「1 NG 点」里程碑后开始生效 ——
// 注意：Nerf 编号与 PU 编号是两套东西（Nerf1.1 ≠ PU1.1）。

// Nerf1.1：**AD / Tickspeed 的 Basecost 变大**
//   AD Basecost'  = Basecost × (5 × 2^序号)^(NG点)，序号 = 维度序号（A1D = 1 … A8D = 8）
//   Ts Basecost'  = Basecost × 3^(NG点)
//   未达成里程碑 → ×1（= Nerf 未生效，价格与原来完全一致）
function ADI_nerf11Mult(i) {
	if (!ADI_ngMilestone1()) return new Decimal(1)

	// —— 第一步：加减（5 × 2^序号）——
	let v = new Decimal(0).add(new Decimal(5).times(new Decimal(2).pow(i)))

	// —— 第二步：乘除（底数 v、指数 NG点 —— 有底数的幂归乘除）——
	v = v.pow(ADI_ngPoints())

	// —— 第三步：乘方（暂无）——

	return v
}

// Tickspeed 的 Nerf1.1 Basecost 倍率：3^(NG点)
function ADI_nerf11TsMult() {
	if (!ADI_ngMilestone1()) return new Decimal(1)
	return new Decimal(3).pow(ADI_ngPoints())
}

// Nerf1.2：**降低 IP 获取**
//   IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点^2))
//   分母越大 → 指数越小 → 一次无限拿到的 IP 越少（这就是"降低"）
//   NG 点 = 0 时退化成 10^(log10(AM) ÷ 300)，也就是"没有被削弱"的原式。
//   由无限层使用：ADI_infGain() → 本函数。
// Nerf1.3：**星系的价格购买数 ×1.11**（仅 NG1 生效）
//   实现在 ADI_pricePcs：layer=a 且 id=33(星系) → pricePcs ×1.11；条件 NG1 且未达成 NG2。
//   到 NG2 时因 Nerf2.1 生效，Nerf1.3 不再生效（不叠加）。
// Nerf2.1：**所有 buyable 的效果购买数 ÷(1+0.025×NG点)、价格购买数 ×(1+0.025×NG点)**
//   2 NG 点里程碑后生效；实现在 ADI_effPcs / ADI_pricePcs 的乘除段，对所有层 buyable 通用。
// Nerf2.2（YG 2026-12-02 调整）：**所有维度（A1D–A8D / ID1–ID8 / CD1–CD4）+ Tickspeed**
//   Startcost' = (Startcost × 5)^1.25；Basecost' = (Basecost × 49)^1.1。
//   2 NG 点里程碑后生效；调用方把「已过挑战因子 / Nerf1.1 的最终 Startcost / Basecost」传进来，
//   所以 C1B(÷4^完成数) / C5B(×0.95) / Nerf1.1(×(5×2^n)^NG点, ×3^NG点) 都被包进乘方里。
//   未达成 NG2 → 原样返回（价格与原来完全一致）。
// Nerf2.3（YG 2026-12-02 调整）：**AD / Tickspeed / A0D 的最终倍率 ^(1 / (1 + 0.04×NG点数))**（NG2 里程碑解锁）。
// Nerf2.4（YG 2026-12-03）：**所有 ID 的 MultpP ÷2.5**（NG2 里程碑解锁）。
const ADI_NERF22_START_MULT = new Decimal(5)
const ADI_NERF22_START_EXP = new Decimal(1.25)
const ADI_NERF22_BASE_MULT = new Decimal(49)
const ADI_NERF22_BASE_EXP = new Decimal(1.1)

function ADI_nerf22Start(start) {
	if (!ADI_ngMilestone2()) return new Decimal(start)
	// —— 第一步：加减（Startcost ×5 作为起始值）——
	let v = new Decimal(0).add(new Decimal(start).times(ADI_NERF22_START_MULT))
	// —— 第二步：乘除（底数 v、指数 1.25 —— 有底数的幂归乘除）——
	v = v.pow(ADI_NERF22_START_EXP)
	// —— 第三步：乘方（暂无）——
	return v
}

function ADI_nerf22Base(base) {
	if (!ADI_ngMilestone2()) return new Decimal(base)
	// —— 第一步：加减（Basecost ×49 作为起始值）——
	let v = new Decimal(0).add(new Decimal(base).times(ADI_NERF22_BASE_MULT))
	// —— 第二步：乘除（底数 v、指数 1.1）——
	v = v.pow(ADI_NERF22_BASE_EXP)
	// —— 第三步：乘方（暂无）——
	return v
}

// Nerf2.3 的倍率指数：1 / (1 + 0.04×NG点数)，NG2 里程碑解锁；未解锁返回 1（= 不削弱）
function ADI_nerf23Exp() {
	if (!ADI_ngMilestone2()) return new Decimal(1)
	return new Decimal(1).div(new Decimal(1).add(new Decimal(0.04).times(ADI_ngPoints())))
}

// Nerf2.4（YG 2026-12-03）：所有 ID 的 MultpP ÷2.5（NG2 里程碑解锁）；未解锁返回原值
function ADI_nerf24IdMultpP(multpP) {
	return ADI_ngMilestone2() ? new Decimal(multpP).div(2.5) : new Decimal(multpP)
}

const ADI_INF_IPGainBase = new Decimal(300)      // 分母底数
const ADI_INF_IPGainNGCoef = new Decimal(20)     // 每个 NG 点加多少分母

function ADI_infIPGain() {
	const am = (player && player.points) ? player.points : new Decimal(0)
	if (am.lte(0)) return new Decimal(0)
	// 任何挑战中（普通 / 无限）进行无限重置都不获得 IP；重置本身照常执行。
	if (ADI_inAnyChallenge()) return new Decimal(0)

	// —— 第一步：加减（分母 = 300 + 20 × NG点^2）——
	let v = new Decimal(1)
	const divisor = ADI_INF_IPGainBase.add(ADI_INF_IPGainNGCoef.times(ADI_ngPoints().pow(2)))

	// —— 第二步：乘除（10^指数 —— 有底数 10 → 归乘除；再乘 IPB1.3 效果 2^effPcs）——
	const exp = am.log10().div(divisor)
	v = v.times(new Decimal(10).pow(exp).times(ADI_ipb13Effect()).times(ADI_ipb14Effect()))
	v = v.times(ADI_cb51IpGainMult())   // CtnB5.1：×circle^(0.25×effPcs^0.5)
	v = v.times(ADI_eu11Effect())       // EU1.1：×lg(100+当前EP)^2

	// —— 第三步：乘方（暂无）——

	return v
}

