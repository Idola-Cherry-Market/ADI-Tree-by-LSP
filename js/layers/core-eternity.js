/* core-eternity.js —— [20] 永恒 E 层
 *
 * YG 2026-12-02：永恒 Eternity / E 层，重置级别与保留级别都高于 I（框架级别 7）。
 * 资源 = 永恒点 EP（player.e.points）；永恒次数 = player.e.times（初值 1，每次 E 重置 +1）。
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

// 永恒次数（player.e.times，初值 1）：保留级别 E(7)，本层重置累加，只有 NG 清
function ADI_eternityTimes() {
	if (!player.e || player.e.times === undefined) return new Decimal(1)
	return new Decimal(player.e.times)
}

// 本次永恒重置获得的永恒次数 = 1
function ADI_eternityTimesGain() { return new Decimal(1) }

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

// 永恒重置要清的层：所有游戏层（a / ctn / inf / rep / ic / ch），保留 stat/pu/ng/auto 与 tree*
function ADI_eResetLayers() {
	const out = []
	for (const id in layers) {
		if (ADI_NG_KEEP_LAYERS.indexOf(id) >= 0) continue
		if (id.indexOf("tree") === 0) continue
		if (id === "e") continue   // 本层由引擎 doReset 处理，不在 onPrestige 里清
		out.push(id)
	}
	return out
}

// 引擎原生 onPrestige：清 I 及以下全部；EP 入账由引擎 addPoints 负责。
function ADI_onEternityPrestige() {
	// 永恒次数：本层重置累加（resetsNothing:true，引擎不清 e 层，这里直接写 old+1；只有 NG 的 layerDataReset 会清回初值 1）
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
