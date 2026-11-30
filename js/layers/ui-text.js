/* ui-text.js —— 各层「说明」页的公式文字（TMT 层定义里 tabFormat 引用）
 *
 * 位置：js/layers/ui-text.js，modFiles 第 2 项（core.js 之后、side/row*.js 之前）。
 *
 * 写法约定（YG 指定）：
 *   - 一条一行：`机制名 = 公式`
 *   - 来源一律用简称（见 docs-ai/GLOSSARY.md）；条件取值写成 `(来源 → 值)`
 *   - 四类数量一律标口径：`pcs`（购买次数）/ `effPcs`（有效购买数，进效果）/ `pricePcs`（价格购买数，进价格）/ `amt`（数量，进生产）
 *   - 幂用 `^`、乘 `×`、除 `÷`；失效写成 `× (CnC → 0)`
 *   - 运算顺序「先加减 → 后乘除 → 最后乘方」，必要时用中间变量拆层
 *   - 只描述当前代码，不改任何数值
 *
 * 约定函数名：ADL_ui_text_<层id>()，返回 HTML 字符串，层定义的 tabFormat 引用这个函数。
 * 排版：外层包 <div class="side-note">（mod.css 给宽度上限 + 允许换行），否则文字会被面板右边缘裁掉。
 *
 * 当前状态：四个侧边栏层只有「内容待定」说明——机制定下来后，这里必须与 core.js 的实现同步。
 */

function ADL_ui_text_stat() {
	return '<div class="side-note">' +
		"<h3>统计（Stat）</h3>" +
		"只读页面：反物质、每秒产量、历史最高反物质、无限次数、游玩时间（后三项永不重置）。<br>" +
		"<b>测试倍速（调试工具，不是玩法内容）</b><br>" +
		"×1 到 ×1000 共 8 档，点按钮或按 [ 减速 / ] 加速 / 0 复位。<br>" +
		"倍速会写进存档，也会同时加速「游玩时间」；右上角会显示 Dev Speed: Nx。<br>" +
		"不支持 0×（暂停）——引擎把 0 当假值忽略。" +
		"</div>"
}

function ADL_ui_text_auto() {
	return '<div class="side-note">' +
		"<h3>自动化（Auto）</h3>" +
		"完成 C1–C13 / IC1–IC8 各自永久解锁一个开关，点开关可随时开/关。<br>" +
		"C1B–C8B：自动买满 A1D–A8D；C9B：自动买满 Tickspeed（均每帧执行）；<br>" +
		"C10B/C11B/C12B：自动 DB / G / TB（每 0.05 秒按 G > TB > DB 顺序各自买满，买不起就跳过）；<br>" +
		"IC1B–IC8B：自动 I1D–I8D；IC2B：自动 DS。<br>" +
		"C13B：被动 IP 生成（属于自动化，开关开启即生效、跨 NG 保留）；<br>" +
		"无限次数增加才是挑战奖励，NG 后失效、需重新完成 c13。<br><br>" +
		"<b>自动化界面不被 NG 重置</b>，已解锁的开关永久保留；<br>" +
		"挑战的倍率奖励仍随挑战层被 NG 清掉，重新完成才恢复。" +
		"</div>"
}

function ADL_ui_text_ng() {
	return '<div class="side-note">' +
		"<h3>新游戏（NG）</h3>" +
		"贯穿全局的机制：NG 解锁新层级、新削弱（Nerf）、新永久升级（PU）。<br><br>" +
		"<b>已购买当前所有 PU</b> 才能重置。<br>" +
		"每次 NG 重置 <b>+1 NG 点</b>（定值，不是公式）。<br>" +
		"<b>重置</b>" +
		"除 stat / pu / ng 之外的一切，逐层回到各自的初始状态（唯一例外：无限次数永不重置，含 NG）。<br>" +
		"测试倍速（player.devSpeed）是调试工具，不在重置范围内。<br><br>" +
		"<b>NG 里程碑</b>（NG 点是解锁条件，里程碑决定新内容是否生效<br>" +
		"· <b>1 NG 点</b>：TB/无限（I）/ 复制品（Rep）/ 无限挑战（IC）开始显示；" +
		"Nerf1.1、Nerf1.2、Nerf1.3 开始生效；PU1.1、PU1.2 开始显示。<br><br>" +
		"<b>Nerf（削弱）</b><br>" +
		"Nerf1.1：AD 的 Basecost × (5 × 2^序号)^(0.5 + 0.5 × NG点)；Tickspeed Basecost × 3^(0.5 + 0.5 × NG点)<br>" +
		"　—— 序号 = 维度序号（A1D = 1 … A8D = 8）<br>" +
		"Nerf1.2：IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))<br>" +
		"Nerf1.3：星系的价格购买数 ×1.11<br>" +
		"三者都在「1 NG 点」里程碑后生效<br><br>" +
		"</div>"
}

function ADL_ui_text_pu() {
	return '<div class="side-note">' +
		"<h3>永久升级（PU）</h3>" +
		"一次买断，效果永久生效。<br>" +
		"<b>PU0.1 维度自强</b>　价格 1e69 反物质<br>" +
		"所有维度的倍率 ×(1 + 0.25 × 自己的有效购买数)^2 × (1 + 0.1 × 同种维度的总有效购买数)<br>" +
		"「自己的」= 每个维度各用自己的 effpcs。<br>" +
		"「同种维度的总有效购买数」= 同一种维度所有 effpcs 相加（A1D–A8D 一组、ID1–ID8 另一组，各自独立求和）。<br>" +
		"即对反物质维度和无限维度 ID 都生效，两组各算各的两项。<br><br>" +
		"<b>PU0.2 历史之力</b>　价格 1.79e308 反物质<br>" +
		"所有反物质维度的倍率 × (log10(历史最高反物质))^0.75<br>"  +
		"<b>PU1.1 第零维度</b>　价格 1e85 IP（花无限点数）<br>" +
		"解锁第 0 反物质维度 A0D：初始数量 1，自产 = 数量^0.5 × (全体维度倍率)^0.5，<b>不吃 Tickspeed</b>。<br>" +
		"A0D 数量乘进 Tickspeed 倍率；A0D 倍率 = (DBMult × C2B × C3B × C7B × Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.5，IC4B 再 ^1.05。<br>" +
		"PU0.1 全体项 = 1 + 0.1 × 8维总有效数（需买 PU0.1）；不吃 C3C 惩罚 / IC4C / 专属倍率（MultpP^effPcs / PU0.1自己那项 / DSMult / IC7C Rep）。<br>" +
		"<b>PU1.2</b>　价格与效果待 YG 给定<br>" +
		"达成「1 NG 点」里程碑后才出现（见新游戏页的里程碑）。<br><br>" +
		"<b>统计项</b><br>" +
		"游玩时间与历史最高反物质<b>永远不重置</b>。" +
		"</div>"
}

// ---------------- 树层 ----------------

function ADL_ui_text_a() {
	return '<div class="side-note">' +
		"<h3>反物质（AM）· 公式清单</h3>" +
		"口径：pcs = 购买数（buyable 等级）；costpcs = 价格购买数（仅进价格）；effpcs = 有效购买数（仅进效果）；amt = 数量（仅进生产）<br>" +
		"pcs →（先加减 → 后乘除 → 再乘方）→ costpcs / effpcs；重置只清 pcs，effpcs 由 pcs 现算<br>" +
		"反物质维度：A1D 生产反物质；A[n]D → A[n−1]D（n = 2…8）；A0D（PU1.1 解锁）自产自己<br><br>" +

		"AD effpcs =（0 + ADpcs + IU2.1）<br>" +
		"　* C1C（A1D ×0.5）<br>" +
		"　* C7C（奇数维 ×0.5）<br>" +
		"AD costpcs =（0 + ADpcs）<br>" +
		"　* C5C（×1.25）<br>" +
		"AD amt =（0 + AD effpcs + 上一维度生产amt）<br>" +
		"　^ C1C（A1D ^0.5）<br>" +
		"　^ C7C（奇数维 ^0.75）<br><br>" +

		"AD MultpP Base：2.125 / 2.25 / 2.375 / 2.5 / 2.625 / 2.75 / 2.875 / 3<br>" +
		"ADMultpP =（Base + C4B(+0.1)）<br>" +
		"　^ C4C（^0.75）<br>" +
		"　* IPB1.2（底数 ×(1 + 0.15 × effPcs)）<br>" +
		"AD Mult = 1<br>" +
		"　* MultpP ^ effpcs<br>" +
		"　* DBMult<br>" +
		"　* DSMult（仅 A8D）<br>" +
		"　* PU0.1　* PU0.2<br>" +
		"　* Power　* IU1.1　* IU2.3<br>" +
		"　* C2C（÷3^序号）　* C2B<br>" +
		"　* C3C　* C3B<br>" +
		"　* C6C（A7D / A8D → 0）<br>" +
		"　* C7B　* C13C（偶数维 → 0）<br>" +
		"　* IC7C（×Rep^0.5）<br>" +
		"　^ IC4C（^0.75）　^ IC4B（^1.05）<br><br>" +

		"各 AD Startcost / Basecost / Basescale：<br>" +
		"A1D 10 / 1e2 / 3　　A2D 100 / 1e3 / 4<br>" +
		"A3D 1e4 / 1e4 / 6　　A4D 1e7 / 1e6 / 9<br>" +
		"A5D 1e11 / 1e9 / 13　A6D 1e15 / 1e12 / 18<br>" +
		"A7D 1e20 / 1e15 / 24　A8D 1e25 / 1e20 / 31<br>" +
		"AD Costformula = Startcost<br>" +
		"　* (Basecost × Nerf1.1) ^ costpcs<br>" +
		"　* Basescale ^ ((costpcs / 7)^2)<br>" +
		"AD Cost = 1<br>" +
		"　* Costformula<br>" +
		"　* C1B（Startcost ÷ 4^完成数）<br>" +
		"　* IU1.2（÷ (1 + IP)）<br>" +
		"　* C10C（÷ DBMult^2）<br>" +
		"Nerf1.1（1 NG 点里程碑后生效，否则底数 ×1）：AD = (5 × 2^序号)^(0.5 + 0.5 × NG点)；Ts = 3^(0.5 + 0.5 × NG点)<br><br>" +

		"DSMult = 1<br>" +
		"　* (log10(A1D数量) ÷ 7)^2<br>" +
		"　* IC2C（×A1D^0.25）　* IC2B（×A1D^0.02）<br>" +
		"　* C8B（×(1 + A8D effpcs)^3）<br>" +
		"　* C8C（现倍率 × 获得倍率）<br>" +
		"献祭：清 A1D–A7D 生产累积（C8C 清全部维度）；DSMult 只乘 A8D<br><br>" +

		"DBBase = 3　* IPB1.1（1 + 0.2 × effPcs^0.75）<br>" +
		"DB effpcs = 0 + pcs<br>" +
		"　* IC2C（×0.25）　* IC8C（×星系effpcs）　* IC5B（×1.05）<br>" +
		"　* IU3.2（+0.4×(log10(10+IP))^0.4）<br>" +
		"DB costpcs = 0 + pcs　* IC5C（×1.5）<br>" +
		"DBMult = Base ^ effpcs<br><br>" +

		"TB effpcs = 0 + pcs<br>" +
		"　* IC2C（×0.25）　* IC5B（×1.05）<br>" +
		"　* IU3.2（+0.4×(log10(10+IP))^0.4）<br>" +
		"TB costpcs = 0 + pcs　* IC5C（×1.5）<br>" +
		"TBeffect1 =（4 + IU1.3(+2)）* effpcs　* C12C（→ 0）<br>" +
		"TBeffect2 =（10 − 6×C12C）* effpcs ^0.75<br><br>" +

		"G effpcs = 0 + pcs<br>" +
		"　* IC2C（×0.25）　* IC5B（×1.05）<br>" +
		"　* IU3.2（+0.4×(log10(10+IP))^0.4）<br>" +
		"G costpcs = 0 + pcs　* IC5C（×1.5）　* Nerf1.3（×1.11）<br>" +
		"Geffect1 =（0.015 + C11B(+0.005)）* (1 + effpcs)^1.5　* C11C（effpcs ×0.2）<br>" +
		"Geffect2 =（1.01 + IC3B(+0.005)）^ effpcs　* C11C<br><br>" +

		"DB/TB/G Costformula =（Startcost + Basecost * costpcs + (Basescale * costpcs)^2）<br>" +
		"　* C6B（Basecost ×0.95）　* C6C（价格 ×2）<br>" +
		"Startcost / Basecost / Basescale：DB 2 / 1.25 / 0.2　TB 3 / 2 / 0.4　G 4.1 / 4.5 / 0.8<br><br>" +

		"Tkspd_upg_effect =（1.13 + C9B(+0.01) + Geffect1）* Geffect2<br>" +
		"　* IC3C（×1.1^G）<br>" +
		"Ts effpcs =（0 + Tspcs + TBeffect1 + TBeffect2 + IU3.1(8×星系effpcs)）<br>" +
		"　* C9C（×0.5）<br>" +
		"　^ IC3C（^0.75）<br>" +
		"TsMult = Tkspd_upg_effect ^ Ts effpcs<br>" +
		"　* IU2.2（×2^挑战完成数）　* A0D数量<br>" +
		"TsCost = 1 * (20 × Nerf1.1)^costpcs * 3^((costpcs / 7)^2)<br><br>" +

		"A0D（PU1.1）：amt = prod0（≥1）<br>" +
		"A0D 自产：amt += amt^0.5 × A0D倍率 × diff（不吃 Ts）<br>" +
		"A0D倍率 = (DBMult × C2B × C3B × C7B × Power × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.5<br>" +
		"　^ IC4B（^1.05）；不吃 C3C / IC4C / 专属倍率、DSMult；TsMult × A0D数量<br><br>" +

		"A1D → 反物质 = A1Damt × A1Dmult × Tkspd<br>" +
		"A[n]D → A[n−1]D = A[n]Damt × A[n]Dmult × Tkspd<br>" +
		"同一 tick 先算完所有增量再统一累加，不会同 tick 连锁加速<br><br>" +

		"其他：反物质 > 1.79e308 → AD / Ts 免费购买（严格大于，仍须 ≥ 价格）；<br>" +
		"没有 A1D 且反物质不够买 1 个 A1D 时，自动补到 1 个 A1D 的价格；<br>" +
		"一键买满把维度与 Tkspd 买到买不起为止（快捷键 M）；<br>" +
		"TB 买满 30 次的里程碑：TB 重置保留反物质（只在 NG 重置时清除）<br>" +
		"DB 重置维度 / Tkspd / DS / 反物质（保留 DB / TB / 星系次数）；TB 重置 DB 及之前；星系重置含 TB" +
		"</div>"
}

function ADL_ui_text_ch() {
	return '<div class="side-note">' +
		"<h3>普通挑战 C1–C13</h3>" +
		"目标统一 <b>1.79e308 反物质</b>；进入 / 退出挑战会完整重置AM层，但不给 IP / 无限次数。<br>" +
		"标注规则：<b>CnB</b> 完成奖励（永久）、<b>CnC</b> 进行中限制，两者不可互换。<br><br>" +
		"<b>C1C</b> A1D 数量（按 effPcs）^0.5、效果数量 ×0.5　|　<b>C1B</b> 自动 A1D；AD Startcost ÷4^完成数<br>" +
		"<b>C2C</b> AD 倍率 ÷3^序号　|　<b>C2B</b> 自动 A2D；AD 倍率 ×(1+DB×0.1+TB×0.25+G×0.5)^2<br>" +
		"<b>C3C</b> 买维度/Ts 后倍率降至 0.1%，每秒 +0.1%　|　<b>C3B</b> 自动 A3D；AD 倍率 ×(1+0.1×本次无限秒数)<br>" +
		"<b>C4C</b> MultpP^0.75　|　<b>C4B</b> 自动 A4D；AD MultpP +0.1<br>" +
		"<b>C5C</b> costPcs ×1.25　|　<b>C5B</b> 自动 A5D；AD Basecost ×0.95<br>" +
		"<b>C6C</b> A7D/A8D 倍率 ×0；DB/星系改吃 A6D 且价格 ×2　|　<b>C6B</b> 自动 A6D；DB/TB/G Basecost ×0.95<br>" +
		"<b>C7C</b> 奇数维度数量（按 effPcs）^0.75、效果数量 ×0.5　|　<b>C7B</b> 自动 A7D；AD 倍率 ×(lg(100+AD数量))^2<br>" +
		"<b>C8C</b> DB/星系失效；献祭 = 现倍率 × 获得倍率，且重置所有维度（A1D–A8D 购买次数与生产累积全清）　|　<b>C8B</b> 自动 A8D；献祭倍率 ×(1+献祭前 A8D 有效数量)^3<br>" +
		"<b>C9C</b> Ts 有效数量 ×0.5（不取整）　|　<b>C9B</b> 自动 Ts；Ts MultpP +0.01<br>" +
		"<b>C10C</b> DB 效果失效，AD 价格 ÷ DBMult^2　|　<b>C10B</b> 自动 DB；DB 保留当前反物质数量<br>" +
		"<b>C11C</b> 星系效果 ×0.2　|　<b>C11B</b> 自动星系；星系第一效果系数 +0.005<br>" +
		"<b>C12C</b> TB 第一效果 ×0、第二效果系数 −6　|　<b>C12B</b> 自动 TB；TB 保留 DB 数量<br>" +
		"<b>C13C</b> 偶数 AD 倍率 ×0；奇数维度链式生成；IU 全失效　|　<b>C13B</b> 被动 IP = 可获IP×0.01%/(lg(1e10+可获IP))^2；无限次数 = 最高DB^0.5（保底 1）<br>" +
		"</div>"
}

function ADL_ui_text_inf() {
	return '<div class="side-note">' +
		"<h3>无限（I）</h3>" +
		"<b>重置</b>：反物质层（AM）的所有内容。<br>" +
		"<b>不重置</b>：挑战层（C）/ 无限挑战 / PU / NG；复制品（Rep）数量与计时清空、升级等级保留。<br>" +
		"重置后反物质归 0，下一 tick 由保底补回 1 个 A1D 的价钱。<br><br>" +
		"<b>收益（IP）</b><br>" +
		"IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))<br>" +
		"反物质取<b>重置前</b>的值；不取整。<br>" +
		"<b>无限维度（ID1–ID8）</b><br>" +
		"IDcost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/7)^2)<br>" +
		"IDmult = MultpP^effPcs × Rep因子 × PU0.1倍率 × IC1B倍率；产量 = amt × IDmult（不吃 Tickspeed）<br>" +
		"PU0.1 对 ID 也生效（需买 PU0.1）：ID倍率 × (1 + 0.25 × 该ID effPcs)^2 × (1 + 0.1 × 8个ID effPcs总和)，与反物质维度同款两项。<br>" +
		"链式生产：ID8→ID7→…→ID1→Infinity Power；ADMult × max(1, Infinity Power)^2.5<br>" +
		"无限重置：ID 等级保留、数量回到价格次数、Infinity Power 清零。<br>" +
		"<b>IP 超过 1e1000 后，购买 ID 不再消耗 IP</b>（等于门槛时仍照常扣费；对应无限层的「ID 免费」里程碑）。<br><br>" +
		"<b>重置门槛</b>：当前反物质 ≥ 1.79e308。<b>在任何挑战中（普通 / 无限）重置都不获得 IP</b>（重置本身照常执行）。<br>" +
		"<b>无限挑战完成数</b>：每个 IC 完成视为 2 个额外的普通挑战完成数（IU2.2 的 2^完成数）。<br>" +
		"<b>显示条件</b>：达成「1 NG 点」里程碑后，本层才出现在树上。<br>" +
		"</div>"
}

function ADL_ui_text_rep() {
	return '<div class="side-note">' +
		"<h3>复制品层 · 机制效果公式</h3>" +
		"<span style='font-size:12px;opacity:.7'>Rep = 复制品数量；pcs = 购买次数（新版口径 effPcs = pricePcs = pcs）。数值照旧版。</span><br><br>" +
		"<b>复制间隔</b> = 2 × (1 + 0.01×lg(1+Rep)) × 2^(lg(1+Rep)÷500) × 0.95^pcs 秒<br>" +
		"<b>复制能力</b> = 1 + pcs÷100；每间隔秒 Rep 数量 × 复制能力<br>" +
		"<b>复制品倍率</b> = (lg(10+Rep))^3，乘进每个 ID 的倍率<br><br>" +
		"<b>【复制品升级 · 花 IP】</b><br>" +
		"RepU1（复制间隔）效果 = 间隔 × 0.95^pcs；价格 = 10^(70 + 16×pcs + (pcs÷7)^2)<br>" +
		"RepU2（复制能力）效果 = 1 + pcs÷100；价格 = 10^(70 + 8×pcs + 0.2×(pcs÷7)^1.5)<br><br>" +
		"<i>初始 1 个复制品，数量下限 1（无限重置后仍按 1 计）。升级等级保留。IC6/IC7 相关分支因 IC 层占位暂未接。</i>" +
		"</div>"
}

function ADL_ui_text_ic() {
	return '<div class="side-note">' +
		"<h3>无限挑战（IC1–IC8）</h3>" +
		"目标统一为 1e(308×n²) 反物质；进/出挑战都会 fullReset，不送 IP / 无限次数。<br>" +
		"IC1C：同时进行 C1/C2/C3/C4/C5/C9/C11/C12　|　IC1B：自动 I1D；ID倍率 ×lg(Tickspeed)<br>" +
		"IC2C：只能自动献祭（间隔 0.2×DS次数 秒）、DS倍率 ×A1D^0.25、DB/TB/G 有效数量 ×0.25　|　IC2B：自动 I2D / 自动 DS；DS倍率 ×A1D^0.02；DS 不重置<br>" +
		"IC3C：Ts 有效数量^0.75、Ts upg 效果 ×1.1^G　|　IC3B：自动 I3D；星系第二效果底数 +0.005<br>" +
		"IC4C：ADMult^0.75　|　IC4B：自动 I4D；ADMult^1.05<br>" +
		"IC5C：DB / TB / G 价格 pcs ×1.5　|　IC5B：自动 I5D；DB/TB/G 的效果 pcs ×1.05<br>" +
		"IC6C：复制品升级效果 pcs=10、Rep 效果改为降低 IDMult　|　IC6B：自动 I6D；复制速度 ×(Ts 有效数量^0.25)<br>" +
		"IC7C：Infinity Power 指数 ÷5（^0.5）、ADMult ×Rep^0.5　|　IC7B：自动 I7D；复制器不被无限重置<br>" +
		"IC8C：无限力量效果指数 ×0（效果归 1）、星系效果数量 ×0.2、DB 效果数量 ×星系效果数量　|　IC8B：自动 I8D；Infinity Power 效果 +0.5（指数 +0.5）<br><br>" +
		"完成奖励中的自动化解锁永久保留（NG 不清），倍率奖励 NG 后失效。" +
		"</div>"
}
