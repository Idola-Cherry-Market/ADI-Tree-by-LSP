/* row1.js —— 树第 1 行的层（按 YG 定的层树填；旧项目这里是 PU / NG）
 *
 * 约定：
 *   - 层 id、节点字母、row / displayRow / position 由层树决定，先在 docs/GLOSSARY.md 登记再写代码
 *   - 能用的原生字段先查 docs/TMT-functions.md：layerShown / branches / getResetGain / getNextAt /
 *     canReset / onPrestige / resetsNothing / update(diff) / automate() / passiveGeneration
 *   - type:"none" 的层引擎 doReset 会早退（game.js），这类层的重置要自己挂 onEnter/onExit
 *
 * 当前状态：骨架，无层。
 */
