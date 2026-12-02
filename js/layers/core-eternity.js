/* core-eternity.js —— [20] 永恒 E 层（占位骨架）
 *
 * YG 2026-12-02：新增永恒 Eternity / E 层，重置级别与保留级别都高于 I（框架级别 7）。
 * 资源 = 永恒点 EP（player.e.points）。
 * 当前为占位骨架：gain / 门槛 / 升级 / 文案全部「内容待定」，不引入任何编造数值。
 *   · getResetGain 恒 0、canReset 恒 false → prestige 按钮灰显
 *   · onPrestige 已接好重置范围：清 I 及以下全部（所有游戏层），保留 NG 侧栏四层
 *   · 后续 YG 给定 gain 公式 / 门槛 / 升级清单后，只填本文件与 row4.js 即可
 */
const ADI_E_RESET_LEVEL = 7

// 本层资源：永恒点 EP
function ADI_eternityPoints() {
	return (player && player.e && player.e.points) ? new Decimal(player.e.points) : new Decimal(0)
}

// 占位：收益公式待 YG 给定（当前恒 0）
function ADI_eternityGain() { return new Decimal(0) }

// 占位：解锁门槛待 YG 给定（当前不可重置）
function ADI_canEternity() { return false }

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

// 引擎原生 onPrestige：清 I 及以下全部；EP 入账由引擎 addPoints 负责（当前 gain=0）。
function ADI_onEternityPrestige() {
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
}
