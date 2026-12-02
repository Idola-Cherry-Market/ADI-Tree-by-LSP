/* core-ctn.js —— 连续层 Ctn（YG 2026-12-01 给定）
 *
 * 位置：js/layers/core-ctn.js，modFiles 里排在 core-a 之后、ui-text 之前。
 *
 * 规格（YG 定，数值不许改）：
 *   · 层资源 CP（连续点数），玩家可见名「连续点数」，简称 Ctn。
 *   · CP gain = A8D效果数量^(A8D效果数量^0.5 + 0.1×(lg(10+AM))^0.5)；A8D效果数量 > 1 时可重置。
 *     「A8D效果数量」= ADI_effPcs("a",24)（effPcs 口径，YG 明确）。
 *   · 4 个 Continuous Dimension 互相独立（不链式、不参与 CP gain），都花 CP 买：
 *       CD1 虚数 i      → Continum   multpP 1.25 / start 1 / base 64 / scale 5
 *       CD2 根号 2      → Square     multpP √2   / start 128 / base 1250 / scale 9
 *       CD3 自然对数 e  → exponent   multpP e    / start 5000 / base 25000 / scale 36
 *       CD4 圆周率 π    → circle     multpP π    / start 1e7 / base 1e7 / scale 100
 *   · 价格 / 效果 / 产量照 AD 标准口径（YG 确认）：
 *       价格 = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
 *       效果 = MultpP^effPcs
 *       产量 = amt × 效果；amt = effPcs（独立维度无链式输入），每 tick 产出对应资源。
 *   · 重置链（YG 2026-12-01 定）：AD/Tkspd —— DS —— Ctn —— DB —— TB —— G —— I。
 *     高重置级别重置低级别的**所有**内容。故：
 *       Ctn 重置 → 清 DS 及之前（AD/Tkspd/DS），保留 DB/TB/G；清自己的 CP+CD+res，CP 由引擎入账本次 gain。
 *       DB/TB/G/I 重置 → 连带清 Ctn 全部（CP+CD+res）。
 */

// @@ [18] 连续 Ctn：CP gain / 门槛 @@

// 连续点数（ctn 层原生资源 player.ctn.points）
function ADI_ctnPoints() {
	if (!player.ctn || player.ctn.points === undefined) return new Decimal(0)
	return new Decimal(player.ctn.points)
}

// 本次连续重置可得 CP = A8DeffPcs^(A8DeffPcs^0.5 + 0.1×(lg(10+AM))^0.5)
// 未满足门槛（A8DeffPcs ≤ 1）返回 0，引擎按钮据此灰显。
function ADI_ctnGain() {
	const a8 = ADI_effPcs("a", 24)
	if (a8.lte(1)) return new Decimal(0)
	const am = (player && player.points) ? new Decimal(player.points) : new Decimal(0)

	// —— 第一步：加减（指数 = A8DeffPcs^0.5 + 0.1×lg(10+AM)^0.5）——
	let exp = new Decimal(0)
		.add(a8.pow(0.5))
		.add(new Decimal(0.1).times(am.add(10).log10().pow(0.5)))

	// —— 第二步：乘除（底数 a8、指数 exp —— 有底数的幂归乘除）——
	let v = new Decimal(1).times(a8.pow(exp))

	// —— 第三步：乘方（暂无）——

	return v
}

// 门槛：A8DeffPcs > 1
function ADI_canCtn() {
	return ADI_effPcs("a", 24).gt(1)
}

// 按重置级别清 Ctn 层内容（CP / 4 个 CD 购买数 / 4 种资源 / 新增占位升级）。
// resetLevel = 本次重置的级别（Ctn=2 / DB=3 / TB=4 / G=5 / I=6）。
// 通用框架 ADI_isResetBy("ctn", resetLevel)：当前 CP 若已达里程碑提升 Ctn 保留级别，本次重置不够高就整层跳过。
// 引擎 layerDataReset 把 startData 全部复原（res1..4、CD 购买数、占位升级都归零）；CP 随后由引擎 addPoints 入账本次 gain。
function ADI_resetCtnContent(resetLevel) {
	if (!player.ctn) return
	if (!ADI_isResetBy("ctn", resetLevel)) return
	layerDataReset("ctn", [])
	updateBuyableTemp("ctn")
}

// 引擎原生重置的 onPrestige 钩子：只做重置范围，CP 入账由引擎 addPoints 负责。
// 重置链 AD/Tkspd —— DS —— Ctn —— DB —— TB —— G —— I：Ctn 在 DS 之上、DB 之下，
// 故只清 DS 及之前（= DB 重置的 a 层范围，保留 DB/TB/G），并清自己的 CP+CD+res（YG 确认不保留 CP）；本次 gain 由引擎入账。
function ADI_onCtnPrestige() {
	if (!player.ctn) return

	player.adiAmFree = false        // 更高层重置：清 AM 免费购买锁存标记
	ADI_resetInfTimer()             // 先记录本次时长 / 峰值，再清 a 层
	// 复用 DB 的 a 层重置范围：保留 DB(32)/TB(34)/G(33)，清维度/Tkspd/DS/反物质；
	// 第三参不传 → ADI_resetLayerA 末尾连带清 Ctn 全部（CP+CD+res）；CP 随后由引擎 addPoints 入账本次 gain
	ADI_resetLayerA([ADI_DB_BUYABLE_ID, ADI_TB_BUYABLE_ID, ADI_G_BUYABLE_ID], false, 2)   // 重置级别 Ctn=2
	if (player.a) player.a.lastBuy = 0   // C3C：下次购买从 0.1% 起算
}

// 兼容入口：sim 里的 ADI_doCtnReset() 转发到引擎 doReset("ctn")
function ADI_doCtnReset() {
	if (!player.ctn || typeof doReset !== "function") return false
	doReset("ctn")
	return true
}

// @@ [19] 连续维度 CD1–CD4 @@

const ADI_CD_COUNT = 4
const ADI_CD_BUYABLE_BASE = 11       // CD1..CD4 的 buyable id = 11..14
const ADI_CTN_BUYMAX_LIMIT = 2000

// 四组常量（顺序 CD1..CD4）；资源名：Continum / Square / exponent / circle
const ADI_CD_INFO = [
	{ name: "CD1 虚数 i",     resource: "Continum", multpP: new Decimal(1.25),
	  start: new Decimal(1),    base: new Decimal(64),    scale: new Decimal(5) },
	{ name: "CD2 根号 2",     resource: "Square",    multpP: new Decimal(2).sqrt(),
	  start: new Decimal(128),  base: new Decimal(1250),  scale: new Decimal(9) },
	{ name: "CD3 自然对数 e", resource: "exponent", multpP: new Decimal(1).exp(),
	  start: new Decimal(5000), base: new Decimal(25000), scale: new Decimal(36) },
	{ name: "CD4 圆周率 π",   resource: "circle",    multpP: new Decimal(Math.PI),
	  start: new Decimal(1e7),  base: new Decimal(1e7),   scale: new Decimal(100) },
]

function ADI_cdBuyableId(i) { return ADI_CD_BUYABLE_BASE + i - 1 }

// CD 价格 = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)
function ADI_cdCost(i) {
	const info = ADI_CD_INFO[i - 1]
	const costPcs = ADI_pricePcs("ctn", ADI_cdBuyableId(i))

	// —— 第一步：加减（价格起点就是 Startcost）——
	let v = new Decimal(0).add(ADI_nerf22Start(info.start))

	// —— 第二步：乘除（有底数的幂 → 归乘除）——
	v = v.times(ADI_nerf22Base(info.base).pow(costPcs))
	v = v.times(info.scale.pow(costPcs.div(7).pow(2)))

	// —— 第三步：乘方（暂无）——

	return v
}

// CD 效果 = MultpP^effPcs
function ADI_cdMult(i) {
	return ADI_CD_INFO[i - 1].multpP.pow(ADI_effPcs("ctn", ADI_cdBuyableId(i)))
}

// CD amt（数量口径）：独立维度没有链式输入，amt = 自己的 effPcs
function ADI_cdAmt(i) {
	return ADI_effPcs("ctn", ADI_cdBuyableId(i))
}

// 已产出的资源数量（Continum / Square / exponent / circle）
function ADI_cdRes(i) {
	if (!player.ctn || player.ctn["res" + i] === undefined) return new Decimal(0)
	return new Decimal(player.ctn["res" + i])
}

// 每 tick 产出 = amt × 效果 × diff（四者独立，不链式）
function ADI_cdProduce(diff) {
	if (!player.ctn) return
	for (let i = 1; i <= ADI_CD_COUNT; i++) {
		const gain = ADI_cdAmt(i).times(ADI_cdMult(i)).times(diff)
		player.ctn["res" + i] = ADI_cdRes(i).add(gain)
	}
}

function ADI_canBuyCd(i) {
	return ADI_ctnPoints().gte(ADI_cdCost(i))
}

// 手改 pcs 后必须 updateBuyableTemp("ctn")（坑表 #5）
function ADI_buyCd(i) {
	const id = ADI_cdBuyableId(i)
	const cost = ADI_cdCost(i)
	if (ADI_ctnPoints().lt(cost)) return
	player.ctn.points = ADI_ctnPoints().sub(cost)
	setBuyableAmount("ctn", id, ADI_pcs("ctn", id).add(1))
	updateBuyableTemp("ctn")
}

// 一键买满：循环数学自己写（buyBuyable / buyMaxBuyable 不扣费，坑表 #5）
function ADI_buyMaxCd(i) {
	const id = ADI_cdBuyableId(i)
	let n = 0
	while (n < ADI_CTN_BUYMAX_LIMIT && ADI_canBuyCd(i)) {
		player.ctn.points = ADI_ctnPoints().sub(ADI_cdCost(i))
		setBuyableAmount("ctn", id, ADI_pcs("ctn", id).add(1))
		updateBuyableTemp("ctn")
		n++
	}
}

// @@ [20] 连续层占位升级 CBuyable / CU（YG 2026-12-02）@@
// 5 个 CBuyable + 10 个 CU，价格与效果**待定**（YG 明确定）：全部灰显、显示「内容待定」，
// 不引入任何编造数值。每组消耗资源：组1 CP、组2 Continum、组3 Square、组4 exponent、组5 circle。
// 组1 的 Buyable + 2 CU 放在重置按钮下方 / CD 上方；组2-5 的各自放在对应 CD 按钮下方。
const ADI_CBUY_ID_BASE = 21        // CBuyable1.1..5.1 → buyable id 21..25
const ADI_CU_ID_BASE = 11          // CU1.1..5.2 → upgrade id 11..20（每组 2 个）
const ADI_PLACEHOLDER_COST = new Decimal("1e999")   // 占位成本：仅供显示，canAfford 恒 false

// 组号 i=1..5 对应的消耗资源名（组1=CP，组2-5 = CD1-4 产出）
function ADI_cGroupResource(i) {
	return i === 1 ? "CP" : ADI_CD_INFO[i - 2].resource
}

// 占位 CBuyable 定义（buyable id = 20+i）
function ADI_cBuyablePlaceholder(i) {
	return {
		title: "CBuyable" + i + ".1",
		tooltip: function () { return "消耗 " + ADI_cGroupResource(i) + "；内容待定" },
		cost: function () { return ADI_PLACEHOLDER_COST },
		canAfford: function () { return false },
		buy: function () {},
		style: { width: "150px", fontSize: "12px", margin: "0 10px" },
		display: function () { return "内容待定\n消耗 " + ADI_cGroupResource(i) },
	}
}

// 占位 CU 定义（upgrade id = 9+2*i+j，j=1/2）
function ADI_cuPlaceholder(i, j) {
	return {
		title: "CU" + i + "." + j,
		description: function () { return "内容待定（消耗 " + ADI_cGroupResource(i) + "）" },
		tooltip: function () { return "消耗 " + ADI_cGroupResource(i) + "；内容待定" },
		cost: function () { return ADI_PLACEHOLDER_COST },
		currencyDisplayName: ADI_cGroupResource(i),
		canAfford: function () { return false },
		style: { width: "150px", fontSize: "12px", minHeight: "54px" },
	}
}

// 生成 5 个 CBuyable 与 10 个 CU 的对象（供 row3.js 展开进层定义）
function ADI_cBuyables() {
	const out = {}
	for (let i = 1; i <= 5; i++) out[ADI_CBUY_ID_BASE + i - 1] = ADI_cBuyablePlaceholder(i)
	return out
}
function ADI_cuUpgrades() {
	const out = {}
	for (let i = 1; i <= 5; i++) {
		for (let j = 1; j <= 2; j++) out[ADI_CU_ID_BASE + 2 * (i - 1) + j - 1] = ADI_cuPlaceholder(i, j)
	}
	return out
}
