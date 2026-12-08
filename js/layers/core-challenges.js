/* core-challenges.js —— 普通挑战 C1–C13 / 无限挑战 IC1–IC8：元数据、判定、fullReset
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
// 目标：1e(308×n²) 反物质；IC7/IC8 目标随内容/奖励一起对调
function ADI_icGoal(n) {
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
// IU 统一开关：C13C 进行中全部失效（9 个 IU 效果函数都走这里）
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
	12: { name: "c2", desc: "AD 倍率按挑战序号被削弱", reward: "自动 A2D；根据 DB / TB / G 提升 AD 倍率" },
	13: { name: "c3", desc: "购买后 AD 倍率暂时下降，随时间恢复", reward: "自动 A3D；根据本次无限时长提升 AD 倍率" },
	21: { name: "c4", desc: "AD 倍率底数被削弱", reward: "自动 A4D；提升 AD 倍率底数" },
	22: { name: "c5", desc: "AD 价格购买数被提高", reward: "自动 A5D；降低 AD 基础价格增长" },
	23: { name: "c6", desc: "高阶维度失效，DB / G 资源与价格改变", reward: "自动 A6D；降低 DB / TB / G 基础价格增长" },
	31: { name: "c7", desc: "奇数维度数量与效果被削弱", reward: "自动 A7D；根据各维数量提升 AD 倍率" },
	32: { name: "c8", desc: "DB / G 失效，献祭后清空维度", reward: "自动 A8D；根据献祭前 A8D 数量提升献祭倍率" },
	33: { name: "c9", desc: "Tickspeed 效果数量被削弱", reward: "自动 Tickspeed；提升 Ts 倍率底数" },
	41: { name: "c10", desc: "DB 效果失效，AD 价格受 DB 倍率影响", reward: "自动 DB；提升 DB 保留级别" },
	42: { name: "c11", desc: "星系效果数量被削弱", reward: "自动星系；增强星系第一效果" },
	43: { name: "c12", desc: "TB 效果被削弱", reward: "自动 TB；提升 TB 保留级别" },
	51: { name: "c13", desc: "偶数维度失效、奇数维链式、IU 失效", reward: "被动获得 IP；提升无限次数获取" },
}

// 13 张普通挑战卡：结构完全相同，只有展示文案与 onComplete 的序号不同 → 工厂 + 循环生成
// （ADI_ccChallenge / ADI_icChallenge 早就是这种写法，这里只是把剩下的 13 份拷贝统一掉）
function ADI_challenge(n) {
	const id = ADI_chId(n)
	const info = ADI_CH_INFO[id]
	return {
		name: info.name,
		challengeDescription: info.desc,
		goalDescription: "达到1.79e308反物质",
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

// EC 峰值记录门槛（YG 2026-12-08）：所有 EC 的加成峰值都必须在挑战内先达到永恒要求
// （IP ≥ ADI_E_IP_THRESHOLD，即 ADI_canEternity()）之后才开始记录；未达标时整段追踪直接早退。
function ADI_ecPeakUnlocked() { return ADI_canEternity() }

// EC 挑战内峰值追踪（EC1B 用 A1D 倍率、EC2B 用 A8D 数量）：只在对应挑战进行中、且已过永恒门槛时更新。
// 保留级别 = E(7)：E 重置同级保留、只有 NG 清（player.ec 由 NG 的 layerDataReset 清）。
// 峰值口径（YG 2026-12-07）：player.ec.peak* 一律取「历史最高」，进出挑战与重开一轮都不清零。
function ADI_ecTrackPeak() {
	if (!player.ec || !ADI_ecPeakUnlocked()) return
	if (ADI_ec(1)) {
		const cur = ADI_A1Dmult()
		if (!player.ec.peakA1D || cur.gt(player.ec.peakA1D)) player.ec.peakA1D = cur
	}
	if (ADI_ec(2)) {
		const cur = ADI_dimAmt(8)
		if (!player.ec.peakA8D || cur.gt(player.ec.peakA8D)) player.ec.peakA8D = cur
	}
	if (ADI_ec(3)) {
		const cur = ADI_ctnPoints()
		if (!player.ec.peakCP || cur.gt(player.ec.peakCP)) player.ec.peakCP = cur
	}
	if (ADI_ec(4)) {
		const cur = ADI_effPcs("a", ADI_DB_BUYABLE_ID)
		if (!player.ec.peakDbPcs || cur.gt(player.ec.peakDbPcs)) player.ec.peakDbPcs = cur
	}
	if (ADI_ec(6)) {
		const cur = ADI_effPcs("a", ADI_TB_BUYABLE_ID)
		if (!player.ec.peakTbPcs || cur.gt(player.ec.peakTbPcs)) player.ec.peakTbPcs = cur
	}
	if (ADI_ec(8)) {
		const cur = ADI_effPcs("a", ADI_G_BUYABLE_ID)
		if (!player.ec.peakGPcs || cur.gt(player.ec.peakGPcs)) player.ec.peakGPcs = cur
	}
	if (ADI_ec(5)) {
		const cur = ADI_infPoints()
		if (!player.ec.peakIP || cur.gt(player.ec.peakIP)) player.ec.peakIP = cur
	}
	if (ADI_ec(7)) {
		const cur = ADI_tsMult()
		if (!player.ec.peakTsMult || cur.gt(player.ec.peakTsMult)) player.ec.peakTsMult = cur
	}
	// EC9B/EC10B/EC11B：每维各自的峰值（key = layer + "_" + id），只在对应挑战内更新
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
// EC1B 完成奖励：所有 AD 的 MultpP 底数 ×(lg(挑战内最高A1D倍率))^0.25
// 乘在 MultpP 底数上（与 EC1C 同位置），随后进 ADI_dimMultBase 的 ^effPcs；A0D 无 MultpP，不参与。
function ADI_ec1Reward() {
	if (!ADI_ecDone(1)) return new Decimal(1)
	return ADI_ec1Peak().log10().pow(0.25)
}
// EC2 活跃标记：EC2C 的所有 DSMult 反转 + 强制献祭都走这里
function ADI_ec2Active() { return ADI_ec(2) }
// EC2C：每 tick 强制献祭——可献祭就立即献祭（无视 IC2C 的 0.2s 间隔）
function ADI_ec2ForceSacrifice() {
	if (!ADI_ec2Active()) return
	if (typeof ADI_canSacrifice === "function" && ADI_canSacrifice()) ADI_doSacrifice()
}
// EC2B 完成奖励：DSMult^(1 + 0.01×挑战内最高A8D数量^0.5)
// 乘在 DSMult 的最终出口 ADI_dsMult()（所有用到 DSMult 的效果都会吃到）。
function ADI_ec2RewardExp() {
	if (!ADI_ecDone(2)) return new Decimal(1)
	return new Decimal(1).add(new Decimal(0.01).times(ADI_ec2Peak().pow(0.5)))
}
// EC3B：连续维度 Mult ×(挑战中最高连续点)^0.1
function ADI_ec3Reward() {
	if (!ADI_ecDone(3)) return new Decimal(1)
	const peak = (player.ec && player.ec.peakCP) ? new Decimal(player.ec.peakCP) : new Decimal(0)
	return peak.pow(0.1)
}
// EC4B/EC6B/EC8B：有效购买数 + 挑战内最高有效购买数 ×0.15
function ADI_ecBuyableReward(id, peakKey) {
	if (!ADI_ecDone(id)) return new Decimal(0)
	const peak = (player.ec && player.ec[peakKey]) ? new Decimal(player.ec[peakKey]) : new Decimal(0)
	return peak.times(0.15)
}
// EC5B：ID 与 IPB 的 effPcs +0.5×(lg(挑战内最高IP))^0.5
function ADI_ec5EffAdd() {
	if (!ADI_ecDone(5)) return new Decimal(0)
	const peak = (player.ec && player.ec.peakIP) ? new Decimal(player.ec.peakIP) : new Decimal(0)
	if (peak.lte(0)) return new Decimal(0)
	return new Decimal(0.5).times(peak.log10().pow(0.5))
}
// EC7B：TDMult ×8^((lg(挑战内最高Tickspeed))^0.5/100)
function ADI_ec7Reward() {
	if (!ADI_ecDone(7)) return new Decimal(1)
	const peak = (player.ec && player.ec.peakTsMult) ? new Decimal(player.ec.peakTsMult) : new Decimal(1)
	if (peak.lte(0)) return new Decimal(1)
	return new Decimal(8).pow(peak.log10().pow(0.5).div(100))
}
// EC9B：每维「挑战内最高 effPcs ×0.025」保留到挑战外，加进该维 effPcs（规则表 ADI_EFF_ADDS 读）
function ADI_ec9EffAdd(L, id) {
	if (!ADI_ecDone(9)) return new Decimal(0)
	return ADI_ecPeakGet("peakEffPcs", L + "_" + id, 0).times(0.025)
}
// EC10B：RepU 每维「挑战内最高 effPcs ×0.1」保留到挑战外，加进该 RepU effPcs
function ADI_ec10EffAdd(id) {
	if (!ADI_ecDone(10)) return new Decimal(0)
	return ADI_ecPeakGet("peakRepEff", "rep_" + id, 0).times(0.1)
}
// EC11C：所有维度倍率降低到 min(原倍率, (lg(原倍率))^5 × 原倍率^0.15)；原倍率 ≤1 时 log≤0，cap 退化为原倍率
// EC11B：再乘该维「挑战内最高倍率（削弱后实际值）^0.2」（永久）
function ADI_ec11DimOut(L, id, v) {
	if (ADI_ec(11)) {
		if (v.gt(1)) {
			const cap = v.log10().pow(5).times(v.pow(0.15))
			v = v.min(cap)
		}
	}
	return ADI_dltExp(v.times(ADI_ec11MultReward(L, id)))   // Dlt：10^x → 10^(x^0.8)
}
// EC11B：每维「挑战内最高倍率（削弱后实际值）^0.2」保留到挑战外，乘进该维倍率
function ADI_ec11MultReward(L, id) {
	if (!ADI_ecDone(11)) return new Decimal(1)
	const peak = ADI_ecPeakGet("peakDimMult", L + "_" + id, 1)
	return peak.lte(0) ? new Decimal(1) : peak.pow(0.2)
}

// 挑战卡「当前：」奖励效果（概括文案在卡上，公式在说明页）。统一返回带前缀的字符串。
function ADI_chRewardNow(kind, n) {
	const f = (v) => format(new Decimal(v))
	const un = "未激活"
	if (kind === "c") {
		if (n === 1) return "÷" + f(ADI_ch1StartDiv())
		if (n === 2) return "×" + f(ADI_ch2Reward())
		if (n === 3) return "×" + f(ADI_ch3Reward())
		if (n === 4) return "+" + f(ADI_chDone(4) ? 0.1 : 0)
		if (n === 5 || n === 6) return "×" + f(ADI_chDone(n) ? 0.95 : 1)
		if (n === 7) return "×" + f(ADI_ch7Reward())
		if (n === 8) return "×" + f(ADI_chDone(8) ? ADI_dimAmt(8).add(1).pow(3) : 1)
		if (n === 9) return "+" + f(ADI_chDone(9) ? 0.01 : 0)
		if (n === 10) return ADI_chDone(10) ? "保留级别 TB(4)" : un
		if (n === 11) return "+" + f(ADI_chDone(11) ? 0.005 : 0)
		if (n === 12) return ADI_chDone(12) ? "保留级别 G(5)" : un
		if (n === 13) return ADI_chDone(13) ? "已激活" : un
	}
	if (kind === "ic") {
		if (n === 1) return "×" + f(ADI_tsMult().log10().max(1))
		if (n === 2) return "×" + f(ADI_dimAmt(1).pow(0.02))
		if (n === 3) return "+" + f(ADI_icDone(3) ? 0.005 : 0)
		if (n === 4) return "^" + f(ADI_icDone(4) ? 1.05 : 1)
		if (n === 5) return "×" + f(ADI_icDone(5) ? 1.05 : 1)
		if (n === 6) return "×" + f(ADI_tsEffPcs().pow(0.25).max(1))
		if (n === 7) return "+" + f(ADI_icDone(7) ? 0.5 : 0)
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
		if (n === 2) return "^" + f(ADI_ec2RewardExp())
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

// —— 时间膨胀 Dlt（挑战式开关；NG2 显示）——
// 单张挑战卡 id=11 作为进入/退出开关：inChallenge("dlt",11) 即「在 Dlt 中」。
// 进入/退出都按 E 级重置 I 及以下（与 EC 同级），DP 在 Dlt 内的永恒重置时结算。
const ADI_DLT_ID = 11
function ADI_inDlt() { return inChallenge("dlt", ADI_DLT_ID) }

// —— ER 场景预设（ER 主页 13 组可见按钮：常规 / EC1–EC11 / Dlt）——
// 每组各自记录 ER 购买清单（ert1/ert2 两表）与 ET 花费。
// 生命周期：进入挑战前存常规、进入后读该场景自己的预设；退出前存自己的预设、退出后读常规。
// 买 ER 即写入当前场景；「重置永恒研究」只清空当前场景预设。
const ADI_ER_PRESET_KEY_LIST = ["none", "ec1", "ec2", "ec3", "ec4", "ec5", "ec6", "ec7", "ec8", "ec9", "ec10", "ec11", "dlt"]
function ADI_erPresetKeys() { return ADI_ER_PRESET_KEY_LIST.slice() }
function ADI_erPresetLabel(key) {
	if (key === "none") return "常规"
	if (key === "dlt") return "Dlt"
	return "EC" + String(key).slice(2)
}
function ADI_erSceneKey() {
	if (ADI_inDlt()) return "dlt"
	if (player.ec && player.ec.activeChallenge !== null && player.ec.activeChallenge !== undefined) {
		return "ec" + ADI_ecNum(player.ec.activeChallenge)
	}
	return "none"
}
function ADI_erPresetBlank() { return { t1: [], t2: [], spent: new Decimal(0) } }
function ADI_erPresetSnapshot() {
	return {
		t1: (player.ert1 && player.ert1.upgrades) ? player.ert1.upgrades.slice() : [],
		t2: (player.ert2 && player.ert2.upgrades) ? player.ert2.upgrades.slice() : [],
		spent: ADI_etSpent(),
	}
}
// ET 不足时按「节点标价」从便宜到贵依次购买；实际扣费仍用 ADI_erNodeCost（标价+递增项），买不起的跳过
function ADI_erPresetApply(snap) {
	if (!snap) return
	player.ert1.upgrades = []
	player.ert2.upgrades = []
	const list = []
	for (const id of (snap.t1 || [])) {
		const base = ADI_erNodeBase("ert1", Number(id))
		if (base !== undefined) list.push({ t: "ert1", id: Number(id), base: new Decimal(base) })
	}
	for (const id of (snap.t2 || [])) {
		const base = ADI_erNodeBase("ert2", Number(id))
		if (base !== undefined) list.push({ t: "ert2", id: Number(id), base: new Decimal(base) })
	}
	list.sort(function (a, b) { return a.base.cmp(b.base) })
	const total = ADI_eternityTheorems()
	let spent = new Decimal(0)
	for (const it of list) {
		const cost = ADI_erNodeCost(it.t, it.id)
		if (cost === null) continue
		if (total.sub(spent).lt(cost)) continue
		player[it.t].upgrades.push(it.id)
		spent = spent.add(cost)
	}
	player.er.points = spent
	needCanvasUpdate = true
}
// 按 key 纯存档 / 纯读取：不改 curScene（手动按钮与自动钩子共用）
function ADI_erPresetSaveKey(key) {
	if (!player.er || ADI_erPresetKeys().indexOf(key) < 0) return
	player.er.presets = player.er.presets || {}
	player.er.presets[key] = ADI_erPresetSnapshot()
}
function ADI_erPresetLoadKey(key) {
	if (!player.er || ADI_erPresetKeys().indexOf(key) < 0) return
	player.er.presets = player.er.presets || {}
	if (player.er.presets[key] === undefined) player.er.presets[key] = ADI_erPresetBlank()
	ADI_erPresetApply(player.er.presets[key])
}
// 买 ER 后调用：把当前 ER 状态写进当前场景预设
function ADI_erPresetSave() {
	if (!player.er) return
	const key = ADI_erSceneKey()
	player.er.curScene = key
	ADI_erPresetSaveKey(key)
}
// 每 tick 调用：检测场景变化并切换 ER 预设（钩子已切的场景走同场景存档分支）
function ADI_erPresetSync() {
	if (!player.er) return
	player.er.presets = player.er.presets || {}
	const key = ADI_erSceneKey()
	const prev = player.er.curScene
	if (prev === undefined) {
		// 首次（含老存档迁移）：把当前 ER 状态作为当前场景基线，不清空
		player.er.curScene = key
		if (player.er.presets[key] === undefined) player.er.presets[key] = ADI_erPresetSnapshot()
		return
	}
	if (prev === key) {
		// E 重置恢复 none 预设后首次同场景 tick 跳过存档：避免把恢复的 none ER 误写进当前场景预设
		if (player.er.skipPresetSaveOnce) { player.er.skipPresetSaveOnce = false; return }
		ADI_erPresetSave(); return
	}
	// 场景切换兜底：存旧场景 → 载新场景
	ADI_erPresetSaveKey(prev)
	player.er.curScene = key
	ADI_erPresetLoadKey(key)
}
// EC / Dlt 进入钩子：引擎已把 activeChallenge 设为新场景，所以旧场景取 curScene
function ADI_erPresetOnEnter() {
	if (!player.er) return
	player.er.presets = player.er.presets || {}
	const keys = ADI_erPresetKeys()
	const prev = (player.er.curScene !== undefined && keys.indexOf(player.er.curScene) >= 0) ? player.er.curScene : "none"
	const next = ADI_erSceneKey()
	ADI_erPresetSaveKey(prev)
	player.er.curScene = next
	ADI_erPresetLoadKey(next)
}
// EC / Dlt 退出钩子：引擎已把 activeChallenge 清空，旧场景取 curScene，退出后回常规
function ADI_erPresetOnExit() {
	if (!player.er) return
	player.er.presets = player.er.presets || {}
	const keys = ADI_erPresetKeys()
	const prev = (player.er.curScene !== undefined && keys.indexOf(player.er.curScene) >= 0) ? player.er.curScene : "none"
	ADI_erPresetSaveKey(prev)
	player.er.curScene = "none"
	ADI_erPresetLoadKey("none")
}
// ER 主页 13 组按钮：每行「保存预设 / 读取预设」，读取时 ET 不足按便宜优先
function ADI_erPresetButtonsHtml() {
	const btnStyle = "padding:4px 10px;border-radius:8px;border:1px solid var(--muted-foreground);background:transparent;color:inherit;cursor:pointer;font-size:12px;"
	let h = '<div style="max-width:660px;margin:0 auto 6px">'
	h += '<div style="text-align:center;font-size:13px;color:var(--muted-foreground);margin-bottom:4px">'
	h += 'ER 预设：保存=记录当前 ER；读取=按当前 ET 从便宜到贵买回（挑战进出自动存档/切换）</div>'
	h += '<table style="border-collapse:collapse;margin:0 auto;font-size:12px">'
	for (const key of ADI_erPresetKeys()) {
		const snap = player.er && player.er.presets ? player.er.presets[key] : undefined
		const count = snap ? ((snap.t1 || []).length + (snap.t2 || []).length) : 0
		const active = player.er && player.er.curScene === key
		h += '<tr>'
		h += '<td style="padding:2px 10px;text-align:right;font-weight:600">' + ADI_erPresetLabel(key) + (active ? ' ✓' : '') + '</td>'
		h += '<td style="padding:2px 10px;text-align:center;color:var(--muted-foreground)">已存 ' + count + ' 项</td>'
		h += '<td style="padding:2px"><button style="' + btnStyle + '" onclick="ADI_erPresetSaveKey(\'' + key + '\')">保存预设</button></td>'
		h += '<td style="padding:2px"><button style="' + btnStyle + '" onclick="ADI_erPresetLoadKey(\'' + key + '\')">读取预设</button></td>'
		h += '</tr>'
	}
	h += '</table></div>'
	return h
}
// ER 主页「重置永恒研究」：清空当前场景 ER + 返还 ET，并执行一次无收益的永恒重置
function ADI_erResetPreset() {
	if (!player.er) return
	player.er.presets = player.er.presets || {}
	const key = ADI_erSceneKey()
	player.er.curScene = key
	player.er.presets[key] = ADI_erPresetBlank()
	ADI_erPresetLoadKey(key)
	// 相当于一次永恒但无收益：复用 E 级重置链（清 I 及以下、不给 EP / 不涨永恒次数 / 不结算 Dlt）
	ADI_ecReset()
}

// DP（膨胀点数）：层资源 points 已改存 dt，DP 另存 player.dlt.dp
function ADI_dltPoints() {
	return (player.dlt && player.dlt.dp !== undefined) ? new Decimal(player.dlt.dp) : new Decimal(0)
}
// —— Dlt 升级 U1.1–U2.3（引擎原生 upgrade，花 dt；固定价格买一次永久生效）——
const ADI_DLTU_DEFS = [
	{ id: 11, title: "DltU1.1", cost: new Decimal(1000),  desc: "ADMult ×dt^600（Dlt 内 ×dt^4000）" },
	{ id: 12, title: "DltU1.2", cost: new Decimal("1e6"),  desc: "ET 总数 +lg(峰值dt)" },
	{ id: 13, title: "DltU1.3", cost: new Decimal("1e8"),  desc: "dt 生产 ×TD 总有效购买数" },
	{ id: 21, title: "DltU2.1", cost: new Decimal("1e13"), desc: "Dlt 内 AD(含 A0D) 与 Tickspeed ^1.1" },
	{ id: 22, title: "DltU2.2", cost: new Decimal("1e19"), desc: "IPgain ×dt^50（Dlt 内 ×dt^200）" },
	{ id: 23, title: "DltU2.3", cost: new Decimal("1e28"), desc: "DB/TB/G Basescale ×0.9" },
]
function ADI_dltuHas(id) { return hasUpgrade("dlt", id) }
function ADI_dltUEffect(id) {
	const d = ADI_DLTU_DEFS.find(function (x) { return x.id === Number(id) })
	return d && ADI_dltuHas(d.id)
}
function ADI_dltU() {
	return (player && player.dlt && player.dlt.upgrades) ? player.dlt.upgrades : []
}
// U1.1：ADMult 乘数 = dt^600（Dlt 内 dt^4000），未买则 1
function ADI_dltU11Mult() {
	if (!ADI_dltUEffect(11)) return new Decimal(1)
	const dt = ADI_dltDt()
	if (dt.lte(0)) return new Decimal(1)
	return dt.pow(ADI_inDlt() ? 4000 : 600)
}
// U1.2：ET 加值 = lg(峰值dt)，未买则 0
function ADI_dltU12Add() {
	if (!ADI_dltUEffect(12)) return new Decimal(0)
	const peak = ADI_dltPeakDt()
	return peak.lte(1) ? new Decimal(0) : peak.log10()
}
// U1.3：dt 速率乘数 = TD 总有效购买数（未买则 1）
function ADI_dltU13Mult() {
	if (!ADI_dltUEffect(13)) return new Decimal(1)
	return ADI_tdEffTotal()
}
// U2.1：Dlt 内 AD/A0D/Ts 的 ^1.1 指数（未买或不在 Dlt 则 1）
function ADI_dltU21Exp() { return (ADI_inDlt() && ADI_dltUEffect(21)) ? new Decimal(1.1) : new Decimal(1) }
// U2.2：IPgain 乘数 = dt^50（Dlt 内 dt^200），未买则 1
function ADI_dltU22Mult() {
	if (!ADI_dltUEffect(22)) return new Decimal(1)
	const dt = ADI_dltDt()
	if (dt.lte(0)) return new Decimal(1)
	return dt.pow(ADI_inDlt() ? 200 : 50)
}
// U2.3：DB/TB/G Basescale ×0.9（未买则 1）
function ADI_dltU23Scale() { return ADI_dltUEffect(23) ? new Decimal(0.9) : new Decimal(1) }
// TD 总有效购买数（U1.3 用）
function ADI_tdEffTotal() {
	let s = new Decimal(0)
	for (let i = 1; i <= 8; i++) s = s.add(ADI_effPcs("e", ADI_tdBuyableId(i)))
	return s
}

// —— Dlt 资源与购买项 ——
// dt（dilated time）：仅 Dlt 内累积，速率 = DP × B1.2 倍率；重置级别同 E（进出 Dlt / E 重置清，NG 清）
// dt（dilated time）= dlt 层原生资源 player.dlt.points
function ADI_dltDt() {
	return (player.dlt && player.dlt.points !== undefined) ? new Decimal(player.dlt.points) : new Decimal(0)
}
function ADI_dltPeakDt() {
	return (player.dlt && player.dlt.peakDt !== undefined) ? new Decimal(player.dlt.peakDt) : new Decimal(0)
}
// 效果读 effPcs（四类数量口径：效果只认有效购买数）；dlt 目前没有 effPcs 加成规则，数值与 pcs 相同
function ADI_dltEff(id) { return ADI_effPcs("dlt", id) }
// 三个 DltB 的 cost：costPcs = ADI_costPcs("dlt", id)
function ADI_dltCost(id, rawPcs) {
	const pcs = ADI_costPcs("dlt", id, rawPcs)
	if (id === 11) return new Decimal(25).add(pcs).pow(pcs)          // (25+costPcs)^pcs
	if (id === 12) return new Decimal(10).add(pcs).pow(pcs)          // (10+costPcs)^pcs
	if (id === 13) return new Decimal(10).pow(pcs.pow(1.5))          // 10^(costPcs^1.5)
	return new Decimal(Infinity)
}
// DltB 买满：dt 随购买递减，逐次扣费，末尾统一刷 tmp。
function ADI_buyMaxDltB(id, refresh = true) {
	// 二分找目标，扣费只算最贵的一次（YG 2026-12-08）
	const cur = ADI_pcs("dlt", id).toNumber()
	const r = ADI_bulkMax((n) => ADI_dltCost(id, n), cur, ADI_dltDt(), false)
	if (!r.bought) return false
	player.dlt.points = ADI_dltDt().sub(r.spent)
	setBuyableAmount("dlt", id, new Decimal(r.target))
	if (refresh) updateBuyableTemp("dlt")
	return true
}
// B1.1：DP 结算 ×3^effPcs；B1.2：dt 速率 ×2^effPcs
function ADI_dltDpMult() { return new Decimal(3).pow(ADI_dltEff(11)) }
function ADI_dltDtRate() {
	if (!ADI_inDlt()) return new Decimal(0)
	return ADI_dltPoints().times(new Decimal(2).pow(ADI_dltEff(12))).times(ADI_dltU13Mult())   // U1.3：×TD 总有效购买数
}
// B1.3：星系 effPcs 加值 = (1+0.05×eff13)×(lg(峰值dt))^0.85
function ADI_dltGalaxyPcsAdd() {
	const peak = ADI_dltPeakDt()
	if (peak.lte(1)) return new Decimal(0)
	return new Decimal(1).add(ADI_dltEff(13).times(0.05)).times(peak.log10().pow(0.85))
}
// 每 tick：dt 累积 + 峰值追踪（仅 Dlt 内）
function ADI_dltTick(diff) {
	if (!ADI_inDlt() || !player.dlt) return
	const rate = ADI_dltDtRate()
	if (rate.lte(0)) return
	player.dlt.points = ADI_dltDt().add(rate.times(diff))
	if (player.dlt.points.gt(ADI_dltPeakDt())) player.dlt.peakDt = player.dlt.points
}
// Dlt 指数削弱：把「10^x」变成「10^(x^0.8)」，即 v → 10^((lg v)^0.8)。
// 统一封装在统一出口，非 Dlt 中原样返回。v≤0 或 v=1 时按原样（lg(1)=0 → 10^0=1 本就一致）。
function ADI_dltExp(v) {
	if (!ADI_inDlt()) return v
	if (v.lte(0)) return v
	return new Decimal(10).pow(v.log10().pow(0.8))
}
// DP = 5^(lg(EPgain)/20)；log 按项目惯例取 log10。EPgain≤1 时 lg≤0，5^负数<1，照公式字面。
function ADI_dltDpFrom(epGain) {
	const g = new Decimal(epGain)
	if (g.lte(0)) return new Decimal(0)
	return new Decimal(5).pow(g.log10().div(20))
}
// Dlt 结算：在 Dlt 内的永恒重置时调用，覆盖写 player.dlt.dp（不累积）
function ADI_dltSettle() {
	if (!ADI_inDlt()) return
	const gain = ADI_eternityGain()
	player.dlt.dp = ADI_dltDpFrom(gain).times(ADI_dltDpMult())   // B1.1：DPgain ×3^effPcs
}
const ADI_DLT_CHALLENGES = {
	[ADI_DLT_ID]: {
		name: "时间膨胀",
		challengeDescription: "所有维度倍率/Tickspeed、IP/CP/EP gain 从 10^x 变 10^(x^0.8)；DP 不累积，每次永恒重置覆盖",
		goalDescription: "达到1.79e308 IP",
		rewardDescription: "根据当前 EP 产量获得 DP",
		goal: ADI_CH_GOAL,
		currencyInternalName: "points",
		currencyLayer: "inf",
		currencyDisplayName: "IP",
		style: { width: "260px", height: "130px", borderRadius: "8px" },   // 长方形（覆盖默认 200×280 椭圆）
		// 卡片压矮后默认的挑战描述/Goal/Reward 三行会被裁掉；用 fullDisplay 留空，介绍统一写到主页
		fullDisplay: () => "",
		canComplete: () => false,   // 纯开关：永不自动完成，退出走「Exit Early」按钮触发 onExit
		// 进入/退出按 E 级重置 I 及以下；每轮只清 dt（peakDt 保留），DP 与 DltB/DltU 保留（保留级别同 E）
		onEnter() { ADI_erPresetOnEnter(); ADI_ecReset(); ADI_dltResetTimer() },
		onExit() { ADI_erPresetOnExit(); ADI_ecReset(); ADI_dltResetTimer() },
	},
}

// 每轮膨胀只清 dt（玩家当前手上这笔）；peakDt 保留 —— YG 2026-12-07 定「峰值不清」，
// 于是 DltU1.2 的 ET 加值、DltB1.3 的星系 effPcs 加值在退出膨胀后依然生效（永久）。
function ADI_dltResetTimer() {
	if (!player.dlt) return
	player.dlt.points = new Decimal(0)   // dt（层资源），peakDt 不动
}
