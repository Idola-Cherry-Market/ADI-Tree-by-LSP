/* core-stat.js —— 调试倍速
 * 从 core.js 拆出（2026-12-01，原 @@ [17]）；函数名与数值不变，仅物理位置变化。
 * 所有 core-*.js 必须在 ui-text/side/row1/row2/row3/tree 之前加载；顺序见 js/mod.js 的 modFiles。
 */

// @@ [17] 调试倍速 @@
// ============================================================
// 测试用 · 游戏倍速 / Game Speed（调试工具，不是玩法内容，不计入平衡）
//
//   直接复用引擎原生 `player.devSpeed`（js/game.js:419：`if (player.devSpeed) diff *= player.devSpeed`），
//   不自己改主循环、也不改任何产量公式 —— 所以倍速下所有机制（维度链、DS、DB、星系、保底）
//   走的都是同一套代码，测试结果与正常速度一致。
//
//   · 界面：统计页下方的「测试倍速」按钮组；快捷键 `[` 减速 / `]` 加速 / `0` 复位 1×
//   · 提示：devSpeed ≠ 1 时引擎右上角浮层会自动显示「Dev Speed: Nx」（systemComponents.js:108）
//   · 存档：devSpeed 存在 player 里，**会跟着存档一起保存**；不想带着就点「1×」或按 0
//   · 同时会加速「游玩时间」统计（引擎 addTime(diff) 吃的是同一个 diff），这是预期行为
//   · 不支持 0×（暂停）：引擎写的是 `if (player.devSpeed)`，0 是假值会被直接忽略；
//     想暂停请用系统暂停，或把倍速调到最小的 0.01 让时间几乎不动
// ============================================================

// 可选倍速档位（按钮与快捷键共用这一份，改档位只改这里）
const ADI_SPEED_PRESETS = [1, 2, 5, 10, 20, 50, 100, 1000]

// 当前倍速（引擎约定：不存在或为 1 时按 1 处理；存成普通 number，避免 number×Decimal 的类型问题）
function ADI_devSpeed() {
	if (!player || !player.devSpeed) return 1
	return Number(player.devSpeed)
}

// 设置倍速：clamp 到 [0.01, 1e6]，避免 0（引擎会忽略）和离谱大的值把一帧算爆
function ADI_setDevSpeed(x) {
	const n = Number(x)
	player.devSpeed = isFinite(n) ? Math.min(1e6, Math.max(0.01, n)) : 1
}

// 当前倍速落在档位表的第几档（不在档位上时取不超过它的最高档）
function ADI_speedIndex() {
	const cur = ADI_devSpeed()
	let idx = 0
	for (let i = 0; i < ADI_SPEED_PRESETS.length; i++) {
		if (ADI_SPEED_PRESETS[i] <= cur + 1e-9) idx = i
	}
	return idx
}

// 快捷键用：dir > 0 升一档，dir < 0 降一档（到头就停）
function ADI_stepDevSpeed(dir) {
	const idx = ADI_speedIndex()
	const next = Math.min(ADI_SPEED_PRESETS.length - 1, Math.max(0, idx + (dir > 0 ? 1 : -1)))
	ADI_setDevSpeed(ADI_SPEED_PRESETS[next])
}

// 统计页的「测试倍速」按钮定义（side.js 用，id = 11 + 档位序号）
// 当前档位标 ✓。注意 ✓ 必须放在 **title** 里：引擎的 clickable 模板里 title 读 tmp（每次刷新会
// 触发重渲染），display 读 layers（函数实时调但不产生响应式依赖），放在 display 里会卡着不刷新。
function ADI_speedClickable(i) {
	const preset = ADI_SPEED_PRESETS[i]
	const isCurrent = function () { return Math.abs(ADI_devSpeed() - preset) <= 1e-9 }
	return {
		title: function () { return "×" + preset + (isCurrent() ? " ✓" : "") },
		tooltip: "把游戏倍速设为 ×" + preset + "（测试用；会写进存档，按 0 复位）",
		display: function () { return "" },
		canClick: function () { return true },
		onClick: function () { ADI_setDevSpeed(preset) },
	}
}


