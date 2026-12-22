/* 层测试：新游戏 NG / Nerf / Continuum
 * 从原 test/sim.js 按行原样拆出（断言与数值未改）。
 * 顶层 const/let 已改写为 var：拆分后仍在同一个 vm 上下文里运行，var 才能跨文件共享。
 * 分片：runner 按「// ===== part N =====」切分，按 layers/index.js 的顺序执行。
 */

// ===== part 1 =====
  // ⑬ 新游戏 NG：每次 +1 NG 点；只保留 stat / pu / ng，其余层全部回到初始状态
  resetDims();
  p.a.buyables[11] = new Decimal(4);
  p.a.buyables[24] = new Decimal(9);
  p.a.buyables[31] = new Decimal(5);          // Tkspd
  p.a.buyables[32] = new Decimal(2);          // DB
  p.a.buyables[33] = new Decimal(1);          // 星系
  p.a.prod3 = new Decimal(7);
  p.a.dsMult = new Decimal(3.5);
  p.a.dsCount = new Decimal(2);
  p.pu.upgrades = [11, 12];
  p.maxPoints = new Decimal("1e100");
  p.timePlayed = 1234;
  p.ng.points = new Decimal(0);
  p.points = new Decimal("1e30");

  // 引擎 layerSupport 会给 upgrades 对象注入 rows/cols 等非升级属性；枚举 PU 时必须只认数字 id
  layers.pu.upgrades.rows = 4;
  layers.pu.upgrades.cols = 2;
  if (sandbox.ADI_puUnlockedIds().join(",") !== "11,12") {
    fails.push("NG0 已解锁 PU 应只有 11,12（不含 rows/cols），实为 " + sandbox.ADI_puUnlockedIds().join(","));
  }

  var ngIds = sandbox.ADI_ngResetLayers();
  if (ngIds.indexOf("a") < 0) fails.push("NG 重置范围应包含反物质层 a");
  if (ngIds.indexOf("pu") >= 0 || ngIds.indexOf("ng") >= 0 || ngIds.indexOf("stat") >= 0) {
    fails.push("NG 重置范围不该包含 stat/pu/ng：" + ngIds.join(","));
  }

  // 门槛：已购买 PU 数 >= 需求数（初值 = 当前已解锁 PU 数 2）
  if (!sandbox.ADI_ngRequiredPUs().eq(2)) fails.push("NG0 时需求应为 2，实为 " + sandbox.ADI_ngRequiredPUs().toString());
  p.pu.upgrades = [11];
  if (sandbox.ADI_canNG()) fails.push("只买 PU0.1 时不该允许 NG");
  if (sandbox.ADI_ngMissingPUs().join(",") !== "12") fails.push("还差的 PU 应只有 12，实为 " + sandbox.ADI_ngMissingPUs().join(","));
  p.pu.upgrades = [11, 12];
  if (!sandbox.ADI_canNG()) fails.push("PU0.1 + PU0.2 全买后应允许 NG");
  if (sandbox.ADI_ngMissingPUs().length !== 0) fails.push("PU 全买后不该还有缺的 PU");
  // ADI_puGateIds 列当前已解锁且已定价的 PU；NG0 只解锁 11/12
  if (sandbox.ADI_puGateIds().join(",") !== "11,12") {
    fails.push("NG0 已定价 PU 应为 11/12：" + sandbox.ADI_puGateIds().join(","));
  }

  // 里程碑 1：0 NG 点时不显示 inf/rep/ic、PU2.x 不出现、Nerf 占位恒 ×1
  if (sandbox.ADI_ngMilestone1()) fails.push("0 NG 点不该达成里程碑 1");
  if (layers.inf.layerShown() || layers.rep.layerShown() || layers.ic.layerShown()) {
    fails.push("0 NG 点时 inf/rep/ic 不该显示");
  }
  if (layers.pu.upgrades[21].unlocked()) fails.push("0 NG 点时 PU1.1 不该显示");
  // Nerf 未达成里程碑时不生效
  if (!sandbox.ADI_nerf11Mult(1).eq(1) || !sandbox.ADI_nerf11Mult(8).eq(1)) {
    fails.push("0 NG 点时 Nerf1.1 应为 ×1，实为 " + sandbox.ADI_nerf11Mult(1).toString());
  }
  // Nerf1.2：NG=0 时 IP gain = 10^(log10(AM) ÷ 300)，AM=1e300 → 10
  p.points = new Decimal("1e300");
  var ipNoNerf = new Decimal(10).pow(new Decimal(300).div(300));
  if (!sandbox.ADI_infIPGain().sub(ipNoNerf).abs().lt(1e-9)) {
    fails.push("NG=0、AM=1e300 时 IP gain 应为 10，实为 " + sandbox.ADI_infIPGain().toString());
  }

  sandbox.doReset("ng");
  // 1 NG 点里程碑：AM 未到无限门槛时整行仍不显示
  if (!sandbox.ADI_ngMilestone1()) fails.push("1 NG 点应达成里程碑 1");
  if (layers.inf.layerShown() || layers.rep.layerShown() || layers.ic.layerShown()) {
    fails.push("1 NG 点但 AM 未达 1.79e308 时 inf/rep/ic 不该显示");
  }
  var infRowSnap = p.adiInfRowUnlocked;
  p.points = new Decimal("1.79e308");
  sandbox.ADI_checkLatchMilestones();
  if (!layers.inf.layerShown() || !layers.rep.layerShown() || !layers.ic.layerShown()) {
    fails.push("AM 达到 1.79e308 后 inf/rep/ic 应显示");
  }
  p.points = new Decimal(0);
  if (!layers.inf.layerShown() || !layers.rep.layerShown() || !layers.ic.layerShown()) {
    fails.push("同一 NG 内 AM 曾达到门槛后，降到门槛下仍应保持显示");
  }
  p.adiInfRowUnlocked = infRowSnap;
  if (!layers.pu.upgrades[21].unlocked() || !layers.pu.upgrades[22].unlocked()) {
    fails.push("1 NG 点后 PU1.1/PU1.2 应显示");
  }

  // Nerf1.1：1 NG 点时 AD 倍率 = (5×2^n)^(0.5+0.5)=5×2^n，Ts 倍率 = 3^(0.5+0.5)=3
  var nerf1 = new Decimal(10).pow(1);
  if (!sandbox.ADI_nerf11Mult(1).sub(nerf1).abs().lt(1e-6)) {
    fails.push("Nerf1.1 序号 1（NG=1）应为 10^1，实为 " + sandbox.ADI_nerf11Mult(1).toString());
  }
  if (!sandbox.ADI_nerf11Mult(8).sub(new Decimal(5 * Math.pow(2, 8)).pow(1)).abs().lt(1e-3)) {
    fails.push("Nerf1.1 序号 8（NG=1）应为 (5×2^8)^1，实为 " + sandbox.ADI_nerf11Mult(8).toString());
  }
  // 而且真的乘进了 Basecost：A1D costPcs=2 → 10 × (1e2 × 10^1)^2 × 3^((2÷7)^2)
  p.a.buyables[11] = new Decimal(2);
  var nerfA1 = new Decimal(10)
    .times(new Decimal(100).times(nerf1).pow(2))
    .times(new Decimal(3).pow(new Decimal(2).div(7).pow(2)));
  if (!sandbox.ADI_A1Dcost().sub(nerfA1).abs().lt(1e-6)) {
    fails.push("Nerf1.1 生效后 A1D 价格应为 " + nerfA1.toString() + "，实为 " + sandbox.ADI_A1Dcost().toString());
  }
  p.a.buyables[11] = new Decimal(0);
  // Nerf1.3：星系价格 pcs ×1.08（id33，NG1 后）；Ts 效果 pcs 不再受 Nerf1.3
  p.a.buyables[11] = new Decimal(4);
  p.a.buyables[31] = new Decimal(4);
  p.a.buyables[33] = new Decimal(4);
  p.a.buyables[32] = new Decimal(4);
  if (!sandbox.ADI_costPcs("a", 33).sub(4.32).abs().lt(1e-9)) fails.push("Nerf1.3：星系价格 pcs 应 4×1.08=4.32，实为 " + sandbox.ADI_costPcs("a", 33).toString());
  if (!sandbox.ADI_tsEffPcs().sub(4).abs().lt(1e-9)) fails.push("Nerf1.3：Ts 最终效果 pcs 不该 ×0.9");
  if (!sandbox.ADI_effPcs("a", 33).sub(4).abs().lt(1e-9)) fails.push("Nerf1.3：星系效果 pcs 不该 ×0.9");
  if (sandbox.ADI_ngMilestone2()) fails.push("NG1 时不该达成里程碑 2");
  p.ng.points = new Decimal(0);
  if (!sandbox.ADI_costPcs("a", 33).sub(4).abs().lt(1e-9)) fails.push("NG=0 时星系价格 pcs 应为 4");
  p.ng.points = new Decimal(1);
  p.a.buyables[11] = new Decimal(0);
  p.a.buyables[31] = new Decimal(0);
  p.a.buyables[32] = new Decimal(0);
  p.a.buyables[33] = new Decimal(0);
  // Tickspeed 的 Basecost 也吃 Nerf1.1：NG=1 时 ×3^1=3（costPcs=1 → 价格比 3 倍）
  if (!sandbox.ADI_nerf11TsMult().sub(3).abs().lt(1e-9)) fails.push("Nerf1.1：Ts Basecost 倍率 NG=1 应为 3，实为 " + sandbox.ADI_nerf11TsMult().toString());
  p.a.buyables[31] = new Decimal(1);
  var tsNerfOn = sandbox.ADI_tsCost().toNumber();
  p.ng.points = new Decimal(0);
  var tsNerfOff = sandbox.ADI_tsCost().toNumber();
  p.ng.points = new Decimal(1);
  if (Math.abs(tsNerfOn / tsNerfOff - 3) > 1e-6) fails.push("Nerf1.1 应让 Tkspd 价格 ×3（NG=1、costPcs=1）");
  p.a.buyables[31] = new Decimal(0);

  // Nerf1.2：NG=1 时 IP gain = 10^(log10(1e300) ÷ 320)，比 NG=0 时低（= 削弱）
  p.points = new Decimal("1e300");
  var ipNerf = new Decimal(10).pow(new Decimal(300).div(new Decimal(300).add(20)));
  if (!sandbox.ADI_infIPGain().sub(ipNerf).abs().lt(1e-9)) {
    fails.push("NG=1、AM=1e300 时 IP gain 应为 " + ipNerf.toString() + "，实为 " + sandbox.ADI_infIPGain().toString());
  }
  if (!sandbox.ADI_infIPGain().lt(ipNoNerf)) fails.push("Nerf1.2 生效后 IP gain 应低于未生效时");
  p.points = new Decimal(0);   // 复原：后面还要断言"NG 重置后反物质归 0"
  if (!sandbox.ADI_ngPoints().eq(1)) fails.push("首次 NG 重置后 NG 点应为 1，实为 " + sandbox.ADI_ngPoints().toString());
  if (!p.points.eq(0)) fails.push("NG 重置后反物质应归 0，实为 " + p.points.toString());
  if (!p.a.buyables[11].eq(0) || !p.a.buyables[31].eq(0) || !p.a.buyables[32].eq(0) || !p.a.buyables[33].eq(0)) {
    fails.push("NG 重置后 a 层购买次数应全为 0");
  }
  if (!p.a.prod3.eq(0)) fails.push("NG 重置后生产累积应归 0，实为 " + p.a.prod3.toString());
  if (!p.a.dsMult.eq(1)) fails.push("NG 重置后 DSMult 应回 1，实为 " + p.a.dsMult.toString());
  if (!p.a.dsCount.eq(0)) fails.push("NG 重置后献祭次数应归 0，实为 " + p.a.dsCount.toString());
  if (!p.pu.upgrades.includes(11) || !p.pu.upgrades.includes(12)) fails.push("NG 重置不该清 PU 的购买记录");
  if (!sandbox.ADI_maxPoints().eq("1e100")) fails.push("NG 重置不该清历史最高反物质，实为 " + sandbox.ADI_maxPoints().toString());
  if (p.timePlayed !== 1234) fails.push("NG 重置不该清游玩时间，实为 " + p.timePlayed);
  if (!sandbox.ADI_pu12Mult().sub(new Decimal(100).pow(0.75)).abs().lt(1e-9)) fails.push("NG 重置后 PU0.2 应仍生效（×100^0.75），实为 " + sandbox.ADI_pu12Mult().toString());

  // 第一次 NG 达成 NG1 → 第二次需求按逐档表 = 4；PU1.1/1.2 解锁但没买 → 第二次门槛不满足
  if (!sandbox.ADI_ngRequiredPUs().eq(4)) fails.push("NG1 后需求应为 4，实为 " + sandbox.ADI_ngRequiredPUs().toString());
  if (!sandbox.ADI_ngPurchasedPUs().eq(2)) fails.push("NG1 后已购买 PU 应仍为 2，实为 " + sandbox.ADI_ngPurchasedPUs().toString());
  if (sandbox.ADI_canNG()) fails.push("需求 4、已购 2 时不该允许第二次 NG");
  sandbox.doReset("ng");
  if (!sandbox.ADI_ngPoints().eq(1)) fails.push("门槛不满足时 NG 点不该增加，实为 " + sandbox.ADI_ngPoints().toString());

  // 需求逐档：NG2=6、NG3=9、NG≥4 沿用 9（YG 每次指定下一档）
  p.ng.points = new Decimal(2);
  if (!sandbox.ADI_ngRequiredPUs().eq(6)) fails.push("NG2 需求应为 6，实为 " + sandbox.ADI_ngRequiredPUs().toString());
  p.ng.points = new Decimal(3);
  if (!sandbox.ADI_ngRequiredPUs().eq(9)) fails.push("NG3 需求应为 9，实为 " + sandbox.ADI_ngRequiredPUs().toString());
  p.ng.points = new Decimal(5);
  if (!sandbox.ADI_ngRequiredPUs().eq(9)) fails.push("NG≥4 需求应沿用 9，实为 " + sandbox.ADI_ngRequiredPUs().toString());

  // Nerf1.1 指数改为 NG点：NG=2 时 AD 序号1 = 10^2、Ts = 3^2
  p.ng.points = new Decimal(2);
  if (!sandbox.ADI_nerf11Mult(1).eq(100)) fails.push("NG2 时 Nerf1.1 序号1 应为 10^2=100，实为 " + sandbox.ADI_nerf11Mult(1).toString());
  if (!sandbox.ADI_nerf11TsMult().eq(9)) fails.push("NG2 时 Ts Nerf1.1 应为 3^2=9，实为 " + sandbox.ADI_nerf11TsMult().toString());
  // Nerf1.2 分母改为 300 + 20×NG点^2：NG=2 → 380
  p.points = new Decimal("1e380");
  var ipNg2 = new Decimal(10).pow(new Decimal(380).div(380));
  if (!sandbox.ADI_infIPGain().sub(ipNg2).abs().lt(1e-9)) {
    fails.push("NG2、AM=1e380 时 IP gain 应为 10，实为 " + sandbox.ADI_infIPGain().toString());
  }
  p.points = new Decimal(0);

// Nerf2.1：NG2 生效，Nerf1.3 失效；所有 buyable 的 effPcs ÷(1+0.02×NG点)、costPcs ×(1+0.02×NG点)
if (!sandbox.ADI_ngMilestone2()) fails.push("NG2 应达成里程碑 2");
var ipSnapNg2 = p.inf.points, eRowSnap = p.adiERowUnlocked;
p.inf.points = new Decimal("1e308");
if (layers.e.layerShown() || layers.er.layerShown() || layers.ec.layerShown() || layers.dlt.layerShown()) {
  fails.push("NG2 但 IP 未达 1.79e308 时永恒层级整行不该显示");
}
p.inf.points = new Decimal("1.79e308");
sandbox.ADI_checkLatchMilestones();
if (!layers.e.layerShown() || !layers.er.layerShown() || !layers.ec.layerShown() || !layers.dlt.layerShown()) {
  fails.push("IP 达到 1.79e308 后永恒层级整行应显示");
}
p.inf.points = new Decimal("1e308");
if (!layers.e.layerShown() || !layers.er.layerShown() || !layers.ec.layerShown() || !layers.dlt.layerShown()) {
  fails.push("同一 NG 内 IP 曾达到门槛后，降到门槛下仍应保持显示");
}
p.inf.points = ipSnapNg2;
p.adiERowUnlocked = eRowSnap;
  p.a.buyables[33] = new Decimal(4);
  p.inf.buyables[21] = new Decimal(4);
  var n21Mult = new Decimal(1).add(new Decimal(0.02).times(2));  // 1.04
  if (!sandbox.ADI_costPcs("a", 33).sub(4.16).abs().lt(1e-9)) fails.push("NG2 时 Nerf1.3 应失效、星系价格 pcs 应 4×1.04=4.16，实为 " + sandbox.ADI_costPcs("a", 33).toString());
  if (!sandbox.ADI_effPcs("a", 33).sub(new Decimal(4).div(n21Mult)).abs().lt(1e-9)) fails.push("Nerf2.1：星系效果 pcs 应 4÷1.04");
  p.ng.points = new Decimal(1);
  var n21PriceI = sandbox.ADI_costPcs("inf", 21), n21EffI = sandbox.ADI_effPcs("inf", 21);
  p.ng.points = new Decimal(2);
  if (!sandbox.ADI_costPcs("inf", 21).sub(n21PriceI.times(n21Mult)).abs().lt(1e-9)) fails.push("Nerf2.1：ID1 价格 pcs 应 ×1.04");
  if (!sandbox.ADI_effPcs("inf", 21).sub(n21EffI.div(n21Mult)).abs().lt(1e-9)) fails.push("Nerf2.1：ID1 效果 pcs 应 ÷1.04");
  p.a.buyables[33] = new Decimal(0);
  p.inf.buyables[21] = new Decimal(0);

  // Nerf2.2：NG2 后所有维度（含 TD）+ Tickspeed，Startcost'=(S×4)^1.25、Basecost'=(B×36)^1.1；NG1 不生效
  p.ng.points = new Decimal(1);
  p.a.buyables[11] = new Decimal(0);
  p.inf.buyables[21] = new Decimal(0);
  p.ctn.buyables[11] = new Decimal(0);
  p.a.buyables[31] = new Decimal(0);
  if (p.e) p.e.buyables[11] = new Decimal(0);
  var n22A1 = sandbox.ADI_A1Dcost(), n22ID1 = sandbox.ADI_idCost(1), n22CD1 = sandbox.ADI_cdCost(1), n22Ts = sandbox.ADI_tsCost(), n22TD1 = sandbox.ADI_tdCost(1);
  // 带购买数时同时验 Basecost：pcs=2 → 价格 = S'×(B')^2×scale^((2/7)^2)，这里只验首价（pcs=0）的 Startcost
  p.ng.points = new Decimal(2);
  // (S×4)^1.25 / S = 4^1.25 × S^0.25（只有 S=1 时恰好等于 4^1.25）
  var n22F = new Decimal(4).pow(1.25);
  if (!sandbox.ADI_A1Dcost().sub(n22A1.times(n22F).times(new Decimal(10).pow(0.25))).abs().div(n22A1).lt(1e-9)) fails.push("Nerf2.2：A1D 首价应 (10×4)^1.25");
  if (!sandbox.ADI_idCost(1).sub(n22ID1.times(n22F).times(new Decimal("2e8").pow(0.25))).abs().div(n22ID1).lt(1e-9)) fails.push("Nerf2.2：ID1 首价应 (2e8×4)^1.25");
  if (!sandbox.ADI_cdCost(1).sub(n22CD1.times(n22F)).abs().div(n22CD1).lt(1e-9)) fails.push("Nerf2.2：CD1 首价应 (1×4)^1.25");
  if (!sandbox.ADI_tsCost().sub(n22Ts.times(n22F)).abs().div(n22Ts).lt(1e-9)) fails.push("Nerf2.2：Tickspeed 首价应 (1×4)^1.25，NG1=" + n22Ts.toString() + " NG2=" + sandbox.ADI_tsCost().toString());
  if (!sandbox.ADI_tdCost(1).sub(n22TD1.times(n22F).times(new Decimal(10).pow(0.25))).abs().div(n22TD1).lt(1e-9)) fails.push("Nerf2.2：TD1 首价应 (10×4)^1.25");
  // Basecost 变换本身：直接测辅助函数（价格分解会被 Nerf2.1 的 costPcs 影响）
  var bBase = new Decimal(100).times(0.95).times(100);   // A1D：Basecost × C5B × Nerf1.1(NG2)=(5×2)^2=100
  var bWant = bBase.times(36).pow(1.1);
  if (!sandbox.ADI_nerf22Base(bBase).sub(bWant).abs().div(bWant).lt(1e-9)) {
    fails.push("Nerf2.2：Basecost 应 (B×36)^1.1，实为 " + sandbox.ADI_nerf22Base(bBase).toString());
  }
  var sBase = new Decimal(10);
  if (!sandbox.ADI_nerf22Start(sBase).sub(sBase.times(4).pow(1.25)).abs().div(sBase).lt(1e-9)) {
    fails.push("Nerf2.2：Startcost 应 (S×4)^1.25");
  }
  // DB/TB/G 不是维度也不是 Tickspeed，不受 Nerf2.2 影响
  var n22DbNG2 = sandbox.ADI_dbCost();
  p.ng.points = new Decimal(1);
  if (!sandbox.ADI_dbCost().eq(n22DbNG2)) fails.push("Nerf2.2 不该影响 DB 价格");
  p.ng.points = new Decimal(2);   // 复原 NG2：后续 PU1.2 断言依赖 NG2 已购数
  p.a.buyables[11] = new Decimal(0);
  p.inf.buyables[21] = new Decimal(0);
  p.a.buyables[31] = new Decimal(0);

  // Nerf2.3：NG2 后 AD / Tickspeed / A0D 最终倍率 ^(1/(1+0.04×NG点))；NG1 不生效
  p.ng.points = new Decimal(1);
  var n23A1Base = sandbox.ADI_dimMult(1), n23TsBase = sandbox.ADI_tsMult(), n23A0Base = sandbox.ADI_a0Mult();
  p.ng.points = new Decimal(2);
  var n23Exp2 = new Decimal(1).div(1.08);
  if (!sandbox.ADI_nerf23Exp().sub(n23Exp2).abs().lt(1e-9)) fails.push("Nerf2.3：NG2 指数应 1/1.08");
  if (!sandbox.ADI_dimMult(1).sub(n23A1Base.pow(n23Exp2)).abs().div(n23A1Base).lt(1e-9)) fails.push("Nerf2.3：AD 最终倍率应 ^(1/1.08)");
  if (!sandbox.ADI_tsMult().sub(n23TsBase.pow(n23Exp2)).abs().div(n23TsBase).lt(1e-9)) fails.push("Nerf2.3：Tickspeed 最终倍率应 ^(1/1.08)");
  if (!sandbox.ADI_a0Mult().sub(n23A0Base.pow(n23Exp2)).abs().div(n23A0Base).lt(1e-9)) fails.push("Nerf2.3：A0D 最终倍率应 ^(1/1.08)");
  // Nerf2.4：NG2 起所有 ID 的 MultpP ÷2.5；NG1 不生效
  for (const base of [15, 20, 25, 30, 35, 40, 45, 50]) {
    p.ng.points = new Decimal(1);
    if (!sandbox.ADI_nerf24IdMultpP(base).eq(base)) fails.push("Nerf2.4：NG1 不该改 ID MultpP " + base);
    p.ng.points = new Decimal(2);
    if (!sandbox.ADI_nerf24IdMultpP(base).eq(new Decimal(base).div(2.5))) fails.push("Nerf2.4：NG2 时 ID MultpP " + base + " 应 ÷2.5");
  }

  // Nerf3.1（NG3）：Nerf2.3 同指数 1/(1+0.04×NG点) 扩展到 ID/CD/TD 与 IP/CP/EP/dt 获取量，与 Nerf2.3 不叠加
  {
    p.ng.points = new Decimal(2);
    if (!sandbox.ADI_nerf31Exp().eq(1)) fails.push("Nerf3.1：NG2 时不应生效（指数=1）");
    if (sandbox.ADI_ngMilestone3()) fails.push("NG2 时不该达成里程碑 3");
    p.ng.points = new Decimal(3);
    if (!sandbox.ADI_ngMilestone3()) fails.push("NG3 应达成里程碑 3");
    if (layers.ng && layers.ng.milestones && layers.ng.milestones[31] &&
        (layers.ng.milestones[31].requirementDescription !== "3 NG 点" ||
         layers.ng.milestones[31].effectDescription !== "解锁很多新的内容"))
      fails.push("NG 里程碑 31 文案应与 1/2 保持一致");
    var n31Exp3 = new Decimal(1).div(1.12);
    if (!sandbox.ADI_nerf31Exp().sub(n31Exp3).abs().lt(1e-9)) fails.push("Nerf3.1：NG3 指数应 1/1.12");
    var n31Orig = sandbox.ADI_nerf31Exp;
    var n31Off = function () { return new Decimal(1) };
    var n31GainTargets = [
      ["ID", function () { return sandbox.ADI_idMult(1) }],
      ["CD", function () { return sandbox.ADI_cdMult(1) }],
      ["TD", function () { return sandbox.ADI_tdMult(1) }],
      ["IPgain", function () { return sandbox.ADI_infIPGain() }],
      ["CPgain", function () { return sandbox.ADI_ctnGain() }],
      ["EPgain", function () { return sandbox.ADI_eternityGain() }],
      ["dt速率", function () { return sandbox.ADI_dltDtRate() }],
    ];
    for (var ti = 0; ti < n31GainTargets.length; ti++) {
      var label = n31GainTargets[ti][0], fn = n31GainTargets[ti][1];
      var withNerf = fn();
      sandbox.ADI_nerf31Exp = n31Off;
      var base = fn();
      sandbox.ADI_nerf31Exp = n31Orig;
      if (base.gt(0)) {
        var want = base.pow(n31Exp3);
        if (withNerf.sub(want).abs().div(want.max(1)).gt(1e-6))
          fails.push("Nerf3.1：NG3 时 " + label + " 应 ^(1/1.12)");
      }
    }
    // AD/Ts/A0D 仍只走 Nerf2.3 一次，不受 Nerf3.1 叠加
    var n31KeepTargets = [
      ["AD", function () { return sandbox.ADI_dimMult(1) }],
      ["Ts", function () { return sandbox.ADI_tsMult() }],
      ["A0D", function () { return sandbox.ADI_a0Mult() }],
    ];
    for (var ki = 0; ki < n31KeepTargets.length; ki++) {
      var kLabel = n31KeepTargets[ki][0], kFn = n31KeepTargets[ki][1];
      var kW = kFn();
      sandbox.ADI_nerf31Exp = n31Off;
      var kB = kFn();
      sandbox.ADI_nerf31Exp = n31Orig;
      if (!kW.eq(kB)) fails.push("Nerf3.1：AD/Ts/A0D 不应叠加（" + kLabel + "）");
    }
    p.ng.points = new Decimal(2);
  }

  // Nerf3.2（NG3）：所有 Buyable 的 costPcs 先加 extracost = 0.01×costPcs^1.5（加值），再走 costPcs 倍率
  {
    p.ng.points = new Decimal(2);
    if (!sandbox.ADI_nerf32ExtraCost(10).eq(0)) fails.push("Nerf3.2：NG2 时不应生效");
    p.ng.points = new Decimal(3);
    const n32Want = (c) => new Decimal(c).pow(1.5).times(0.01);
    if (!sandbox.ADI_nerf32ExtraCost(10).sub(n32Want(10)).abs().lt(1e-9))
      fails.push("Nerf3.2：extracost 应为 0.01×costPcs^1.5");
    const n32Targets = [
      ["A1D", "a", 11], ["Ts", "a", 31], ["DB", "a", 32], ["TB", "a", 34], ["G", "a", 33],
      ["ID1", "inf", 21], ["IPB1.1", "inf", 11], ["CD1", "ctn", 11], ["CPB1.1", "ctn", 21],
      ["TD1", "e", 11], ["EB3.1", "e", 31], ["dltB1.1", "dlt", 11], ["RepU", "rep", 11], ["ET1", "er", 11],
    ];
    const n32Orig = sandbox.ADI_nerf32ExtraCost;
    const n32Raw = new Decimal(10);
    for (const [label, L, id] of n32Targets) {
      const snap = getBuyableAmount(L, id);
      setBuyableAmount(L, id, n32Raw);
      sandbox.ADI_nerf32ExtraCost = function () { return new Decimal(0) };
      const base = sandbox.ADI_costPcs(L, id);
      sandbox.ADI_nerf32ExtraCost = n32Orig;
      const got = sandbox.ADI_costPcs(L, id);
      const mult = base.div(n32Raw);
      const want = n32Raw.add(n32Want(n32Raw)).times(mult);
      if (!got.sub(want).abs().div(want.max(1)).lt(1e-9))
        fails.push("Nerf3.2：" + label + " 的 extracost 应在 costPcs 倍率前作为加值生效");
      setBuyableAmount(L, id, snap);
    }
    sandbox.ADI_nerf32ExtraCost = n32Orig;
    // ER 是研究升级（非 Buyable），价格走 ADI_erNodeCost，不受 Nerf3.2 的 costPcs extracost 影响
    if (typeof sandbox.ADI_erNodeCost === "function") {
      const erCostOn = sandbox.ADI_erNodeCost("ert1", 11);
      sandbox.ADI_nerf32ExtraCost = function () { return new Decimal(0) };
      const erCostOff = sandbox.ADI_erNodeCost("ert1", 11);
      sandbox.ADI_nerf32ExtraCost = n32Orig;
      if (!erCostOn.eq(erCostOff)) fails.push("Nerf3.2：ER 研究升级不该受 extracost 影响");
    }
    p.ng.points = new Decimal(2);
  }

  // Continuum（QoL 开关）：默认关；开启后 A1D / Ts 的 effPcs 由当前 AM 反解，价格与购买数不变
  if (sandbox.ADI_continuumOn()) fails.push("Continuum 默认应关闭");
  var contPtsOld = p.points;
  p.points = new Decimal("1e12");
  var contA1Off = sandbox.ADI_effPcs("a", 11), contTsOff = sandbox.ADI_effPcs("a", 31);
  var contPriceOff = sandbox.ADI_A1Dcost(), contTsPriceOff = sandbox.ADI_tsCost();
  p.adiContinuumOn = true;
  if (!sandbox.ADI_continuumRealPcs("a", 11).gt(0)) fails.push("Continuum：A1D 反解应 >0");
  if (!sandbox.ADI_continuumRealPcs("a", 31).gt(0)) fails.push("Continuum：Ts 反解应 >0");
  var contA1On = sandbox.ADI_effPcs("a", 11), contTsOn = sandbox.ADI_effPcs("a", 31);
  if (!contA1On.gt(contA1Off)) fails.push("Continuum：A1D effPcs 应增大");
  if (!contTsOn.gt(contTsOff)) fails.push("Continuum：Ts effPcs 应增大");
  if (!sandbox.ADI_A1Dcost().eq(contPriceOff)) fails.push("Continuum：A1D 价格不应改变");
  if (!sandbox.ADI_tsCost().eq(contTsPriceOff)) fails.push("Continuum：Ts 价格不应改变");
  p.adiContinuumOn = false;
  if (!sandbox.ADI_effPcs("a", 11).eq(contA1Off)) fails.push("Continuum：关闭后 A1D effPcs 应恢复");
  if (!sandbox.ADI_effPcs("a", 31).eq(contTsOff)) fails.push("Continuum：关闭后 Ts effPcs 应恢复");
  p.points = contPtsOld;

  // PU1.2：星系第二效果底数 +0.003×已购 PU 数量（NG2 买 PU1.2 → 3 个已购 → +0.009）
  p.pu.upgrades = [11, 12, 22];
  var pu22Effect = sandbox.ADI_pu22Effect();
  if (!pu22Effect.sub(0.009).abs().lt(1e-9)) fails.push("PU1.2 加值应为 0.003×3=0.009，实为 " + pu22Effect.toString());
  var g2With = sandbox.ADI_geffect2();
  p.pu.upgrades = [11, 12];
  var g2Without = sandbox.ADI_geffect2();
  if (!g2With.sub(g2Without).abs().lt(1e-9)) fails.push("G=0 时 PU1.2 不影响 Geffect2（底数只随 G 次幂生效）");
  p.a.buyables[33] = new Decimal(1);
  p.pu.upgrades = [11, 12, 22];
  var g2With = sandbox.ADI_geffect2();
  p.pu.upgrades = [11, 12];
  var g2Without = sandbox.ADI_geffect2();
  // Nerf2.1 使 G effPcs ÷1.04：g2 = 底数^(1/1.04)，开 back 还原底数后差即为 PU1.2 的 +0.009
  var gPow = sandbox.ADI_effPcs("a", 33);
  var baseWith = Decimal.pow(g2With, new Decimal(1).div(gPow));
  var baseWithout = Decimal.pow(g2Without, new Decimal(1).div(gPow));
  if (!baseWith.sub(baseWithout).sub(0.009).abs().lt(1e-9)) fails.push("PU1.2 应让 Geffect2 底数 +0.009，实为 " + baseWith.sub(baseWithout).toString());
  p.a.buyables[33] = new Decimal(0);

  // PU2.1 / PU2.2（NG2 解锁）
  p.pu.upgrades = [11, 12];
  var pu2GalaxyBase = sandbox.ADI_effPcs("a", 33);
  var pu2RepSnap = p.rep.points, pu2AmSnap = p.points, pu2IpSnap = p.inf.points;
  var pu2IdSnap = p.inf.buyables[21], pu2TdSnap = p.e.buyables[11];
  p.rep.points = new Decimal(1000);
  p.inf.buyables[21] = new Decimal(0);
  p.e.buyables[11] = new Decimal(0);
  var idRawCost = sandbox.ADI_idCost(1), tdRawCost = sandbox.ADI_tdCost(1);
  p.pu.upgrades = [11, 12, 31];
  var pu31Add = sandbox.ADI_pu31GalaxyPcsAdd();
  var pu31Want = new Decimal(3).pow(0.5).div(10);
  if (!pu31Add.sub(pu31Want).abs().lt(1e-9)) fails.push("PU2.1 应为 log10(Rep)^0.5/10 = " + pu31Want.toString());
  // NG2 的 Nerf2.1 会把 effPcs 整体 ÷1.04，所以实际增量是 pu31Add/1.04
  var pu31EffAdd = pu31Add.div(new Decimal(1).add(sandbox.ADI_ngPoints().times(0.02)));
  if (!sandbox.ADI_effPcs("a", 33).sub(pu2GalaxyBase.add(pu31EffAdd)).abs().lt(1e-9)) fails.push("PU2.1 应让星系 effPcs +log10(Rep)^0.5/10（经 Nerf2.1）");
  // PU2.2：按 AM 反推额外 effPcs 的 2%（ID 价格^20；TD 价格^5000；无 costPcs 加倍）
  var pu2Nerf = new Decimal(1).add(sandbox.ADI_ngPoints().times(0.02));
  p.points = new Decimal("1e300");
  var idEffBase = sandbox.ADI_effPcs("inf", 21);
  p.pu.upgrades = [11, 12, 32];
  var idAdd = sandbox.ADI_pu32IdExtraPcs(1);
  var idWant = sandbox.ADI_curveRealPcs(p.points, (q) => sandbox.ADI_idRawCostAt(1, q).pow(20), new Decimal(1)).times(0.02);
  if (!idAdd.sub(idWant).abs().div(idWant.max(1)).lt(1e-9)) fails.push("PU2.2：I1D 应按 AM 反推（原价格^20、无 costPcs 加倍）的 2%");
  if (!sandbox.ADI_effPcs("inf", 21).sub(idEffBase.add(idAdd.div(pu2Nerf))).abs().lt(1e-9)) fails.push("PU2.2：I1D effPcs 应加上反推值（经 Nerf2.1）");
  p.points = new Decimal("1e7000");
  var tdEffBase = sandbox.ADI_effPcs("e", 11);
  var tdAdd = sandbox.ADI_pu32TdExtraPcs(1);
  var tdWant = sandbox.ADI_curveRealPcs(p.points, (q) => sandbox.ADI_tdRawCostAt(1, q).pow(5000), new Decimal(1)).times(0.02);
  if (!tdAdd.sub(tdWant).abs().div(tdWant.max(1)).lt(1e-9)) fails.push("PU2.2：T1D 应按 AM 反推（原价格^5000、无 costPcs 加倍）的 2%");
  if (!sandbox.ADI_effPcs("e", 11).sub(tdEffBase.add(tdAdd.div(pu2Nerf))).abs().lt(1e-9)) fails.push("PU2.2：T1D effPcs 应加上反推值（经 Nerf2.1）");
  p.pu.upgrades = [11, 12];
  p.rep.points = pu2RepSnap; p.points = pu2AmSnap; p.inf.points = pu2IpSnap;
  p.inf.buyables[21] = pu2IdSnap; p.e.buyables[11] = pu2TdSnap;

  p.ng.points = new Decimal(0);
