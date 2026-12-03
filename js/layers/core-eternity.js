/* core-eternity.js —— [20] 永恒 E 层
 *
 * YG 2026-12-02：永恒 Eternity / E 层，重置级别与保留级别都高于 I（框架级别 7）。
 * 资源 = 永恒点 EP（player.e.points）；永恒次数 = player.e.times（初值 0，每次 E 重置 +1）。
 *   · EP gain = 9^(lg(IP)/300)，门槛 IP ≥ 1e308
 *   · onPrestige 清 I 及以下全部（所有游戏层），保留 NG 侧栏四层；times 本层累加、只有 NG 清
 *   · NG2 显示；升级 / 说明后续 YG 给定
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

// 本次永恒重置获得的永恒次数 = 1
function ADI_eternityTimesGain() { return new Decimal(1) }

// ---- 时间维度 TD / 时间碎片 TS / 时间定理 TT（YG 2026-12-03 起，除指定公式外参数待定）----
const ADI_TD_COUNT = 6
const ADI_TD_BUYABLE_BASE = 11
function ADI_tdBuyableId(i) { return ADI_TD_BUYABLE_BASE + i - 1 }
function ADI_timeShards() {
	if (!player.e || player.e.shards === undefined) return new Decimal(0)
	return new Decimal(player.e.shards)
}
function ADI_timeTheorems() {
	if (!player.er || player.er.points === undefined) return new Decimal(0)
	return new Decimal(player.er.points)
}
function ADI_tdPcs(i) { return ADI_pcs("e", ADI_tdBuyableId(i)) }
// 占位价格（参数待定）：第 pcs 次升级花 10^pcs 时间碎片
function ADI_tdCost(i) { return new Decimal(10).pow(ADI_tdPcs(i)) }
// 占位产出（参数待定）：每级 TD 每秒 1 碎片
function ADI_tdProduce(diff) {
	if (!player.e) return
	let gain = new Decimal(0)
	for (let i = 1; i <= ADI_TD_COUNT; i++) gain = gain.add(ADI_tdPcs(i))
	player.e.shards = ADI_timeShards().add(gain.times(diff))
}
// Tickspeed 效果 pcs 加成：(lg(10 + 时间碎片))^0.85（YG 指定公式）
function ADI_tsShardEffPcs() {
	// 0 碎片时不加成：否则公式在 0 处等于 1，会白送 Tickspeed 一级（基础机制回归会全动）
	if (ADI_timeShards().lte(0)) return new Decimal(0)
	// —— 第一步：加减 ——
	let v = new Decimal(10).add(ADI_timeShards())
	// —— 第二步：乘除 ——
	v = v.log10()
	// —— 第三步：乘方 ——
	v = v.pow(0.85)
	return v
}

// EP gain = 9^(lg(IP)/300)
function ADI_eternityGain() {
	const ip = ADI_infPoints()
	if (ip.lte(0)) return new Decimal(0)
	// —— 第一步：加减（暂无）——
	// —— 第二步：乘除（9^(lg(IP)/300) —— 有底数 9 → 归乘除）——
	let v = new Decimal(9).pow(ip.log10().div(300))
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
