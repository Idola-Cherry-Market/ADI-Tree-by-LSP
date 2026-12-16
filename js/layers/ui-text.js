/* ui-text.js —— 各层「说明」页公式文字（modFiles 第 2 项，层定义 tabFormat 引用）
 * 函数名 ADI_ui_text_<层id>() → HTML 串；外层包 <div class="side-note">（防 flex 列撑开裁字）。
 * 写法：一条一行 `机制名 = 公式`，只放公式 / 数值 / 条件，不写解释性说明（为什么、会怎样、注意事项）。
 * 口径细则见 docs-ai/GAME-MECHANICS.md §1。下面 9 个说明页统一用 ADI_NOTE_PRE_STYLE。
 */
const ADI_NOTE_PRE_STYLE = "white-space:pre-wrap;overflow-wrap:break-word;text-align:left;font-family:Consolas,Monaco,monospace;font-size:15px;line-height:1.45;margin:0;padding:0;";

function ADI_noteBox(lines, preStyle) {
	return '<div class="side-note"><pre' + (preStyle ? ' style="' + ADI_NOTE_PRE_STYLE + '"' : '') + '>' +
		lines.join("\n") + '</pre></div>'
}

function ADI_ui_text_stat() {
	return ADI_noteBox(
		[
			"只有和PU相关的量永远不会重置",
		], true)
}

function ADI_ui_text_auto() {
	return ADI_noteBox(
		[
			"QoL（Quality of Life）：",
			"QoL 解锁后永不重置。",
			"买满：任意 Buyable 按住 Shift + 点击可一键买满；",
			"M 键/按钮买满全部维度+Tkspd",
			"",
			"扣费只算最贵的一次（最后一级价格），前面各级累计忽略不计",
			"免费状态不扣费但仍需买得起",
			"",
			"执行频率：",
			"维度 / Tkspd：每帧买满",
			"重置类 / DS / ID：每 0.05 秒一轮；单轮每种上限 1000 次",
			"DB / TB / G 顺序：G > TB > DB",
			"",
			"Continuum：effPcs = max(已购, 当前反物质反解 pcs)",
			"价格与购买仍按整数 pcs；A0D 不受影响",
		], true)
}
function ADI_ui_text_ng() {
	return ADI_noteBox(
		[
			"新游戏（NG）：",
			"重置要求：购买当前所有PU",
			"",
			"已有新内容：",
			"计数频率提升（TB）",
			"无限层级（I）",
			"复制品（Rep）",
			"无限挑战（IC）",
			"",
			"已有Nerf：",
			"Nerf1.1：AD Basecost × (5 × 2^维度序号)^(NG点)",
			"　　　　  Ts Basecost × 3^(NG点)",
			"Nerf1.2：IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点^2))",
			"Nerf1.3：星系 costPcs ×1.08",
			"Nerf2.1：Nerf1.3 失效",
			"　所有 buyable 的 effpcs ÷ (1 + 0.025 × NG点)",
			"　所有 buyable 的 costPcs × (1 + 0.025 × NG点)",
			"Nerf2.2：AD/ID/CD/TD/Tickspeed 的",
			"　Startcost' = (Startcost × 5)^1.25",
			"　Basecost' = (Basecost × 49)^1.1",
			"Nerf2.3：AD / Tickspeed / A0D 最终倍率 ^(1/(1+0.04×NG点))",
			"Nerf2.4：所有 ID 的 MultpP ÷2.5",
		], true)
}
function ADI_ui_text_pu() {
	return ADI_noteBox(
		[
			"永久升级（PU）：",
			"PU0.1 维度自强：效果 = (1 + 0.25 × 自己的effpcs)^2 × (1 + 0.1 × 同种维度effpcs总和)",
			"　对 A0D–A8D 与 I1D–I8D 分别生效",
			"PU0.2 历史之力：效果 = (log10(maxPoints))^0.75",
			"PU1.1 第零维度：解锁 A0D",
			"　产量 = A0D数量^0.5 × A0D倍率；Tickspeed × A0D数量",
			"　A0D倍率 = (DBMult × C2B × C3B × C7B × Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.3",
			"　　^ IC4B（^1.05）",
			"PU1.2：星系第二效果底数 +0.003×PU数量，价格 1.79e308IP",
			"PU2.1　星系effpcs + log10(Replicanti)^0.5 / 10，价格 1.79e308 Replicanti",
			"PU2.2　按AM额外获得 I1D–I3D（原价格^20）",
			"　　　 / T1D–T3D（原价格^5000）的effpcs的2%，价格 1.79e308 EP",
		], true)
}

function ADI_ui_text_ctn() {
	return ADI_noteBox(
		[
			"连续（Ctn）：",
			"CPgain = (A8D effPcs^(0.5+ CU5.1)) ^ (A8D effPcs^(0.5+ CU5.1))",
			"　× CU1.1 × CU1.2 × EU1.1 × IU1.4",
			"IU1.4（价格 123 IP）：CD 倍率与 CPgain 也 × IU1.1 效果 = (log10(10 + 4×游玩分钟))^2",
			"重置条件：A8D effPcs > 1",
			"",
			"连续次数：连续重置获得 1×CU2.1",
			"Ctn 购买项 / 升级：",
			"    CPB1.1 效果：所有CD MultpP +0.2×effPcs^0.75；",
			"    价格：240^costPcs × 625^((costPcs/7)^2) CP",
			"    CPB2.1 效果：ADMult×(log10(20+当前AM)^0.5 × lg(20+Continum))^effPcs；",
			"    价格：25^costPcs × 8^((costPcs/7)²) Continum",
			"    CPB3.1 效果：TsMultpP +0.01×effPcs×(log(Square))^0.5；",
			"    价格：125^costPcs × 1800^((costPcs/7)^2) Square",
			"    CPB4.1 效果：所有CD倍率=[lg(100+CP)×∏lg(100+resi)]^(0.4×effPcs)；",
			"    价格：1e6^costPcs × 3000^((costPcs/7)^2) Exponent",
			"    CPB5.1 效果：IPgain×Circle^(0.2×effPcs^0.5)；",
			"    价格：450^costPcs × 810^((costPcs/7)²) Circle",
			"    CU1.1：CP×(1+0.2×次数)^4",
			"    CU1.2：CP×1.2^(ΣCBuyable effPcs + ΣCD effPcs)",
			"    CU2.1：次数×A8D effPcs^0.75",
			"    CU2.2：TB第二效果的系数+3",
			"    CU3.1：TIckspeed Basecost÷9",
			"    CU3.2：IDMult×TsEffPcs^(0.5+0.02星系)",
			"    CU4.1：ADcost^0.98；",
			"    CU4.2：复制能力+0.03×(lg(100+Exponent))^0.75",
			"    CU5.1：CP公式A8D指数0.5→0.6；",
			"    CU5.2：星系效果2底数+0.005",
			"",
			"连续维度 CD1–CD4：",
			"CD1 虚数 i：MultpP 1.25 / Start 1 / Base 25 / Scale 5 → Continum",
			"CD2 根号 2：MultpP √2 / Start 128 / Base 300 / Scale 9 → Square",
			"CD3 自然对数 e：MultpP e / Start 5000 / Base 2560 / Scale 36 → Exponent",
			"CD4 圆周率 π：MultpP π / Start 2e5 / Base 2e5 / Scale 100 → Circle",
			"CDcost = Startcost × Basecost^costPcs × Basescale^((costPcs/7)^2)",
			"CD效果 = (MultpP + CPB1.1)^effPcs × CPB4.1 × EU1.1 × IU1.4；",
			"产量 = amt × 效果（amt = effPcs）",
		], true)
}
function ADI_ui_text_cc() {
	return ADI_noteBox(
		[
			"连续挑战（CC）：保留级别 = 无限；进出重置级别 = 星系(5)",
			"目标均为 A8D 数量",
			"",
			"CC1C：A1D–A8D 效果购买数 ^0.6",
			"CC1B：解锁 AD/Ts 的 Continuum；AD 按前一维度数量获得额外 effPcs（价格公式同 AM，此方式 costPcs×5）",
			"CC2C：DB 只加成 DS",
			"CC2B：QoL「DB 不重置」开关；DB 的基础倍率 +1",
			"CC3C：Tickspeed 效果数量 ÷5",
			"CC3B：QoL「TB 不重置」开关；TB 第二效果指数 +0.05",
			"CC4C：星系有效数量 ×lg(10+CP) 后 ^0.25",
			"CC4B：QoL「G 不重置」开关；Ctn 保留级别提高到无限",
			"连续维度产量 ×Tickspeed效果数量^(1+星系×0.025)",
			"CC5C：计算加成时的复制品数量 ^0.2；IPB 与 ID 效果数量 ×0.25",
			"CC5B：自动购买 IPB 和复制品升级；ID Basecost^0.9",
		], true)
}
function ADI_ui_text_e() {
	return ADI_noteBox(
		[
			"永恒（Eternity / E）：",
			"EP gain = 9^(lg(IP)/300) × EU1.2 × EPB1.1；门槛 IP ≥ 1e308",
			"重置级别 / 保留级别：永恒；",
			"永恒次数（初值 0）：每次 E 重置 +1；保留级别为永恒",
			"时间碎片：Tickspeed 效果 pcs + 7×(lg(10+碎片))^0.85，保留级别为永恒",
			"时间维度 TD1–TD8：链式生产 TD8→…→TD1→碎片；",
			"TD Cost = (Start * Nerf2.2)",
			"    ×(Basecost * Nerf2.2)^pcs",
			"    ×Scale^((pcs/7)^2) EP",
			"TD Mult = MultpP^effPcs × EU2.2",
			"各TD的Startcost/Basecost/Basescale/MultpP",
			"    T1D 10/5/2/3    T2D 32/16/4/4",
			"　T3D 500/125/10/5    T4D 1e4/2.7e3/32/6",
			"　T5D 1e7/1e4/100/7    T6D 1e12/1e10/625/8",
			"    T7D 1e25/1e15/5000/9    T8D 1e50/1e20/1e5/10",
			"EU1.1：CD倍率/ID倍率/CP/IP×lg(50+当前EP)^3；",
			"EU1.2：EPgain×(1+0.5×永恒次数)^3",
			"EU1.3：A8D effPcs +3×按当前IP反解的原价格购买数；",
			"EU2.1：永恒次数获取×lg(100+无限次数)",
			"EU2.2：TD倍率×游玩时间(h)×永恒次数",
			"EU2.3：Inf Buyable pcs+(lg(100+EP))^0.75",
			"EPB1.1：EPgain×3^(effPcs^0.9)，cost= 25^costPcs × 13^((costPcs÷7)^1.5)",
			"EPB1.2：IPB1.3底数+0.05×effPcs^0.5，cost= 50^costPcs × 1e4^((costPcs÷7)^2)",
			"EPB1.3：Time Shards效果系数×(1+0.05×effPcs)，cost= 10^(2.5×costPcs + 2^(costPcs÷7))",
		], true)
}
function ADI_ui_text_er() {
	return ADI_noteBox(
		[
			"永恒研究（ER）：",
			"研究价格 = 基础价 + EC加价 + ERpcs×(0.25 + 0.01×ERpcs)，",
			"EC加价：在 EC 中时每个ER价格 + (2 + 0.5×EC序号)",
			"表1（行增强列，30 节点）：",
			"ER1.1.1：所有的价格超增长由(costpcs/7)改为(costpcs/8)，标价 1 ET",
			"ER1.1.2：A8D effPcs ×1.1，标价 2 ET",
			"ER1.1.3：连续维度 MultpP ×5，标价 5 ET",
			"ER1.1.4：IPgain 中 NG 点系数 −8，标价 8 ET",
			"ER1.1.5：EPB1.1 效果底数 +0.6，标价 12 ET",
			"ER1.2.1：DS gain ×(A8D effPcs)^(2*DB购买数^1.25)，标价 3 ET",
			"ER1.3.1：DB Basescale*0.8，标价 4 ET",
			"ER1.4.1：TB Basescale*0.8，标价 5 ET",
			"ER1.5.1：G 第二效果底数 +0.01，标价 10 ET",
			"ER1.6.1：复制能力*7.5，最终值 ^2，标价 15 ET",
			"ER1.2.2：A1D–A7D 倍率 ×DSMult^0.06，标价 6 ET",
			"ER1.2.3：连续维度 Mult ×(lg(1e100+DSMult))^8，标价 8 ET",
			"ER1.2.4：ID MultpP*(log(1e100+DSmult))^0.5，标价 14 ET",
			"ER1.2.5：TD MultpP*(2*log10(log10(1e100+DSMult)))，标价 20 ET",
			"ER1.3.2：DBMult 以^2的效果对 Tickspeed 生效，标价 7 ET",
			"ER1.3.3：CD和CPB effpcs +0.12*DB effpcs^0.5，标价 12 ET",
			"ER1.3.4：IPgain ×18^DB，标价 18 ET",
			"ER1.3.5：DB有效数量^0.5对应的倍率对TD生效，标价 24 ET",
			"ER1.4.2：所有 AD effPcs +1×TB有效数量，标价 10 ET",
			"ER1.4.3：CPgain ×15^TB，标价 15 ET",
			"ER1.4.4：Inf PWR 指数 +0.1×TB^0.33，标价 27 ET",
			"ER1.4.5：Time Shards 系数 + TB^0.33，标价 38 ET",
			"ER1.5.2：Tickspeed effPcs +32*星系有效数量，标价 16 ET",
			"ER1.5.3：0.21*G 有效数量个 Tickspeed 对 CD 生效，标价 21 ET",
			"ER1.5.4：复制品升级 effPcs +0.3×星系有效数量，标价 30 ET",
			"ER1.5.5：EPgain ×1.4^星系有效数量，标价 40 ET",
			"ER1.6.2：ADcost ÷ Rep^18，标价 18 ET",
			"ER1.6.3：CPgain公式中的A8D+0.5×(lg复制品)^0.5，标价 25 ET",
			"ER1.6.4：复制品提供的ID倍率 * 复制品 ^0.012，标价 60 ET",
			"ER1.6.5：EPgain ×(lg(Rep))^7.8，标价 78 ET",
			"表2（表1 转置，30 节点）：",
			"ER2.1.1：无限次数获取*星系数量，标价 2 ET",
			"ER2.1.2：DSMult ^1.3，标价 3 ET",
			"ER2.1.3：DBMult ^2.5，标价 5 ET",
			"ER2.1.4：TB 第一效果系数 +3，标价 10 ET",
			"ER2.1.5：G Basescale*0.8，标价 12 ET",
			"ER2.1.6：复制速度 ×2880，标价 14 ET",
			"ER2.2.1：Tickspeed effPcs ×1.16，标价 4 ET",
			"ER2.3.1：连续升级所有 log10() ×3，标价 6 ET",
			"ER2.4.1：IDMultpP ×75，标价 8 ET",
			"ER2.5.1：EPgain ×(2+ER购买数)^3，标价 9 ET",
			"ER2.2.2：DSMult ×(A2D–A7D 数量连乘)^0.002，标价 6 ET",
			"ER2.3.2：DSMult ×(Ctn 五资源连乘)^5，标价 7 ET",
			"ER2.4.2：Inf PWR的倍率^6.5对DS生效，标价 13 ET",
			"ER2.5.2：DSMult × T1Damt^(0.18*log(10+Time Shards转换的Tickspeed effpcs))，标价 18 ET",
			"ER2.2.3：DB MultpP × (Tickspeed 每级效果)^1.2，标价 8 ET",
			"ER2.3.3：DB 有效购买数+0.25*log(100+CP)，标价 11 ET",
			"ER2.4.3：DB Startcost −2*lg(10+IP)^0.8，标价 16 ET",
			"ER2.5.3：DB 有效购买数 +lg(1e16+EP)^0.75，标价 25 ET",
			"ER2.2.4：TB Startcost − 1.6*Tickspeed effPcs^0.75，标价 16 ET",
			"ER2.3.4：TB 第二效果系数 +CPB总有效购买数^0.5，标价 18 ET",
			"ER2.4.4：IU1.3/2.1/3.2 对 TB 再生效一次，标价 20 ET",
			"ER2.5.4：TB effPcs +lg(1e10+EP)，标价 33 ET",
			"ER2.2.5：G 第一效果指数 +0.02×lg(lg(1e10+AM))，标价 17 ET",
			"ER2.3.5：G Startcost −2×所有CD有效购买数总和，标价 22 ET",
			"ER2.4.5：G 有效数量 +3.5*lg(10+无限次数)，标价 35 ET",
			"ER2.5.5：G 第二效果底数 +0.005×EPB有效数量总和^0.25，标价 50 ET",
			"ER2.2.6：复制速度 ×Tickspeed有效数量^2.75，标价 21 ET",
			"ER2.3.6：RepU价格/(Ctn5种资源乘积)^3，标价 30 ET",
			"ER2.4.6：复制能力和复制速度 *49^(Inf PWR 指数)，标价 49 ET",
			"ER2.5.6：RepU 价格 ÷ EP^69，标价 69 ET",
			"主页 13 组 ER 预设：常规 / EC1–EC11 / Dlt，每组「保存预设」「读取预设」；读取时 ET 不足则按标价从便宜到贵买",
			"进出 EC / Dlt 自动切预设：进入前存常规、进入后读自己场景；退出前存自己场景、退出后读常规",
			"主页「重置永恒研究」按钮：清空当前场景 ER 并返还 ET，同时执行一次无收益永恒",
			"永恒定理（ET）：在主页通过下方 4 种购买项获得",
			"ET←AM：1e((16000+8000×costPcs/7)×costPcs)；",
			"ET←IP：1e((60+20×costPcs/7)×costPcs)",
			"ET←CP：1e((25+8×costPcs/7)×costPcs)；",
			"ET←EP：3^(2×(costPcs/7)^1.5)",
		], true)
}
function ADI_ui_text_ec() {
	return ADI_noteBox(
		[
			"永恒挑战（EC）：",
			"目标 1.79e308 IP；所有挑战在IP达到1.79e308后开始记录",
			"进入和退出挑战的重置级别为永恒。",
			"",
			"EC1C：ADMultpP ^0.1；Tickspeed 每级倍率^0.1",
			"EC1B：所有 AD 的 MultpP  ×(lg(挑战内最高 A1D 倍率))^0.5",
			"EC2C：强制每 tick 献祭 ；所有来源于 DSMult 的效果反转：",
			"乘→除、加→减、乘方^x→^(1/x)",
			"EC2B：DSMult×(1.25*A8D)^(1.25*A8D)",
			"EC3C：连续层 5 种资源（CP + res1–4）计算加成时 ^0.05；连续点 = root^(root×0.6)",
			"EC3B：连续维度 Mult ×(挑战中最高连续点)^0.25",
			"EC4C：DB Basescale×20；",
			"EC4B：DB 有效购买数 +挑战内最高有效购买数×1.5",
			"EC5C：最终 IDMult^0.1；IPB1.1–1.4 的 effPcs ×0.1",
			"EC5B：ID 和 IPB effPcs +3×(lg(挑战内最高IP))^0.5",
			"EC6C：TB Basescale×10；",
			"EC6B：TB 有效购买数 +挑战内最高有效购买数×1.5",
			"EC7C：TDMult^0.05",
			"EC7B：TDMult ×8^((lg(挑战内最高Tickspeed倍率))^0.5/50)",
			"EC8B：G 有效购买数 +挑战内最高有效购买数×1.5",
			"EC8C：星系 Basescale ×5（规模与价格提高）",
			"EC9C：A/I/T 各第6–8维倍率=0，所有维度倍率^0.5",
			"EC9B：四类维度每维 effPcs + 该维挑战内最高 effPcs×0.1",
			"EC10C：RepU 价格 pcs×2 且价格^3；复制速度^0.5、复制能力^0.5",
			"EC10B：RepU  effPcs + 该维挑战内最高 effPcs×0.25",
			"EC11C：所有维度倍率 = min(原倍率, (lg原倍率)^5 × 原倍率^0.2)",
			"EC11B：每维倍率 ×(该维挑战内最高倍率)^0.25（削弱后实际值）",
			"—— 峰值（须在挑战内达到永恒要求 IP≥1e308 后才记录；历史最高，进出/重开不清零）——",
		].concat(ADI_ecPeakLines()), true)
}
function ADI_ecPeakLines() {
	const pick = function (k, d) {
		return (typeof player !== "undefined" && player.ec && player.ec[k] !== undefined)
			? new Decimal(player.ec[k]) : new Decimal(d)
	}
	const rows = [
		"EC1 A1D 倍率峰值：" + format(pick("peakA1D", 1)),
		"EC2 A8D 数量峰值：" + format(pick("peakA8D", 0)),
		"EC3 连续点峰值：" + format(pick("peakCP", 0)),
		"EC4 DB 有效购买数峰值：" + format(pick("peakDbPcs", 0)),
		"EC5 IP 峰值：" + format(pick("peakIP", 0)),
		"EC6 TB 有效购买数峰值：" + format(pick("peakTbPcs", 0)),
		"EC7 Tickspeed 最终倍率峰值：" + format(pick("peakTsMult", 1)),
		"EC8 G 有效购买数峰值：" + format(pick("peakGPcs", 0)),
	]
	const dump = function (store, label) {
		const o = (typeof player !== "undefined" && player.ec && player.ec[store]) ? player.ec[store] : {}
		const keys = Object.keys(o)
		let best = null
		for (const k of keys) {
			const v = new Decimal(o[k])
			if (best === null || v.gt(best.v)) best = { k: k, v: v }
		}
		return label + "：" + keys.length + " 项已记录" + (best ? "（最高 " + best.k + " = " + format(best.v) + "）" : "")
	}
	rows.push(dump("peakEffPcs", "EC9B 每维 effPcs 峰值"))
	rows.push(dump("peakRepEff", "EC10B RepU effPcs 峰值"))
	rows.push(dump("peakDimMult", "EC11B 每维倍率峰值"))
	return rows
}

function ADI_ui_text_dlt() {
	return ADI_noteBox(
		[
			"时间膨胀（Dlt）：",
			"进入和退出的重置级别为永恒，保留级别为永恒；",
			"膨胀中：所有维度倍率、Tickspeed、IP/CP/EP gain由 10^x 变 10^(x^0.8)；",
			"DP = 5^((lg EPgain)/20)；",
			"dt（dilated time）：Dlt 内每秒生产=DP×2^(dtB1.2)×U1.3；",
			"dtB1.1：DPgain ×3^effPcs，cost=25^costpcs×3^((costPcs/7)²)",
			"dtB1.2：dt 生产 ×2^effPcs，cost=10^costpcs×2^((costPcs/7)²)",
			"dtB1.3：星系有效pcs +(1+0.05×effPcs)×(lg(最高dt))^0.85，cost=1024^((costPcs/7)^1.5)",
			"DltU1.1：ADMult ×dt^600（Dlt 内 dt^4000）",
			"DltU1.2：ET总数 +lg(峰值dt)",
			"DltU1.3：dt 生产 ×TD 总有效购买数",
			"DltU2.1：Dlt 内 AD倍率与 Tickspeed倍率 ^1.1",
			"DltU2.2：IPgain ×dt^50（Dlt 内 dt^200）",
			"DltU2.3：DB/TB/G Basescale ×0.9",
		], true)
}
function ADI_ui_text_a() {
	return ADI_noteBox(
		[
		"反物质（AM）：",
		"pcs = 购买数；costPcs = 价格购买数；effpcs = 有效购买数；amt = 数量",
		"按钮「有效购买数」= effPcs ",
		"",
		"当前重置/保留级别：反物质——维度献祭——连续——维度提升——计数频率提升——星系——无限——永恒——NG/PU/Stat/QoL",
		"触发对应级别重置时，重置保留级别小于重置级别的内容",
		"",
		"AD effpcs =（0 + ADpcs + IU2.1 + ER1.4.2 + CC1B）",
		"　× C1C × C7C × ER1.1.2",
		"　× CC1C ÷ Nerf2.1",
		"AD costPcs =（0 + ADpcs）",
		"　× C5C × Nerf2.1",
		"AD amt =（0 + AD effpcs + 上一维度生产amt）",
		"　^ C1C ^ C7C",
		"",
		"AD MultpP Base：2.125 / 2.25 / 2.375 / 2.5 / 2.625 / 2.75 / 2.875 / 3",
		"ADMultpP =（(Base + C4B）",
		"　× IPB1.2）",
		"　^ C4C",
		"AD Mult = （1",
		"　× MultpP ^ effpcs",
		"　× DBMult × ER1.2.2 × DSMult（仅 A8D）",
		"　× PU0.1 × PU0.2 × Inf PWR　× IU1.1　× IU2.3",
		"　× C2C × C2B × C3C × C3B",
		"　× C6C × C7B × C13C",
		"　× IC8C × CPB2.1）",
		"　^ IC4C ^ IC4B",
		"",
		"各 AD Startcost / Basecost / Basescale：",
		"A1D 10 / 1e2 / 3　　A2D 100 / 1e3 / 4",
		"A3D 1e4 / 1e4 / 6　　A4D 1e7 / 1e6 / 9",
		"A5D 1e11 / 1e9 / 13　A6D 1e15 / 1e12 / 18",
		"A7D 1e20 / 1e15 / 24　A8D 1e25 / 1e20 / 31",
		"AD Costformula = Startcost",
		"　× (Basecost * C5B × Nerf1.1 × Nerf2.2) ^ costPcs",
		"　× Basescale ^ ((costPcs / 7)^2)",
		"AD Cost = (1",
		"　× Costformula × C1B",
		"　× IU1.2 × C10C",
		"　÷ ER1.6.2)　^ CU4.1(^0.98)",
		"Continuum：effPcs = max(已购, 当前AM反解pcs)；价格/购买仍整数",
		"",
		"DSMult = (1",
		"　× (log10(A1Damt) ÷ 7)^2",
		"　× IC2C × IC2B × CC2C",
		"　× ER1.2.1 × C8B",
		"    × ER2.2.2 × ER2.3.2 × ER2.4.2 × ER2.5.2",
		"　× C8C)",
		"    ^ ER2.1.2 ",
		"DBBase = (3 + CC2B)",
		"    × IPB1.1",
		"DB effpcs =（0 + pcs + IU3.2 + ER2.3.3 + ER2.5.3）",
		"　× IC2C × IC7C × IC5B",
		"　÷ Nerf2.1",
		"DB costPcs =（0 + pcs )× IC5C × Nerf2.1",
		"DBMult = ((Base× ER2.2.3) ^ effpcs) ",
		"　^ ER2.1.3",
		"",
		"TB effpcs =（0 + pcs + IU3.2 + ER2.4.4 + ER2.5.4)",
		"　× IC2C × IC5B * C9C",
		"　÷ Nerf2.1",
		"TB costPcs =（0 + pcs）× IC5C × Nerf2.1",
		"TBeffect1 =（4 + IU1.3 + ER2.1.4）× effpcs × C12C",
		"TBeffect2 =（10 + C12C + CU2.2 + ER2.3.4）× effpcs ^0.75",
		"",
		"G effpcs =(0 + pcs + IU3.2 + ER2.4.5 +PU1.1）",
		"　× IC2C × IC5B × CC4C × C11C",
		"　÷ Nerf2.1 ) ^CC4C",
		"G costPcs =（0 + pcs）× IC5C × Nerf1.3 × Nerf2.1",
		"Geffect1 =（0.02 + C11B )× (1 + effpcs)^(1.25 + ER2.2.5)",
		"Geffect2 =（1.01 + IC3B + CU5.2 + ER1.5.1 + ER2.5.5 + PU1.2）^ effpcs",
		"",
		"DB/TB/G Costformula =（Startcost  −ER2.4.3 −ER2.2.4 −ER2.3.5",
		"    + Basecost × costPcs",
		"    + (Basescale × costPcs/7)^2）",
		"　× C6B × C6C",
		"Startcost：DB −ER2.4.3／TB −ER2.2.4／G −ER2.3.5",
		"Basescale ×0.8：DB ER1.3.1／TB ER1.4.1／G ER2.1.5",
		"Startcost / Basecost / Basescale：DB 2 / 1.25 / 1.5　TB 3 / 2 / 3　G 4 / 4.5 / 6",
		"",
		"Tkspd_upg_effect =（1.13 + C9B + CPB3.1 + Geffect1）× Geffect2",
		"　× IC3C",
		"Ts effpcs =（（（0 + Tspcs）÷ Nerf2.1 + TBeffect1 + TBeffect2 + IU3.1 + 时间碎片 + ER2.5.2(32×G)）",
		"　× C9C × ER2.2.1(×1.16) ÷ CC3C(÷5)）",
		"　^ IC3C",
		"TsMult = Tkspd_upg_effect ^ Ts effpcs",
		"　× IU2.2 × A0Damt × ER1.3.2(DBMult^2)",
		"TsCost = 1 × (20 × Nerf1.1 ÷ CU3.1)^costPcs × 3^((costPcs / 7)^2)",
		"",
		"A0D倍率 = (DBMult × C2B × C3B × C7B × Inf Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.3",
		"　^ IC4B",
		"保底：没有 A1D 且买不起 A1D 时，补到 1 个 A1D 的价格",
		], true)
}

function ADI_ui_text_ch() {
	return ADI_noteBox(
		[
			"普通挑战（C） ：",
			"挑战进入和退出的重置级别为无限。",
			"CnC = 进行中限制；CnB = 完成奖励",
			"",
			"C1C：A1D amt ^0.66、effpcs ×0.66",
			"C1B：自动 A1D；AD Startcost ÷ 10^完成数",
			"C2C：AD Mult ÷ 7^序号",
			"C2B：自动 A2D；AD Mult × (1+DB×0.2)×(1+TB×0.5)×(1+G)",
			"C3C：买入后 c3Penalty = min(1, 0.001+0.001×距上次买入秒数)",
			"C3B：自动 A3D；AD Mult × (1+0.1×本次无限秒数)",
			"C4C：MultpP ^0.25",
			"C4B：自动 A4D；初始的AD MultpP变为3",
			"C5C：AD costPcs ×1.4",
			"C5B：自动 A5D；AD Basecost ×0.8",
			"C6C：A7D/A8D Mult → 0；DB/TB/G 改吃 A6D 且价格 ×1.5",
			"C6B：自动 A6D；DB/TB/G Basecost ×0.95",
			"C7C：奇数维 amt ^0.75、effpcs ×0.75",
			"C7B：自动 A7D；AD Mult × (Π(n=0..8) log10(100+AnD数量))^0.25",
			"C8C：DB/TB/G 失效；献祭 = 本次倍率 × 当前倍率^0.9；清 A1D–A8D pcs + 生产累积",
			"C8B：自动 A8D；献祭倍率 × (1+献祭前 A8D amt)^3",
			"C9C：Ts effpcs ×0.5（不取整）",
			"C9B：自动 Ts；Ts MultpP +0.01",
			"C10C：DB 效果失效；AD Cost ÷ DBMult",
			"C10B：自动 DB；DB 保留级别提高到 TB(4)",
			"C11C：星系 effpcs ×0.2（进 Geffect）",
			"C11B：自动 G；Geffect1 系数 +0.005",
			"C12C：TBeffect1 → 0、TBeffect2 系数 −6",
			"C12B：自动 TB；TB 保留级别提高到 G(5)",
			"C13C：偶数 AD Mult → 0；奇数维链式 A[n]D → A[n−2]D；IU 全失效",
			"C13B：被动 IP 获取，产量为可获得IP的0.01/(lg(1e10+可获IP))倍",
			"　　　　无限次数获取 × max(1, 本次最高DB^0.75)",
		], true)
}
function ADI_ui_text_inf() {
	return ADI_noteBox(
		[
			"无限（I）：",
			"当前反物质 ≥ 1.79e308可重置",
			"重置 AM 层、ID 数量、Infinity Power、复制品",
			"ID 数量 / Infinity Power 保留级别=星系",
			"",
			"IP gain = 10^(log10(重置前反物质) ÷ (300 + Nerf1.2))",
			"　× IPB1.3 × IPB1.4 × CPB5.1 × EU1.1",
			"",
			"IPB1.1 效果 = 1 + 0.1×effPcs；价格 = 5^costPcs × 32^((costPcs/7)^1.5)",
			"IPB1.2 效果 = 1 + 0.06×effPcs；价格 = 75^costPcs × 1e5^((costPcs/7)^2)",
			"IPB1.3 效果 = 2^effPcs；价格 = 16^costPcs × 3^((costPcs/7)^1.5)",
			"IPB1.4效果 = lg(100+Inf Power)^(0.5×effPcs)",
			"　　　价格 = 1e110×(1e8)^costPcs×8000^((costPcs/7)^1.5)",
			"",
			"无限升级 IU（买断制）：",
			"IU1.1：AD倍率 ×(log10(10+4×游玩分钟))^2；价格 100 IP",
			"IU1.2：AD价格 ÷(1+IP)^1；价格 325 IP",
			"IU1.3：TB第一效果系数 4→5；价格 114514 IP",
			"IU1.4：IU1.1 效果也乘进 CD 倍率与 CPgain；价格 123 IP",
			"IU2.1：AD effPcs +1.5×(log10(1+无限次数))^1.5；价格 1919810 IP",
			"IU2.2：Tickspeed ×2^(已完成挑战数)；价格 2880 IP",
			"IU2.3：AD倍率 ×IP^0.15×(log10(100+IP))^2；价格 7.7e7 IP",
			"IU3.1：Tickspeed effPcs +8×星系 effPcs；价格 1e270 IP",
			"IU3.2：DB/TB/G effPcs +2×(log10(10+IP))^0.25；价格 1e230 IP",
			"IU3.3：每秒自动获得本次可获无限次数的 10%；价格 1e10 IP",
			"",
			"无限维度 ID1–ID8：",
			"各 ID Startcost / Basecost / Basescale：",
			"ID1 2e8 / 1e3 / 4　　ID2 1e12 / 2e4 / 6",
			"ID3 1e18 / 1e6 / 10　ID4 1e30 / 1e8 / 20",
			"ID5 1e48 / 3e12 / 50　ID6 1e90 / 1e16 / 160",
			"ID7 1e120 / 1e24 / 700　ID8 1e180 / 1e30 / 3600",
			"各 ID 原本 MultpP（Nerf2.4 前）：15 / 20 / 25 / 30 / 35 / 40 / 45 / 50（NG2 后 ÷2.5）",
			"IDcost = Startcost × Basecost^costPcs × Basescale^((costPcs/7)^2)",
			"IDmult = MultpP^effPcs × RepMult × PU0.1 × CU3.2 × EU1.1 × IC1B",
			"产量 = amt × IDmult；ID8 → … → ID1 → Infinity Power",
			"Inf PWR效果= max(1, Power)^3.2",
			"Power 指数 =（3.2 + IC7B）× IC7C × IC8C",
			"",
			"无限次数获取 = 1 ×C13B",
		], true)
}

function ADI_ui_text_rep() {
	return ADI_noteBox(
		[
			"复制品（Rep）：",
			"复制品数量初始为1；保留级别=星系；IC8B 后升到无限(I6)",
			"复制品升级保留级别=无限",
			"基础间隔 = 1.2 × (1 + 0.001×lg(Rep)) × 2.5^((lg(Rep)÷5000)^1.5)",
			"复制速度 = (1.09^effpcs × IC6B × ER2.1.6 × ER2.2.6 × ER2.4.6 ) ^ EC10C",
			"复制能力 = (1 + effpcs×0.04) × ER2.4.6 ^ EC10C",
			"每 interval 秒：Rep = Rep × 复制能力",
			"Rep倍率 = (lg(10+Rep))^3",
			"",
			"复制品升级：",
			"RepU1 间隔：cost = 10^(60 + 12×pcs + 3*(pcs÷7)^2)",
			"RepU2 能力：cost = 10^(60 + 6×pcs + 0.2×(pcs÷7)^1.5)",
			"IC6C： effpcs = 现等级+35；进入时复制品数量回到 1",
		], true)
}
function ADI_ui_text_ic() {
	return ADI_noteBox(
		[
			"无限挑战（IC）：",
			"每个 IC 完成 = 2 个额外普通挑战完成数；每个 CC 完成 = 1 个普通挑战完成数",
			"ICnC = 进行中限制；ICnB = 完成奖励（自动 I n D + 倍率）",
			"",
			"IC1C：同时进行 C1/C2/C3/C4/C5/C9/C11/C12",
			"IC1B：自动 I1D；IDmult × (log10 TsMult)^1.5",
			"IC2C：无法主动，只能自动献祭（间隔 0.2×DS次数 秒）",
			"\t    DS倍率 ×A1D^0.1、DB/TB/G effpcs ×0.2",
			"IC2B：自动 I2D 和 DS；DS倍率 ×A1D^0.02；DS 不重置任何东西",
			"IC3C：Ts effpcs ^0.75、TsUpgEffect ×1.08^G",
			"IC3B：自动 I3D；Geffect2 底数 +0.005",
			"IC4C：ADMult ^0.75",
			"IC4B：自动 I4D；ADMult ^1.05",
			"IC5C：DB/TB/G costPcs ×1.5",
			"IC5B：自动 I5D；DB/TB/G effpcs ×1.05",
			"IC6C：Rep 升级 effpcs = 现等级+35、Rep 倍率改除数、进入时 Rep 数量重置",
			"IC6B：自动 I6D；复制速度 ×max(1,Ts有效数^0.25)",
			"IC7C：Power 指数 ×0、星系 effpcs^0.75",
			"            DB effpcs ×星系effpcs",
			"IC7B：自动 I7D；Power 指数 +0.8",
			"IC8C：Power 指数 ÷5、ADMult × Rep^0.5",
			"IC8B：自动 I8D；复制品的保留级别提升到无限",
		], true)
}
