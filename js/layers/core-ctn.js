/* core-ctn.js —— 连续层 Ctn（CP / 4 个 CD / CBuyable / CU）。CC 挑战的定义在 core-challenges.js。
 *
 * 重置链（YG 定，名字的唯一定义在 core-ng.js 的 ADI_RESET_CHAIN）：ad — ds — ctn — db — tb — g — i — e。
 *   「保留级别」= 该层内容能扛到哪一级；判定 ADI_isResetBy(id, resetLevel) = 级别(resetLevel) > keepLevel(id)。
 *   Ctn 自己的重置只清 DS 及之前，CP/CD/res/升级与 CC 全部保留（同级保留）；DB 及以上才连带清 Ctn。
 */

// 连续点数（ctn 层原生资源 player.ctn.points）
function ADI_ctnPoints() {
	if (!player.ctn || player.ctn.points === undefined) return new Decimal(0)
	return new Decimal(player.ctn.points)
}

// EC3C：连续层级的 5 种资源（CP + res1..4）在「计算加成时」^0.05。
// 只用于加成公式（不作为价格/门槛/扣费）；i=0 为 CP，i=1..4 为 res1..4。
function ADI_cResBonus(i) {
	const raw = i === 0 ? ADI_ctnPoints() : ADI_cdRes(i)
	return (typeof ADI_ec === "function" && ADI_ec(3)) ? raw.pow(0.01) : raw
}

// ER1.6.3（Rep→Ctn）：CPgain 公式中 A8D 的加项 = 20×(lg复制品)^0.5（供公式与 ER 按钮显示同源）
function ADI_er163Add() {
	return new Decimal(25).times(ADI_repAmt().log10().pow(0.5))
}
// ER1.2.3（DS→Ctn）：CPgain 公式底数的乘数 = lg(lg(1e10+DSMult))（供公式与 ER 按钮显示同源）
function ADI_er123CpBaseMult() {
	return new Decimal("1e10").add(ADI_dsMult()).log10().log10()
}
// 本次连续重置可得 CP = (A8DeffPcs^e)^(A8DeffPcs^e)，e = 0.5 + CU5.1(0.1)；CU5.1 系数 ×1.1
// 未满足门槛（A8DeffPcs ≤ 1）返回 0，引擎按钮据此灰显。
function ADI_ctnGain() {
	const rawA8 = ADI_effPcs("a", 24)
	if (rawA8.lte(1)) return new Decimal(0)

	// —— 第一步：加减 ——
	let a8 = rawA8
	if (typeof ADI_erHas === "function" && ADI_erHas(1, 63)) a8 = a8.add(ADI_er163Add())   // ER6.3：公式中的 A8D +1×(lg复制品)^0.5
	let root = a8.pow(ADI_cu51A8Exp()).times(ADI_cu51CoefMult())
	let cpBase = root
	if (typeof ADI_erHas === "function" && ADI_erHas(1, 23)) cpBase = cpBase.times(ADI_er123CpBaseMult())   // ER1.2.3（DS→Ctn）：CPgain 底数 ×log(log(1e10+DSMult))
	const ec3On = (typeof ADI_ec === "function" && ADI_ec(3))
	const cpExp = ec3On ? root.times(0.25) : root   // EC3C：CP = root^(root×0.6)

	// —— 第二步：乘除 ——
	let v = new Decimal(1).times(cpBase.pow(cpExp))
	v = v.times(ADI_cu11Mult())   // CU1.1：×(1+0.25×连续次数)^4
	v = v.times(ADI_cu12Mult())   // CU1.2：×1.2^(5 个 CBuyable + 4 个 CD 的 effPcs 总和)
	v = v.times(ADI_euEffect(11)) // EU1.1：×lg(100+当前EP)^2
	v = v.times(ADI_iu14Effect()) // IU1.4：IU1.1 效果对 CP gain 生效（未买中性 1）
	if (ADI_erHas(1, 43)) v = v.times(new Decimal(2.5).pow(ADI_tbEffPcs()))   // ER1.4.3（TB→Ctn）：CPgain ×2.5^TB
	v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：CPgain 与 Nerf2.3 同指数，在膨胀前

	return ADI_dltExp(v)   // Dlt：10^x → 10^(x^0.85)
}

// 连续次数（player.ctn.times，初值 1）：参考无限次数，Ctn 重置累加（同级保留），DB 及以上清回初值。
function ADI_ctnTimes() {
	if (!player.ctn || player.ctn.times === undefined) return new Decimal(1)
	return new Decimal(player.ctn.times)
}

// 本次连续重置获得的连续次数 = 1 × CU2.1 效果（A8D effPcs^0.75；CU2.1 未买则 ×1）
function ADI_ctnTimesGain() {
	return new Decimal(1).times(ADI_cu21Mult())
}

// CC4B QoL：被动生成 CP；系数同 C13B 被动 IP = 0.01 ÷ lg(1e10 + 本次可获得量)，共用 ADI_passiveRate。
function ADI_ctnPointsPassiveOn() { return ADI_ccDone(4) }
// 永恒次数达到 7（永恒里程碑 id 14）QoL：被动生成连续次数（CT），与 IU3.3 相同：每秒自动获得「本次可获得的连续次数」的 10%。
function ADI_ctnPassiveOn() { return hasMilestone("e", 14) }
// CP：引擎按 tmp.ctn.resetGain(=ADI_ctnGain()) × 本系数 × diff 入账。
function ADI_ctnPassiveRate() {
	return ADI_passiveRate(ADI_ctnGain())
}
// 连续次数：引擎只加层 points，times 由 Ctn 的 update 按 IU3.3 口径自行入账。
function ADI_ctnTimesPassiveRate() {
	return ADI_ctnTimesGain().times(0.1)
}
function ADI_ctnPassiveTimes(diff) {
	if (!ADI_ctnPassiveOn()) return
	player.ctn.times = ADI_ctnTimes().add(ADI_ctnTimesGain().times(ADI_ctnTimesPassiveRate()).times(diff))
}

// 门槛：A8DeffPcs > 1
function ADI_canCtn() {
	return ADI_effPcs("a", 24).gt(1)
}

// 清 Ctn 层内容：按重置级别判定（Ctn 自己重置不清）；CP 随后由引擎 addPoints 入账本次 gain。
function ADI_resetCtnContent(resetLevel) {
	if (!player.ctn) return
	if (ADI_isResetBy("ctn", resetLevel)) {
		// 连续次数的保留级别 = Ctn(2)：Ctn 自己重置时由 onPrestige 写回 old+gain（累加），DB 及以上重置清回初值 1
		const keep = []
		if (!ADI_isResetBy("ctnTimes", resetLevel)) keep.push("times")
		// 永恒里程碑4：CU 保留级别提到 E(7) 后，DB/TB/G/I 及以下重置都不清连续升级
		if (!ADI_isResetBy("cu", resetLevel)) keep.push("upgrades")
		// 永恒里程碑20：Ctn 里程碑保留级别提到 E(7) 后，DB/TB/G/I 重置都不清 Ctn 里程碑
		if (!ADI_isResetBy("ctnMilestones", resetLevel)) keep.push("milestones")
		layerDataReset("ctn", keep)
		updateBuyableTemp("ctn")
	}
	// CC 与三类挑战同为保留级别 I：Ctn/DB/TB/G/I 都不清，只有 E 与 NG 清（YG 2026-12-03）
	if (player.cc && ADI_isResetBy("cc", resetLevel)) layerDataReset("cc")
}

// 引擎原生重置的 onPrestige 钩子：只做重置范围，CP 入账由引擎 addPoints 负责。
// 重置链 AD/Tkspd —— DS —— Ctn —— DB —— TB —— G —— I：Ctn 在 DS 之上、DB 之下，
// 故只清 DS 及之前（= DB 重置的 a 层范围，保留 DB/TB/G）；同级保留，自己的 CP/CD/res/升级不清；本次 gain 由引擎累加。
function ADI_onCtnPrestige() {
	if (!player.ctn) return

	// gain 依赖 A8D effPcs（CU2.1），而本次重置会清 A8D → 必须在重置前先算好连续次数收益
	const timesGain = ADI_ctnTimesGain()
	// 重置会清 times（保留级别=Ctn 自身级别），先存旧值以便末尾写回 old+gain
	const oldTimes = ADI_ctnTimes()

	player.adiAmFree = false        // 更高层重置：清 AM 免费购买锁存标记
	ADI_resetInfTimer()             // 先记录本次时长 / 峰值，再清 a 层
	// 复用 DB 的 a 层重置范围：保留 DB(32)/TB(34)/G(33)，清维度/Tkspd/DS/反物质；
	// 第三参不传 → ADI_resetLayerA 末尾按保留级别判定：Ctn 同级(2) → 连带清 Ctn 全部被跳过，CP/CD/res/升级保留；
	// CP 随后由引擎 addPoints 入账本次 gain（累加到保留的 CP 上）
	ADI_resetLayerA(ADI_aKeepBuyables(ADI_RESET_LEVELS.ctn), false, ADI_RESET_LEVELS.ctn)   // 重置级别 Ctn=2
	if (player.a) player.a.lastBuy = 0   // C3C：下次购买从 0.1% 起算

	// 连续次数：本层重置时旧次数 + 本次收益累加（保留级别 = Ctn 层级，本层不清旧值）
	player.ctn.times = oldTimes.add(timesGain)
}

// 兼容入口：sim 里的 ADI_doCtnReset() 转发到引擎 doReset("ctn")
function ADI_doCtnReset() {
	if (!player.ctn || typeof doReset !== "function") return false
	doReset("ctn")
	return true
}

const ADI_CD_COUNT = 4
const ADI_CD_BUYABLE_BASE = 11       // CD1..CD4 的 buyable id = 11..14

// 四组常量（顺序 CD1..CD4）；资源名：Continum / Square / Exponent / Circle
const ADI_CD_INFO = [
	{ name: "CD1 虚数 i",     resource: "Continum", multpP: new Decimal(1.25),
	  start: new Decimal(1),    base: new Decimal(25),    scale: new Decimal(5) },
	{ name: "CD2 根号 2",     resource: "Square",    multpP: new Decimal(2).sqrt(),
	  start: new Decimal(128),  base: new Decimal(300),   scale: new Decimal(9) },
	{ name: "CD3 自然对数 e", resource: "Exponent", multpP: new Decimal(1).exp(),
	  start: new Decimal(5000), base: new Decimal(2560),  scale: new Decimal(36) },
	{ name: "CD4 圆周率 π",   resource: "Circle",    multpP: new Decimal(Math.PI),
	  start: new Decimal(2e5),  base: new Decimal(2e5),   scale: new Decimal(100) },
]

function ADI_cdBuyableId(i) { return ADI_CD_BUYABLE_BASE + i - 1 }

// CD 价格 = Startcost × Basecost^costPcs × Basescale^((costPcs/costScaleDiv)^2)
function ADI_cdCost(i, rawPcs) {
	const info = ADI_CD_INFO[i - 1]
	const costPcs = ADI_costPcs("ctn", ADI_cdBuyableId(i), rawPcs)
	return ADI_dimStdCost(ADI_nerf22Start(info.start), ADI_nerf22Base(info.base), info.scale, costPcs)
}

// CD 效果数量 = 自己的 effPcs
function ADI_cdEffPcs(i) {
	return ADI_effPcs("ctn", ADI_cdBuyableId(i))
}

// ER1.5.3（G→Ctn）：CD 倍率 × TsUpgEffect^(0.21×G_effPcs)（供公式与 ER 按钮显示同源）
function ADI_er153Mult() {
	return ADI_tsUpgEffect().pow(new Decimal(0.05).times(ADI_gPcs()))
}
// CD 效果 = (MultpP + CPB1.1加值)^effPcs × CPB4.1倍率 × EU1.1倍率 × IU1.4倍率 × IU2.4倍率
function ADI_cdMult(i) {
	// —— 第二步：乘除 ——
	const base = ADI_CD_INFO[i - 1].multpP.add(ADI_cb11MultpPAdd()).times(ADI_erHas(1, 13) ? 2.5 : 1)   // CPB1.1：MultpP + 0.25×effPcs；ER1.1.3：底数 MultpP ×3（在 ^effPcs 之前）
	let m = base.pow(ADI_cdEffPcs(i)).times(ADI_cb41CdMult()).times(ADI_euEffect(11)).times(ADI_iu14Effect())   // CPB4.1 + EU1.1 + IU1.4
	if (ADI_erHas(1, 53)) m = m.times(ADI_er153Mult())   // ER5.3（G→Ctn）：G 有效数量个 Tickspeed
	m = m.times(ADI_ec3Reward())   // EC3B：连续维度 Mult ×(挑战中最高连续点)^0.1
	m = m.times(ADI_iu24Effect())  // IU2.4：CD 倍率 ×(log10(IP))^3
	m = m.times(ADI_ec11MultReward("ctn", ADI_cdBuyableId(i)))   // EC11B：在整体指数之前生效
	m = m.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：与 Nerf2.3 同指数，在整体指数/膨胀前
	return ADI_ec11DimOut("ctn", ADI_cdBuyableId(i), m)   // 整体特殊处理（EC9C / EC11C / Dlt）
}

// CD amt（数量口径）：独立维度没有链式输入，amt = 自己的 effPcs
function ADI_cdAmt(i) {
	return ADI_cdEffPcs(i)
}

// 已产出的资源数量（Continum / Square / Exponent / Circle）
function ADI_cdRes(i) {
	if (!player.ctn || player.ctn["res" + i] === undefined) return new Decimal(0)
	return new Decimal(player.ctn["res" + i])
}

// 每秒实际产出 = amt × 效果 × CC4B 加成
function ADI_cdProdPerSec(i) {
	let rate = ADI_cdAmt(i).times(ADI_cdMult(i))
	// CC4B：连续维度产量 × Tickspeed 效果数量^(1 + 星系 × 0.025)
	if (ADI_ccDone(4)) rate = rate.times(ADI_tsEffPcs().pow(new Decimal(1).add(ADI_gPcs().times(0.025))))
	return rate
}

// 每 tick 产出 = 每秒实际产出 × diff（四者独立，不链式）
function ADI_cdProduce(diff) {
	if (!player.ctn) return
	for (let i = 1; i <= ADI_CD_COUNT; i++) {
		player.ctn["res" + i] = ADI_cdRes(i).add(ADI_cdProdPerSec(i).times(diff))
	}
}

function ADI_canBuyCd(i) {
	return ADI_ctnPoints().gte(ADI_cdCost(i))
}

function ADI_buyCdOnce(i) {
	const id = ADI_cdBuyableId(i)
	const cost = ADI_cdCost(i)
	if (ADI_ctnPoints().lt(cost)) return false
	player.ctn.points = ADI_ctnPoints().sub(cost)
	setBuyableAmount("ctn", id, ADI_pcs("ctn", id).add(1))
	return true
}

function ADI_buyCd(i) {
	if (!ADI_buyCdOnce(i)) return false
	updateBuyableTemp("ctn")
	return true
}

function ADI_buyMaxCd(i, refresh = true) {
	const id = ADI_cdBuyableId(i)
	return ADI_bulkBuy(
		"ctn", id, ADI_pcs("ctn", id), ADI_ctnPoints(), (n) => ADI_cdCost(i, n),
		(spent) => { player.ctn.points = ADI_ctnPoints().sub(spent) },
		false, refresh
	)
}

function ADI_buyMaxCPB(i, refresh = true) {
	const id = ADI_cBuyId(i)
	return ADI_bulkBuy(
		"ctn", id, ADI_pcs("ctn", id), ADI_cGroupBal(i), (n) => ADI_cbCost(i, n),
		(spent) => ADI_cGroupSpend(i, spent),
		false, refresh
	)
}

// 单次购买 CPB（不刷 tmp）：检查余额 → 扣对应资源 → 购买次数 +1。
function ADI_buyCBOnce(i) {
	const id = ADI_cBuyId(i)
	const cost = ADI_cbCost(i)
	if (ADI_cGroupBal(i).lt(cost)) return false
	ADI_cGroupSpend(i, cost)
	setBuyableAmount("ctn", id, ADI_pcs("ctn", id).add(1))
	return true
}

function ADI_buyCB(i) {
	if (!ADI_buyCBOnce(i)) return false
	updateBuyableTemp("ctn")
	return true
}

// 5 个 CBuyable（buyable 21..25）+ 10 个 CU（upgrade 11..20）。
// 消耗资源按组：组1 CP、组2 Continum、组3 Square、组4 Exponent、组5 Circle。
// CBuyable 用自定义 buy 扣费（引擎 buyBuyable 不扣费，坑表）；CU 用引擎原生 currency 机制扣费。
const ADI_CBUY_ID_BASE = 21        // CBuyable1.1..5.1 → buyable id 21..25
const ADI_CU_ID_BASE = 11          // CU1.1..5.2 → upgrade id 11..20（每组 2 个）

// 组号 i=1..5 对应的消耗资源名（组1=CP，组2-5 = CD1-4 产出）
function ADI_cGroupResource(i) {
	return i === 1 ? "CP" : ADI_CD_INFO[i - 2].resource
}
function ADI_cBuyId(i) { return ADI_CBUY_ID_BASE + i - 1 }        // 21..25
function ADI_cuId(i, j) { return ADI_CU_ID_BASE + 2 * (i - 1) + j - 1 }   // 11..20

// 是否已购某 CU（hasUpgrade 兼容数字/字符串 id）
function ADI_cuHas(i, j) { return hasUpgrade("ctn", ADI_cuId(i, j)) }

// CBuyable 的有效购买数 / 价格购买数
function ADI_cbEffPcs(i) { return ADI_effPcs("ctn", ADI_cBuyId(i)) }
function ADI_cbCostPcs(i) { return ADI_costPcs("ctn", ADI_cBuyId(i)) }
// CU1.2 口径的有效购买数总和 = 5 个 CBuyable effPcs + 4 个 CD effPcs
// 仅 5 个 CPB 的有效购买数之和（3.4 的「CPB 总有效购买数」，不含 CD）
function ADI_cbOnlySum() {
	let sum = new Decimal(0)
	for (let i = 1; i <= 5; i++) sum = sum.add(ADI_cbEffPcs(i))
	return sum
}
// 仅 4 个 CD 的有效购买数之和（2.3.5 的「所有CD有效购买数总和」）
function ADI_cdOnlySum() {
	let sum = new Decimal(0)
	for (let i = 1; i <= ADI_CD_COUNT; i++) sum = sum.add(ADI_cdEffPcs(i))
	return sum
}
function ADI_cbEffPcsSum() {
	let sum = new Decimal(0)
	for (let i = 1; i <= 5; i++) sum = sum.add(ADI_cbEffPcs(i))
	for (let i = 1; i <= ADI_CD_COUNT; i++) sum = sum.add(ADI_cdEffPcs(i))
	return sum
}

// ER2.3（直接→Ctn）：连续层升级效果里所有 log10() 改为 6×log10()（CU + CBuyable 全部，YG 2026-12-08）
function ADI_cLog10(x) {
	const v = x.log10()
	return ADI_erHas(2, 31) ? v.times(2) : v
}

// 10 个 CU 的效果量（未买则中性值）
function ADI_cu11Mult() { return ADI_cuHas(1, 1) ? ADI_ctnTimes().times(0.25).add(1).pow(4) : new Decimal(1) }
function ADI_cu12Mult() {
	if (!ADI_cuHas(1, 2)) return new Decimal(1)
	return new Decimal(1.2).pow(ADI_cbEffPcsSum())
}
function ADI_cu21Mult() { return ADI_cuHas(2, 1) ? ADI_effPcs("a", 24).pow(0.75) : new Decimal(1) }
function ADI_cu22TBCoefAdd() { return ADI_cuHas(2, 2) ? new Decimal(2) : new Decimal(0) }
function ADI_cu31TsBaseDiv() { return ADI_cuHas(3, 1) ? new Decimal(9) : new Decimal(1) }
function ADI_cu32IdMult() {
	if (!ADI_cuHas(3, 2)) return new Decimal(1)
	const g = ADI_gPcs()
	return ADI_tsEffPcs().pow(new Decimal(0.25).add(g.times(0.01)))
}
function ADI_cu41AdCostPow() { return ADI_cuHas(4, 1) ? new Decimal(0.98) : new Decimal(1) }
function ADI_cu42RepPowerAdd() { return ADI_cuHas(4, 2) ? ADI_cLog10(ADI_cResBonus(3).add(100)).pow(0.75).times(0.03) : new Decimal(0) }
function ADI_cu51A8Exp() { return ADI_cuHas(5, 1) ? new Decimal(0.6) : new Decimal(0.5) }
function ADI_cu51CoefMult() { return ADI_cuHas(5, 1) ? new Decimal(1.1) : new Decimal(1) }
function ADI_cu52GBaseAdd() { return ADI_cuHas(5, 2) ? new Decimal(0.003) : new Decimal(0) }

// 5 个 CBuyable 的效果量（乘除段接入各既有公式）
// CPB1.1：所有 CD 的 MultpP + 0.2×effPcs^0.75
function ADI_cb11MultpPAdd() { return new Decimal(0.2).times(ADI_cbEffPcs(1).pow(0.75)) }
// CPB2.1：ADMult ×(CLog10(100+当前AM)^0.5 × CLog10(100+Continum))^effPcs
function ADI_cb21AdMult() {
	const am = (player && player.points) ? new Decimal(player.points) : new Decimal(0)
	const base = ADI_cLog10(am.add(100)).pow(0.5).times(ADI_cLog10(ADI_cResBonus(1).add(100)))
	return base.pow(ADI_cbEffPcs(2))
}
// CPB3.1：Tickspeed MultpP + 0.01×effPcs×(log(Square))^0.5
// log = ADI_cLog10（log10，受 ER2.3 ×1.5）；Square = CD2 资源 res3，≤1 时按 log(1)=0 → 因子 0，避免负数/负无穷。
function ADI_cb31TsMultpPAdd() {
	const square = ADI_cResBonus(2).max(1)
	return new Decimal(0.01).times(ADI_cbEffPcs(3)).times(ADI_cLog10(square).pow(0.5))
}
// CPB4.1：所有 CD 产物的 lg(100+res) 再连乘 lg(100+CP)，整体 ^((0.25+IU3.4)×effPcs)
function ADI_cb41CdMult() {
	let prod = ADI_cLog10(ADI_cResBonus(0).add(100))
	for (let i = 1; i <= ADI_CD_COUNT; i++) prod = prod.times(ADI_cLog10(ADI_cResBonus(i).add(100)))
	return prod.pow(ADI_cbEffPcs(4).times(new Decimal(0.25).add(ADI_iu34Effect())))
}
// CPB5.1：IP gain ×Circle^(0.2×effPcs^0.5)（Circle = CD4）
function ADI_cb51IpGainMult() { return ADI_cResBonus(4).pow(ADI_cbEffPcs(5).pow(0.5).times(0.2)) }

// 5 个 CBuyable 的价格（一律用 costPcs = 价格购买数）
function ADI_cbCost(i, rawPcs) {
	const cp = rawPcs === undefined ? ADI_cbCostPcs(i) : ADI_costPcs("ctn", ADI_cBuyId(i), rawPcs)
	switch (i) {
		case 1: return new Decimal(240).pow(cp).times(new Decimal(625).pow(cp.div(ADI_costScaleDiv()).pow(2)))
		case 2: return new Decimal(25).pow(cp).times(new Decimal(8).pow(cp.div(ADI_costScaleDiv()).pow(2)))
		case 3: return new Decimal(125).pow(cp).times(new Decimal(1800).pow(cp.div(ADI_costScaleDiv()).pow(2)))
		case 4: return new Decimal(1e6).pow(cp).times(new Decimal(3000).pow(cp.div(ADI_costScaleDiv()).pow(2)))
		case 5: return new Decimal(450).pow(cp).times(new Decimal(810).pow(cp.div(ADI_costScaleDiv()).pow(2)))
	}
	return new Decimal("1e999")
}

// CBuyable 按钮上简略显示的效果（YG 2026-12-02：在按钮上显示效果）
const ADI_CB_SHORT_DESC = {
	1: "根据有效购买数增加 CD 倍率底数",
	2: "根据有效购买数与 AM、Continum 增加 AD 倍率",
	3: "根据有效购买数与 Square 增加 Tickspeed 每级倍率",
	4: "根据有效购买数、CP 与 CD 资源增加所有 CD 倍率",
	5: "根据有效购买数与 Circle 增加 IP 获取",
}

// YG 2026-12-02：Ctn 升级 / buyable 显示当前效果。下表返回各 CPB 效果量的当前值（与接入公式同源）。
function ADI_cbEffectNow(i) {
	switch (i) {
		case 1: return "+" + format(ADI_cb11MultpPAdd())
		case 2: return "×" + format(ADI_cb21AdMult())
		case 3: return "+" + format(ADI_cb31TsMultpPAdd())
		case 4: return "×" + format(ADI_cb41CdMult())
		case 5: return "×" + format(ADI_cb51IpGainMult())
	}
	return ""
}

// 当前组资源余额 / 扣费（组1 = CP=player.ctn.points；组2-5 = res1..4）
function ADI_cGroupBal(i) { return i === 1 ? ADI_ctnPoints() : ADI_cdRes(i - 1) }
function ADI_cGroupSpend(i, cost) {
	if (i === 1) player.ctn.points = ADI_ctnPoints().sub(cost)
	else player.ctn["res" + (i - 1)] = ADI_cdRes(i - 1).sub(cost)
}

// CBuyable 定义（buyable id = 20+i）
function ADI_cBuyable(i) {
	return {
		title: "CPB" + i + ".1",
		tooltip: function () { return "" },
		cost: function () { return ADI_cbCost(i) },
		canAfford: function () { return ADI_cGroupBal(i).gte(ADI_cbCost(i)) },
		buy: function () { ADI_buyCB(i) },
		buyMax: function () { ADI_buyMaxCPB(i) },
		style: { width: "150px", fontSize: "12px", margin: "0 10px" },
		display: function () {
			return "等级 " + formatWhole(ADI_pcs("ctn", ADI_cBuyId(i))) +
				"\n" + ADI_CB_SHORT_DESC[i] +
				"\n当前：" + ADI_cbEffectNow(i) +
				"\n价格 " + format(ADI_cbCost(i)) + " " + ADI_cGroupResource(i)
		},
	}
}

// CU 价格表（一次性买断）：按 id 索引
const ADI_CU_COSTS = {
	11: new Decimal(100),        // CU1.1：CP
	12: new Decimal(1e6),        // CU1.2：CP
	13: new Decimal(100),        // CU2.1：Continum
	14: new Decimal("1e24"),     // CU2.2：Continum（指数 ×1.5）
	15: new Decimal(141),        // CU3.1：Square
	16: new Decimal("1.414e21"), // CU3.2：Square（指数 ×1.5）
	17: new Decimal(271),        // CU4.1：Exponent
	18: new Decimal("2.718e28"), // CU4.2：Exponent
	19: new Decimal(314),        // CU5.1：Circle
	20: new Decimal("3.14e31"),  // CU5.2：Circle
}

// CU 描述表
const ADI_CU_DESCS = {
	11: "根据连续次数增加连续点获取",
	12: "根据 Ctn 层 Buyable 有效购买数增加连续点获取",
	13: "根据 A8D 有效数量增加连续次数获取",
	14: "TB 第二效果系数 +2",
	15: "Tickspeed 基础价格 ÷9",
	16: "根据 Tickspeed upg 与星系增加 ID 倍率",
	17: "AD 最终价格 ^0.98",
	18: "根据 Exponent 资源增加复制能力",
	19: "CP 公式中 A8D 的指数 +0.1，底数与指数部分 ×1.1",
	20: "星系第二效果底数 +0.003",
}

// YG 2026-12-02：CU 也显示当前效果。用引擎原生 effectDisplay（components.js:181 渲染「Currently:」），
// 数值直接取各效果量函数，与接入公式同源；未买时返回中性值。
function ADI_cuEffectNow(id) {
	switch (id) {
		case 11: return "×" + format(ADI_cu11Mult())
		case 12: return "×" + format(ADI_cu12Mult())
		case 13: return "×" + format(ADI_cu21Mult())
		case 14: return "+" + format(ADI_cu22TBCoefAdd())
		case 15: return "÷" + format(ADI_cu31TsBaseDiv())
		case 16: return "×" + format(ADI_cu32IdMult())
		case 17: return "^" + format(ADI_cu41AdCostPow())
		case 18: return "+" + format(ADI_cu42RepPowerAdd())
		case 19: return "^" + format(ADI_cu51A8Exp()) + (ADI_cuHas(5, 1) ? "；底数/指数 ×" + format(ADI_cu51CoefMult()) : "")
		case 20: return "+" + format(ADI_cu52GBaseAdd())
	}
	return ""
}

// CU 定义（引擎原生 upgrade：currencyLayer=ctn / currencyInternalName=points 或 resN）
function ADI_cu(i, j) {
	const id = ADI_cuId(i, j)
	return {
		title: "CU" + i + "." + j,
		description: function () { return ADI_CU_DESCS[id] },
		effectDisplay: function () { return ADI_cuEffectNow(id) },
		cost: ADI_CU_COSTS[id],
		currencyLayer: "ctn",
		currencyInternalName: i === 1 ? "points" : ("res" + (i - 1)),
		currencyDisplayName: ADI_cGroupResource(i),
		style: { fontSize: "12px" },
	}
}

// 生成 5 个 CBuyable 与 10 个 CU 的对象（供 row3.js 展开进层定义）
function ADI_cBuyables() {
	const out = {}
	for (let i = 1; i <= 5; i++) out[ADI_cBuyId(i)] = ADI_cBuyable(i)
	return out
}
function ADI_cuUpgrades() {
	const out = {}
	for (let i = 1; i <= 5; i++) {
		for (let j = 1; j <= 2; j++) out[ADI_cuId(i, j)] = ADI_cu(i, j)
	}
	return out
}
