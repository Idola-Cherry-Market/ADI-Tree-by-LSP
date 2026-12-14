/* core-challenges.js —— 普通挑战 C1–C13 / 无限挑战 IC1–IC8 / 连续挑战 CC1–CC5 / 永恒挑战 EC1–EC11
 */

// 普通挑战 C1–C13 / 无限挑战 IC1–IC8 / 连续挑战 CC1–CC5：元数据 + 判定 + 进出重置。
const ADI_CH_IDS = [11, 12, 13, 21, 22, 23, 31, 32, 33, 41, 42, 43, 51]
const ADI_CH_GOAL = new Decimal("1.79e308")

function ADI_chId(n) { return ADI_CH_IDS[n - 1] }
function ADI_chNum(id) { return ADI_CH_IDS.indexOf(Number(id)) + 1 }
function ADI_chGoal() { return ADI_CH_GOAL }
function ADI_c(n) { return inChallenge("ch", ADI_chId(n)) || (ADI_ic(1) && ADI_IC1_CHS.indexOf(n) >= 0) }
function ADI_chDone(n) { return hasChallenge("ch", ADI_chId(n)) }

// 无限挑战 IC1–IC8：id 按 3 列排布；IC1 内 8 个普通挑战的限制同时生效（奖励不叠加）
const ADI_IC_IDS = [11, 12, 13, 21, 22, 23, 31, 32]
const ADI_IC1_CHS = [1, 2, 3, 4, 5, 9, 11, 12]
const ADI_IC_INFO = {
	11: { name: "IC1", desc: "同时进行多个普通挑战", reward: "自动 I1D；根据 Tickspeed 提升 ID 倍率" },
	12: { name: "IC2", desc: "献祭受限，维度与 DB/TB/G 效果被削弱", reward: "自动 I2D / 自动 DS；根据 A1D 提升 DS 倍率；DS 不重置" },
	13: { name: "IC3", desc: "Tickspeed 效果与升级效果被削弱", reward: "自动 I3D；提升星系第二效果底数" },
	21: { name: "IC4", desc: "AD 倍率被削弱", reward: "自动 I4D；增强 AD 倍率" },
	22: { name: "IC5", desc: "DB / TB / G 的价格被提高", reward: "自动 I5D；增强 DB / TB / G 效果" },
	23: { name: "IC6", desc: "复制品升级效果固定，复制品效果改为降低 ID 倍率", reward: "自动 I6D；根据 Tickspeed 提升复制速度" },
	31: { name: "IC7", desc: "无限力量、星系与 DB 效果被改变", reward: "自动 I7D；增强 Infinity Power 效果" },
	32: { name: "IC8", desc: "无限力量指数被削弱，AD 倍率受复制品影响", reward: "自动 I8D；提升复制品保留级别" },
}
function ADI_icId(n) { return ADI_IC_IDS[n - 1] }
function ADI_ic(n) { return inChallenge("ic", ADI_icId(n)) }
function ADI_icDone(n) { return hasChallenge("ic", ADI_icId(n)) }
// 已完成的无限挑战数（IC1–IC8）：IU2.2 的输入要用它乘 2
function ADI_icDoneCount() {
	let n = 0
	for (const id of ADI_IC_IDS) if (hasChallenge("ic", id)) n++
	return n
}
// 是否处于任意挑战中（普通 C1–C13 或无限 IC1–IC8）；含 IC1 内同时生效的普通挑战。
// 用途：挑战中进行无限重置不获得 IP。
function ADI_inAnyChallenge() {
	for (let n = 1; n <= 13; n++) if (ADI_c(n)) return true
	for (let n = 1; n <= 8; n++) if (ADI_ic(n)) return true
	for (let n = 1; n <= 5; n++) if (ADI_cc(n)) return true
	return false
}
// 目标：1e(308×n²) 反物质；IC2 特例 1e2000、IC3 特例 1e3200、IC5 特例 1e7500；IC7/IC8 目标随内容/奖励一起对调
function ADI_icGoal(n) {
	if (n === 2) return new Decimal(10).pow(2000)   // IC2C：目标改为 e2000 AM
	if (n === 3) return new Decimal(10).pow(3200)   // IC3：目标改为 e3200 AM
	if (n === 5) return new Decimal(10).pow(7500)   // IC5：目标改为 e7500 AM
	if (n === 7) n = 8
	else if (n === 8) n = 7
	return new Decimal(10).pow(308 * n * n)
}

// 连续挑战 CC1–CC5（cc 层）：目标均为 A8D 数量；保留级别 = I(6)，进出重置级别 = G(5)
const ADI_CC_IDS = [11, 12, 13, 21, 22]
const ADI_CC_GOALS = [2, 8, 15, 70, 500]
const ADI_CC_INFO = {
	11: { name: "CC1", desc: "维度效果数量被削弱", goal: "2 个 A8D", reward: "解锁 Continuum；根据前维数量提升 AD 效果数量" },
	12: { name: "CC2", desc: "DB 加成范围受限", goal: "8 个 A8D", reward: "解锁「DB 不重置」；增强 DB 基础倍率" },
	13: { name: "CC3", desc: "Tickspeed 效果数量被削弱", goal: "15 个 A8D", reward: "解锁「TB 不重置」；增强 TB 第二效果" },
	21: { name: "CC4", desc: "星系效果被削弱", goal: "70 个 A8D", reward: "解锁「G 不重置」；提升 Ctn 保留级别与连续维度产量" },
	22: { name: "CC5", desc: "复制品与 IPB / ID 效果被削弱", goal: "500 个 A8D", reward: "自动购买 IPB 与复制品升级；降低 ID 基础价格增长" },
}
function ADI_ccId(n) { return ADI_CC_IDS[n - 1] }
function ADI_ccGoal(n) { return new Decimal(ADI_CC_GOALS[n - 1] || 0) }
function ADI_cc(n) { return inChallenge("cc", ADI_ccId(n)) }
function ADI_ccDone(n) { return hasChallenge("cc", ADI_ccId(n)) }
function ADI_ccChallenge(n) {
	const id = ADI_ccId(n)
	const info = ADI_CC_INFO[id]
	return {
		name: info.name,
		challengeDescription: info.desc,
		goalDescription: "拥有 " + info.goal,
		rewardDescription: info.reward,
		rewardDisplay: () => ADI_chRewardNow("cc", n),
		goal: ADI_ccGoal(n),
		canComplete() { return ADI_dimAmt(8).gte(this.goal) },
		onEnter() { ADI_ccReset() },
		onExit() { ADI_ccReset() },
		onComplete() {
			if (n === 2) ADI_unlockAuto(17)
			if (n === 3) ADI_unlockAuto(18)
			if (n === 4) ADI_unlockAuto(19)
			if (n === 5) { ADI_unlockAuto(15); ADI_unlockAuto(16) }
		},
	}
}

// IC 挑战卡元数据（进/出都 fullReset；完成解锁对应自动化）
function ADI_icChallenge(n, goalText) {
	const id = ADI_IC_IDS[n - 1]
	return {
		name: "IC" + n,
		challengeDescription: ADI_IC_INFO[id].desc,
		goalDescription: "达到" + goalText + "反物质",
		rewardDescription: ADI_IC_INFO[id].reward,
		rewardDisplay: () => ADI_chRewardNow("ic", n),
		goal: ADI_icGoal(n),
		onEnter() {
			ADI_fullReset()
			if (n === 6 && player.rep) player.rep.points = new Decimal(1)   // IC6C：进入时复制品数量回到 1
		},
		onExit() { ADI_fullReset() },
		onComplete() {
			ADI_unlockAuto(100 + n)
			if (n === 2) ADI_unlockAuto(14)   // IC2 额外解锁自动 DS
		},
	}
}
// 已完成的普通挑战数（C1B 的 4^完成数、IU2.2 的 2^完成数用）
// YG 2026-12-03：每个完成的 CC 视为 1 个普通挑战完成数。
function ADI_normalDone() {
	let n = 0
	for (const id of ADI_CH_IDS) if (hasChallenge("ch", id)) n++
	for (const id of ADI_CC_IDS) if (hasChallenge("cc", id)) n++
	return n
}
// 本次无限经过秒数 / 本次无限中 DB 峰值（C3B / C13B 用）
function ADI_infElapsed() { return (player.a && player.a.infTimer) || 0 }
function ADI_resetInfTimer() {
	if (player.inf) player.inf.lastDuration = ADI_infElapsed()
	if (player.a) { player.a.infTimer = 0; player.a.peakDimBoost = new Decimal(0) }
}
// IU 统一开关：C13C 进行中全部失效（10 个 IU 效果函数都走这里）
function ADI_iuOn(id) {
	if (ADI_c(13)) return false
	return hasUpgrade("inf", id)
}
// C3C：买维度 / Tickspeed 后倍率降到 0.1%，每秒 +0.1%（上限 100%）
function ADI_c3Penalty() {
	if (!ADI_c(3)) return new Decimal(1)
	const since = Math.max(0, (player.timePlayed || 0) - ((player.a && player.a.lastBuy) || 0))
	return new Decimal(1).min(new Decimal(0.001).add(new Decimal(0.001).times(since)))
}

const ADI_CH_INFO = {
	11: { name: "c1", desc: "A1D 数量与效果被削弱", reward: "自动 A1D；根据完成数降低 AD 起始价格" },
	12: { name: "c2", desc: "AD 倍率按维度序号被削弱", reward: "自动 A2D；根据 DB / TB / G 提升 AD 倍率" },
	13: { name: "c3", desc: "购买后 AD 倍率暂时下降，随时间恢复", reward: "自动 A3D；根据本次无限时长提升 AD 倍率" },
	21: { name: "c4", desc: "AD 倍率底数被削弱", reward: "自动 A4D；提升 AD 倍率底数" },
	22: { name: "c5", desc: "AD 价格购买数被提高", reward: "自动 A5D；降低 AD 基础价格增长" },
	23: { name: "c6", desc: "第7和8反物质维度失效，DB / G 价格改变", reward: "自动 A6D；降低 DB / TB / G 基础价格增长" },
	31: { name: "c7", desc: "奇数维度数量与效果被削弱", reward: "自动 A7D；根据所有反物质维度的数量提升 AD 倍率" },
	32: { name: "c8", desc: "DB /TB/ G 失效，献祭相当于无效果的维度提升", reward: "自动 A8D；根据献祭前 A8D 数量提升献祭倍率" },
	33: { name: "c9", desc: "Tickspeed 效果数量被削弱", reward: "自动 Tickspeed；提升 Ts 倍率底数" },
	41: { name: "c10", desc: "DB 效果从增加AD倍率改为降低AD价格", reward: "自动 DB；提升 DB 保留级别" },
	42: { name: "c11", desc: "星系效果数量被削弱", reward: "自动星系；增强星系第一效果" },
	43: { name: "c12", desc: "TB 效果被削弱", reward: "自动 TB；提升 TB 保留级别" },
	51: { name: "c13", desc: "偶数维度失效、奇数维度生成奇数维度、IU 失效", reward: "被动获得 IP；根据DB提升无限次数获取" },
}

// 13 张普通挑战卡：结构完全相同，只有展示文案与 onComplete 的序号不同 → 工厂 + 循环生成
// （ADI_ccChallenge / ADI_icChallenge 早就是这种写法，这里只是把剩下的 13 份拷贝统一掉）
function ADI_challenge(n) {
	const id = ADI_chId(n)
	const info = ADI_CH_INFO[id]
	return {
		name: info.name,
		challengeDescription: info.desc,
		goalDescription: "1.79e308反物质",
		rewardDescription: info.reward,
		rewardDisplay: () => ADI_chRewardNow("c", n),
		goal: ADI_CH_GOAL,
		onEnter() { ADI_fullReset() },
		onExit() { ADI_fullReset() },
		onComplete() { ADI_unlockAuto(n) },
	}
}
const ADI_CHALLENGES = {}
for (let n = 1; n <= ADI_CH_IDS.length; n++) ADI_CHALLENGES[ADI_chId(n)] = ADI_challenge(n)

// C / IC 进出：直接走 I 级重置内容（不给 IP / 无限次数）；只额外保留 a.milestones 防重复弹窗。
function ADI_fullReset() {
	ADI_iResetContent(true)
}

// CC 进出：重置级别与星系相同（G=5），直接走 G 级重置内容（同级保留 Ctn）。
function ADI_ccReset() {
	ADI_resetInfTimer()
	ADI_gResetContent()
}

// —— 永恒挑战 EC1–EC11（ec 层）——
// 编号绑定 ER 表1 内容、不随表2 转置改变（YG 2026-12-05）：
// AM=EC1, DS=EC2, Ctn=EC3, DB=EC4, Inf=EC5, TB=EC6, E=EC7, G=EC8, 直接列=EC9, Rep=EC10, 直接行=EC11。
// EC12/EC13 已按 YG 要求删除（2026-12-07）。
// 保留级别 = E(7)：与永恒层级相同，E 重置同级保留（不清），只有 NG 清；进出挑战按 E 级重置 I 及以下。
const ADI_EC_IDS = [11, 12, 13, 21, 22, 23, 31, 32, 33, 41, 42]
const ADI_EC_INFO = {
	11: { name: "EC1", desc: "AD 与 Tickspeed 倍率底数被削弱", reward: "根据挑战内最高 A1D 倍率提升 AD 倍率底数" },
	12: { name: "EC2", desc: "强制献祭并反转 DSMult 相关效果", reward: "根据挑战内最高 A8D 数量提升 DSMult 指数" },
	13: { name: "EC3", desc: "连续层资源的加成计算被削弱", reward: "根据挑战内最高连续点提升连续维度倍率" },
	21: { name: "EC4", desc: "DB 规模与价格被提高", reward: "根据挑战内最高 DB 有效购买数提升 DB 效果数量" },
	22: { name: "EC5", desc: "ID / IPB 效果被削弱", reward: "根据挑战内最高 IP 提升 ID / IPB 效果数量" },
	23: { name: "EC6", desc: "TB 规模与价格被提高", reward: "根据挑战内最高 TB 有效购买数提升 TB 效果数量" },
	31: { name: "EC7", desc: "TD 倍率被削弱", reward: "根据挑战内最高 Tickspeed 提升 TD 倍率" },
	32: { name: "EC8", desc: "星系规模与价格被提高", reward: "根据挑战内最高星系有效购买数提升星系效果数量" },
	33: { name: "EC9", desc: "高维 AD / ID / TD 倍率失效", reward: "按各维保留挑战内最高效果数量" },
	41: { name: "EC10", desc: "RepU 价格提高，复制速度 / 能力被削弱", reward: "按各维保留挑战内最高效果数量" },
	42: { name: "EC11", desc: "所有维度倍率被削弱", reward: "按各维保留挑战内最高倍率" },
}
function ADI_ecId(n) { return ADI_EC_IDS[n - 1] }
function ADI_ecNum(id) { return ADI_EC_IDS.indexOf(Number(id)) + 1 }
function ADI_ec(n) { return inChallenge("ec", ADI_ecId(n)) }
function ADI_ecDone(n) { return hasChallenge("ec", ADI_ecId(n)) }
// 已完成 EC 数（展示用）
function ADI_ecDoneCount() {
	let n = 0
	for (const id of ADI_EC_IDS) if (hasChallenge("ec", id)) n++
	return n
}
// EC9B/EC10B/EC11B 的「每维各自峰值」：key = layer + "_" + id。
// 覆盖四类维度的 buyable id（A0D 无 effPcs/无 buyable，按惯例不参与）。
const ADI_EC_DIM_SLOTS = [
	["a",   [11, 12, 13, 14, 21, 22, 23, 24]],   // A1D–A8D
	["inf", [21, 22, 23, 24, 25, 26, 27, 28]],   // ID1–ID8
	["e",   [11, 12, 13, 14, 21, 22, 23, 24]],   // TD1–TD8
	["ctn", [11, 12, 13, 14]],                    // CD1–CD4
]
function ADI_ecPeakSet(store, key, val) {
	if (!player.ec[store]) player.ec[store] = {}
	const cur = player.ec[store][key]
	if (cur === undefined || val.gt(new Decimal(cur))) player.ec[store][key] = val
}
function ADI_ecPeakGet(store, key, fallback) {
	const v = player.ec && player.ec[store] ? player.ec[store][key] : undefined
	return v === undefined ? new Decimal(fallback) : new Decimal(v)
}
// 按 layer+id 取该维当前倍率（EC11B 峰值追踪用；各倍率函数已含 EC11C 削弱后的实际值）
function ADI_ecDimMult(L, id) {
	if (L === "a") return ADI_dimMult(ADI_dimIndex("a", id))
	if (L === "inf") return ADI_idMult(id - 20)
	if (L === "e") return ADI_tdMult(ADI_dimIndex("e", id))
	if (L === "ctn") return ADI_cdMult(id - 10)
	return new Decimal(1)
}

// EC 标量峰值表（v0.3.80 口径：EC4/6/8 记有效购买数 effPcs）
const ADI_EC_SCALAR_PEAKS = [
	[1, "peakA1D",    () => ADI_A1Dmult()],
	[2, "peakA8D",    () => ADI_dimAmt(8)],
	[3, "peakCP",     () => ADI_ctnPoints()],
	[4, "peakDbPcs",  () => ADI_effPcs("a", ADI_DB_BUYABLE_ID)],
	[5, "peakIP",     () => ADI_infPoints()],
	[6, "peakTbPcs",  () => ADI_effPcs("a", ADI_TB_BUYABLE_ID)],
	[7, "peakTsMult", () => ADI_tsMult()],
	[8, "peakGPcs",   () => ADI_effPcs("a", ADI_G_BUYABLE_ID)],
]

function ADI_ecStartData() {
	return {
		unlocked: true,
		peakA1D: new Decimal(1),
		peakA8D: new Decimal(0),
		peakCP: new Decimal(0),
		peakDbPcs: new Decimal(0),
		peakTbPcs: new Decimal(0),
		peakGPcs: new Decimal(0),
		peakIP: new Decimal(0),
		peakTsMult: new Decimal(1),
		peakEffPcs: {},
		peakRepEff: {},
		peakDimMult: {},
	}
}

// EC 峰值记录门槛：挑战内先达到永恒要求后才开始记录
function ADI_ecPeakUnlocked() { return ADI_canEternity() }

function ADI_ecTrackPeak() {
	if (!player.ec || !ADI_ecPeakUnlocked()) return
	for (const [n, key, read] of ADI_EC_SCALAR_PEAKS) {
		if (!ADI_ec(n)) continue
		const cur = read()
		if (!player.ec[key] || cur.gt(player.ec[key])) player.ec[key] = cur
	}
	if (ADI_ec(9)) {
		for (const [L, ids] of ADI_EC_DIM_SLOTS) {
			for (const id of ids) ADI_ecPeakSet("peakEffPcs", L + "_" + id, ADI_effPcs(L, id))
		}
	}
	if (ADI_ec(10)) {
		for (const id of [11, 12]) ADI_ecPeakSet("peakRepEff", "rep_" + id, ADI_effPcs("rep", id))
	}
	if (ADI_ec(11)) {
		for (const [L, ids] of ADI_EC_DIM_SLOTS) {
			for (const id of ids) ADI_ecPeakSet("peakDimMult", L + "_" + id, ADI_ecDimMult(L, id))
		}
	}
}
function ADI_ec1Peak() { return (player.ec && player.ec.peakA1D) ? new Decimal(player.ec.peakA1D) : new Decimal(1) }
function ADI_ec2Peak() { return (player.ec && player.ec.peakA8D) ? new Decimal(player.ec.peakA8D) : new Decimal(0) }
// EC1B 完成奖励：所有 AD 的 MultpP 底数 ×(lg(挑战内最高A1D倍率))^0.5
function ADI_ec1Reward() {
	if (!ADI_ecDone(1)) return new Decimal(1)
	return ADI_ec1Peak().log10().pow(0.5)
}
// EC2C：活跃标记、DSMult 反转（×→÷、+→−、^x→^(1/x)）与强制献祭
function ADI_ec2Active() { return ADI_ec(2) }
function ADI_ec2FlipMul(base, x) { return ADI_ec2Active() ? base.div(x) : base.times(x) }
function ADI_ec2FlipAdd(base, x) { return ADI_ec2Active() ? base.sub(x) : base.add(x) }
function ADI_ec2FlipPow(base, x) { return ADI_ec2Active() ? base.pow(new Decimal(1).div(x)) : base.pow(x) }
function ADI_ec2ForceSacrifice() {
	if (ADI_ec2Active() && ADI_canSacrifice()) ADI_doSacrifice()
}
// EC2B 完成奖励：×(1.25×挑战内最高A8D数量)^(1.25×挑战内最高A8D数量)
// 乘在 DSMult 的最终出口 ADI_dsMult()（所有用到 DSMult 的效果都会吃到）。
function ADI_ec2RewardExp() {
	if (!ADI_ecDone(2)) return new Decimal(1)
	const x = new Decimal(1.25).times(ADI_ec2Peak())
	return x.pow(x)   // EC2B：×(1.25×peakA8D)^(1.25×peakA8D)
}
// EC3B：连续维度 Mult ×(挑战中最高连续点)^0.25
function ADI_ec3Reward() {
	if (!ADI_ecDone(3)) return new Decimal(1)
	const peak = (player.ec && player.ec.peakCP) ? new Decimal(player.ec.peakCP) : new Decimal(0)
	return peak.pow(0.25)
}
// EC4B/EC6B/EC8B：有效购买数 + 挑战内最高有效购买数 ×1.5
function ADI_ecBuyableReward(id, peakKey) {
	if (!ADI_ecDone(id)) return new Decimal(0)
	const peak = (player.ec && player.ec[peakKey]) ? new Decimal(player.ec[peakKey]) : new Decimal(0)
	return peak.times(1.5)
}
// EC5B：ID 与 IPB 的 effPcs +3×(lg(挑战内最高IP))^0.5
function ADI_ec5EffAdd() {
	if (!ADI_ecDone(5)) return new Decimal(0)
	const peak = (player.ec && player.ec.peakIP) ? new Decimal(player.ec.peakIP) : new Decimal(0)
	if (peak.lte(0)) return new Decimal(0)
	return new Decimal(3).times(peak.log10().pow(0.5))
}
// EC7B：TDMult ×8^((lg(挑战内最高Tickspeed 最终倍率))^0.5/50)
function ADI_ec7Reward() {
	if (!ADI_ecDone(7)) return new Decimal(1)
	const peak = (player.ec && player.ec.peakTsMult) ? new Decimal(player.ec.peakTsMult) : new Decimal(1)
	if (peak.lte(0)) return new Decimal(1)
	return new Decimal(8).pow(peak.log10().pow(0.5).div(50))
}
// EC9B：每维「挑战内最高 effPcs ×0.1」保留到挑战外，加进该维 effPcs（规则表 ADI_EFF_ADDS 读）
function ADI_ec9EffAdd(L, id) {
	if (!ADI_ecDone(9)) return new Decimal(0)
	return ADI_ecPeakGet("peakEffPcs", L + "_" + id, 0).times(0.1)
}
// EC10B：RepU 每维「挑战内最高 effPcs ×0.25」保留到挑战外，加进该 RepU effPcs
function ADI_ec10EffAdd(id) {
	if (!ADI_ecDone(10)) return new Decimal(0)
	return ADI_ecPeakGet("peakRepEff", "rep_" + id, 0).times(0.25)
}
// EC11C：所有维度倍率降低到 min(原倍率, (lg(原倍率))^5 × 原倍率^0.2)；原倍率 ≤1 时 log≤0，cap 退化为原倍率
// EC11B：再乘该维「挑战内最高倍率（削弱后实际值）^0.25」（永久）
function ADI_ec11DimOut(L, id, v) {
	if (ADI_ec(9) && v.gt(0)) v = v.pow(0.5)   // EC9C：所有维度倍率 ^0.5（与第6–8维=0叠加）
	if (ADI_ec(11)) {
		if (v.gt(1)) {
			const cap = v.log10().pow(5).times(v.pow(0.2))
			v = v.min(cap)
		}
	}
	return ADI_dltExp(v.times(ADI_ec11MultReward(L, id)))   // Dlt：10^x → 10^(x^0.8)
}
// EC11B：每维「挑战内最高倍率（削弱后实际值）^0.25」保留到挑战外，乘进该维倍率
function ADI_ec11MultReward(L, id) {
	if (!ADI_ecDone(11)) return new Decimal(1)
	const peak = ADI_ecPeakGet("peakDimMult", L + "_" + id, 1)
	return peak.lte(0) ? new Decimal(1) : peak.pow(0.25)
}

// 挑战卡「当前：」奖励效果（概括文案在卡上，公式在说明页）。统一返回带前缀的字符串。
function ADI_chRewardNow(kind, n) {
	const f = (v) => format(new Decimal(v))
	const un = "未激活"
	if (kind === "c") {
		if (n === 1) return "÷" + f(ADI_ch1StartDiv())
		if (n === 2) return "×" + f(ADI_ch2Reward())
		if (n === 3) return "×" + f(ADI_ch3Reward())
		if (n === 4) return ADI_chDone(4) ? "MultpP=3" : un
		if (n === 5) return "×" + f(ADI_chDone(5) ? 0.8 : 1)
		if (n === 6) return "×" + f(ADI_chDone(6) ? 0.95 : 1)
		if (n === 7) return "×" + f(ADI_ch7Reward())
		if (n === 8) return "×" + f(ADI_chDone(8) ? ADI_dimAmt(8).add(1).pow(3) : 1)
		if (n === 9) return "+" + f(ADI_chDone(9) ? 0.01 : 0)
		if (n === 10) return ADI_chDone(10) ? "保留级别 TB(4)" : un
		if (n === 11) return "+" + f(ADI_chDone(11) ? 0.005 : 0)
		if (n === 12) return ADI_chDone(12) ? "保留级别 G(5)" : un
		if (n === 13) return ADI_chDone(13) ? "已激活" : un
	}
	if (kind === "ic") {
		if (n === 1) return "×" + f(ADI_tsMult().log10().max(1).pow(1.5))
		if (n === 2) return "×" + f(ADI_dimAmt(1).pow(0.02))
		if (n === 3) return "+" + f(ADI_icDone(3) ? 0.005 : 0)
		if (n === 4) return "^" + f(ADI_icDone(4) ? 1.05 : 1)
		if (n === 5) return "×" + f(ADI_icDone(5) ? 1.05 : 1)
		if (n === 6) return "×" + f(ADI_tsEffPcs().pow(0.25).max(1))
		if (n === 7) return "+" + f(ADI_icDone(7) ? 0.8 : 0)
		if (n === 8) return ADI_icDone(8) ? "保留级别 I(6)" : un
	}
	if (kind === "cc") {
		if (n === 1) return ADI_ccDone(1) ? "已解锁 Continuum" : un
		if (n === 2) return "+" + f(ADI_ccDone(2) ? 1 : 0)
		if (n === 3) return "+" + f(ADI_ccDone(3) ? 0.05 : 0)
		if (n === 4) return ADI_ccDone(4) ? "已激活" : un
		if (n === 5) return "^" + f(ADI_ccDone(5) ? 0.9 : 1)
	}
	if (kind === "ec") {
		if (n === 1) return "×" + f(ADI_ec1Reward())
		if (n === 2) return "×" + f(ADI_ec2RewardExp())
		if (n === 3) return "×" + f(ADI_ec3Reward())
		if (n === 4) return "+" + f(ADI_ecBuyableReward(4, "peakDbPcs"))
		if (n === 5) return "+" + f(ADI_ec5EffAdd())
		if (n === 6) return "+" + f(ADI_ecBuyableReward(6, "peakTbPcs"))
		if (n === 7) return "×" + f(ADI_ec7Reward())
		if (n === 8) return "+" + f(ADI_ecBuyableReward(8, "peakGPcs"))
		if (n === 9 || n === 11) {
			let best = new Decimal(0)
			for (const [L, ids] of ADI_EC_DIM_SLOTS) {
				for (const id of ids) best = Decimal.max(best, n === 9 ? ADI_ec9EffAdd(L, id) : ADI_ec11MultReward(L, id))
			}
			return (n === 9 ? "+" : "×") + f(best)
		}
		if (n === 10) {
			let best = new Decimal(0)
			for (const id of [11, 12]) best = Decimal.max(best, ADI_ec10EffAdd(id))
			return "+" + f(best)
		}
	}
	return un
}

// 每张 EC 挑战卡「当前记录」：显示该挑战峰值的代表维度（YG 2026-12-08）。
// EC9 的峰值是每维 effPcs，只显示 A8D（a_24）；EC10 分别显示两个 RepU（rep_11/rep_12）；EC11 的峰值是每维倍率，只显示 A1D（a_11）。
function ADI_ecRecordNow(n) {
	const f = (v) => format(new Decimal(v))
	const one = (k, d) => (player.ec && player.ec[k] !== undefined) ? new Decimal(player.ec[k]) : new Decimal(d)
	if (n === 1) return "A1D倍率 " + f(ADI_ec1Peak())
	if (n === 2) return "A8D数量 " + f(ADI_ec2Peak())
	if (n === 3) return "连续点 " + f(one("peakCP", 0))
	if (n === 4) return "DB有效购买数 " + f(one("peakDbPcs", 0))
	if (n === 5) return "IP " + f(one("peakIP", 0))
	if (n === 6) return "TB有效购买数 " + f(one("peakTbPcs", 0))
	if (n === 7) return "Ts倍率 " + f(one("peakTsMult", 1))
	if (n === 8) return "G有效购买数 " + f(one("peakGPcs", 0))
	if (n === 9) return "A8D有效购买数 " + f(ADI_ecPeakGet("peakEffPcs", "a_24", 0))
	if (n === 10) return "RepU1 " + f(ADI_ecPeakGet("peakRepEff", "rep_11", 0)) + " / RepU2 " + f(ADI_ecPeakGet("peakRepEff", "rep_12", 0))
	if (n === 11) return "A1D倍率 " + f(ADI_ecPeakGet("peakDimMult", "a_11", 1))
	return ""
}

// EC / Dlt 进出、ER 重置预设：直接走 E 级重置内容（不给 EP / 永恒次数 / DP，不恢复 ER 预设）。
// 清 I 及以下（a/ctn/cc/inf/rep/ic/ch）与时间碎片，保留 e/er/ec/dlt 与侧栏。
function ADI_ecReset() {
	ADI_resetInfTimer()
	if (typeof ADI_eResetContent === "function") ADI_eResetContent()
}
// EC 目标：1.79e308 IP（YG 2026-12-08：所有 EC 目标改为 IP，引擎原生 currencyLayer 判定）
function ADI_ecGoal() { return ADI_CH_GOAL }
function ADI_ecChallenge(n) {
	const id = ADI_EC_IDS[n - 1]
	const info = ADI_EC_INFO[id]
	return {
		name: info.name,
		challengeDescription: info.desc,
		goalDescription: "达到1.79e308 IP",
		rewardDescription: info.reward,
		rewardDisplay: () => ADI_chRewardNow("ec", n) + "<br>当前记录：" + ADI_ecRecordNow(n),
		goal: ADI_ecGoal(),
		currencyInternalName: "points",
		currencyLayer: "inf",
		currencyDisplayName: "IP",
		onEnter() { ADI_erPresetOnEnter(); ADI_ecReset() },
		onExit() { ADI_erPresetOnExit(); ADI_ecReset() },
	}
}
const ADI_EC_CHALLENGES = {}
for (let n = 1; n <= ADI_EC_IDS.length; n++) ADI_EC_CHALLENGES[ADI_ecId(n)] = ADI_ecChallenge(n)
