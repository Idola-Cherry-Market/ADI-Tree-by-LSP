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
	11: { name: "IC1", desc: "C1–C5、C9、C11、C12 同时生效", reward: "自动购买 I1D；ID 倍率随 Tickspeed 最终倍率提高" },
	12: { name: "IC2", desc: "无法手动献祭；DB、TB、星系效果降低到 20%", reward: "自动购买 I2D 与自动献祭；DS 倍率随 A1D 数量提高，DS 不再重置" },
	13: { name: "IC3", desc: "Tickspeed upg 被削弱；星系会增强 Tickspeed升级效果", reward: "自动购买 I3D；星系第二效果底数提高 0.005" },
	21: { name: "IC4", desc: "AD 倍率削弱到 0.75 次方", reward: "自动购买 I4D；AD 倍率再获得 1.05 次方提升" },
	22: { name: "IC5", desc: "DB、TB、星系价格提高 50%", reward: "自动购买 I5D；DB、TB、星系效果购买数提高 5%" },
	23: { name: "IC6", desc: "复制品升级额外增加 20 级；复制品加成改为惩罚", reward: "自动购买 I6D；复制速度随 Tickspeed upg 提高" },
	31: { name: "IC7", desc: "无限力量效果失效；星系与 DB 效果改变", reward: "自动购买 I7D；无限力量指数提高 0.8" },
	32: { name: "IC8", desc: "无限力量指数除以 5；AD 倍率受复制品影响", reward: "自动购买 I8D；复制品保留到无限层" },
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
// 目标：1e(308×n²) 反物质；IC2 特例 1e2000、IC3 特例 1e3200、IC5 特例 1e7500、IC7 特例 1e7891、IC8 特例 1e29000
function ADI_icGoal(n) {
	if (n === 2) return new Decimal(10).pow(2000)   // IC2C：目标改为 e2000 AM
	if (n === 3) return new Decimal(10).pow(3200)   // IC3：目标改为 e3200 AM
	if (n === 5) return new Decimal(10).pow(7500)   // IC5：目标改为 e7500 AM
	if (n === 7) return new Decimal(10).pow(7891)   // IC7：目标 1e7891 AM（直接写法，不再对调）
	if (n === 8) return new Decimal(10).pow(29000)   // IC8：目标 1e29000 AM（直接写法，不再对调）
	return new Decimal(10).pow(308 * n * n)
}

// 连续挑战 CC1–CC5（cc 层）：目标均为 A8D 数量；保留级别 = I(6)，进出重置级别 = G(5)
const ADI_CC_IDS = [11, 12, 13, 21, 22]
const ADI_CC_GOALS = [2, 8, 15, 70, 500]
const ADI_CC_INFO = {
	11: { name: "CC1", desc: "AD 效果数量削弱到 0.6 次方", goal: "2 个 A8D", reward: "解锁 Continuum；AD 效果数量随前一维数量提高" },
	12: { name: "CC2", desc: "DB 只提高 DS 倍率，不再提高 AD 倍率", goal: "8 个 A8D", reward: "解锁「DB 不重置」；DB 基础倍率底数提高 1" },
	13: { name: "CC3", desc: "Tickspeed upg 降低到 20%", goal: "15 个 A8D", reward: "解锁「TB 不重置」；TB 第二效果系数提高 0.05" },
	21: { name: "CC4", desc: "星系效果削弱到 0.25 次方", goal: "70 个 A8D", reward: "解锁 QoL「G 不重置」、被动生成 CP、自动 CPB 与自动 CD；CD 产量×TsEffPcs^(1+GeffPcs×0.025)" },
	22: { name: "CC5", desc: "复制品加成削弱；IPB 与 ID 效果降低到 25%", goal: "500 个 A8D", reward: "自动购买 IPB 与复制品升级；ID 基础价格增长降低 10%" },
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
			if (n === 4) { ADI_unlockAuto(19); ADI_unlockAuto(20); ADI_unlockAuto(21) }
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
// IU 统一开关：C13C 进行中全部失效（IU 效果函数都走这里）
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
	11: { name: "c1", desc: "A1D 的数量与效果削弱到约 66%", reward: "自动购买 A1D；每完成 1 个普通或连续挑战，AD 起始价格再降低 10 倍" },
	12: { name: "c2", desc: "AD 倍率按维度大幅削弱，第 1 维降低 7 倍", reward: "自动购买 A2D；DB、TB、星系购买数提高 AD 倍率" },
	13: { name: "c3", desc: "购买维度或 Tickspeed 后，AD 倍率降到 0.1%，每秒恢复 0.1%", reward: "自动购买 A3D；本次无限持续时间越长，AD 倍率越高" },
	21: { name: "c4", desc: "AD 倍率底数削弱到 0.25 次方", reward: "自动购买 A4D；AD 倍率底数固定为 3" },
	22: { name: "c5", desc: "AD 价格购买数提高 40%", reward: "自动购买 A5D；AD 基础价格增长降低 20%" },
	23: { name: "c6", desc: "A7D、A8D 失效；DB、TB、星系改用 A6D，价格提高 50%", reward: "自动购买 A6D；DB、TB、星系基础价格增长降低 5%" },
	31: { name: "c7", desc: "奇数 AD 的数量与效果降低到 75%", reward: "自动购买 A7D；AD 倍率随所有反物质维度数量提高" },
	32: { name: "c8", desc: "DB、TB、星系失效；献祭不再要求倍率高于当前值", reward: "自动购买 A8D；献祭前 A8D 越多，献祭倍率越高" },
	33: { name: "c9", desc: "Tickspeed upg 降低一半", reward: "自动购买 Tickspeed upg；每级倍率底数提高 0.01" },
	41: { name: "c10", desc: "DB 不再提高 AD 倍率，改为降低 AD 价格", reward: "自动购买 DB；DB 可保留到 TB 层" },
	42: { name: "c11", desc: "星系有效购买数降低到 20%", reward: "自动购买星系；星系第一效果系数提高 0.005" },
	43: { name: "c12", desc: "TB 第一效果失效，第二效果系数降低 6", reward: "自动购买 TB；TB 可保留到星系层" },
	51: { name: "c13", desc: "偶数 AD 不产出；奇数 AD 只向低两维生产；IU 失效", reward: "持续获得 IP；无限次数获取随最高 DB 购买数提高" },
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
	11: { name: "EC1", desc: "AD 与 Tickspeed 每级倍率底数削弱到 0.05 次方", reward: "AD 倍率底数随最高 A1D 倍率提高" },
	12: { name: "EC2", desc: "强制献祭；DS 倍率效果反转", reward: "DS 倍率随最高 A8D 数量大幅提高" },
	13: { name: "EC3", desc: "连续层资源效果削弱到 0.01 次方", reward: "连续维度倍率随最高连续点提高" },
	21: { name: "EC4", desc: "DB 价格提高 20 倍", reward: "DB 效果购买数随最高 DB 有效购买数提高" },
	22: { name: "EC5", desc: "ID 倍率 ^0.01；IPB 效果 ×0.05", reward: "ID、IPB 效果购买数随最高 IP 提高" },
	23: { name: "EC6", desc: "TB 价格提高 10 倍", reward: "TB 效果购买数随最高 TB 有效购买数提高" },
	31: { name: "EC7", desc: "TD 倍率削弱到 0.01 次方", reward: "TD 倍率随最高 Tickspeed 倍率提高" },
	32: { name: "EC8", desc: "星系价格提高 5 倍", reward: "星系效果购买数随最高星系有效购买数提高" },
	33: { name: "EC9", desc: "高维 AD、ID、TD 倍率归零；其余维度倍率 ^0.25", reward: "四类维度每维保留 5% 的最高效果购买数" },
	41: { name: "EC10", desc: "RepU 价格提高；复制速度与复制能力降低到平方根", reward: "RepU 效果购买数增加 3×最高 effPcs^0.5" },
	42: { name: "EC11", desc: "所有维度倍率被压低", reward: "每维获得最高倍率对应的额外加成" },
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
// EC1B 完成奖励：所有 AD 的 MultpP 底数 ×[lg(lg(挑战内最高A1D倍率))]^4 ×[lg(挑战内最高A1D倍率)]^0.25
function ADI_ec1Reward() {
	if (!ADI_ecDone(1)) return new Decimal(1)
	const peak = ADI_ec1Peak()
	if (peak.lte(1)) return new Decimal(1)   // 峰值为 1 时 log10=0，按中性 1 处理
	const lg = peak.log10()
	const inner = lg.log10()
	if (inner.lte(0)) return new Decimal(1)   // lg(lg(峰值))≤0 时按中性 1（避免归零/负底数）
	return inner.pow(4).times(lg.pow(0.25))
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
// 已按统一口径放进 ADI_dsMultGain()：献祭时算进 gain 并锁进 player.a.dsMult；ADI_dsMult() 只返回存档值。
function ADI_ec2RewardExp() {
	if (!ADI_ecDone(2)) return new Decimal(1)
	const x = ADI_ec2Peak()
	if (x.lte(0)) return new Decimal(1)   // 峰值为 0 时避免 0^0
	return x.pow(x)   // EC2B：×(1.25×peakA8D)^(1.25×peakA8D)
}
// EC3B：连续维度 Mult ×(挑战中最高连续点)^0.25
function ADI_ec3Reward() {
	if (!ADI_ecDone(3)) return new Decimal(1)
	const peak = (player.ec && player.ec.peakCP) ? new Decimal(player.ec.peakCP) : new Decimal(0)
	return peak.pow(0.15)
}
// EC4B/EC6B/EC8B：有效购买数 + 2×(挑战内最高有效购买数)^0.75（YG 2026-12-21）
function ADI_ecBuyableReward(id, peakKey) {
	if (!ADI_ecDone(id)) return new Decimal(0)
	const peak = (player.ec && player.ec[peakKey]) ? new Decimal(player.ec[peakKey]) : new Decimal(0)
	return new Decimal(2).times(peak.pow(0.75))
}
// EC5B：ID 与 IPB 的 effPcs +2×(lg(挑战内最高IP))^0.5（YG 2026-12-21）
function ADI_ec5EffAdd() {
	if (!ADI_ecDone(5)) return new Decimal(0)
	const peak = (player.ec && player.ec.peakIP) ? new Decimal(player.ec.peakIP) : new Decimal(0)
	if (peak.lte(0)) return new Decimal(0)
	return new Decimal(2).times(peak.log10().pow(0.5))
}
// EC7B：TDMult ×8^((lg(挑战内最高Tickspeed 最终倍率))^0.5/50)
function ADI_ec7Reward() {
	if (!ADI_ecDone(7)) return new Decimal(1)
	const peak = (player.ec && player.ec.peakTsMult) ? new Decimal(player.ec.peakTsMult) : new Decimal(1)
	if (peak.lte(0)) return new Decimal(1)
	return new Decimal(8).pow(peak.log10().pow(0.5).div(50))
}
// EC9B：每维「挑战内最高 effPcs ×0.05」保留到挑战外，加进该维 effPcs（规则表 ADI_EFF_ADDS 读）
function ADI_ec9EffAdd(L, id) {
	if (!ADI_ecDone(9)) return new Decimal(0)
	return ADI_ecPeakGet("peakEffPcs", L + "_" + id, 0).times(0.05)
}
// EC10B：RepU 每维「3×挑战内最高 effPcs^0.5」保留到挑战外，加进该 RepU effPcs
function ADI_ec10EffAdd(id) {
	if (!ADI_ecDone(10)) return new Decimal(0)
	return new Decimal(3).times(ADI_ecPeakGet("peakRepEff", "rep_" + id, 0).pow(0.5))
}
// EC11C：所有维度倍率降低到 min(原倍率, lg(原倍率) × 原倍率^0.02)；原倍率 ≤1 时 log≤0，cap 退化为原倍率（YG 2026-12-21）
// EC11B 是倍率，已放到各层整体指数之前乘入；这里只处理 EC9C、EC11C、Dlt 等整体特殊处理。
function ADI_ec11DimOut(L, id, v, doDlt) {
	if (ADI_ec(9) && v.gt(0)) v = v.pow(0.25)   // EC9C：所有维度倍率 ^0.5（与第6–8维=0叠加）
	if (ADI_ec(11)) {
		if (v.gt(1)) {
			const cap = v.log10().times(v.pow(0.02))
			v = v.min(cap)
		}
	}
	// doDlt===false 时不做膨胀：A 层要把 DltU1.1(×) 与 DltU2.1(^) 放在膨胀前，膨胀自己最后做
	if (doDlt === false) return v
	return ADI_dltExp(v, 0.75)   // Dlt：10^x → 10^(x^0.75)
}
// EC11B：每维「挑战内最高倍率（削弱后实际值）」保留到挑战外，乘进该维倍率（YG 2026-12-21 去 ^0.5）
function ADI_ec11MultReward(L, id) {
	if (!ADI_ecDone(11)) return new Decimal(1)
	const peak = ADI_ecPeakGet("peakDimMult", L + "_" + id, 1)
	return peak.lte(0) ? new Decimal(1) : peak
}

// 挑战卡「当前：」奖励效果（概括文案在卡上，公式在说明页）。统一返回带前缀的字符串。
function ADI_chRewardNow(kind, n) {
	const f = (v) => format(new Decimal(v))
	const un = "未激活"
	if (kind === "c") {
		if (n === 1) return "÷" + f(ADI_ch1StartDiv())
		if (n === 2) return "×" + f(ADI_ch2Reward())
		if (n === 3) return "×" + f(ADI_ch3Reward())
		if (n === 4) return ADI_chDone(4) ? "每级倍率=3" : un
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
		onEnter() { ADI_erResetToNormal(); ADI_ecReset() },
		onExit() { ADI_erResetToNormal(); ADI_ecReset() },
	}
}
const ADI_EC_CHALLENGES = {}
for (let n = 1; n <= ADI_EC_IDS.length; n++) ADI_EC_CHALLENGES[ADI_ecId(n)] = ADI_ecChallenge(n)
