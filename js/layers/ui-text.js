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
		"暂无内容。<br>" +
		"待 YG 给定：<br>" +
		"· 重置需求<br>" +
		"· 重置范围（清哪些层 / 保留哪些）<br>" +
		"· NG 点收益<br>" +
		"· 里程碑" +
		"</div>"
}

function ADL_ui_text_pu() {
	return '<div class="side-note">' +
		"<h3>永久升级（PU）</h3>" +
		"暂无内容。<br>" +
		"待 YG 给定：升级清单（编号 / 价格 / 货币 / 效果公式）。<br>" +
		"永久升级跨 NG 保留。" +
		"</div>"
}

// ---------------- 树层（v0.1.2 建层，机制待定） ----------------

function ADL_ui_text_a() {
	return '<div class="side-note">' +
		"<h3>反物质（AM）</h3>" +
		"<b>维度</b>：A1D–A8D，A1D 生产反物质，A2D→A1D … A8D→A7D。<br>" +
		"【一键买满】把 8 个维度与 Tkspd 各买到买不起为止（不含 DB / 星系这两个重置项）。快捷键 <b>M</b>。<br><br>" +
		"<b>ADMult（维度倍率）</b><br>" +
		"A[n]Dmult = MultpP^effpcs × DBMult<br>" +
		"（A8D 再额外 × DSMult：A8Dmult = MultpP^effpcs × DBMult × DSMult）<br><br>" +
		"<b>数量</b><br>" +
		"A[n]D数量 = A[n]Deffpcs + 上一维度生产出来的数量<br>" +
		"（A8D 没有上一维度，就是 A8D 的 effpcs）<br><br>" +
		"<b>产量</b><br>" +
		"A1D→反物质 = A1D数量 × A1Dmult × Tkspd<br>" +
		"A(n)D→A(n−1)D = A(n)D数量 × A(n)Dmult × Tkspd<br>" +
		"（同一 tick 先算完所有增量再统一累加，不会同 tick 连锁加速）<br><br>" +
		"<b>Tkspd（计数频率）</b><br>" +
		"Tkspd_upg_effect = (1.13 + Geffect1) × Geffect2<br>" +
		"Tkspd 效果 = Tkspd_upg_effect^effpcs（A1D–A8D 的产量都乘它）<br>" +
		"Tkspdcost = 1 × 20^costpcs × 2.5^((costpcs ÷ 5)^1.7)<br><br>" +
		"<b>价格</b><br>" +
		"A[n]Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs ÷ 5)^1.7)<br>" +
		"costpcs = 价格购买数（pricePcs）；effpcs = 有效购买数（effPcs）<br>" +
		"每维参数（MultpP / Startcost / Basecost / Basescale）见代码，一维一组、不共用。<br><br>" +
		"<b>维度提升（DB）</b><br>" +
		"花费：<b>A8D</b>（不是反物质），A8D 数量 ≥ DBcost 才能买<br>" +
		"重置范围：所有维度（购买次数 + 生产累积）、Tkspd、反物质（归 0）、DSMult（归 1）<br>" +
		"保留：DB 自己的购买次数、献祭次数<br>" +
		"DBMult = 2.5^effpcs（乘在所有维度倍率上）<br>" +
		"DBcost = 1 + 1.2 × costpcs + (1 + 0.05 × costpcs)^2<br><br>" +
		"<b>星系（G）</b><br>" +
		"花费：A8D；重置范围：所有维度、Tkspd、DS（归 1）、DB（归 0）、<b>反物质（归 0）</b><br>" +
		"Gcost = 5 + 3 × costpcs + (1 + 0.2 × costpcs)^2<br>" +
		"Geffect1 = 0.01 × G^1.25（加进 Tkspd 的底数）<br>" +
		"Geffect2 = 1.01^G（再乘一次）<br>" +
		"没有 MultpP —— 星系只改 Tkspd 的底数，不改维度倍率<br>" +
		"（反物质归 0 后会由保底补回 1 个 A1D 的钱）<br><br>" +
		"<b>保底（防死锁）</b><br>" +
		"没有 A1D（数量 0）且反物质不足以买 1 个 A1D 时，自动把反物质补到 1 个 A1D 的价格。<br>" +
		"（每 tick 检查；补的是「正好能买 1 个」，仍要自己点购买）<br><br>" +
		"<b>维度献祭（DS）</b><br>" +
		"效果：A1D–A7D 的<b>生产累积清零</b>（A8D 不受影响）<br>" +
		"保留：A1D–A7D 的购买次数不动（价格不回落）；数量因此降到「有效购买数」<br>" +
		"DSMult = (log10(A1D数量) ÷ 10)^2（取献祭前的 A1D 数量）<br>" +
		"A8Dmult = MultpP^effpcs × DSMult<br>" +
		"条件：有 A8D，且本次 DSMult 高于当前 DSMult（初值 1）；不满足时按钮不可点<br><br>" +
		"<b>数量口径</b><br>" +
		"生产读「数量」（= effPcs + 生产累积）；价格读「价格购买数」（pricePcs）；倍率读「有效购买数」（effPcs）。" +
		"</div>"
}

function ADL_ui_text_ch() {
	return '<div class="side-note">' +
		"<h3>挑战（C）</h3>" +
		"暂无内容。<br>" +
		"待 YG 给定：挑战清单、目标值、<br>" +
		"进行中限制（CnC）与完成奖励（CnB）。<br>" +
		"标注规则：CnB 永久生效，CnC 只在挑战进行中生效，两者不可互换。" +
		"</div>"
}

function ADL_ui_text_inf() {
	return '<div class="side-note">' +
		"<h3>无限（I）</h3>" +
		"暂无内容。<br>" +
		"待 YG 给定：重置门槛、IP 收益公式、<br>" +
		"无限升级清单、无限维度数据。" +
		"</div>"
}

function ADL_ui_text_rep() {
	return '<div class="side-note">' +
		"<h3>复制品（Rep）</h3>" +
		"暂无内容。<br>" +
		"待 YG 给定：复制间隔 / 复制能力公式、<br>" +
		"升级项价格与效果、复制品参与的计算。" +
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
