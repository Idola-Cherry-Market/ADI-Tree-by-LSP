// ADI-Tree-by-LSP（TMT 2.7 引擎，含 break_eternity 大数）
// 铁律：所有数值 / 公式由 YG 指定。这里不放任何「平衡参数」，也不从旧项目照抄数值。
// 本文件只管 mod 级配置、文件加载顺序、版本号；机制常量与计算函数在 js/layers/core.js。

const modInfo = {
	name: "ADI-Tree-by-LSP",
	id: "adi-tree-by-lsp",   // localStorage 存档 key；与旧项目（lsps-adi-tree）完全隔离
	author: "LSP",
	pointsName: "反物质",
	// 加载顺序不能乱：core（通用口径）→ 各 core-*（挑战/PU/NG/AM/Ctn/自动/无限/Rep/永恒/ER/Dlt/调试）
	// → ui-text（说明页文字）→ side（侧边栏层）→ 按树行 row1/row2/row3/row4 → tree.js 最后。
	// test/harness.js 的 LAYER_FILES 必须与此同序。
	modFiles: [
		"layers/core.js",
		"layers/core-challenges.js",
		"layers/core-pu.js",
		"layers/core-ng.js",
		"layers/core-a.js",
		"layers/core-ctn.js",
		"layers/core-auto.js",
		"layers/core-inf.js",
		"layers/core-rep.js",
		"layers/core-eternity.js",
		"layers/core-er.js",
		"layers/core-dlt.js",
		"layers/core-stat.js",
		"layers/ui-text.js",
		"layers/side.js",
		"layers/row1.js",
		"layers/row2.js",
		"layers/row3.js",
		"layers/row4.js",
		"tree.js",
	],

	discordName: "",
	discordLink: "",
	initialStartPoints: new Decimal(10),
	offlineLimit: 1,
}

let VERSION = {
	// 与 git tag 同步；YG 未指定版本号时每次对话只递增最后一位
	num: "2.2.11",
	name: "ADI-Tree-by-LSP",
}

let winText = `待 YG 给定。`

// 副作用函数清单：不在引擎 activeFunctions 白名单里的函数必须登记在此，否则会被每 tick 误调
var doNotCallTheseFunctionsEveryTick = []

function getStartPoints() {
	return new Decimal(modInfo.initialStartPoints)
}

function canGenPoints() {
	return true
}

// 主资源产量。由 core.js 提供 ADI_pointGen()；未实现时返回 0（骨架阶段不产出）
function getPointGen() {
	if (typeof ADI_pointGen !== "function") return new Decimal(0)
	return ADI_pointGen()
}

function addedPlayerData() {
	// player 根字段（不属于任何层 → 任何 layerDataReset 都不会清）
	// maxPoints = 历史最高反物质：PU1.2 的效果读它，统计页展示它；只涨不跌
	// ⚠️ 要写成 Decimal，getStartPlayer → fixSave → fixData 才会在读档时把字符串转回 Decimal
	return {
		maxPoints: new Decimal(0),
		// 免费购买里程碑的达成标记：一旦达成一次就锁存（跨本层重置保留），只在更高层重置时清除。
		// adiAmFree：a 层「反物质 > 1.79e308 → AD/Ts 免费」，在 inf 无限重置 / NG 重置时清。
		// adiIdFree：inf 层「IP > 1e1000 → ID 免费」，只在 NG 重置时清。
		// adiDbKeepG：inf 层里程碑「DB 购买数达到 75 → DB 保留级别提高到 G」，跨 TB/星系/无限重置保留，只在 NG/E 重置时清。
		// adiInfRowUnlocked / adiERowUnlocked：本次 NG 内「层级行首次达到显示门槛」的锁存标记；只在 NG 重置时清。
		adiAmFree: false,
		adiIdFree: false,
		adiDbKeepG: false,
		adiInfRowUnlocked: false,
		adiERowUnlocked: false,
		// Continuum 开关：玩家自选，跨所有重置保留（QoL 性质，不属于任何里程碑）
		adiContinuumOn: false,
	}
}

// 引擎 overlay-head 原生钩子：渲染在顶端反物质/每秒产量下方
var displayThings = ["QQ: 226885014"]

function isEndgame() {
	return false
}

var backgroundStyle = {}

function maxTickLength() {
	return 3600
}

// 旧存档迁移：机制逐批实装后再按需写（每次改存档结构时记得在这里补迁移）
function fixOldSave(oldVersion) {
	// v2.1.8：ID 数量口径统一为「effPcs + 生产累积」，旧存档的 idAmtN 是总数量。
	// 迁移时扣掉当前的 effPcs，剩下的部分即为生产累积；新字段 idProd1..8 由 startData 提供。
	if (player && player.inf) {
		for (let i = 1; i <= 8; i++) {
			const legacyIdAmt = player.inf["idAmt" + i]
			if (legacyIdAmt === undefined) continue
			const eff = (typeof ADI_effPcs === "function")
				? ADI_effPcs("inf", 20 + i)
				: new Decimal(0)
			player.inf["idProd" + i] = new Decimal(legacyIdAmt).sub(eff).max(0)
			delete player.inf["idAmt" + i]
		}
	}
	// v0.1.33：NG 点从自定义字段 player.ng.ngPoints 迁到 ng 层原生资源 player.ng.points。
	// 新存档的 startData 已有 points；旧存档只有 ngPoints → 搬过去并删旧字段，避免两处并存。
	if (player && player.ng) {
		if (player.ng.points === undefined && player.ng.ngPoints !== undefined) {
			player.ng.points = new Decimal(player.ng.ngPoints)
		}
		delete player.ng.ngPoints
	}
	// 挑战 ID 改为 3+3+3+3+1：旧 51(c12)→43，旧 52(c13)→51
	if (player && player.ch && player.ch.challenges) {
		const c = player.ch.challenges
		if (c[51] !== undefined && c[43] === undefined) { c[43] = c[51]; delete c[51] }
		if (c[52] !== undefined) { if (c[51] === undefined) c[51] = c[52]; delete c[52] }
		if (player.ch.activeChallenge === 51) player.ch.activeChallenge = 43
		else if (player.ch.activeChallenge === 52) player.ch.activeChallenge = 51
	}
}
