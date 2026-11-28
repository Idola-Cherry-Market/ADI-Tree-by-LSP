/* ui-text.js —— 各层「说明」页的公式文字（TMT 层定义里 tabFormat 引用）
 *
 * 位置：js/layers/ui-text.js，modFiles 第 2 项（core.js 之后、side/row*.js 之前）。
 *
 * 写法约定（YG 指定）：
 *   - 一条一行：`机制名 = 公式`
 *   - 来源一律用简称（见 docs/GLOSSARY.md）；条件取值写成 `(来源 → 值)`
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
		"只读页面：反物质、每秒产量、游玩时间。<br>" +
		"不参与任何计算。<br><br>" +
		"<b>测试倍速（调试工具，不是玩法内容）</b><br>" +
		"×1 到 ×1000 共 8 档，点按钮或按 [ 减速 / ] 加速 / 0 复位。<br>" +
		"原理是引擎原生的 devSpeed：整帧时间 ×倍速，所有机制走同一套代码。<br>" +
		"倍速会写进存档，也会同时加速「游玩时间」；右上角会显示 Dev Speed: Nx。<br>" +
		"不支持 0×（暂停）——引擎把 0 当假值忽略。" +
		"</div>"
}

function ADL_ui_text_auto() {
	return '<div class="side-note">' +
		"<h3>自动化（Auto）</h3>" +
		"暂无内容。<br>" +
		"待 YG 给定：<br>" +
		"· 自动化项目（自动买什么 / 自动重置什么）<br>" +
		"· 解锁条件<br>" +
		"· 代价（免费还是花资源）" +
		"</div>"
}

function ADL_ui_text_ng() {
	return '<div class="side-note">' +
		"<h3>新游戏（NG）</h3>" +
		"贯穿全局的机制：NG 解锁新层级、新削弱（Nerf）、新永久升级（PU）。<br><br>" +
		"<b>门槛</b>：<b>已购买当前所有 PU</b> 才能重置。<br>" +
		"「当前所有 PU」= 现在已显示且已定价的 PU；价格待定的 PU 不计入门槛。<br><br>" +
		"<b>收益</b>：每次 NG 重置 <b>+1 NG 点</b>（定值，不是公式）。<br>" +
		"<b>重置</b>：反物质（a）的全部内容、挑战（ch）、无限（inf）、复制品（rep）、无限挑战（ic）、自动化（auto）<br>" +
		"即「除 stat / pu / ng 之外的一切」，逐层回到各自的初始状态。<br>" +
		"<b>保留</b>：统计（stat）、永久升级（pu）、新游戏（ng）<br>" +
		"— 具体保留项：游玩时间、历史最高反物质、已买的 PU、NG 点<br>" +
		"反物质本身归 0，下一 tick 由保底补回 1 个 A1D 的价钱。<br>" +
		"测试倍速（player.devSpeed）是调试工具，不在重置范围内。<br><br>" +
		"<b>NG 里程碑</b>（NG 点是解锁条件，里程碑决定新内容是否生效；NG 点永不减少 → 里程碑只增不减）<br>" +
		"· <b>1 NG 点</b>：无限（I）/ 复制品（Rep）/ 无限挑战（IC）开始显示；" +
		"Nerf1.1、Nerf1.2 开始生效；PU1.1、PU1.2 开始显示。<br><br>" +
		"<b>Nerf（削弱）</b><br>" +
		"Nerf1.1：AD 的 Basecost × (2 + 序号²)^(1 + NG点)<br>" +
		"　—— 序号 = 维度序号（A1D = 1 … A8D = 8），Basecost 变大 → 维度变贵<br>" +
		"Nerf1.2：IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))<br>" +
		"　—— 分母随 NG 点变大 → 同一次无限拿到的 IP 变少<br>" +
		"两者都在「1 NG 点」里程碑后生效；Nerf1.2 依赖无限层（尚未实装）。<br><br>" +
		"<b>待 YG 给定</b>：PU1.1 / PU1.2 的价格与效果；后续里程碑档位。" +
		"</div>"
}

function ADL_ui_text_pu() {
	return '<div class="side-note">' +
		"<h3>永久升级（PU）</h3>" +
		"花<b>反物质</b>一次买断，效果永久生效：DB、星系等重置都不会清。<br>" +
		"（价格本身会被重置掉，但买到的倍率不会丢。）<br><br>" +
		"<b>PU0.1 维度自强</b>　价格 1e67 反物质<br>" +
		"所有维度的倍率 ×(1 + 0.2 × 自己的有效购买数)^2 × (1 + 0.05 × 同种维度的总有效购买数)<br>" +
		"「自己的」= 每个维度各用自己的 effpcs：A1D 用 A1D 的、A8D 用 A8D 的。<br>" +
		"「同种维度的总有效购买数」= 同一种维度所有 effpcs 相加；目前只有反物质维度，即 A1D–A8D 之和。<br><br>" +
		"<b>PU0.2 历史之力</b>　价格 1.79e308 反物质<br>" +
		"所有反物质维度的倍率 × (log10(历史最高反物质))^0.5<br>" +
		"按钮上显示当前倍率；历史最高反物质永不重置，所以这个倍率只涨不跌。<br><br>" +
		"<b>PU1.1 / PU1.2</b>　价格与效果待 YG 给定<br>" +
		"达成「1 NG 点」里程碑后才出现（见新游戏页的里程碑）。<br><br>" +
		"<b>统计项</b><br>" +
		"游玩时间与历史最高反物质<b>永远不重置</b>（不随 DB / 星系 / 以后的新游戏清零）。" +
		"</div>"
}

// ---------------- 树层（v0.1.2 建层，机制待定） ----------------

function ADL_ui_text_a() {
	return '<div class="side-note">' +
		"<h3>反物质（AM）</h3>" +
		"<b>维度</b>：A1D–A8D，A1D 生产反物质，A2D→A1D … A8D→A7D。<br>" +
		"【一键买满】把 8 个维度与 Tkspd 各买到买不起为止。快捷键 <b>M</b>。<br><br>" +
		"<b>ADMult（维度倍率）</b><br>" +
		"A[n]Dmult = MultpP^effpcs × DBMult × PU0.1倍率 × PU0.2倍率<br>" +
		"A8D 再额外 × DSMult<br>" +
		"PU0.1倍率 = (1 + 0.2 × 该维度自己的effpcs)^2 × (1 + 0.05 × 同种维度的总有效购买数)<br>" +
		"PU0.2倍率 = (log10(历史最高反物质))^0.5<br><br>" +
		"<b>Tkspd（计数频率）</b><br>" +
		"Tkspd_upg_effect = (1.13 + Geffect1) × Geffect2<br>" +
		"Tkspd 效果 = Tkspd_upg_effect^(Tkspd有效购买数 + TB第一效果 + TB第二效果)<br>" +
		"　（每买 1 个「有效购买数」×Tkspd_upg_effect 一次；TB 的效果就是往上加有效购买数）<br>" +
		"Tkspdcost = 1 × 20^costpcs × 2.5^((costpcs ÷ 5)^1.7)<br><br>" +
		"<b>数量</b><br>" +
		"A[n]D数量 = A[n]Deffpcs + 上一维度生产出来的数量<br>" +
		"<br>" +
		"<b>产量</b><br>" +
		"A1D→反物质 = A1D数量 × A1Dmult × Tkspd<br>" +
		"A(n)D→A(n−1)D = A(n)D数量 × A(n)Dmult × Tkspd<br>" +
		"（同一 tick 先算完所有增量再统一累加，不会同 tick 连锁加速）<br><br>" +
		"<b>价格</b><br>" +
		"A[n]Dcost = Startcost × (Basecost × Nerf1.1倍率)^costpcs × Basescale^((costpcs ÷ 5)^1.7)<br>" +
		"Nerf1.1倍率 = (2 + 序号²)^(1 + NG点)（1 NG 点里程碑后生效；未生效时 = ×1）<br>" +
		"costpcs = 价格购买数（pricePcs）；effpcs = 有效购买数（effPcs）<br>" +
		"<b>维度提升（DB）</b><br>" +
		"花费：<b>A8D</b>，A8D 数量 ≥ DBcost 才能买<br>" +
		"重置之前所有东西<br>" +
		"保留：DB、献祭次数<br>" +
		"DBMult = 2.5^effpcs<br>" +
		"DBcost = 1 + 1.2 × costpcs + (1 + 0.05 × costpcs)^2<br><br>" +
		"<b>计数频率强化（TB）</b>　<b>解锁：1 NG 点里程碑</b><br>" +
		"花费：<b>A8D</b>，A8D 数量 ≥ TBcost 才能买<br>" +
		"TBcost = 2 + 2 × costpcs + (1 + 0.1 × costpcs)^2<br>" +
		"重置：<b>DB 及 DB 之前</b>的一切（维度 / Tkspd / DS / DB 次数 / 反物质）；保留 TB、星系、献祭次数<br>" +
		"会被<b>星系</b>重置（G 清掉 TB）<br>" +
		"没有 MultpP；效果直接加在 Tkspd 的有效购买数上：<br>" +
		"　第一效果 = 8 × TB有效购买数<br>" +
		"　第二效果 = 20 × (TB有效购买数)^0.75<br>" +
		"　按钮上显示两者之和（总效果）<br><br>" +
		"<b>星系（G）</b><br>" +
		"花费：A8D；重置之前所有内容（含 TB）<br>" +
		"Gcost = 5 + 3 × costpcs + (1 + 0.2 × costpcs)^2<br>" +
		"Geffect1 = 0.01 × G^1.25（加进 Tkspd 的底数）<br>" +
		"Geffect2 = 1.01^G（再乘一次）" +"<br><br>" +
		"<b>保底</b><br>" +
		"没有 A1D且反物质不足以买 1 个 A1D 时，自动把反物质补到 1 个 A1D 的价格。" +
		"<br><br>" +
		"<b>维度献祭（DS）</b><br>" +
		"效果：A1D–A7D 的<b>生产累积清零</b>（A8D 不受影响）<br>" +
		"保留：A1D–A7D 的购买次数不动；数量降到「有效购买数」<br>" +
		"DSMult = (log10(A1D数量) ÷ 7)^2（取献祭前的 A1D 数量）<br>" +
		"A8Dmult × DSMult<br>" +
		"条件：有 A8D，且本次 DSMult 高于当前 DSMult（初值 1）；不满足时按钮不可点<br><br>" +
		"<b>数量口径</b><br>" +
		"生产读「数量」（= effPcs + 生产累积）；价格读「价格购买数」（pricePcs）；倍率读「有效购买数」（effPcs）。" +
		"</div>"
}

function ADL_ui_text_ch() {
	return '<div class="side-note">' +
		"<h3>普通挑战 C1–C13</h3>" +
		"目标统一 <b>1.79e308 反物质</b>；进入 / 退出挑战会完整重置AM层，但不给 IP / 无限次数。<br>" +
		"标注规则：<b>CnB</b> 完成奖励（永久）、<b>CnC</b> 进行中限制，两者不可互换。<br><br>" +
		"<b>C1C</b> A1D 数量（按 effPcs）^0.5、效果数量 ×0.5　|　<b>C1B</b> 自动 A1D；AD Startcost ÷4^完成数<br>" +
		"<b>C2C</b> AD 倍率 ÷3^序号　|　<b>C2B</b> 自动 A2D；AD 倍率 ×(1+DB×0.1+TB×0.25+G×1.5)^2<br>" +
		"<b>C3C</b> 买维度/Ts 后倍率降至 0.1%，每秒 +0.1%　|　<b>C3B</b> 自动 A3D；AD 倍率 ×(1+0.1×本次无限秒数)<br>" +
		"<b>C4C</b> MultpP^0.75　|　<b>C4B</b> 自动 A4D；AD MultpP +0.1<br>" +
		"<b>C5C</b> costPcs ×1.25　|　<b>C5B</b> 自动 A5D；AD Basecost ×0.95<br>" +
		"<b>C6C</b> A7D/A8D 倍率 ×0；DB/星系改吃 A6D 且价格 ×2　|　<b>C6B</b> 自动 A6D；DB/TB/G Basecost ×0.95<br>" +
		"<b>C7C</b> 奇数维度数量（按 effPcs）^0.75、效果数量 ×0.5　|　<b>C7B</b> 自动 A7D；AD 倍率 ×(lg(100+AD数量))^2<br>" +
		"<b>C8C</b> DB/星系失效；献祭 = 现倍率 × 获得倍率　|　<b>C8B</b> 自动 A8D；献祭倍率 ×(1+献祭前 A8D 有效数量)^3<br>" +
		"<b>C9C</b> Ts 有效数量 ×0.5（不取整）　|　<b>C9B</b> 自动 Ts；Ts MultpP +0.02<br>" +
		"<b>C10C</b> DB 效果失效，改以 ^2 降价　|　<b>C10B</b> 自动 DB；DB 保留当前反物质数量<br>" +
		"<b>C11C</b> 星系效果 ×0.2　|　<b>C11B</b> 自动星系；星系第一效果系数 +0.01<br>" +
		"<b>C12C</b> TB 第一效果 ×0、第二效果系数 −15　|　<b>C12B</b> 自动 TB；TB 保留 DB 数量<br>" +
		"<b>C13C</b> 偶数 AD 倍率 ×0；奇数维度链式生成；IU 全失效　|　<b>C13B</b> 被动 IP = 可获IP×0.02/(lg(100+可获IP))^0.5；无限次数 = DB峰值^0.75（保底 1）<br>" +
		"</div>"
}

function ADL_ui_text_inf() {
	return '<div class="side-note">' +
		"<h3>无限（I）</h3>" +
		"<b>重置</b>：反物质层（AM）的所有内容 —— 8 个维度的购买次数与生产累积、Tkspd、DS、DB、星系，反物质归 0。<br>" +
		"<b>不重置</b>：挑战层（C）/ 无限挑战 / PU / NG；复制品（Rep）数量与计时清空、升级等级保留。<br>" +
		"重置后反物质归 0，下一 tick 由保底补回 1 个 A1D 的价钱。<br><br>" +
		"<b>收益（IP）</b><br>" +
		"IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))<br>" +
		"反物质取<b>重置前</b>的值；不取整。这就是 Nerf1.2 的公式 —— NG 点越多，同一次无限拿到的 IP 越少。<br>" +
		"例：反物质 1e300、NG 0 点 → 10^(300÷300) = 10 IP；有 1 NG 点 → 10^(300÷320) ≈ 8.66 IP。<br><br>" +
		"<b>无限维度（ID1–ID8）</b><br>" +
		"IDcost = Startcost × Basecost^pricePcs × Basescale^((pricePcs/5)^1.7)<br>" +
		"IDmult = MultpP^effPcs；产量 = amt × IDmult（不吃 Tickspeed）<br>" +
		"链式生产：ID8→ID7→…→ID1→Infinity Power；ADMult × max(1, Infinity Power)^4<br>" +
		"8 组数值照旧版；Rep 倍率 (lg(10+Rep))^3 已接入；IC 奖励因子因 IC 层占位暂不接。<br>" +
		"无限重置：ID 等级保留、数量回到价格次数、Infinity Power 清零。<br><br>" +
		"<b>重置门槛</b>：当前反物质 ≥ 1.79e308。<br>" +
		"<b>显示条件</b>：达成「1 NG 点」里程碑后，本层才出现在树上。<br>" +
		"<b>待 YG 给定</b>：IP 的用途（目前只累计）。" +
		"</div>"
}

function ADL_ui_text_rep() {
	return '<div class="side-note">' +
		"<h3>复制品层 · 机制效果公式</h3>" +
		"<span style='font-size:12px;opacity:.7'>Rep = 复制品数量；pcs = 购买次数（新版口径 effPcs = pricePcs = pcs）。数值照旧版 v0.1.20。</span><br><br>" +
		"<b>复制间隔</b> = 2 × (1 + 0.01×lg(1+Rep)) × 2^(lg(1+Rep)÷500) × 0.95^pcs 秒<br>" +
		"<b>复制能力</b> = 1 + pcs÷100；每间隔秒 Rep 数量 × 复制能力<br>" +
		"<b>复制品倍率</b> = (lg(10+Rep))^3，乘进每个 ID 的倍率<br><br>" +
		"<b>【复制品升级 · 花 IP】</b><br>" +
		"RepU1（复制间隔）效果 = 间隔 × 0.95^pcs；价格 = 10^(50 + 20×pcs + (pcs÷10)^2)<br>" +
		"RepU2（复制能力）效果 = 1 + pcs÷100；价格 = 10^(50 + 10×pcs + 0.2×(pcs÷10)^1.5)<br><br>" +
		"<i>初始 1 个复制品。无限重置清空数量与计时、升级等级保留。旧版 IC6/IC7 相关分支因 IC 层占位暂未接。</i>" +
		"</div>"
}

function ADL_ui_text_ic() {
	return '<div class="side-note">' +
		"<h3>无限挑战（IC）</h3>" +
		"暂无内容。<br>" +
		"待 YG 给定：IC 清单、目标值、<br>" +
		"进行中限制（ICnC）与完成奖励（ICnB）。" +
		"</div>"
}
