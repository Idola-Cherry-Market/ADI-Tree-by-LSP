// ADI-Tree-by-LSP（TMT 2.7 引擎，含 break_eternity 大数）
// 铁律：所有数值 / 公式由 YG 指定。这里不放任何「平衡参数」，也不从旧项目照抄数值。
// 本文件只管 mod 级配置、文件加载顺序、版本号；机制常量与计算函数在 js/layers/core.js。

const modInfo = {
	name: "ADI-Tree-by-LSP",
	id: "adi-tree-by-lsp",   // localStorage 存档 key；与旧项目（lsps-adi-tree）完全隔离
	author: "LSP",
	pointsName: "反物质",
	// 加载顺序不能乱：core（通用口径）→ 各 core-*（挑战/PU/NG/AM/Ctn/自动/无限/Rep/永恒/调试）
	// → ui-text（说明页文字）→ side（侧边栏层）→ 按树行 row1/row2/row3/row4 → tree.js 最后。
	// test/sim.js 的 LAYER_FILES 必须与此同序。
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
	num: "0.2.76",
	name: "ADI-Tree-by-LSP",
}

let changelog = `<h1>更新日志</h1><br>
说明：按内容项归并，每项只列**首次出现**与**当前形态**（中间迭代不列，完整历史见 git log）。<br>

<b>四类数量口径</b> v0.1.3：pcs（买到第几个、不进公式）/ effPcs（效果）/ pricePcs（价格）/ amt（生产）；v0.1.10 数量 = effPcs + 生产累积（不再单存）。Nerf2.1（NG2）对所有 buyable：effPcs÷(1+0.025×NG点)、pricePcs×(1+0.025×NG点)。<br>
<b>AD 维度 / Tkspd</b> v0.1.7–v0.1.9：A1D 产 AM、A(n)D→A(n−1)D、全乘 Tkspd；价格 Startcost×Basecost^pricePcs×Basescale^((pricePcs÷7)^2)，逐维常量单列（A1D–A8D 的 Basescale 3/4/6/9/13/18/24/31 v0.1.64 定）。Tkspd：MultpP 1.13 / Base 20 / Scale 3，效果 (1.13+C9B+Geffect1+PU1.2加值)×Geffect2 ^effPcs。<br>
<b>DS 维度献祭</b> v0.1.11：DSMult = (log10(献祭前 A1D 数量)÷7)^2，只乘 A8D、初值 1；清 A1D–A7D 生产累积（购买次数保留）；dsCount 仅 IC2C 自动献祭间隔（0.2×max(1,dsCount) 秒）。C8B 每次献祭生效（v0.2.38）、C8C 献祭倍率×当前^0.8（v0.2.45）。<br>
<b>DB 维度提升</b> v0.1.13：花 A8D，DBMult = 3^effPcs；价格 2+1.25×pricePcs+(0.2×pricePcs)^2；保留 DB/TB/G 次数与 dsCount。<br>
<b>TB 计数频率强化</b> v0.1.28：需 1 NG 点，效果 4×TB+10×TB^0.75（C12C 系数 −6）加在 Tkspd 有效数；价格 3+2×pricePcs+(0.4×pricePcs)^2。<br>
<b>G 星系</b> v0.1.15：花 A8D，Geffect1 = 0.015×(1+G)^1.5、Geffect2 = 1.01^G（只改 Tkspd 底数）；价格 4.1+4.5×pricePcs+(0.8×pricePcs)^2。<br>
<b>保底</b> v0.1.14：无 A1D 又买不起时，每 tick 补 AM 到 1 个 A1D 价格。<br>
<b>A0D 第零维度</b> v0.1.90：PU1.1 解锁，数量 prod0（初值 1）；自产 = 数量^0.5×全体倍率^0.5×diff，不吃 Ts，数量乘进 Ts 倍率；倍率 (DBMult×C2B×C3B×C7B×Power×PU0.1全体项×PU0.2×IU1.1×IU2.3)^0.5，IC4B 后 ^1.05，不吃 C3C/IC4C/专属倍率。<br>

<b>永久升级 PU</b> v0.1.20 首 / v0.1.26 重编号（存档 id 11/12/21/22 不变）：PU0.1 所有维度 ×(1+0.25×自己eff)^2×(1+0.1×同种8维eff和)（对 AD/ID 各自独立，v0.1.94）；PU0.2 ×(log10历史最高AM)^0.75；PU1.1 1e85 IP 解锁 A0D；PU1.2 1e320 IP、Tickspeed MultpP 加值 0.01×已购 PU 数；PU2.1 1.79e308 Rep（星系 eff +lg(Rep)/300）、PU2.2 1.79e308 EP（按 AM 反推 I1D–I3D 原价格^20 / T1D–T3D ^5000 额外 effPcs 的 2%，v0.2.69 定）。<br>
<b>新游戏 NG</b> v0.1.24：+1 NG 点、清 stat/pu/ng/auto 外所有层；门槛 v0.2.2 定逐档 [2,4,6,9]（已购 PU 数≥需求）；里程碑 NG1 解锁 inf/rep/ic 显示 + Nerf1.1/1.2/1.3 生效 + PU1.1/1.2 显示，NG2 解锁 Nerf2.1–2.4 + PU2.1/2.2（Nerf1.3 失效）。<br>
<b>Nerf</b> v0.1.26 起：Nerf1.1 AD Basecost×(5×2^序号)^NG点、Ts ×3^NG点；Nerf1.2 IP=10^(log10(AM)÷(300+20×NG点^2))；Nerf1.3 仅 NG1 星系价格 pcs×1.11；Nerf2.1 NG2 effPcs÷(1+0.025×NG)、pricePcs×(1+0.025×NG)；Nerf2.2 NG2 的 29 项 Start'=(Start×5)^1.25、Base'=(Base×49)^1.1（含 TD，v0.2.53）；Nerf2.3 NG2 AD/Ts/A0D 最终倍率 ^(1/(1+0.04×NG点))；Nerf2.4 NG2 所有 ID MultpP÷2.5。<br>
<b>重置级别框架</b> v0.2.11：AD0—DS1—Ctn2—DB3—TB4—G5—I6—E7，初始保留级别=重置级别；v0.2.16 同级保留（严格更高才清），判定 ADI_isResetBy(id,resetLevel)=resetLevel>keepLevel；侧栏四层 99。Ctn 保留级别按 CP 实时提升 100CP→TB4 / 1e10CP→G5。三种次数保留级别=所属层级（v0.2.70）。<br>

<b>无限层 I / IP</b> v0.1.27：清 AM 全部、不动挑战层，换 IP；门槛 v0.1.35 AM≥1.79e308；IP = 10^(log10(AM)÷(300+20×NG点²))×IPB1.3×IPB1.4×CtnB5.1×EU1.1，任何挑战中重置无 IP。<br>
<b>无限维度 ID</b> v0.1.36：MultpP 15..50，价格 Start×Base^price×Scale^((price÷7)^2)，效果 MultpP^eff×(lg(10+Rep))^3×PU0.1×CU3.2×EU1.1（NG2 起 MultpP÷2.5），产量 amt×IDMult 不吃 Ts；链式 ID8→…→ID1→Power，Power 效果 ADMult×max(1,power)^2.5。<br>
<b>无限升级 IPB / IU</b> IPB v0.1.37 首（1.1–1.3）、v0.2.61 增 IPB1.4（NG2，IP gain×lg(100+Power)^(0.5×eff)，价格 1e110×(1e5)^cost×4^(cost^1.25)）；IU v0.1.38 首（1.1–3.3 固定价买断），现 IU3.1 Ts 有效数+8×星系有效数、IU3.2 DB/TB/G 的 eff+0.4×(lg(10+IP))^0.4、IU2.1 AD eff+2×lg(1+无限次数)。<br>
<b>无限次数</b> v0.1.38：player.inf.times，每次无限重置 +1、IU3.3 每秒加 1%，NG 清；C13B 后本次 = 最高 DB^0.5（v0.2.51 修峰值记录）。<br>
<b>复制品 Rep</b> v0.1.41：初值 1；间隔 1.2×(1+0.01×lg(Rep)^0.5)×1.8^(lg(Rep)/500)×0.9^eff、能力 1+0.015×eff；RepU1=10^(70+10×p+(p÷7)^2)、RepU2=10^(70+5×p+0.2×(p÷7)^1.5)；倍率 (lg(10+Rep))^3 接进 ID；无限重置清数量计时、等级保留。<br>

<b>连续层 Ctn</b> v0.2.6：AM→Ctn→I，4 个独立 CD 花 CP 买；CP gain=(A8Deff^0.5)^(A8Deff^0.5)×CU1.1×CU1.2×EU1.1（CU5.1 后 0.5→0.65），门槛 A8Deff>1；CD 照 AD 价格/效果/产量口径。<br>
<b>CBuyable / CU</b> v0.2.13：5 个 CBuyable（价格随购买数增长）+ 10 个 CU（固定价买断），按组消耗 CP/Continum/Square/exponent/circle；CU5.1 改 CP gain 的 A8D 指数 0.5→0.65。<br>
<b>连续挑战 CC1–CC5</b> v0.2.21：目标 A8D 数量 2/8/15/70/500，ch/ic/cc 保留级别 6（I 层）、进出 G5 重置；CC 完成算 1 个普通完成数；奖励含 QoL 开关与 Continuum/自动购买等。<br>
<b>普通挑战 C1–C13</b> v0.1.42：目标 1.79e308，进出 fullReset，完成 B 奖励永久；C1B Startcost÷4^完成数、C10B DB 保留→TB4、C12B TB 保留→G5。<br>
<b>无限挑战 IC1–IC8</b> v0.1.51：目标 1e(308×n²)，每个完成 = 2 个额外普通完成数；v0.2.55/56 IC7/IC8 内容与目标对调定稿（IC7=1e19712、IC8=1e15092）。<br>
<b>QoL（原自动化）</b> v0.1.50：C1–C13 完成解锁开关，v0.2.15 更名 QoL（层 id 仍 auto）；Continuum 开关 v0.2.20：A1D–A8D/Ts 按当前 AM 反解 effPcs，效果 max(已购, continuum)、价格仍整数 pcs。<br>

<b>永恒层 E</b> v0.2.14：NG2 显示，EP gain = 9^(lg(IP)/300)×EU1.2(1+永恒次数)^2×EB1.1(3^(eff^0.9))，门槛 IP≥1e308；重置/保留级别 7（E 重置不清同级 ER/EC/Dlt）。EU1.1 CD/ID/CP/IP 倍率×lg(100+EP)^2、EU1.2 EPgain×(1+永恒次数)^2。<br>
<b>时间维度 TD / 碎片</b> v0.2.27 首 / v0.2.32 扩至 TD1–TD8：链式 TD8→…→TD1→碎片，花 EP、价格 Start×Base^price×Scale^((price÷7)^2)；碎片加成 Tickspeed 效果 pcs +7×(lg(10+TS))^0.85。<br>
<b>ET / ER</b> v0.2.31 永恒定理 ET、ER 严格 6×6 研究表 → v0.2.67 ET 四种购买项（AM/IP/CP/EP）实装并定价，研究效果待 YG。<br>

<b>工程 / 界面（一次性，无迭代链）</b>：v0.1.17 一键买满（v0.2.63 改批量购买、末尾统一刷 tmp）；v0.1.19 测试倍速；v0.1.24 存档导出改 UTF-8 安全 base64；v0.2.4 core 按层拆 9 个 core-*.js；v0.2.5 sim 静态防坑自检；v0.1.100–119 说明页统一紧凑清单/pre 排版（纯文案）；v0.2.66 树节点缩小、侧栏移到版本号下方；v0.2.71–74 文档与注释精简、新增创作防遗漏清单；v0.2.75 更新日志按内容项归并（每项只留首次与当前形态）；v0.2.76 CONTENT-CHECKLIST 重写为给用户用的对话模板。`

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
		adiAmFree: false,
		adiIdFree: false,
		adiDbKeepG: false,
		// Continuum 开关：玩家自选，跨所有重置保留（QoL 性质，不属于任何里程碑）
		adiContinuumOn: false,
	}
}

var displayThings = []

function isEndgame() {
	return false
}

var backgroundStyle = {}

function maxTickLength() {
	return 3600
}

// 旧存档迁移：机制逐批实装后再按需写（每次改存档结构时记得在这里补迁移）
function fixOldSave(oldVersion) {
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
