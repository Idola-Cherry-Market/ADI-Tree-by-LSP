/* core-eternity.js —— [20] 永恒 E 层
 *
 * YG 2026-12-02：永恒 Eternity / E 层，重置级别与保留级别都高于 I（框架级别 7）。
 * 资源 = 永恒点 EP（player.e.points）；永恒次数 = player.e.times（初值 0，每次 E 重置 +1）。
 *   · EP gain = 9^(lg(IP)/300) × EU1.2 × EB1.1，门槛 IP ≥ 1e308
 *   · onPrestige 清 I 及以下全部（所有游戏层），保留 NG 侧栏四层；times 本层累加、只有 NG 清
 *   · NG2 显示；ET 可用 AM / IP / CP / EP 四种方式购买（er 层 buyable 11–14）
 */
const ADI_E_RESET_LEVEL = 7
const ADI_E_IP_THRESHOLD = new Decimal("1e308")   // 永恒重置门槛：IP ≥ 1e308

// 本层资源：永恒点 EP
function ADI_eternityPoints() {
	return (player && player.e && player.e.points) ? new Decimal(player.e.points) : new Decimal(0)
}

// 永恒次数（player.e.times，初值 0）：保留级别 E(7)，本层重置累加，只有 NG 清
function ADI_eternityTimes() {
	if (!player.e || player.e.times === undefined) return new Decimal(0)
	return new Decimal(player.e.times)
}

// 本次永恒重置获得的永恒次数 = 1 × EU2.1
function ADI_eternityTimesGain() {
	// —— 第一步：加减（暂无）——
	let v = new Decimal(1)
	// —— 第二步：乘除 ——
	v = v.times(ADI_eu21TimesGainMult())
	// —— 第三步：乘方（暂无）——
	return v
}

// ---- 时间维度 TD / 时间碎片 TS / 永恒定理 ET（YG 2026-12-03 起，除指定公式外参数待定）----
const ADI_TD_COUNT = 8
// 与 AD 同布局：TD1–TD4 用 11–14，TD5–TD8 用 21–24（按钮排成 2 行 × 4 列）
function ADI_tdBuyableId(i) { return i <= 4 ? 10 + i : 20 + (i - 4) }
// YG 2026-12-03 给定：T1D–T8D 的 Start / Base / Scale / MultpP
const ADI_TD_INFO = [
	{ start: new Decimal(10),   base: new Decimal(5),     scale: new Decimal(2),    multpP: new Decimal(3) },
	{ start: new Decimal(32),   base: new Decimal(16),    scale: new Decimal(5),    multpP: new Decimal(4) },
	{ start: new Decimal(500),  base: new Decimal(125),   scale: new Decimal(20),   multpP: new Decimal(5) },
	{ start: new Decimal(1e4),  base: new Decimal(2.7e3), scale: new Decimal(128),  multpP: new Decimal(6) },
	{ start: new Decimal(1e7),  base: new Decimal(1e4),   scale: new Decimal(1000), multpP: new Decimal(7) },
	{ start: new Decimal(1e12), base: new Decimal(1e10),  scale: new Decimal(1e5),  multpP: new Decimal(8) },
	{ start: new Decimal(1e25), base: new Decimal(1e15),  scale: new Decimal(1e7),  multpP: new Decimal(9) },
	{ start: new Decimal(1e50), base: new Decimal(1e20),  scale: new Decimal(1e10), multpP: new Decimal(10) },
]
function ADI_timeShards() {
	if (!player.e || player.e.shards === undefined) return new Decimal(0)
	return new Decimal(player.e.shards)
}
function ADI_eternityTheorems() {
	if (!player.er || player.er.points === undefined) return new Decimal(0)
	return new Decimal(player.er.points)
}

// ---- ET 四种购买项（er 层 buyable 11–14，花 AM / IP / CP / EP）----
const ADI_ET_RESOURCES = ["AM", "IP", "CP", "EP"]
function ADI_etBuyableId(i) { return 10 + i }
function ADI_etResourceName(i) { return ADI_ET_RESOURCES[i - 1] }
function ADI_etResAmt(i) {
	switch (i) {
		case 1: return (player && player.points) ? new Decimal(player.points) : new Decimal(0)
		case 2: return ADI_infPoints()
		case 3: return ADI_ctnPoints()
		case 4: return ADI_eternityPoints()
	}
	return new Decimal(0)
}
// ET 价格用 costPcs；AM/IP/CP = 1e((常数+系数×costPcs)×costPcs)，EP = (4+costPcs)^(costPcs^1.5)
function ADI_etCost(i) {
	const pcs = ADI_pricePcs("er", ADI_etBuyableId(i))
	// —— 第一步：加减 ——
	let v = new Decimal(1)
	let exp = new Decimal(0)
	if (i === 1) exp = new Decimal(25600).add(pcs.times(1600)).times(pcs)
	else if (i === 2) exp = new Decimal(80).add(pcs.times(4)).times(pcs)
	else if (i === 3) exp = new Decimal(32).add(pcs).times(pcs)
	else if (i === 4) v = new Decimal(4).add(pcs)
	// —— 第二步：乘除 ——
	if (i <= 3) v = v.times(new Decimal(10).pow(exp))
	else v = v.pow(pcs.pow(1.5))
	// —— 第三步：乘方（暂无）——
	return v
}
function ADI_etCanBuy(i) { return ADI_etResAmt(i).gte(ADI_etCost(i)) }
function ADI_etBuy(i) {
	if (i < 1 || i > 4 || !player.er) return false
	const cost = ADI_etCost(i)
	if (ADI_etResAmt(i).lt(cost)) return false
	if (i === 1) player.points = ADI_etResAmt(1).sub(cost)
	else if (i === 2) player.inf.points = ADI_infPoints().sub(cost)
	else if (i === 3) player.ctn.points = ADI_ctnPoints().sub(cost)
	else player.e.points = ADI_eternityPoints().sub(cost)
	player.er.points = ADI_eternityTheorems().add(1)
	const id = ADI_etBuyableId(i)
	setBuyableAmount("er", id, ADI_pcs("er", id).add(1))
	updateBuyableTemp("er")
	return true
}
function ADI_tdPcs(i) { return ADI_pcs("e", ADI_tdBuyableId(i)) }
function ADI_tdProdAmt(i) { return (player.e && player.e["tdProd" + i]) ? new Decimal(player.e["tdProd" + i]) : new Decimal(0) }
function ADI_tdAmt(i) { return ADI_effPcs("e", ADI_tdBuyableId(i)).add(ADI_tdProdAmt(i)) }
// TD 倍率 = MultpP × EU2.2 / 产量 = 数量 × 倍率
function ADI_tdMult(i) { return ADI_TD_INFO[i - 1].multpP.times(ADI_eu22TdMult()) }
function ADI_tdProd(i) { return ADI_tdAmt(i).times(ADI_tdMult(i)) }
// TD 价格 = Start × Base^pricePcs × Scale^((pricePcs/7)^2)，花 EP（YG 2026-12-03）
// NG2 起 Start/Base 吃 Nerf2.2（与 A/ID/CD/Ts 同口径；pricePcs 的 Nerf2.1 在 ADI_pricePcs 里已生效）
// PU2.2 用：TD 原价格公式在给定 q 处的值（q 走 ADI_pricePcs 的同一套变换）
function ADI_tdRawCostAt(i, q) {
	const info = ADI_TD_INFO[i - 1]
	const pricePcs = ADI_pricePcs("e", ADI_tdBuyableId(i), q)
	return ADI_nerf22Start(info.start)
		.times(ADI_nerf22Base(info.base).pow(pricePcs))
		.times(info.scale.pow(pricePcs.div(7).pow(2)))
}
function ADI_tdCost(i) { return ADI_tdRawCostAt(i, ADI_pcs("e", ADI_tdBuyableId(i))) }
// 链式生产（YG 2026-12-03）：TD8→TD7→…→TD1→时间碎片，仿 AD 维度链
function ADI_tdProduce(diff) {
	if (!player.e) return
	for (let i = ADI_TD_COUNT; i >= 2; i--) {
		const key = "tdProd" + (i - 1)
		player.e[key] = ADI_tdProdAmt(i - 1).add(ADI_tdProd(i).times(diff))
	}
	player.e.shards = ADI_timeShards().add(ADI_tdProd(1).times(diff))
}
// Tickspeed 效果 pcs 加成：7 × (lg(10 + 时间碎片))^0.85（YG 2026-12-03）
function ADI_tsShardEffPcs() {
	// 0 碎片时不加成：否则公式在 0 处等于 1，会白送 Tickspeed 一级（基础机制回归会全动）
	if (ADI_timeShards().lte(0)) return new Decimal(0)
	// —— 第一步：加减 ——
	let v = new Decimal(10).add(ADI_timeShards())
	// —— 第二步：乘除 ——
	v = v.log10()
	// —— 第三步：乘方（EB1.3 再乘时间碎片效果系数）——
	v = v.pow(0.85).times(7).times(ADI_eb13ShardMult())
	return v
}

// ---- 永恒升级 EU / 永恒购买项 EB（YG 2026-12-03）----
function ADI_euHas(id) { return hasUpgrade("e", id) }
// EB 效果用 effPcs，价格用 costPcs（YG 2026-12-03）
function ADI_ebPcs(i) { return ADI_effPcs("e", 30 + i) }
function ADI_ebCostPcs(i) { return ADI_pricePcs("e", 30 + i) }
// EU1.1：CD倍率 / ID倍率 / CP / IP 都 ×(log10(100+当前EP))^2
function ADI_eu11Effect() { return ADI_euHas(11) ? ADI_eternityPoints().add(100).log10().pow(2) : new Decimal(1) }
function ADI_eu11IdMult() { return ADI_eu11Effect() }
// EU1.2：EP gain ×(1 + 永恒次数)^2
function ADI_eu12EpGainMult() { return ADI_euHas(12) ? ADI_eternityTimes().add(1).pow(2) : new Decimal(1) }
// EU1.3：解锁用 IP 购买 A8D（价格口径同 AM，pcs 倍率 = 1）
function ADI_eu13IpBuyA8d() { return ADI_euHas(13) }
// EU2.1：永恒次数获取 × lg(100 + 无限次数)
function ADI_eu21TimesGainMult() { return ADI_euHas(21) ? new Decimal(100).add(ADI_infTimes()).log10() : new Decimal(1) }
// EU2.2：TD 倍率 × 总游玩时间(h) × 永恒次数
function ADI_eu22TdMult() {
	if (!ADI_euHas(22)) return new Decimal(1)
	return new Decimal(player.timePlayed || 0).div(3600).times(ADI_eternityTimes())
}
// EU2.3：Inf Buyable 效果 pcs + (lg(100+EP))^0.75
function ADI_eu23InfBuyablePcsAdd() {
	return ADI_euHas(23) ? new Decimal(100).add(ADI_eternityPoints()).log10().pow(0.75) : new Decimal(0)
}
// EB1.1：EP gain × 3^(pcs^0.9)
function ADI_eb11EpGainMult() { return new Decimal(3).pow(ADI_ebPcs(1).pow(0.9)) }
// EB1.2：IPB1.3 的底数 + 0.05×pcs^0.5
function ADI_eb12BaseAdd() { return new Decimal(0.05).times(ADI_ebPcs(2).pow(0.5)) }
// EB1.3：Time Shards 的效果系数 ×(1+0.05×effPcs)
function ADI_eb13ShardMult() { return ADI_ebPcs(3).times(0.05).add(1) }
// EB 价格（一律用 costPcs）
function ADI_eb11Cost() { return new Decimal(32).pow(ADI_ebCostPcs(1)) }
function ADI_eb12Cost() { return new Decimal(10).pow(ADI_ebCostPcs(2).pow(2)) }
function ADI_eb13Cost() {
	return new Decimal(10).pow(ADI_ebCostPcs(3).times(3).add(new Decimal(2).pow(ADI_ebCostPcs(3).div(10))))
}

// EP gain = 9^(lg(IP)/300) × EU1.2 × EB1.1
function ADI_eternityGain() {
	const ip = ADI_infPoints()
	if (ip.lte(0)) return new Decimal(0)
	// —— 第一步：加减（暂无）——
	// —— 第二步：乘除（9^(lg(IP)/300) —— 有底数 9 → 归乘除）——
	let v = new Decimal(9).pow(ip.log10().div(300))
	v = v.times(ADI_eu12EpGainMult()).times(ADI_eb11EpGainMult())
	// —— 第三步：乘方（暂无）——
	return v
}

// 门槛：IP ≥ 1e308
function ADI_canEternity() { return ADI_infPoints().gte(ADI_E_IP_THRESHOLD) }

// 永恒重置要清的层：按同级保留判定——只有保留级别 < E(7) 的层才清。
// 清 a / ctn / cc / inf / rep / ic / ch；保留侧栏四层、e 自身与 E 同级的 er/ec/dlt、tree*。
function ADI_eResetLayers() {
	const out = []
	for (const id in layers) {
		if (id.indexOf("tree") === 0) continue
		if (!ADI_isResetBy(id, ADI_E_RESET_LEVEL)) continue
		out.push(id)
	}
	return out
}

// 引擎原生 onPrestige：清 I 及以下全部；EP 入账由引擎 addPoints 负责。
function ADI_onEternityPrestige() {
	// 永恒次数：本层重置累加（resetsNothing:true，引擎不清 e 层，这里直接写 old+1；只有 NG 的 layerDataReset 会清回初值 0）
	const oldTimes = ADI_eternityTimes()
	const timesGain = ADI_eternityTimesGain()

	const ids = ADI_eResetLayers()
	for (let i = 0; i < ids.length; i++) {
		layerDataReset(ids[i])
		if (player[ids[i]] && player[ids[i]].activeChallenge !== undefined) {
			player[ids[i]].activeChallenge = null
		}
	}
	// 锁存标记：E 高于 I，全部清除
	player.adiAmFree = false
	player.adiIdFree = false
	player.adiTbKeepAM = false
	player.points = new Decimal(0)
	updateBuyableTemp("a")

	player.e.times = oldTimes.add(timesGain)
}
