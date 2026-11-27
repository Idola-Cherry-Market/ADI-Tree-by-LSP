/* ui-text.js —— 各层「说明」页的公式文字（TMT 层定义里 tabFormat 引用）
 *
 * 位置：js/layers/ui-text.js，modFiles 第 2 项（core.js 之后、side/row*.js 之前）。
 *
 * 写法约定（YG 指定）：
 *   - 一条一行：`机制名 = 公式`
 *   - 来源一律用简称（见 docs/GLOSSARY.md）；条件取值写成 `(来源 → 值)`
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
		"不参与任何计算；列出哪些项由 YG 定。" +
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
