/* 层测试：无限挑战 IC1–IC8
 * 从原 test/sim.js 按行原样拆出（断言与数值未改）。
 * 顶层 const/let 已改写为 var：拆分后仍在同一个 vm 上下文里运行，var 才能跨文件共享。
 * 分片：runner 按「// ===== part N =====」切分，按 layers/index.js 的顺序执行。
 */

// ===== part 1 =====
  // 无限挑战 IC1–IC8（YG 给定数值）
  var icGoalWant = [new Decimal("1e308"), new Decimal("1e2000"), new Decimal("1e3200"), new Decimal("1e7500"), new Decimal("1e19712"), new Decimal("1e29000")];
  var icGoalGot = [sandbox.ADI_icGoal(1), sandbox.ADI_icGoal(2), sandbox.ADI_icGoal(3), sandbox.ADI_icGoal(5), sandbox.ADI_icGoal(7), sandbox.ADI_icGoal(8)];
  for (let k = 0; k < icGoalWant.length; k++) {
    if (!icGoalGot[k].sub(icGoalWant[k]).abs().div(icGoalWant[k]).lt(1e-9)) fails.push("IC 目标应为 1e(308n²)（IC2 特例 1e2000、IC3 特例 1e3200、IC5 特例 1e7500、IC7 特例 1e19712、IC8 特例 1e29000）（第 " + k + " 项实为 " + icGoalGot[k].toString() + "）");
  }
  p.ic.challenges = {};
  p.ic.activeChallenge = null;
  p.pu.upgrades = [];
  p.a.buyables[11] = new Decimal(4);
  p.a.buyables[31] = new Decimal(3);
  p.a.buyables[32] = new Decimal(2);
  p.a.buyables[33] = new Decimal(2);
  p.inf.power = new Decimal(16);

  // IC1C：IC1 内 C1 限制同时生效（A1D 4 pcs → 数量 (4×0.66)^0.66）
  p.ic.activeChallenge = 11;
  if (Math.abs(sandbox.ADI_dimAmt(1).toNumber() - Math.pow(2.64, 0.66)) > 1e-9) fails.push("IC1C 应让 C1C 同时生效");
  p.ic.activeChallenge = null;

  // IC1B：条件 = IC1 已完成 且 该 ID 自动化开启（IC1 完成状态用 auto 层 i1 解锁标记，跨 NG 保留）
  var savedOwned = Object.assign({}, p.auto.owned);
  var savedEnabled = Object.assign({}, p.auto.enabled);
  var ic1Expect = Math.pow(sandbox.ADI_tsMult().log10().toNumber(), 1.5);
  // IC1 未完成（i1 未解锁）：即使自动化开着也不生效
  p.auto.owned = {}; p.auto.enabled = {};
  for (let i = 1; i <= 8; i++) { p.auto.owned["i" + i] = 1; p.auto.enabled["i" + i] = 1; }
  delete p.auto.owned.i1;
  if (Math.abs(sandbox.ADI_idMult(1).toNumber() - sandbox.ADI_idMult(2).toNumber()) > 1e-9) fails.push("IC1B：IC1 未完成时 ID1 不该吃到倍率");
  // IC1 完成（i1 解锁）：8 个 ID 只要自己的自动化开着就吃倍率
  p.auto.owned.i1 = 1;
  for (let i = 1; i <= 8; i++) {
    const on = sandbox.ADI_idMult(i).toNumber();
    p.auto.enabled["i" + i] = 0;
    const off = sandbox.ADI_idMult(i).toNumber();
    p.auto.enabled["i" + i] = 1;
    if (Math.abs(on / off - ic1Expect) > 1e-6) fails.push("IC1B：ID" + i + " 开启自动化后倍率应 ×(lg Tickspeed 效果)^1.5");
  }
  p.auto.owned = savedOwned; p.auto.enabled = savedEnabled;

  // IC2C：DB/G/TB 有效数量 ×0.2；DS 倍率 ×A1D^0.1；手动献祭置灰（canClick=false，只能自动）
  var ic2DbBase = sandbox.ADI_effPcs("a", 32).toNumber();
  p.ic.activeChallenge = 12;
  if (!layers.a.clickables[11].canClick || layers.a.clickables[11].canClick() !== false) fails.push("IC2C：手动献祭按钮应置灰（canClick=false）");
  if (Math.abs(sandbox.ADI_effPcs("a", 32).toNumber() / ic2DbBase - 0.2) > 1e-9) fails.push("IC2C：DB 有效数量应 ×0.2");
  var ic2DsIn = sandbox.ADI_dsMultGain().toNumber();
  p.ic.activeChallenge = null;
  var ic2DsOut = sandbox.ADI_dsMultGain().toNumber();
  if (!(ic2DsIn > ic2DsOut)) fails.push("IC2C：DS 倍率应乘 A1D^0.1");
  // IC2 的 DS 不重置改为 QoL（id22）：完成 IC2 解锁、默认开启；关闭后照常重置生产累积
  {
    var ic2AutoOwned = Object.assign({}, p.auto.owned), ic2AutoEnabled = Object.assign({}, p.auto.enabled);
    var dsSnapBuy11 = p.a.buyables[11], dsSnapMult = p.a.dsMult, dsSnapCount = p.a.dsCount;
    p.ic.challenges[12] = 1;
    p.a.buyables[11] = new Decimal(1000);   // 保证本次 gain>0，献祭真的执行（否则断言会假通过）
    p.a.buyables[24] = new Decimal(10);
    p.a.dsMult = new Decimal(0);
    var dsCount0 = new Decimal(p.a.dsCount || 0);
    p.a.prod1 = new Decimal(7);
    sandbox.ADI_doSacrifice();
    if (!new Decimal(p.a.dsCount).gt(dsCount0)) fails.push("DS 不重置 QoL 测试：献祭未实际执行，断言无效");
    if (!p.a.prod1.eq(7)) fails.push("DS 不重置 QoL 默认开启时不应重置生产累积");
    delete p.auto.owned.dsNoReset;
    p.auto.enabled.dsNoReset = 0;
    p.a.dsMult = new Decimal(0);
    p.a.prod1 = new Decimal(7);
    sandbox.ADI_doSacrifice();
    if (!p.a.prod1.eq(0)) fails.push("DS 不重置 QoL 关闭后应照常重置生产累积，实为 " + p.a.prod1.toString());
    p.auto.owned = ic2AutoOwned; p.auto.enabled = ic2AutoEnabled;
    p.a.buyables[11] = dsSnapBuy11; p.a.dsMult = dsSnapMult; p.a.dsCount = dsSnapCount;
    p.ic.challenges[12] = 0;
  }

  // IC3C：Ts 有效数量 ^0.75、TsUpgEffect ×1.08^G；IC3B：星系第二效果底数 +0.005
  var ic3TsBase = sandbox.ADI_tsEffPcs().toNumber();
  var ic3TsUpgBase = sandbox.ADI_tsUpgEffect().toNumber();
  var ic3G = sandbox.ADI_gPcs().toNumber();
  p.ic.activeChallenge = 13;
  if (Math.abs(sandbox.ADI_tsEffPcs().toNumber() - Math.pow(ic3TsBase, 0.75)) > 1e-6) fails.push("IC3C：Ts 有效数量应 ^0.75");
  if (Math.abs(sandbox.ADI_tsUpgEffect().toNumber() / ic3TsUpgBase - Math.pow(1.08, ic3G)) > 1e-6) fails.push("IC3C：TsUpgEffect 应 ×1.08^G");
  p.ic.activeChallenge = null;
  var ic3GBase = sandbox.ADI_geffect2().toNumber();
  p.ic.challenges[13] = 1;
  var ic3GDon = sandbox.ADI_geffect2().toNumber();
  if (Math.abs(ic3GDon / ic3GBase - Math.pow(1.015 / 1.01, 2)) > 1e-9) fails.push("IC3B：星系第二效果底数应 +0.005");
  p.ic.challenges[13] = 0;

  // IC4C：ADMult^0.75；IC4B：ADMult^1.05
  var ic4Base = sandbox.ADI_A1Dmult().toNumber();
  p.ic.activeChallenge = 21;
  if (Math.abs(sandbox.ADI_A1Dmult().toNumber() - Math.pow(ic4Base, 0.75)) > 1e-6) fails.push("IC4C：ADMult 应 ^0.75");
  p.ic.activeChallenge = null;
  p.ic.challenges[21] = 1;
  if (Math.abs(sandbox.ADI_A1Dmult().toNumber() / ic4Base - Math.pow(ic4Base, 0.05)) > 1e-6) fails.push("IC4B：ADMult 应 ^1.05");
  p.ic.challenges[21] = 0;

// ===== part 2 =====
  // IC5C：仅 DB/TB/G 价格 pcs ×1.5（AD/Ts 不再吃）；IC5B：DB/TB/G 效果 pcs ×1.05
  var ic5PcsBase = { 11: sandbox.ADI_costPcs("a", 11).toNumber(), 31: sandbox.ADI_costPcs("a", 31).toNumber(),
    32: sandbox.ADI_costPcs("a", 32).toNumber(), 33: sandbox.ADI_costPcs("a", 33).toNumber(), 34: sandbox.ADI_costPcs("a", 34).toNumber() };
  p.ic.activeChallenge = 22;
  for (const id of [11, 31]) if (Math.abs(sandbox.ADI_costPcs("a", id).toNumber() / ic5PcsBase[id] - 1) > 1e-9) fails.push("IC5C：AD/Ts 价格 pcs 不该 ×1.5（id" + id + "）");
  for (const id of [32, 33, 34]) if (Math.abs(sandbox.ADI_costPcs("a", id).toNumber() / ic5PcsBase[id] - 1.5) > 1e-9) fails.push("IC5C：DB/TB/G 价格 pcs 应 ×1.5（id" + id + "）");
  p.ic.activeChallenge = null;
  var ic5EffBase = sandbox.ADI_effPcs("a", 32).toNumber();
  p.ic.challenges[22] = 1;
  if (Math.abs(sandbox.ADI_effPcs("a", 32).toNumber() / ic5EffBase - 1.05) > 1e-9) fails.push("IC5B：DB 效果 pcs 应 ×1.05");
  if (Math.abs(sandbox.ADI_effPcs("a", 33).toNumber() / sandbox.ADI_pcs("a", 33).toNumber() - 1.05) > 1e-9) fails.push("IC5B：G 效果 pcs 应 ×1.05");
  if (Math.abs(sandbox.ADI_effPcs("a", 34).toNumber() / sandbox.ADI_pcs("a", 34).toNumber() - 1.05) > 1e-9) fails.push("IC5B：TB 效果 pcs 应 ×1.05");
  p.ic.challenges[22] = 0;

  // IC7C：Power 指数 ×0（效果=1）、星系 effPcs ^0.66、DB effPcs ×星系effPcs；IC7B：Power 指数 +0.8（自动 I7D）
  var ic7GBase = sandbox.ADI_effPcs("a", 33).toNumber();
  var ic7DbBase = sandbox.ADI_effPcs("a", 32).toNumber();
  var ic7IdBase = sandbox.ADI_idMult(1).toString();
  p.ic.activeChallenge = 31;
  if (Math.abs(sandbox.ADI_effPcs("a", 33).toNumber() / ic7GBase - Math.pow(ic7GBase, 0.66 - 1)) > 1e-9) fails.push("IC7C：星系有效数量应 ^0.66");
  var ig7 = sandbox.ADI_effPcs("a", 33).toNumber();
  if (Math.abs(sandbox.ADI_effPcs("a", 32).toNumber() / ic7DbBase - ig7) > 1e-9) fails.push("IC7C：DB 有效数量应 ×星系有效数量");
  // 精确校验幂阶段 ^0.66：干净夹具（清 ER5.4 加项影响），pcs=2 时 effPcs 应为 2^0.66
  {
    var gPcsSnap = new Decimal(p.a.buyables[33]);
    var erSnap = p.ert1.upgrades.slice();
    p.ert1.upgrades = erSnap.filter(function (x) { return x !== 54 });
    p.a.buyables[33] = new Decimal(2);
    if (Math.abs(sandbox.ADI_effPcs("a", 33).toNumber() - Math.pow(2, 0.66)) > 1e-9)
      fails.push("IC7C：G effPcs 幂阶段应为 ^0.66（2→2^0.66），实为 " + sandbox.ADI_effPcs("a", 33).toString());
    p.a.buyables[33] = gPcsSnap; p.ert1.upgrades = erSnap;
  }
  if (!sandbox.ADI_powerMult().eq(1)) fails.push("IC7C：无限力量指数×0 后效果应为 1，实为 " + sandbox.ADI_powerMult().toString());
  if (!sandbox.ADI_idMult(1).eq(ic7IdBase)) fails.push("IC7C 不该让 ID 倍率 ×0");
  p.ic.activeChallenge = null;
  var ic7PowerBase = sandbox.ADI_powerMult().toNumber();
  p.ic.challenges[31] = 1;
  if (Math.abs(sandbox.ADI_powerMult().toNumber() / ic7PowerBase - Math.pow(16, 0.8)) > 1e-6) fails.push("IC7B：Power 指数应 +0.8");
  p.ic.challenges[31] = 0;

  // 交换后 IC6C：复制品升级效果 pcs = 现等级+20 + Rep 因子改除数；IC6B：复制速度 ×Ts有效数量^0.25
  p.ic.activeChallenge = 23;
  p.rep.buyables[11] = new Decimal(3); p.rep.buyables[12] = new Decimal(7);
  if (!sandbox.ADI_effPcs("rep", 11).eq(23)) fails.push("IC6C：RepU1 效果 pcs 应为 3+20=23，实为 " + sandbox.ADI_effPcs("rep", 11).toString());
  if (!sandbox.ADI_effPcs("rep", 12).eq(27)) fails.push("IC6C：RepU2 效果 pcs 应为 7+20=27，实为 " + sandbox.ADI_effPcs("rep", 12).toString());
  var repFactorNormal = sandbox.ADI_repMult();
  if (!sandbox.ADI_idMult(6).eq(sandbox.ADI_ID6mult().div(repFactorNormal))) fails.push("IC6C：ID 倍率应把 Rep 因子改除数");
  p.ic.activeChallenge = null;
  var ic6IntervalBase = sandbox.ADI_repInterval().toNumber();
  p.ic.challenges[23] = 1;
  if (!(sandbox.ADI_repInterval().toNumber() < ic6IntervalBase)) fails.push("IC6B：复制速度应加快");
  p.ic.challenges[23] = 0;
  // IC6C：进入挑战时复制品数量回到 1（放最后：onEnter 会 fullReset 清 a 层，避免影响上面 IC6B 基准）
  p.rep.points = new Decimal("1e50");
  if (typeof layers.ic.challenges[23].onEnter === "function") {
    layers.ic.challenges[23].onEnter();
    if (!sandbox.ADI_repAmt().eq(1)) fails.push("IC6C：进入时复制品数量应回到 1，实为 " + sandbox.ADI_repAmt().toString());
  } else fails.push("IC6 challenge 缺 onEnter");
  // onEnter 的 fullReset 清了 a 层与 InfPWR（YG 2026-12-07），重建 IC8C 所需夹具
  p.ic.activeChallenge = null;
  p.a.buyables[32] = new Decimal(2); p.a.buyables[33] = new Decimal(2);
  p.inf.power = new Decimal(16);

  // IC8C：Power 指数 ÷5（3.2→0.64）、ADMult ×Rep^0.5；IC8B：无限重置保留 Rep（自动 I8D）
  var ic8PowerBase = sandbox.ADI_powerMult().toNumber();
  var a1NoIc8 = sandbox.ADI_A1Dmult().toNumber();
  var rep8Add = sandbox.ADI_cc5RepAmt().max(1).pow(0.5).toNumber();
  p.ic.activeChallenge = 32;
  var ic8Expect = new Decimal(16).pow(0.64).toNumber();
  if (Math.abs(sandbox.ADI_powerMult().toNumber() - ic8Expect) > 1e-6) fails.push("IC8C：Power 指数应 ÷5（^0.64），实为 " + sandbox.ADI_powerMult().toString());
  // ADMult ×Rep^0.5：以 A1D 倍率为代表；同时扣掉 IC8C 对 Power 指数的 ÷5 影响
  var a1InIc8 = sandbox.ADI_A1Dmult().toNumber();
  var powerInIc8 = sandbox.ADI_powerMult().toNumber();
  var a1WantRatio = rep8Add * powerInIc8 / ic8PowerBase;
  if (Math.abs(a1InIc8 / a1NoIc8 - a1WantRatio) > 1e-6) fails.push("IC8C：ADMult 应 ×Rep^0.5");
  p.ic.activeChallenge = null;
  p.ic.challenges[32] = 1;
  p.rep.points = new Decimal(5);
  p.rep.timer = 3;
  sandbox.ADI_onInfPrestige();
  if (!p.rep.points.eq(5)) fails.push("IC8B：无限重置应保留 Rep 数量");
  p.ic.challenges[32] = 0;
  if (!(ic8PowerBase > ic8Expect)) fails.push("IC8C 基线 Power 指数应大于 0.5");

  // IC 自动化解锁：IC1–IC8 → 自动 I1D–I8D；IC2 额外解锁自动 DS
  if (sandbox.ADI_autoId(105) !== "i5" || sandbox.ADI_autoClickId(105) !== 73) fails.push("IC 自动化 id 映射错误");
  p.ic.challenges[11] = 1;
  if (!sandbox.ADI_autoOwned(101)) fails.push("完成 IC1 应解锁自动 I1D");
  p.ic.challenges[12] = 1;
  if (!sandbox.ADI_autoOwned(14)) fails.push("完成 IC2 应解锁自动 DS");
  p.ic.challenges = {}; p.auto.owned = {};
  p.ic.challenges[31] = 1;
  if (!sandbox.ADI_autoOwned(107) || sandbox.ADI_autoOwned(108)) fails.push("IC7 完成应解锁自动 I7D、不该解锁自动 I8D");
  p.ic.challenges = {}; p.auto.owned = {};
  p.ic.challenges[32] = 1;
  if (!sandbox.ADI_autoOwned(108) || sandbox.ADI_autoOwned(107)) fails.push("IC8 完成应解锁自动 I8D、不该解锁自动 I7D");
  p.ic.challenges = {};
  p.ic.activeChallenge = null;
  p.inf.power = new Decimal(0);
