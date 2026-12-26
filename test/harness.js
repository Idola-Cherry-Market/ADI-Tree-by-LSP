/* 无头模拟（重建版）—— 回归检测工具
 *
 * 用途：确认改动没有崩溃 / NaN / 逻辑错误。**不追求通关时长精确**（时长由 YG 亲自游玩测）。
 * 用法：在项目根目录跑 `node test/sim.js`（在别的目录跑会 MODULE_NOT_FOUND）。
 *   - `ADI_SIM_SECS=600` 可改模拟时长（默认 600 秒游戏内时间）
 *   - 挑战未达标会打印 `cX:FAIL(...)`，那是数值结果，不是报错
 *
 * 与引擎的差异（保持与旧项目一致的口径）：
 *   - 按 modFiles 顺序加载 core → ui-text → row1 → row2 → row3；不加载 tree.js（布局与数值无关）
 *   - 复刻 TMT tick 顺序：先按 getPointGen() × diff 加主资源，再跑各层 update(diff)
 *   - 层代码若要用引擎函数（hasUpgrade / inChallenge 等），需要在这里补 shim
 *   - 自动购买策略写在层代码的 ADI_simTick(dt) 里（若存在则每 tick 调用），避免把策略塞进 sim
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const Decimal = require(path.join(root, "js", "technical", "break_eternity.js"));

// 与 js/mod.js 的 modFiles 同序（core-* 全部在 ui-text/side/row*/tree 之前）
const LAYER_FILES = [
  "core.js", "core-challenges.js", "core-pu.js", "core-ng.js",
  "core-a.js", "core-ctn.js", "core-auto.js", "core-inf.js", "core-rep.js",
  "core-eternity.js", "core-er.js", "core-dlt.js", "core-stat.js",
  "ui-text.js", "side.js", "row1.js", "row2.js", "row3.js", "row4.js",
];
// 源码级自检要扫全部 core 文件（原来只有一个 core.js），这里拼成一份
const CORE_SRC = LAYER_FILES.filter((f) => f.startsWith("core"))
  .map((f) => fs.readFileSync(path.join(root, "js", "layers", f), "utf8")).join("\n");

const layers = {};
let playerRef = null;
let tmpRefreshCount = 0;   // 体检：整段模拟里 updateBuyableTemp 被调用的次数

const sandbox = {
  Decimal, console, Math, Number, Object, Array, JSON, String, Boolean,
  addLayer(id, def) { layers[id] = def; },
  layers,      // 引擎里 layers 是全局（js/layers.js）；层代码要枚举层级（如 NG 重置）时得能拿到它
  tmp: {},
  player: null,

  // ---- 引擎函数 shim（层代码用到新的原生函数时在这里补） ----
  getStartPoints() { return new Decimal(10); },
  // easyAccess.js 的购买次数读写：sim 没有 easyAccess，按同样的语义补
  getBuyableAmount(layer, id) {
    const l = playerRef[layer];
    return l && l.buyables ? l.buyables[id] : undefined;
  },
  setBuyableAmount(layer, id, amt) {
    const l = playerRef[layer];
    if (l && l.buyables) l.buyables[id] = amt;
  },
  addBuyables(layer, id, amt) {
    const l = playerRef[layer];
    if (l && l.buyables) l.buyables[id] = l.buyables[id].add(amt);
  },
  // 引擎用 tmp 缓存算好的 cost/effect；sim 不建 tmp，效果函数直接吃当前值。
  // 但调用次数要计数：自动购买如果退回「每买一次刷一次整层」，这里会爆掉（见文件末尾的体检断言）。
  updateBuyableTemp() { tmpRefreshCount++; },
  // 引擎 js/utils.js:93 的 buyMaxBuyable：只做前置检查 + 转发购买项自己的 buyMax
  buyMaxBuyable(layer, id) {
    const b = layers[layer] && layers[layer].buyables && layers[layer].buyables[id];
    if (!b || typeof b.buyMax !== "function") return;
    b.buyMax();
  },
  // 对齐引擎 easyAccess.js: hasUpgrade 同时兼容数字 / 字符串 id（存档两种格式都可能出现）
  hasUpgrade(layer, id) {
    const l = playerRef[layer];
    return !!l && Array.isArray(l.upgrades) &&
      (l.upgrades.includes(Number(id)) || l.upgrades.includes(String(id)));
  },
  hasChallenge(layer, id) {
    const l = playerRef[layer];
    return !!(l && l.challenges && (l.challenges[Number(id)] || 0) > 0);
  },
  inChallenge(layer, id) {
    const l = playerRef[layer];
    return !!(l && l.activeChallenge === Number(id));
  },
  hasMilestone(layer, id) {
    const l = playerRef[layer];
    if (!l || !l.milestones) return false;
    return l.milestones.includes(Number(id)) || l.milestones.includes(String(id));
  },
  format(x) { return String(x); },
  formatWhole(x) { return String(x); },

  // ---- 引擎 game.js:140 的 layerDataReset 等价实现 ----
  // sim 不加载 game.js，按同样语义补一个。关键：引擎 148 行用 Vue.set 把 buyables 等**换成新对象**，
  // 153 行 layOver 只覆盖新对象，158–160 行才把 keep 里存的旧对象引用装回。
  // 所以这里必须先换新对象再复原；否则 keep:["buyables"] 保存的引用会被原地清零，sim 与浏览器行为相反。
  Vue: { set(obj, key, val) { obj[key] = val; } },
  layerDataReset(layer, keep = []) {
    const p = playerRef[layer];
    const def = layers[layer];
    if (!p) return;
    const saved = { unlocked: p.unlocked };
    for (const k of keep) if (p[k] !== undefined) saved[k] = p[k];

    for (const key of ["buyables", "clickables", "challenges", "grid"]) {
      if (p[key] !== undefined) p[key] = {};
    }
    const st = (typeof def.startData === "function") ? (def.startData() || {}) : {};
    for (const k in st) p[k] = st[k] instanceof Decimal ? new Decimal(st[k]) : st[k];

    // 引擎 getStartLayerData(save.js:100/115-123)：容器里每个 plain object 购买项填 0
    if (def.buyables) {
      p.buyables = p.buyables || {};
      for (const b in def.buyables) if (p.buyables[b] === undefined) p.buyables[b] = new Decimal(0);
    }
    if (def.clickables) {
      p.clickables = p.clickables || {};
      for (const c in def.clickables) if (p.clickables[c] === undefined) p.clickables[c] = 0;
    }
    if (def.challenges) {
      p.challenges = p.challenges || {};
      for (const c in def.challenges) if (p.challenges[c] === undefined) p.challenges[c] = 0;
    }
    // 引擎还会清这三样（game.js:154–156），sim 跟着对齐，NG 重置才测得出"挑战/升级被清干净"
    p.upgrades = [];
    p.milestones = [];
    p.achievements = [];

    for (const k in saved) p[k] = saved[k];
  },
  // 引擎 game.js:165 的 addPoints：inf 的 IP 入账走它（无 best/total 时等价于 points += gain）
  addPoints(layer, gain) {
    const l = playerRef[layer];
    if (!l) return;
    l.points = l.points.add(gain).max(0);
    if (l.best) l.best = l.best.max(l.points);
    if (l.total) l.total = l.total.add(gain);
  },
  // 引擎 game.js:175 的 doReset —— 项目里只有 ng 走 static + resetsNothing 这条路径。
  // 直接读层定义上的 hook（相当于 temp.js 已算好 tmp[layer]），这样 sim 能验到 static 配置本身。
  doReset(layer, force = false) {
    const def = layers[layer];
    if (!def || (def.type || "none") === "none") return;
    if (!force) {
      if (def.canReset && !def.canReset.call(def)) return;
      const baseAmount = def.baseAmount ? def.baseAmount.call(def) : new Decimal(0);
      const requires = def.requires !== undefined ? new Decimal(def.requires) : new Decimal(0);
      if (baseAmount.lt(requires)) return;
      const gain = def.getResetGain ? def.getResetGain.call(def) : new Decimal(1);
      const nextAt = def.getNextAt ? def.getNextAt.call(def, false) : new Decimal(1);
      if (baseAmount.lt(nextAt)) return;
      if (def.onPrestige) def.onPrestige.call(def, gain);
      sandbox.addPoints(layer, gain);
    }
    if (def.resetsNothing) return;   // game.js:211
    // 其余路径（rowReset / player.points 归位）本项目不依赖，不需要模拟
  },
};
vm.createContext(sandbox);

for (const f of LAYER_FILES) {
  vm.runInContext(fs.readFileSync(path.join(root, "js", "layers", f), "utf8"), sandbox, { filename: f });
}

// 按层定义建 player：startData() 之后补齐引擎在运行时才会建的容器字段（buyables / upgrades / ...）
function newPlayer() {
  const p = { points: new Decimal(10), timePlayed: 0, maxPoints: new Decimal(0),
    adiAmFree: false, adiIdFree: false, adiDbKeepG: false,
    adiInfRowUnlocked: false, adiERowUnlocked: false,
    adiContinuumOn: false };   // 里程碑锁存标记 + Continuum 开关（mod.js addedPlayerData 根字段）
  playerRef = p;
  sandbox.player = p;

  for (const id in layers) {
    const def = layers[id];
    if (typeof def.startData !== "function") continue;
    const d = def.startData() || {};

    if (def.buyables) {
      d.buyables = d.buyables || {};
      for (const b in def.buyables) if (d.buyables[b] === undefined) d.buyables[b] = new Decimal(0);
    }
    if (def.clickables) {
      d.clickables = d.clickables || {};
      for (const c in def.clickables) if (d.clickables[c] === undefined) d.clickables[c] = 0;
    }
    if (def.upgrades) d.upgrades = d.upgrades || [];
    if (def.challenges) {
      d.challenges = d.challenges || {};
      for (const c in def.challenges) if (d.challenges[c] === undefined) d.challenges[c] = 0;
      if (d.activeChallenge === undefined) d.activeChallenge = null;
    }
    if (def.milestones) d.milestones = d.milestones || [];

    p[id] = d;
  }
  return p;
}

newPlayer();

// 树页不是真实玩法层，不参与模拟
const gameLayers = Object.keys(layers).filter((id) => !id.startsWith("tree"));
console.log("加载 " + LAYER_FILES.length + " 个层文件，注册 " + Object.keys(layers).length + " 个条目（玩法层 " + gameLayers.length + " 个）");

if (gameLayers.length === 0) {
  console.log("骨架阶段：还没有任何玩法层，跳过模拟（未崩溃即通过）。");
  process.exit(0);
}

// 口径自检：没有「增益有效购买数 / 降低价格购买数」的效果时，三者必须完全相等。
// 以后加了这类效果，这里会报出来——那是预期差异，届时改成按效果判定。
{
  const bad = [];
  for (const id of gameLayers) {
    const def = layers[id];
    if (!def.buyables) continue;
    for (const b in def.buyables) {
      const a = sandbox.ADI_pcs(id, b);
      if (!a.eq(sandbox.ADI_effPcs(id, b)) || !a.eq(sandbox.ADI_costPcs(id, b))) bad.push(id + "/" + b);
    }
  }
  console.log("数量口径自检（effPcs = costPcs = pcs）：" + (bad.length ? "不一致 " + bad.join(", ") : "通过"));
}

// 口径自检 B：三段顺序标记 + 有底数的幂全在乘除步（YG 2026-11-28）。
// YG 已取消「变化项不许包函数」的命名禁令，这里不再扫函数名。
{
  const bad = [];
  const coreSrc = CORE_SRC;
  for (const marker of ["第一步：加减", "第二步：乘除", "第三步：乘方"]) {
    if (!coreSrc.includes(marker)) bad.push("core.js:缺三段标记「" + marker + "」");
  }
  // YG 2026-11-28：ADMult 里「对整个 ADMult 的乘方」才算乘方步（= MultpP^effpcs），
  // 其他所有来源的倍率（DBMult / PU / DS）一律属于乘除步。这里守住这条。
  // 维度倍率的「三段」现在只写一次（ADI_dimMultBase）：断言打在这个通用函数上，
  // 再断言 8 个公开名都是转发——这样「只改一处」不再等于「绕过自检」。
  const genM = coreSrc.match(/function ADI_dimMultBase\(n\) \{([\s\S]*?)\n\}/);
  if (!genM) bad.push("找不到 function ADI_dimMultBase(n)");
  else {
    const body = genM[1];
    // 四处：MultpP^effpcs、IC8C Rep^0.5、IC4C ^0.75、IC4B ^1.05
    const powCount = body.split(".pow(").length - 1;
    if (powCount !== 4) bad.push("ADI_dimMultBase 的乘方次数 = " + powCount + "（应为 4）");
    if (body.indexOf("ADI_ch4Base(n).times(ADI_ipbEffect(2)).pow(effPcs)") < 0) bad.push("ADI_dimMultBase 的底数应是 ch4Base × IPB1.2 效果");
  }
  for (let i = 1; i <= 8; i++) {
    const wRe = new RegExp("function ADI_A" + i + "Dmult\\(\\)\\s*\\{\\s*return ADI_dimMultBase\\(" + i + "\\)");
    if (!wRe.test(coreSrc)) bad.push("ADI_A" + i + "Dmult 应转发到 ADI_dimMultBase(" + i + ")");
  }
  // 最终判据：**有底数的幂一律归乘除**；乘方步只放「对最终结果 v 生效、无底数」的乘方。
  // YG 2026-12-01：放行所有 v.pow(...)（v 是最终结果、指数任意），其余 .pow( 仍报违规。
  const powSegs = coreSrc.split("// —— 第三步：乘方");
  for (let i = 1; i < powSegs.length; i++) {
    const tail = powSegs[i].split("\n}")[0].split("v.pow(").join("");
    if (tail.indexOf(".pow(") >= 0) bad.push("第 " + i + " 处「第三步：乘方」之后仍有幂运算");
  }
  console.log("写法自检（加减→乘除→乘方 三段 + 有底数的幂全在乘除步）：" + (bad.length ? "违规 " + bad.join("；") : "通过"));}

// 静态检查：单次购买函数（*Once）体内不得刷 tmp —— 刷新只能出现在「买一次 / 买满」的包装里。
// 2026-12-05 的坑：自动买 ID/IPB/Rep 的 while 循环每买一次就刷一次整层 tmp（最坏 12,000 次/帧）。
{
  const badOnce = [];
  const reOnce = /function (ADI_buy\w+Once)\(([^)]*)\) \{([\s\S]*?)\n\}/g;
  let mo;
  while ((mo = reOnce.exec(CORE_SRC))) {
    if (mo[3].indexOf("updateBuyableTemp") >= 0) badOnce.push(mo[1]);
  }
  console.log("写法自检（*Once 单次购买不刷 tmp）：" + (badOnce.length ? "违规 " + badOnce.join(", ") : ("通过（" + (CORE_SRC.match(/function ADI_buy\w+Once\(/g) || []).length + " 个）")));
  if (badOnce.length) process.exitCode = 1;
}

// 静态防坑自检：把「改错会在浏览器炸 / 静默失效」的坑变成断言，不再靠人记。
// 覆盖 AGENTS.md 坑表里已根治的几条：modFiles 顺序、loader.async、head 外链、tooltip、side-note。
{
  const bad = [];
  const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

  // modFiles：core.js 第一、tree.js 最后、core-* 全在 ui-text 前、与 sim 的 LAYER_FILES 同序
  const modSrc = read("js/mod.js");
  const mfBlock = modSrc.match(/modFiles:\s*\[([\s\S]*?)\]/);
  if (!mfBlock) bad.push("mod.js 读不到 modFiles 数组");
  else {
    const mf = [...mfBlock[1].matchAll(/"([^"]+\.js)"/g)].map((m) => m[1]);
    if (mf[0] !== "layers/core.js") bad.push("modFiles 第一项必须是 layers/core.js");
    if (mf[mf.length - 1] !== "tree.js") bad.push("modFiles 最后一项必须是 tree.js");
    const uiAt = mf.indexOf("layers/ui-text.js");
    mf.forEach((f, i) => {
      if (f.startsWith("layers/core-") && uiAt >= 0 && i > uiAt) bad.push("core-* 必须在 ui-text 前：" + f);
    });
    const expect = LAYER_FILES.map((f) => "layers/" + f).concat(["tree.js"]);
    if (mf.join(",") !== expect.join(",")) bad.push("modFiles 与 sim LAYER_FILES 不同序");
  }

  // loader.js：必须 IDL 属性 script.async = false，不能 setAttribute("async",...)（布尔属性陷阱）
  // 先剥掉注释行——注释里会提到这个坑的字面写法，不能算违规。
  const loaderSrc = read("js/technical/loader.js").split("\n")
    .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line)).join("\n");
  if (!/script\.async\s*=\s*false/.test(loaderSrc)) bad.push("loader.js 缺 script.async = false");
  if (/setAttribute\(\s*['"]async['"]/.test(loaderSrc)) bad.push("loader.js 仍在用 setAttribute(async)");

  // index.html：<head> 禁外链 CSS/JS（国内网络会白屏）
  const head = read("index.html").split("</head>")[0];
  if (/<(?:link|script)[^>]+(?:href|src)\s*=\s*["']https?:/i.test(head)) bad.push("index.html head 有外链 CSS/JS");

  // 存储统一走 ADI_getItem / ADI_setItem：除 save.js 的封装内部外，禁裸 localStorage
  const layerSrc = LAYER_FILES.map((f) => read("js/layers/" + f)).join("\n");
  if (/localStorage\s*\.\s*(?:getItem|setItem|removeItem)/.test(layerSrc)) {
    bad.push("层文件里有裸 localStorage 调用（应走 ADI_getItem/ADI_setItem）");
  }
  const saveSrc = read("js/utils/save.js");
  if (!/function\s+ADI_getItem/.test(saveSrc) || !/function\s+ADI_setItem/.test(saveSrc)) {
    bad.push("save.js 缺 ADI_getItem / ADI_setItem 封装");
  }
  if (/btoa\(JSON\.stringify\(player\)\)/.test(saveSrc)) {
    bad.push("exportSave 仍在用裸 btoa（含中文 tab 名会抛 InvalidCharacterError）");
  }
  const uiSrc = fs.readFileSync(path.join(root, "js", "layers", "ui-text.js"), "utf8");
  // v2.1.9：说明页统一成「维度 / Buyable」两组公式；旧版整页公式列表已清空。
  if (uiSrc.indexOf("function ADI_formulaPage(") < 0) bad.push("说明页缺少统一公式页渲染器 ADI_formulaPage");
  for (const oldText of [
    "每个 Buyable 的购买数口径",
    "Continuum：effPcs = max(已购, 当前反物质反解 pcs)",
    "CDcost = Startcost",
    "TD Cost = (Start * Nerf2.2)",
    "AD effpcs =（0 + ADpcs",
  ]) {
    if (uiSrc.indexOf(oldText) >= 0) bad.push("说明页仍残留旧公式「" + oldText + "」");
  }
  const uiPageSpecs = [
    ["a", ["A0D", "A1D–A8D", "costPcs =", "effPcs =", "Mult =", "Cost =", "amt =", "Tickspeed upg", "DB", "TB", "G", "的效果为", "IC7C→0.5", "→ ×DltU1.1 → ^Nerf2.3", "→ Dlt（膨胀最后）"]],
    ["inf", ["ID1–ID8", "IPB1.1–1.4", "Mult =", "amt =", "效果：", "升级", "Cost", "8×ER1.1.4×NG点²", "× DltU2.2] → ^Nerf3.1 → Dlt（膨胀最后）"]],
    ["ctn", ["CD1–CD4", "CPB1.1–5.1", "Mult =", "amt =", "效果", "升级", "Cost", "× IU2.4", "0.25 + IU3.4", "CU5.1系数"]],
    ["e", ["TD1–TD8", "EPB1.1–1.3", "Mult =", "amt =", "效果", "升级", "Cost", "永恒次数达到 7", "被动连续次数", "时间碎片项", "lg(10 +TS) ^0.8", "[12 + ER1.4.5]", "计数频率升级数", "7 次 Ctn 保留级别提高到 I，被动生成连续次数", "10 次：反物质（AM）里程碑保留级别提升到 E", "15 次：无限升级、连续升级保留级别提升到 E", "40 次：无限（I）里程碑保留级别提升到 E"]],
    ["rep", ["复制间隔 =", "RepU1", "RepU2", "effPcs =", "的效果为", "Cost =", "1.79e308"]],
    ["er", ["ET 购买项", "effPcs =", "效果", "Cost"]],
    ["dlt", ["dtB1.1–1.3", "effPcs =", "效果", "升级", "Cost", "峰值dt", "1.79e308", "9^(lg(EPgain)^0.5)", "5 × (1 + 0.1×effPcs) × log(log(峰值dt))^6", "整体小于 0 时为 0", "DltU1.1 的效果为全体 AD（含 A0D）倍率", "DltU2.1 的效果为 Dlt 内 AD（含 A0D）与 Tickspeed ^1.5", "膨胀前生效"]],
    ["pu", ["永久升级（PU）", "升级", "PU0.1"]],
    ["ng", ["Nerf1.1", "Nerf1.2", "Nerf1.3", "Nerf2.1", "Nerf2.2", "Nerf2.3", "Nerf2.4", "Nerf3.1", "NG3 解锁"]],
  ];
  if (uiSrc.indexOf('"维度"') < 0 || uiSrc.indexOf('"Buyable"') < 0) {
    bad.push("说明页统一渲染器缺「维度 / Buyable」分组标题");
  }
  for (const [layerId, anchors] of uiPageSpecs) {
    const m = uiSrc.match(new RegExp("function ADI_ui_text_" + layerId + "\\(\\) [\\s\\S]*?\\n}"));
    const body = m ? m[0] : "";
    if (!body) { bad.push("说明页缺函数 ADI_ui_text_" + layerId); continue; }
    for (const s of anchors) {
      if (body.indexOf(s) < 0) bad.push("说明页结构缺 " + layerId + "：「" + s + "」");
    }
  }
  if (uiSrc.indexOf("时间碎片项 = [7 + ER1.4.5") >= 0) {
    bad.push("时间碎片项旧公式仍留在 A 说明页（应只在永恒说明页）");
  }
  for (const s of ["只有和 PU 相关的量永远不会重置", "QoL 解锁后永不重置", "重置要求：购买当前所有 PU", "买断制，任何重置都不清", "挑战进入和退出的重置级别为无限", "ICnC = 进行中限制"]) {
    if (uiSrc.indexOf(s) < 0) bad.push("无量纲/Buyable 层的说明页缺说明文字：「" + s + "」");
  }
  // CC4B QoL 归属文案（自动 CD / CPB、被动 CP 由 CC4B 解锁；被动连续次数属永恒次数达到 7 的里程碑）
  const cc4bText = "CC4B：解锁 QoL「G 不重置」、被动生成 CP、自动 CPB 与自动 CD；CD 产量×TsEffPcs^(1+G effPcs×0.025)";
  if (uiSrc.indexOf(cc4bText) < 0) bad.push("说明页 CC4B 文案未同步");
  if (uiSrc.indexOf("CC4B（完成 CC4）：被动 CP÷s = CPgain×0.01÷lg(1e10+CPgain)") < 0) {
    bad.push("永恒说明页缺 CC4B 被动 CP 公式");
  }
  const cc4Row4Src = fs.readFileSync(path.join(root, "js", "layers", "row4.js"), "utf8");
  for (const stale of ["Ctn 保留级别→I(6)", "连续升级的保留级别提升到 E；自动购买 CD 和 CPB", "被动生成 CP 和连续次数"]) {
    if (uiSrc.indexOf(stale) >= 0 || cc4Row4Src.indexOf(stale) >= 0) bad.push("仍残留旧文案「" + stale + "」");
  }
  // 所有 buyable 必须挂 buyMax（Shift+点击/自动化共用）；用 vm 里的层定义直接查。
  for (const layerId of Object.keys(layers)) {
    const def = layers[layerId];
    if (!def.buyables) continue;
    for (const id in def.buyables) {
      if (!/^\d+$/.test(id)) continue;
      if (typeof def.buyables[id].buyMax !== "function")
        bad.push("Buyable " + layerId + "/" + id + " 缺 buyMax（应所有 Buyable 都有买满）");
    }
  }
  const buyMaxAllBody = (read("js/layers/core-a.js").match(/function ADI_buyMaxAll\(\)\s*\{([\s\S]*?)\n\}/) || [])[1] || "";
  if (/buyMaxBuyable/.test(buyMaxAllBody) || (buyMaxAllBody.match(/updateBuyableTemp/g) || []).length !== 1) {
    bad.push("ADI_buyMaxAll 应批量 refresh=false、末尾只统一刷一次 a 层 tmp");
  }
  const row2Src = read("js/layers/row2.js");
  if (row2Src.indexOf('"width": "180px"') >= 0 || row2Src.indexOf('"height": "176px"') >= 0) {
    bad.push("IPB 按钮不应再覆盖尺寸（须与无限维度一致）");
  }
  if (row2Src.indexOf('ADI_icChallenge(7, "1e7891")') < 0 || row2Src.indexOf('ADI_icChallenge(8, "1e29000")') < 0) {
    bad.push("IC7/IC8 目标描述文本应与 ADI_icGoal 一致（7=1e7891、8=1e29000）");
  }
  if (row2Src.indexOf('ADI_icChallenge(2, "1e2000")') < 0) {
    bad.push("IC2 目标描述文本应与 ADI_icGoal 一致（2=1e2000）");
  }
  if (row2Src.indexOf('ADI_icChallenge(3, "1e3200")') < 0) {
    bad.push("IC3 目标描述文本应与 ADI_icGoal 一致（3=1e3200）");
  }
  if (row2Src.indexOf('ADI_icChallenge(5, "1e7500")') < 0) {
    bad.push("IC5 目标描述文本应与 ADI_icGoal 一致（5=1e7500）");
  }
  const coreChSrc = read("js/layers/core-challenges.js");
  if (coreChSrc.indexOf("if (n === 2) return new Decimal(10).pow(2000)") < 0) {
    bad.push("ADI_icGoal 应有 IC2 特例 1e2000");
  }
  if (coreChSrc.indexOf("if (n === 3) return new Decimal(10).pow(3200)") < 0) {
    bad.push("ADI_icGoal 应有 IC3 特例 1e3200");
  }
  if (coreChSrc.indexOf("if (n === 5) return new Decimal(10).pow(7500)") < 0) {
    bad.push("ADI_icGoal 应有 IC5 特例 1e7500");
  }
  const row4Src = read("js/layers/row4.js");
  const coreESrc = read("js/layers/core-eternity.js");
  if (coreESrc.indexOf("ADI_eternityPoints().gte(ADI_tdCost(i))") < 0 || coreESrc.indexOf("player.e.points = ADI_eternityPoints().sub(cost)") < 0) {
    bad.push("TD 购买应花 EP（canAfford / buy 都要读 ADI_eternityPoints）");
  }
  if (row4Src.indexOf("时间碎片，转换为") < 0 || row4Src.indexOf("EP gain = 9^(lg(IP)/300)") >= 0) {
    bad.push("永恒主页顶端应换成时间碎片/计数频率升级一行，并删掉旧 EP gain 行");
  }
  if (row4Src.indexOf("DPgain = (lg(IP)÷30)^1.5") < 0 || row4Src.indexOf("IP ≥ 1.79e308") < 0 || row4Src.indexOf("DP = 5^") >= 0) {
    bad.push("Dlt 主页应显示新 DPgain 与 IP 门槛，且无旧 DP=5^ 文案");
  }
  // YG 2026-12-19：PU2.2 显示三个 ID/TD；ER 按钮显示当前效果；无限力量/时间碎片文本显示当前指数/系数
  {
    const puSrc = read("js/layers/core-pu.js"), erSrc = read("js/layers/core-er.js");
    if (puSrc.indexOf('"ID +" + format(ADI_pu32IdExtraPcs(1))') < 0 ||
        puSrc.indexOf('format(ADI_pu32IdExtraPcs(3))') < 0 ||
        puSrc.indexOf('"，TD +" + format(ADI_pu32TdExtraPcs(1))') < 0 ||
        puSrc.indexOf('format(ADI_pu32TdExtraPcs(3))') < 0) {
      bad.push("PU2.2 当前效果应显示 ID/TD 各三个 +n");
    }
    const compSrc2 = read("js/components.js");
    if (erSrc.indexOf("function ADI_erEffectNow(tableId, id)") < 0 ||
        compSrc2.indexOf("Vue.component('er-table'") < 0 ||
        compSrc2.indexOf("erNow(id) { return ADI_erEffectNow(this.data, id) }") < 0) {
      bad.push("ER 按钮应显示当前效果：组件 er-table 调 ADI_erEffectNow（当前：行）");
    }
    // YG 2026-12-21：指定 ER 节点不显示当前效果；ER2.5.4 效果 +5×lg(1e10+EP)^0.5
    if (erSrc.indexOf("const ADI_ER_NOW_HIDDEN = {") < 0 ||
        erSrc.indexOf("ert1: [11, 12, 13, 14, 15, 31, 41, 51]") < 0 ||
        erSrc.indexOf("ert2: [21, 31, 41, 14, 15, 16, 44]") < 0 ||
        compSrc2.indexOf("!!ADI_erData(this.data, id) && ADI_erShowNow(this.data, id)") < 0) {
      bad.push("指定 ER 节点应隐藏当前效果（ADI_ER_NOW_HIDDEN + 组件 erHasNow 判断）");
    }
    if (erSrc.indexOf('54: { base: 33, desc: "TB effPcs +10*lg(1e10+EP)^0.5" }') < 0 ||
        erSrc.indexOf('D(10).times(D("1e10").add(ADI_eternityPoints()).log10().pow(0.5))') < 0) {
      bad.push("ER2.5.4 描述与当前效果应为 +10×lg(1e10+EP)^0.5");
    }
    // YG 2026-12-19：ER1.3.5 显示必须与实际 TD 公式同源（最终 DB MultpP^(DB_effPcs^0.25)），不得用 dbDimMult
    const etSrc = read("js/layers/core-eternity.js"), aSrc = read("js/layers/core-a.js"), ctnSrc2 = read("js/layers/core-ctn.js"), repSrc = read("js/layers/core-rep.js"), coreSrc = read("js/layers/core.js");
    if (erSrc.indexOf('35: () => "×" + format(ADI_er135Mult())') < 0 ||
        erSrc.indexOf('35: () => "×" + format(ADI_dbDimMult().pow(effA(ADI_DB_BUYABLE_ID).pow(0.5)))') >= 0 ||
        etSrc.indexOf('function ADI_er135Mult()') < 0 ||
        etSrc.indexOf('return ADI_dbFinalMultpP().pow(ADI_effPcs("a", ADI_DB_BUYABLE_ID).pow(0.25))') < 0 ||
        aSrc.indexOf('function ADI_dbFinalMultpP()') < 0 ||
        aSrc.indexOf('v = v.times(ADI_dbFinalMultpP().pow(dbEffPcs))') < 0) {
      bad.push("ER1.3.5 按钮显示须与实际 TD 公式同源（最终 DB MultpP^(DB_effPcs^0.25)），不得用 dbDimMult");
    }
    // YG 2026-12-19：7 项 ER 数值/显示改动须同步（公式与显示同源）
    if (coreSrc.indexOf('new Decimal(0.4).times(ADI_effPcs("a", 32).pow(0.5))') < 0 ||
        erSrc.indexOf('33: () => "+" + format(D(0.4).times(effA(ADI_DB_BUYABLE_ID).pow(0.5)))') < 0)
      bad.push("ER1.3.3 系数应为 0.4（公式与显示同源）");
    if (erSrc.indexOf('53: () => "×" + format(ADI_er153Mult())') < 0 ||
        ctnSrc2.indexOf('function ADI_er153Mult()') < 0 ||
        ctnSrc2.indexOf('m = m.times(ADI_er153Mult())') < 0)
      bad.push("ER1.5.3 应显示计算后的倍率 TsUpgEffect^(0.05×G)（ADI_er153Mult 同源）");
    if (erSrc.indexOf('61: () => "×" + format(ADI_er161BeforeSquare())') < 0 ||
        repSrc.indexOf('function ADI_er161BeforeSquare()') < 0 ||
        repSrc.indexOf('v = ADI_er161BeforeSquare().pow(2)') < 0)
      bad.push("ER1.6.1 应只显示 ^2 带来的倍率（平方前底数 ADI_er161BeforeSquare 同源）");
    if (ctnSrc2.indexOf('function ADI_er163Add()') < 0 ||
        ctnSrc2.indexOf('new Decimal(25).times(ADI_repAmt().log10().pow(0.5))') < 0 ||
        erSrc.indexOf('63: () => "+" + format(ADI_er163Add())') < 0)
      bad.push("ER1.6.3 系数应为 25（公式与显示同源 ADI_er163Add）");
    // YG 2026-12-21：乘方型研究当前效果 = 乘方后÷乘方前的增量倍率（final^(1-1/exp)），用同源 helper，不得显示生效总值或重复乘
    if (erSrc.indexOf('function ADI_erPowGain(tableId, id)') < 0 ||
        erSrc.indexOf('final.pow(new Decimal(1).sub(new Decimal(1).div(exp)))') < 0 ||
        erSrc.indexOf('13: () => "×" + format(ADI_erPowGain("ert2", 13))') < 0 ||
        erSrc.indexOf('13: () => "×" + format(ADI_dbDimMult().pow(1.5))') >= 0 ||
        aSrc.indexOf('v = v.pow(1.5)   // ER2.1.3') < 0)
      bad.push("ER2.1.3 当前效果应为 ^1.5 带来的增量倍率（ADI_erPowGain 同源），不得显示生效总值或重复乘");
    if (erSrc.indexOf('12: () => "×" + format(ADI_erPowGain("ert2", 12))') < 0 ||
        erSrc.indexOf('12: () => "×" + format(ADI_dsMult().pow(1.06))') >= 0 ||
        aSrc.indexOf('v = v.pow(1.06)') < 0)
      bad.push("ER2.1.2 当前效果应为 ^1.06 带来的增量倍率（ADI_erPowGain 同源），不得显示生效总值或重复乘");
    if (erSrc.indexOf('23: () => "×" + format(ADI_geffect1().add(1))') < 0 ||
        aSrc.indexOf('base.times(ADI_geffect1().add(1))') < 0)
      bad.push("ER2.2.3 应为 ×(1+Geffect1)（公式与显示同源）");
    // YG 2026-12-19：4 项公式改动（DPgain / EPB1.3 / dtB1.3 / EC4/6/8）须同步
    const dltSrcNew = read("js/layers/core-dlt.js"), chSrcNew = read("js/layers/core-challenges.js");
    if (dltSrcNew.indexOf('ipPart = ip.log10().div(30)') < 0 ||
        dltSrcNew.indexOf('ipPart.pow(1.5)') < 0 ||
        dltSrcNew.indexOf('new Decimal(9).pow(epGain.log10().pow(0.5))') < 0 ||
        dltSrcNew.indexOf('new Decimal(40).pow(epGain.log10().pow(0.5))') >= 0)
      bad.push("DPgain 应为 (lg(IP)÷30)^1.5 × 9^(lg(EPgain)^0.5)");
    if (etSrc.indexOf('ADI_ebPcs(33).times(0.1).add(1)') < 0)
      bad.push("EPB1.3 效果应为 1+0.1×effPcs");
    if (dltSrcNew.indexOf('new Decimal(5).times(new Decimal(1).add(ADI_dltEff(13).times(0.1))).times(inner.pow(6))') < 0 ||
        dltSrcNew.indexOf('const inner = peak.log10().log10()') < 0 ||
        dltSrcNew.indexOf('if (inner.lte(0)) return new Decimal(0)') < 0)
      bad.push("dtB1.3 应为 5×(1+0.1×eff)×[log(log(峰值dt))]^6，inner≤0 时为 0");
    // YG 2026-12-19：dtB 三条价格指数 + U1.1/U2.2 峰值dt 指数
    if (dltSrcNew.indexOf('new Decimal(25).pow(p).times(new Decimal(3).pow(p.div(ADI_costScaleDiv()).pow(1.5)))') < 0 ||
        dltSrcNew.indexOf('new Decimal(10).pow(p).times(new Decimal(2).pow(p.div(ADI_costScaleDiv()).pow(1.5)))') < 0 ||
        dltSrcNew.indexOf('new Decimal(1024).pow(p.div(ADI_costScaleDiv()).pow(2))') < 0)
      bad.push("dtB1.1/1.2 价格指数应为 ^1.5、dtB1.3 应为 ^2");
    if (dltSrcNew.indexOf('return peak.pow(ADI_inDlt() ? 2000 : 800)') < 0 ||
        dltSrcNew.indexOf('return peak.pow(ADI_inDlt() ? 150 : 50)') < 0)
      bad.push("DltU1.1 峰值dt 指数应为 ^800(Dlt内^2000)、U2.2 应为 ^50(Dlt内^150)");
    if (dltSrcNew.indexOf('peak.log10().times(2)') < 0)
      bad.push("DltU1.2 应为 +2×lg(峰值dt)");
    if (dltSrcNew.indexOf('v.log10().pow(exp === undefined ? 0.85 : exp)') < 0 ||
        read('js/layers/core-a.js').indexOf('ADI_dltExp(v, 0.75)') < 0 ||
        read('js/layers/core-challenges.js').indexOf('ADI_dltExp(v, 0.75)') < 0)
      bad.push("Dlt 膨胀指数应为维度/Ts ^0.75（exp=0.75 传参）、IP/CP/EP gain 默认 ^0.85");
    if (chSrcNew.indexOf('return peak.pow(0.75)') < 0 ||
        chSrcNew.indexOf('new Decimal(4).times(peak.pow(0.5))') >= 0)
      bad.push("EC4/6/8B 奖励应为 (峰值)^0.75");
    // YG 2026-12-19：Excel 大规模回灌（35 处 ER/EC 改动）抽样锚点，防回退
    {
      const infSrc2 = read("js/layers/core-inf.js"), repSrc2 = read("js/layers/core-rep.js"), ctnSrc3 = read("js/layers/core-ctn.js");
      const checks = [
        [coreSrc.indexOf('new Decimal(1.04) },') >= 0, "ER1.1.2 ×1.04"],
        [ctnSrc3.indexOf('ADI_erHas(1, 13) ? 2.5 : 1') >= 0, "ER1.1.3 ×2.5"],
        [etSrc.indexOf('new Decimal(3.4) : new Decimal(3)') >= 0, "ER1.1.5 +0.4"],
        [aSrc.indexOf('ADI_effPcs("a", 24).pow(ADI_effPcs("a", ADI_DB_BUYABLE_ID))') >= 0, "ER1.2.1 有效数"],
        [ctnSrc3.indexOf('function ADI_er123CpBaseMult()') >= 0 && ctnSrc3.indexOf('ADI_erHas(1, 23)) cpBase = cpBase.times(ADI_er123CpBaseMult())') >= 0, "ER1.2.3 在 CPgain 底数"],
        [infSrc2.indexOf('new Decimal("1e1024").add(ADI_dsMult()).log10().pow(0.25)') >= 0, "ER1.2.4 1e1024^0.25"],
        [aSrc.indexOf('v = v.times(ADI_dbDimMult().pow(2))') >= 0, "ER1.3.2 ^2"],
        [aSrc.indexOf('gStart = gStart.sub(ADI_cbEffPcsSum().times(2))') >= 0, "ER2.3.5 所有CD和CPB只计一次"],
        [infSrc2.indexOf('new Decimal(3).pow(ADI_effPcs("a", 32))') >= 0, "ER1.3.4 ×3^DB"],
        [ctnSrc3.indexOf('new Decimal(2.5).pow(ADI_tbEffPcs())') >= 0, "ER1.4.3 ×2.5^TB"],
        [infSrc2.indexOf('new Decimal(0.2).times(ADI_powerTbPcs().pow(0.25))') >= 0, "ER1.4.4 +0.2×TB^0.25"],
        [etSrc.indexOf('new Decimal(1.5).times(ADI_tbEffPcs().pow(0.25))) : new Decimal(12)') >= 0, "ER1.4.5 +1.5×TB^0.25"],
        [coreSrc.indexOf('new Decimal(2).times(ADI_gPcs())') >= 0, "ER1.5.2 +2×G"],
        [coreSrc.indexOf('fn: () => ADI_gPcs().times(0.75) }') >= 0, "ER1.5.4 +0.75×G"],
        [etSrc.indexOf('new Decimal(4).pow(ADI_gPcs().pow(0.5))') >= 0, "ER1.5.5 ×4^(G^0.5)"],
        [repSrc2.indexOf('return v.times(7.5)') < 0, "ER1.6.1 去×7.5"],
        [infSrc2.indexOf('ADI_repBonusAmt().pow(0.02)') >= 0, "ER1.6.4 ×Rep^0.02"],
        [aSrc.indexOf('v = v.pow(1.06)') >= 0, "ER2.1.2 ^1.06"],
        [aSrc.indexOf('v = v.pow(1.5)   // ER2.1.3') >= 0, "ER2.1.3 ^1.5"],
        [coreSrc.indexOf('new Decimal(1.04) },') >= 0, "ER2.2.1 ×1.04"],
        [aSrc.indexOf('p.pow(0.003)') >= 0, "ER2.2.2 ^0.003"],
        [aSrc.indexOf('base.times(ADI_geffect1().add(1))') >= 0, "ER2.2.3 1+Geffect1"],
        [aSrc.indexOf('tbStart.sub(new Decimal(2).times(ADI_tsEffPcs().pow(0.75)))') >= 0, "ER2.2.4 2×^0.75"],
        [ctnSrc3.indexOf('v.times(2) : v') >= 0, "ER2.3.1 ×2"],
        [aSrc.indexOf('p.pow(7)') >= 0, "ER2.3.2 ^7"],
        [coreSrc.indexOf('fn: () => ADI_cResBonus(0).add(100).log10().pow(0.5) }') >= 0, "ER2.3.3 log(去0.6)"],
        [infSrc2.indexOf('mp.times(5)') >= 0, "ER2.4.1 ×5"],
        [aSrc.indexOf('ADI_powerMult().pow(3))') >= 0, "ER2.4.2 ^3"],
        [aSrc.indexOf('infPoints().add(10).log10().pow(0.75)') >= 0, "ER2.4.3 −lg^0.75"],
        [coreSrc.indexOf('fn: () => ADI_infTimesEff().add(10).log10() }') >= 0, "ER2.4.5 +lg"],
        [repSrc2.indexOf('new Decimal(7).pow(ADI_powerExp())') >= 0, "ER2.4.6 ×7^PowerExp"],
        [etSrc.indexOf('new Decimal(3).add(ADI_erEffCount()).pow(3)') >= 0, "ER2.5.1 (3+ER)^3"],
        [aSrc.indexOf('new Decimal(18).times(new Decimal(10).add(ADI_tsShardEffPcs()).log10())') >= 0, "ER2.5.2 18×lg"],
        [chSrcNew.indexOf('return ADI_ecPeakGet("peakRepEff", "rep_" + id, 0).pow(0.75)') >= 0, "EC10B 峰值^0.75"],
        [chSrcNew.indexOf('v.log10().times(v.pow(0.01))') >= 0, "EC11C lg×^0.01"],
        [chSrcNew.indexOf('return peak.lte(0) ? new Decimal(1) : peak') >= 0, "EC11B 峰值(无指数)"],
      ];
      for (const [ok, label] of checks) if (!ok) bad.push("Excel回灌缺失：" + label);
    }
    // YG 2026-12-19：ER 价格显示统一为「价格：n +n」（组件 + tooltip + 旧 HTML 渲染三处）
    if (compSrc2.indexOf('erPrice(id) { return "价格：" + format(ADI_erCost(ADI_erNodeBase(this.data, id))) + " +" + format(ADI_erExtraCost()) }') < 0 ||
        erSrc.indexOf('tooltip() { return "价格：" + format(r1.base) + " +" + format(ADI_erExtraCost()) }') < 0 ||
        erSrc.indexOf('>价格：" + format(ADI_erCost(ADI_erNodeBase(tableId, id)))') < 0)
      bad.push("ER 价格显示应为「价格：n +n」（三处同源）");
    // YG 2026-12-19：ER 表格须走组件 v-for（按钮 DOM 稳定可点击），不得回退到 display-text 的 v-html 每帧重建
    if (row4Src.indexOf('["er-table", tableId]') < 0 ||
        row4Src.indexOf('["display-text", function () { return ADI_erTableHtml(tableId) }]') >= 0 ||
        compSrc2.indexOf('v-for="(r, ri) in erDef.rows"') < 0 ||
        compSrc2.indexOf(":key=\"'c'+ri+'-'+ci\"") < 0) {
      bad.push("ER 表格必须用 er-table 组件（v-for + 稳定 key），不得用 display-text 每帧重建导致按钮点不到");
    }
    if (row2Src.indexOf('"，当前指数 = " + format(ADI_powerExp())') < 0) {
      bad.push("无限力量主页文本后方应显示当前指数");
    }
    if (row4Src.indexOf('个计数频率升级，当前系数 = " + format(ADI_tsShardCoef())') < 0) {
      bad.push("时间碎片主页文本后方应显示当前系数");
    }
  }
  // 描述/按钮文本须与代码公式同步：EU1.2 与 CPB2.1/3.1 曾因改公式漏改文本
  {
    const eSrc = read("js/layers/core-eternity.js"), ctnSrc = read("js/layers/core-ctn.js");
    if (eSrc.indexOf('desc: "根据永恒次数增加 EP 获取"') < 0 ||
        eSrc.indexOf("ADI_eternityTimes().times(0.5).add(1).pow(3)") < 0)
      bad.push("EU1.2 按钮描述应为根据永恒次数增加 EP 获取，效果公式应保留");
    if (ctnSrc.indexOf('2: "根据有效购买数与 AM、Continum 增加 AD 倍率"') < 0 ||
        ctnSrc.indexOf('3: "根据有效购买数与 Square 增加 Tickspeed 每级倍率"') < 0)
      bad.push("CPB2.1/3.1 按钮描述应为根据有效购买数增加对应倍率");
  }
  // YG 2026-12-19：不重置开启时 DB/TB/G 自动应二分买满（价格函数须支持 pcsOverride 供二分用）
  {
    const aSrc = read("js/layers/core-a.js"), autoSrc = read("js/layers/core-auto.js");
    if (autoSrc.indexOf("function ADI_autoResetBuyMax(") < 0 ||
        autoSrc.indexOf("ADI_autoResetBuyMax(buyId, costFn)") < 0 ||
        aSrc.indexOf("function ADI_dbCost(pcsOverride)") < 0 ||
        aSrc.indexOf("function ADI_gCost(pcsOverride)") < 0 ||
        aSrc.indexOf("function ADI_tbCost(pcsOverride)") < 0) {
      bad.push("不重置开启时 DB/TB/G 自动应走二分买满（ADI_autoResetBuyMax + 价格函数 pcsOverride）");
    }
  }
  // YG 2026-12-19：所有买满/自动购买上限统一为 1e10
  {
    const coreSrc = read("js/layers/core.js"), autoSrc = read("js/layers/core-auto.js");
    if (coreSrc.indexOf("const ADI_BUYMAX_LIMIT = 1e10") < 0 ||
        coreSrc.indexOf("const ADI_FREE_MAX_BOUND = 1e10") < 0 ||
        coreSrc.indexOf("const ADI_BULK_MAX_BOUND = 1e10") < 0 ||
        autoSrc.indexOf("const ADI_AUTO_RESET_LIMIT = 1e10") < 0) {
      bad.push("买满/自动购买上限应统一为 1e10（BUYMAX/FREE_MAX/BULK_MAX/AUTO_RESET）");
    }
    if (uiSrc.indexOf("单轮每种上限 1e10 次") < 0) {
      bad.push("QoL 说明页自动购买上限文案应为 1e10 次");
    }
  }
  // YG 2026-12-26：永恒 15 次里程碑含 IU/CU 保留级别→E；删除 20 次里程碑；按次数排序显示
  {
    const ngSrc = read("js/layers/core-ng.js"), etSrc = read("js/layers/core-eternity.js"), row4Src = read("js/layers/row4.js");
    for (const anchor of [
      'aMilestones: "g", ctnMilestones: "ctn", infMilestones: "i"',
      '{ who: "aMilestones", to: "e", when: () => ADI_eternityTimes().gte(10) }',
      '{ who: "iu", to: "e", when: () => ADI_eternityTimes().gte(15) }',
      '{ who: "cu", to: "e", when: () => ADI_eternityTimes().gte(15) }',
      '{ who: "ctnMilestones", to: "e", when: () => ADI_ctnPoints().gte(ADI_CTN_KEEP_MILESTONE_3) }',
      '{ who: "infMilestones", to: "e", when: () => ADI_eternityTimes().gte(40) }',
    ]) {
      if (ngSrc.indexOf(anchor) < 0) bad.push("core-ng.js 缺永恒里程碑保留级别锚点：" + anchor);
    }
    if (etSrc.indexOf('if (!ADI_isResetBy("aMilestones", ADI_E_RESET_LEVEL)) keep.push("milestones")') < 0 ||
        etSrc.indexOf('if (!ADI_isResetBy("ctnMilestones", ADI_E_RESET_LEVEL)) keep.push("milestones")') < 0 ||
        etSrc.indexOf('if (!ADI_isResetBy("infMilestones", ADI_E_RESET_LEVEL)) keep.push("milestones")') < 0 ||
        etSrc.indexOf('if (!ADI_isResetBy("cu", ADI_E_RESET_LEVEL)) keep.push("upgrades")') < 0) {
      bad.push("E 重置未按 CU/aMilestones/ctnMilestones/infMilestones 判定保留");
    }
    if (row4Src.indexOf('["milestones", [11, 12, 13, 14, 19, 15, 16, 21, 17]]') < 0) {
      bad.push("E 主页里程碑显示顺序未按永恒次数从小到大排列");
    }
    for (const anchor of ['requirementDescription: "永恒次数达到 10"', 'requirementDescription: "永恒次数达到 15"',
      'requirementDescription: "永恒次数达到 40"',
      'effectDescription: "无限升级的保留级别提升到 E；连续升级的保留级别提升到 E"',
      'effectDescription: "Ctn 保留级别提高到 I；被动生成连续次数（公式同 IU3.3 的 10%）"']) {
      if (row4Src.indexOf(anchor) < 0) bad.push("E 层缺里程碑节点：" + anchor);
    }
    for (const stale of ['requirementDescription: "永恒次数达到 20"', 'requirementDescription: "永恒次数达到 100"',
      'who: "ctnMilestones", to: "e", when: () => ADI_eternityTimes().gte(15)']) {
      if (row4Src.indexOf(stale) >= 0 || ngSrc.indexOf(stale) >= 0) bad.push("仍残留已删除的永恒里程碑内容：" + stale);
    }
    if (read("js/layers/core-ctn.js").indexOf('function ADI_ctnPassiveOn() { return hasMilestone("e", 14) }') < 0) {
      bad.push("被动连续次数应挂在永恒次数达到 7 的里程碑（id 14）");
    }
  }
  // YG 2026-12-26：EU2.3 / EPB1.3 / EC9B / EC10B / EC1B 五项公式改动
  {
    const etSrc26 = read("js/layers/core-eternity.js"), chSrc26 = read("js/layers/core-challenges.js"),
          uiSrc26b = read("js/layers/ui-text.js");
    for (const anchor of [
      'new Decimal(10000).add(ADI_eternityPoints()).log10().pow(0.5).times(5)',
      'new Decimal("1.2").pow(pcs.div(ADI_costScaleDiv()))',
    ]) {
      if (etSrc26.indexOf(anchor) < 0) bad.push("core-eternity.js 缺 EU2.3/EPB1.3 锚点：" + anchor);
    }
    for (const anchor of [
      'return inner.pow(4).times(lg.pow(0.25))',
      'return ADI_ecPeakGet("peakEffPcs", L + "_" + id, 0).times(0.05)',
      'return ADI_ecPeakGet("peakRepEff", "rep_" + id, 0).pow(0.75)',
    ]) {
      if (chSrc26.indexOf(anchor) < 0) bad.push("core-challenges.js 缺 EC1B/EC9B/EC10B 锚点：" + anchor);
    }
    for (const anchor of [
      "EU2.3 的效果为 无限层 Buyable 有效购买数 +5×(lg(10000 + EP))^0.5",
      "EPB1.3 = 10^(2.5×costPcs + 1.2^(costPcs ÷ s)) EP",
      "EC9B：AD/ID/CD/TD 每维 effPcs+该维挑战内最高 effPcs×0.05",
      "EC10B：RepU effPcs+该维挑战内最高 effPcs^0.75",
      "EC1B：AD每级倍率×[lg(lg(挑战内最高 A1D 倍率))]^4×[lg(挑战内最高 A1D 倍率)]^0.25",
    ]) {
      if (uiSrc26b.indexOf(anchor) < 0) bad.push("说明页缺五项公式文案：" + anchor);
    }
  }
  // YG 2026-12-26：IU3.4 的 CPB4.1 costPcs 改 ÷1.05；Ctn 里程碑 13（1e100 CP → Ctn 里程碑保留级别 E）
  {
    const coreSrc = read("js/layers/core.js"), uiSrc26 = read("js/layers/ui-text.js"),
          ngSrc26 = read("js/layers/core-ng.js"), row3Src26 = read("js/layers/row3.js");
    for (const anchor of [
      '{ name: "iu34.cpb41CostPcs", who: "ctnCpb41", op: "div", when: () => ADI_iuOn(34), fn: () => new Decimal(1.05) }',
    ]) {
      if (coreSrc.indexOf(anchor) < 0) bad.push("core.js 缺 IU3.4 ÷1.05 锚点：" + anchor);
    }
    if (uiSrc26.indexOf("IU3.4 的效果为 CPB4.1 指数系数 +0.1，且 CPB4.1 的 costPcs ÷1.05") < 0 ||
        uiSrc26.indexOf("CPB4.1 买 IU3.4 后额外 ÷1.05") < 0) {
      bad.push("说明页 IU3.4 文案未同步 ÷1.05");
    }
    if (ngSrc26.indexOf('const ADI_CTN_KEEP_MILESTONE_3 = new Decimal("1e100")') < 0 ||
        row3Src26.indexOf('requirementDescription: "拥有 1e100 CP"') < 0 ||
        row3Src26.indexOf('effectDescription: "Ctn 里程碑的保留级别提高到 E"') < 0) {
      bad.push("Ctn 里程碑 13（1e100 CP → Ctn 里程碑保留级别 E）缺锚点");
    }
    if (coreSrc.indexOf('op: "mul", when: () => ADI_iuOn(34), fn: () => new Decimal(0.9)') >= 0) {
      bad.push("IU3.4 仍残留 ×0.9 写法");
    }
  }
  // YG 2026-12-26：ER 主页预设 AM/IP/CP/EP + EC1–EC11/Dlt 共 16 组，两列排列
  {
    const erSrc = read("js/layers/core-er.js");
    for (const anchor of [
      'const ADI_ER_PRESET_KEY_LIST = ["none", "ip", "cp", "ep", "ec1", "ec2", "ec3", "ec4", "ec5", "ec6", "ec7", "ec8", "ec9", "ec10", "ec11", "dlt"]',
      'if (key === "none") return "AM"', 'if (key === "ip") return "IP"', 'if (key === "cp") return "CP"', 'if (key === "ep") return "EP"',
      'for (let i = 0; i < keys.length; i += 2)', 'for (let j = 0; j < 2; j++)',
    ]) {
      if (erSrc.indexOf(anchor) < 0) bad.push("core-er.js 缺 ER 预设两列/标签锚点：" + anchor);
    }
    if (erSrc.indexOf('return "常规"') >= 0) bad.push("ER 预设仍残留旧标签「常规」");
    if (erSrc.indexOf("ADI_erResetPreset()") < 0 ||
        erSrc.indexOf("ADI_erPresetApply(player.er.presets[key])") < 0) {
      bad.push("读取 ER 预设时应先执行一次永恒重置（ADI_erResetPreset）");
    }
    if (erSrc.indexOf('读取=先执行一次永恒重置（清 I 及以下、不给 EP、不涨永恒次数）') < 0) {
      bad.push("ER 预设说明未同步「读取前永恒重置」");
    }
  }
  // YG 2026-12-22：Nerf3.1（NG3 解锁，Nerf2.3 同指数扩展到 ID/CD/TD 与 IP/CP/EP/dt 获取量，不叠加）
  {
    const ngSrc31 = read("js/layers/core-ng.js"), infSrc31 = read("js/layers/core-inf.js"),
          ctnSrc31 = read("js/layers/core-ctn.js"), etSrc31 = read("js/layers/core-eternity.js"),
          dltSrc31 = read("js/layers/core-dlt.js"), uiSrc31 = read("js/layers/ui-text.js");
    const n31Anchors = [
      [ngSrc31, 'const ADI_NG_MILESTONE_3 = new Decimal(3)'],
      [ngSrc31, 'function ADI_ngMilestone3()'],
      [ngSrc31, 'function ADI_nerf31Exp()'],
      [ngSrc31, 'return ADI_nerf23Exp()'],
      [infSrc31, 'v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：与 Nerf2.3 同指数，在整体指数/膨胀前'],
      [infSrc31, 'v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：IPgain 与 Nerf2.3 同指数，在膨胀前'],
      [ctnSrc31, 'm = m.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：与 Nerf2.3 同指数，在整体指数/膨胀前'],
      [ctnSrc31, 'v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：CPgain 与 Nerf2.3 同指数，在膨胀前'],
      [etSrc31, 'v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：与 Nerf2.3 同指数，在整体指数/膨胀前'],
      [etSrc31, 'v = v.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：EPgain 与 Nerf2.3 同指数，在膨胀前'],
      [dltSrc31, '.pow(ADI_nerf31Exp())   // Nerf3.1（NG3）：dt 速率与 Nerf2.3 同指数'],
      [uiSrc31, 'Nerf3.1 的效果为 NG3 起将 Nerf2.3 的范围扩展到所有维度/Ts/IP/CP/EP/dt 获取量'],
    ];
    for (const [src, anchor] of n31Anchors) {
      if (src.indexOf(anchor) < 0) bad.push("Nerf3.1 缺锚点：" + anchor);
    }
    const aSrc31 = read("js/layers/core-a.js");
    if (ngSrc31.indexOf('ADI_nerf23Exp()') < 0 || (aSrc31.match(/v = v\.pow\(ADI_nerf23Exp\(\)\)/g) || []).length < 3)
      bad.push("Nerf2.3 对 AD/Ts/A0D 的幂不得被 Nerf3.1 取代");
    // NG 里程碑节点：1/2/3 NG 点，效果描述统一
    const sideSrc31 = read("js/layers/side.js");
    for (const [req, done] of [['1 NG 点', 'ADI_ngMilestone1()'], ['2 NG 点', 'ADI_ngMilestone2()'], ['3 NG 点', 'ADI_ngMilestone3()']]) {
      if (sideSrc31.indexOf('requirementDescription: "' + req + '"') < 0 ||
          sideSrc31.indexOf('done() { return ' + done + ' }') < 0)
        bad.push("NG 里程碑节点缺失：" + req);
    }
    if ((sideSrc31.match(/effectDescription: "解锁很多新的内容"/g) || []).length < 3)
      bad.push("NG 里程碑 1/2/3 的效果描述应一致");
  }
  // YG 2026-12-22：Nerf3.2（NG3 起所有 Buyable 的 costPcs 添加 extracost = 0.01×costPcs^1.5）
  {
    const ngSrc32 = read("js/layers/core-ng.js"), coreSrc32 = read("js/layers/core.js"), uiSrc32 = read("js/layers/ui-text.js");
    if (ngSrc32.indexOf('function ADI_nerf32ExtraCost(costPcs)') < 0 ||
        ngSrc32.indexOf('return new Decimal(costPcs).pow(1.5).times(0.01)') < 0 ||
        ngSrc32.indexOf('if (!ADI_ngMilestone3()) return new Decimal(0)') < 0)
      bad.push("Nerf3.2 应为 NG3 解锁、extracost = 0.01×costPcs^1.5");
    const p32Extra = coreSrc32.indexOf('v = v.add(ADI_nerf32ExtraCost(v))');
    const p32Muls = coreSrc32.indexOf('v = ADI_applyRules(v, ctx, ADI_COST_MULS)');
    if (p32Extra < 0 || p32Muls < 0 || p32Extra >= p32Muls)
      bad.push("Nerf3.2 的 extracost 应在 ADI_costPcs 乘除规则之前作为加值生效");
    if (uiSrc32.indexOf('Nerf3.2 的效果为 NG3 起所有 Buyable 的 costPcs 添加 extracost = 0.01×costPcs^1.5（加值，在 costPcs 倍率之前生效）') < 0)
      bad.push("说明页缺 Nerf3.2 条目或顺序说明");
  }
  // YG 2026-12-19：时间碎片指数 ^0.8 / 系数初值 12
  {
    const etSrcNew = read("js/layers/core-eternity.js");
    if (etSrcNew.indexOf('v = v.pow(0.8).times(coef).times(ADI_ebEffect(33))') < 0)
      bad.push("时间碎片项指数应为 ^0.8");
    if (etSrcNew.indexOf('new Decimal(12).add(new Decimal(1.5).times(ADI_tbEffPcs().pow(0.25))) : new Decimal(12)') < 0)
      bad.push("时间碎片系数初值应为 12（ER1.4.5 时 12+1.5×TB^0.25）");
  }
  // 挑战卡：概括文案（不含具体公式）+ 当前奖励效果（rewardDisplay）；公式只在说明页
  {
    const chSrc = read("js/layers/core-challenges.js"), compSrc = read("js/components.js");
    if (chSrc.indexOf('rewardDisplay: () => ADI_chRewardNow("c", n)') < 0 ||
        chSrc.indexOf('rewardDisplay: () => ADI_chRewardNow("ic", n)') < 0 ||
        chSrc.indexOf('rewardDisplay: () => ADI_chRewardNow("cc", n)') < 0 ||
        chSrc.indexOf('rewardDisplay: () => ADI_chRewardNow("ec", n)') < 0)
      bad.push("C/IC/CC/EC 挑战卡应挂 rewardDisplay 显示当前奖励效果");
    if (chSrc.indexOf('function ADI_chRewardNow(') < 0) bad.push("缺少挑战当前奖励效果统一函数");
    if (compSrc.indexOf("当前： <span v-html=\"(tmp[layer].challenges") < 0 ||
        compSrc.indexOf("<br>当前： <span v-html=\"run(layers[layer].upgrades") < 0)
      bad.push("引擎挑战卡/升级卡当前效果标签应为中文「当前：」");
    // 四张挑战 INFO 表的 desc/reward 不得再含具体公式符号（^、×数字、log10、min 等）
    const infoBlock = chSrc.slice(chSrc.indexOf("const ADI_IC_INFO"), chSrc.indexOf("function ADI_chId"));
    if (/desc: "[^"]*[\^]|reward: "[^"]*[\^]/.test(infoBlock)) bad.push("IC 挑战卡文案仍含具体公式（应概括化）");
  }
  // EC/Dlt 目标 = IP（YG 2026-12-08）；EC4/6/8C 价格×3 已删除
  {
    const chSrc2 = read("js/layers/core-challenges.js"), aSrc2 = read("js/layers/core-a.js");
    if (chSrc2.indexOf('goalDescription: "达到1.79e308 IP"') < 0 ||
        chSrc2.indexOf('currencyLayer: "inf"') < 0 || chSrc2.indexOf('currencyDisplayName: "IP"') < 0)
      bad.push("EC/Dlt 目标应为 1.79e308 IP（引擎原生 currencyLayer=inf）");
    if (/ADI_ec\([468]\)\) v = v\.times\(3\)/.test(aSrc2)) bad.push("EC4/6/8C 价格×3 应已删除");
  }

  // 树分支动态化：NG1 时 AM 直连 I；NG2 达成后走 AM→Ctn→I（a.branches 须为函数）
  const row1Src = read("js/layers/row1.js"), row3Src = read("js/layers/row3.js");
  if (!/branches\(\)\s*\{\s*return\s+ADI_ngMilestone2\(\)\s*\?\s*\["ch",\s*"ctn"\]\s*:\s*\["ch",\s*"inf"\]/.test(row1Src)) {
    bad.push("row1.js a.branches 未按 NG2 动态返回 [ch,ctn]/[ch,inf]");
  }
  if (!/layerShown\(\)\s*\{\s*return\s+ADI_ngMilestone2\(\)/.test(row3Src)) {
    bad.push("row3.js ctn.layerShown 不是 NG2 判定");
  }

  // 侧边栏 type:"none" 层必须自带 tooltip（否则节点显示「0 undefined」）
  for (const id of Object.keys(layers)) {
    const def = layers[id];
    if ((def.type || "none") === "none" && def.row === "side" && !def.tooltip) bad.push("侧边栏层 " + id + " 缺 tooltip");
  }

  // 说明页必须包 <div class="side-note">（否则长文本被裁）
  for (const k in sandbox) {
    if (k.startsWith("ADI_ui_text_") && typeof sandbox[k] === "function" &&
        String(sandbox[k]()).indexOf('class="side-note"') < 0) bad.push(k + " 返回缺 side-note");
  }
  for (const k in sandbox) {
    if (!k.startsWith("ADI_ui_text_") || typeof sandbox[k] !== "function") continue
    const m = String(sandbox[k]()).match(/<pre[^>]*>([\s\S]*?)<\/pre>/)
    if (!m) continue
    for (const line of m[1].split("\n")) {
      if (line && /^[ \t]/.test(line)) bad.push(k + " 说明页行首不应有空格：" + line.slice(0, 30))
    }
  }
  // 挑战页必须列出每张挑战的内容公式与奖励公式（不写目标）。
  for (const [layerId, anchors] of [
    ["ch", ["挑战内容与奖励", "C1", "内容：C1C：A1Damt ^0.66", "奖励：C1B：自动A1D", "C13"]],
    ["ic", ["挑战内容与奖励", "IC1", "内容：IC1C：同时启用", "奖励：IC1B：自动I1D", "IC8"]],
    ["cc", ["挑战内容与奖励", "CC1", "内容：CC1C：A1D–A8DeffPcs ^0.6", "奖励：CC1B：解锁Continuum", "CC5"]],
    ["ec", ["挑战内容与奖励", "EC1", "内容：EC1C：AD每级倍率 ^0.05；Tickspeed升级效果 ^0.05", "奖励：EC1B：AD每级倍率", "×[lg(lg(挑战内最高A1D倍率))] ^4 ×[lg(挑战内最高A1D倍率)] ^0.25", "EC11"]],
    ["dlt", ["挑战内容与奖励", "时间膨胀", "DP每秒 +=可得DP的5%", "奖励：Dlt内IP ≥1.79e308", "DPgain =(lg(IP) ÷30) ^1.5"]],
  ]) {
    const txt = String(sandbox["ADI_ui_text_" + layerId]());
    for (const s of anchors) {
      if (txt.indexOf(s) < 0) bad.push("说明页缺挑战内容/奖励 " + layerId + "：「" + s + "」");
    }
    if (txt.indexOf("目标：") >= 0) bad.push("说明页挑战不应写目标：" + layerId);
  }
  // 所有升级 / Buyable / 永恒研究简称都必须在说明页公式中出现。
  {
    const names = [
      "PU0.1", "PU0.2", "PU1.1", "PU1.2", "PU2.1", "PU2.2",
      "IU1.1", "IU1.2", "IU1.3", "IU1.4", "IU2.1", "IU2.2", "IU2.3", "IU2.4", "IU3.1", "IU3.2", "IU3.3", "IU3.4",
      "EU1.1", "EU1.2", "EU1.3", "EU2.1", "EU2.2", "EU2.3",
      "DltU1.1", "DltU1.2", "DltU1.3", "DltU2.1", "DltU2.2", "DltU2.3",
      "Tkspd", "DB", "TB", "G",
      "IPB1.1", "IPB1.2", "IPB1.3", "IPB1.4", "RepU1", "RepU2",
      "CPB1.1", "CPB2.1", "CPB3.1", "CPB4.1", "CPB5.1",
      "EPB1.1", "EPB1.2", "EPB1.3", "dtB1.1", "dtB1.2", "dtB1.3",
      "ET←AM", "ET←IP", "ET←CP", "ET←EP",
    ]
    for (let g = 1; g <= 5; g++) for (let j = 1; j <= 2; j++) names.push("CU" + g + "." + j)
    for (let i = 1; i <= 8; i++) names.push("A" + i + "D", "ID" + i, "TD" + i)
    for (let i = 1; i <= 4; i++) names.push("CD" + i)
    for (let r = 1; r <= 6; r++) for (let c = 1; c <= 5; c++) names.push("ER1." + r + "." + c)
    for (let r = 1; r <= 5; r++) for (let c = 1; c <= 6; c++) names.push("ER2." + r + "." + c)
    const allUi = ["a", "inf", "rep", "ctn", "e", "er", "ec", "dlt", "ch", "ic", "cc"]
      .map((id) => String(sandbox["ADI_ui_text_" + id]())).join("\n")
    const missing = names.filter((x) => allUi.indexOf(x) < 0)
    if (missing.length) bad.push("说明页缺升级/Buyable/ER 简称：" + missing.join(", "))
  }

  console.log("静态防坑自检（modFiles 顺序 / loader.async / head 外链 / 存储封装 / tooltip / side-note）：" +
    (bad.length ? "违规 " + bad.join("；") : "通过"));
  if (bad.length) process.exitCode = 1;
}

// 机制自测：维度链、数量口径、产量（含倍率与 Tkspd）、价格。
// 这里用的数值只是测试夹具，不是配置数值；配置数值一律在 core.js 里逐维度声明。

// —— 供 runner 与各层测试文件使用 ——
sandbox.sandbox = sandbox;   // 切片里会写 sandbox.ADI_xxx()，在 vm 里给它一个自引用
module.exports = { sandbox, Decimal, newPlayer, root, LAYER_FILES, layers, gameLayers, getTmpRefreshCount: () => tmpRefreshCount };
