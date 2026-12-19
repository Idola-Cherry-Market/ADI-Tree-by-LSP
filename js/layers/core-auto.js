/* core-auto.js —— QoL（Quality of Life，原自动化；挑战解锁，NG 不重置）
 * 层 id / 函数名 / 存档字段仍为 auto，只改显示名；级别 99（core-ng.js 的 ADI_RESET_LEVELS）。
 */

// QoL 开关单表：key(存 auto.owned/enabled) / name / desc / clickId / done / src
const ADI_AUTO_EXTRA = {
	9:  { key: "ts",        name: "自动购买 Tickspeed upg", desc: "每轮买满 Tickspeed upg",                             done: () => ADI_chDone(9),  src: () => "c9" },
	10: { key: "db",        name: "自动维度提升",       desc: "可买时自动执行 DB",                              done: () => ADI_chDone(10), src: () => "c10" },
	11: { key: "g",         name: "自动星系",           desc: "可买时自动执行 G",                               done: () => ADI_chDone(11), src: () => "c11" },
	12: { key: "tb",        name: "自动时间膨胀",       desc: "可买时自动执行 TB（优先于 G）",                  done: () => ADI_chDone(12), src: () => "c12" },
	13: { key: "ip",        name: "被动 IP 生成",       desc: "每秒自动获得 IP（自动化，跨 NG 保留）",          done: () => ADI_chDone(13), src: () => "c13" },
	14: { key: "ds",        name: "自动维度献祭",       desc: "可献祭时自动执行 DS（IC2 奖励）",                clickId: 61,  done: () => ADI_icDone(2),  src: () => "IC2" },
	15: { key: "ipb",       name: "自动 IPB",           desc: "可买时自动购买 IPB1.1–1.4（CC5 奖励）",          clickId: 201, done: () => ADI_ccDone(5),  src: () => "CC5" },
	16: { key: "repu",      name: "自动复制升级",       desc: "可买时自动购买复制品两个升级（CC5 奖励）",       clickId: 202, done: () => ADI_ccDone(5),  src: () => "CC5" },
	17: { key: "dbNoReset", name: "DB 不重置",          desc: "DB 不再重置任何东西，购买也不扣 A8D（CC2 奖励）", clickId: 203, done: () => ADI_ccDone(2),  src: () => "CC2" },
	18: { key: "tbNoReset", name: "TB 不重置",          desc: "TB 不再重置任何东西，购买也不扣 A8D（CC3 奖励）", clickId: 204, done: () => ADI_ccDone(3),  src: () => "CC3" },
	19: { key: "gNoReset",  name: "G 不重置",           desc: "G 不再重置任何东西，购买也不扣 A8D（CC4 奖励）",  clickId: 205, done: () => ADI_ccDone(4),  src: () => "CC4" },
	20: { key: "cd",        name: "自动 CD",            desc: "可买时自动买满 CD1–CD4（永恒里程碑4 奖励）",     clickId: 206, done: () => ADI_eternityTimes().gte(7), src: () => "永恒里程碑4" },
	21: { key: "ctnb",      name: "自动 CPB",          desc: "可买时自动买满 CPB1.1–5.1（永恒里程碑4 奖励）", clickId: 207, done: () => ADI_eternityTimes().gte(7), src: () => "永恒里程碑4" },
	22: { key: "dsNoReset", name: "DS 不重置",          desc: "DS 不再重置任何东西（完成 IC2 解锁）",          clickId: 208, done: () => ADI_icDone(2),  src: () => "IC2" },
}
const ADI_AUTO_DEFS = Object.assign({}, ADI_AUTO_EXTRA)
for (let i = 1; i <= 8; i++) {
	ADI_AUTO_DEFS[i] = { key: "a" + i, name: "自动购买 A" + i + "D", desc: "每轮买满 A" + i + "D", done: () => ADI_chDone(i), src: () => "c" + i }
	ADI_AUTO_DEFS[100 + i] = { key: "i" + i, name: "自动 I" + i + "D", desc: "花 IP 买满 I" + i + "D", clickId: ADI_IC_IDS[i - 1] + 51, done: () => ADI_icDone(i), src: () => "IC" + i }
}

function ADI_autoId(n) { return ADI_AUTO_DEFS[n] ? ADI_AUTO_DEFS[n].key : "" }
function ADI_autoDone(n) { return ADI_AUTO_DEFS[n] ? ADI_AUTO_DEFS[n].done() : false }
function ADI_autoClickId(n) {
	const d = ADI_AUTO_DEFS[n]
	return (d && d.clickId !== undefined) ? d.clickId : ADI_chId(n)
}

// 完成挑战时调用：永久登记解锁（NG 清 ch 层也不会掉）
function ADI_unlockAuto(n) {
	const id = ADI_autoId(n)
	if (!id || !player.auto) return
	if (!player.auto.owned) player.auto.owned = {}
	if (!player.auto.enabled) player.auto.enabled = {}
	if (!player.auto.owned[id]) {
		player.auto.owned[id] = 1
		if (player.auto.enabled[id] === undefined) player.auto.enabled[id] = 1   // 默认开
	}
}

// 已解锁判定（纯读）：标记没写时按「挑战已完成」判定；补登记由 ADI_checkAutoUnlocks() 每 tick 做。
// 以前这里会直接调 ADI_unlockAuto 写 player.auto —— 而按钮 unlocked() 会在渲染期调这个函数。
function ADI_autoOwned(n) {
	const id = ADI_autoId(n)
	if (!id || !player.auto) return false
	if (player.auto.owned && player.auto.owned[id]) return true
	return ADI_autoDone(n)
}

// 每 tick 一次：把「挑战已完成但还没登记」的开关补进 player.auto.owned（旧存档 / 首次达成）
function ADI_checkAutoUnlocks() {
	if (!player.auto) return
	for (const key in ADI_AUTO_DEFS) {
		const n = Number(key)
		const id = ADI_autoId(n)
		if (!id) continue
		if (player.auto.owned && player.auto.owned[id]) continue
		if (ADI_autoDone(n)) ADI_unlockAuto(n)
	}
}

function ADI_autoActive(n) {
	if (!ADI_autoOwned(n)) return false
	return player.auto.enabled[ADI_autoId(n)] !== 0
}

function ADI_toggleAuto(n) {
	if (!ADI_autoOwned(n)) return
	const id = ADI_autoId(n)
	player.auto.enabled[id] = player.auto.enabled[id] === 0 ? 1 : 0
}

// 自动化开关：id 用对应挑战 id，让引擎按 3 列排版（11–13 / 21–23 / 31–33 / 41–43 / 51）
function ADI_autoClickable(n) {
	const info = ADI_AUTO_DEFS[n]
	return {
		title: info.name,
		unlocked() { return ADI_autoOwned(n) },
		canClick() { return ADI_autoOwned(n) },
		display() { return ADI_autoActive(n) ? "已开启" : "已关闭" },
		tooltip() {
			return info.desc + "<br>来源：完成 " + info.src() +
				"<br>解锁永久保留（NG 不清）；挑战倍率奖励 NG 后失效。"
		},
		onClick() { ADI_toggleAuto(n) },
		style() { return { "height": "70px", "font-size": "12px" } },
	}
}

const ADI_AUTO_INTERVAL = 0.05       // 重置类 / DS / ID 自动化的检查间隔（秒）
const ADI_AUTO_RESET_LIMIT = 1e10    // 单轮 DB/TB/G 每种最多购买次数（防死循环）

// DB/TB/G 自动买满（不重置开启时）：价格照常按 pcs 计算、买不起即停，一次性把 pcs 设到当前 A8D 能买到的最高级。
// 因为「不重置」开启时购买不扣 A8D（余额恒定），可用二分避免逐次上千次循环掉帧；与手动 buyMax 同一价格口径。
function ADI_autoResetBuyMax(id, costFn) {
	const need = ADI_c(6) ? 6 : 8
	const balance = ADI_dimAmt(need)
	const cur = ADI_pcs("a", id)
	const curN = Math.floor(typeof cur.toNumber === "function" ? cur.toNumber() : Number(cur))
	const target = ADI_freeMaxPcs((n) => costFn(n), curN, balance)
	if (target <= curN) return false
	setBuyableAmount("a", id, new Decimal(target))
	// DB 峰值追踪（C13B）：与 ADI_buyDBOnce 同源，按买满后的最终 pcs 记录
	if (id === ADI_DB_BUYABLE_ID && target > (player.a.peakDimBoost || 0)) player.a.peakDimBoost = new Decimal(target)
	updateBuyableTemp("a")
	return true
}

function ADI_autoTick(diff) {
	if (!player.a) return
	// YG 2026-12-18：IC2C 不再关闭自动购买——保留 0.2×max(1,DS次数) 秒的特殊自动献祭，
	// 但不 return，维度/Tkspd/DB/TB/G/ID/IPB/CD/CPB/RepU 自动购买照常执行。
	if (ADI_ic(2)) {
		player.a.ic2Timer = (player.a.ic2Timer || 0) + diff
		const interval = new Decimal(0.2).times(new Decimal(1).max(player.a.dsCount || 0)).toNumber()
		if (player.a.ic2Timer >= interval) {
			player.a.ic2Timer = 0
			ADI_doSacrifice()
		}
	}

	// 维度 / Tkspd 买满：每帧执行，本 tick 末尾统一刷一次 tmp（各维传 refresh=false）
	let autoBought = false
	for (let i = 1; i <= 8; i++) {
		if (ADI_autoActive(i) && ADI_buyMaxDim(i, false)) autoBought = true
	}
	if (ADI_autoActive(9) && ADI_buyMaxTs(false)) autoBought = true
	if (autoBought) updateBuyableTemp("a")

	player.a.autoTimer = (player.a.autoTimer || 0) + diff
	if (player.a.autoTimer < ADI_AUTO_INTERVAL) return
	player.a.autoTimer -= ADI_AUTO_INTERVAL

	// DB / TB / G：按 G > TB > DB 优先级。购买会重置维度（G 还清 DB/TB，TB 清 DB），高优先级买成就轮不到低优先级。
	// 「不重置」开启时购买不扣 A8D（余额恒定）：用二分一次买满到当前 A8D 买得起的最高级（价格照算、买不起停）。
	// 「不重置」关闭时每次买都重置清 A8D：仍走逐次 buyMax，买满上限防掉帧。
	const resetAuto = [
		[11, ADI_buyMaxG, 19, ADI_G_BUYABLE_ID, ADI_gCost],
		[12, ADI_buyMaxTB, 18, ADI_TB_BUYABLE_ID, ADI_tbCost],
		[10, ADI_buyMaxDB, 17, ADI_DB_BUYABLE_ID, ADI_dbCost],
	]
	for (const [id, buyMax, noResetId, buyId, costFn] of resetAuto) {
		if (!ADI_autoActive(id)) continue
		if (ADI_autoActive(noResetId)) ADI_autoResetBuyMax(buyId, costFn)
		else buyMax(ADI_AUTO_RESET_LIMIT)
	}

	// IC2B：自动 DS（可献祭时执行一次）；IC2 中已由上方特殊间隔献祭处理，跳过避免重复
	if (!ADI_ic(2) && ADI_autoActive(14) && ADI_canSacrifice()) ADI_doSacrifice()

	// IC1B–IC8B / CC5B：自动买满 ID1–ID8 与 IPB1.1–1.4。
	// 单次购买函数不刷 tmp，本 tick 结束时 inf 层只刷一次（以前是每买一次刷整层，最坏 12,000 次/帧）。
	let infBought = false
	for (let i = 1; i <= 8; i++) {
		if (ADI_autoActive(100 + i) && ADI_buyMaxId(i, false)) infBought = true
	}
	if (ADI_autoActive(15)) {
		for (let n = 1; n <= 4; n++) {
			if (ADI_buyMaxIpb(n, false)) infBought = true
		}
	}
	if (infBought) updateBuyableTemp("inf")

	// 永恒里程碑4：自动买满 CD1–CD4 与 CPB1.1–5.1（单次购买不刷 tmp，末尾统一刷一次）
	let ctnBought = false
	if (ADI_autoActive(20)) {
		for (let i = 1; i <= ADI_CD_COUNT; i++) {
			if (ADI_buyMaxCd(i, false)) ctnBought = true
		}
	}
	if (ADI_autoActive(21)) {
		for (let i = 1; i <= 5; i++) {
			if (ADI_buyMaxCPB(i, false)) ctnBought = true
		}
	}
	if (ctnBought) updateBuyableTemp("ctn")

	// CC5B：自动买满复制品两个升级（同样单次不刷，末尾刷一次 rep 层）
	if (ADI_autoActive(16)) {
		let repBought = false
		for (const id of [ADI_REP_INTERVAL_ID, ADI_REP_POWER_ID]) {
			if (ADI_buyMaxRep(id, false)) repBought = true
		}
		if (repBought) updateBuyableTemp("rep")
	}
}
