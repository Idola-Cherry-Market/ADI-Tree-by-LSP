/* 层测试：时间膨胀 Dlt / dtB / DltU
 * 从原 test/sim.js 按行原样拆出（断言与数值未改）。
 * 顶层 const/let 已改写为 var：拆分后仍在同一个 vm 上下文里运行，var 才能跨文件共享。
 * 分片：runner 按「// ===== part N =====」切分，按 layers/index.js 的顺序执行。
 */

// ===== part 1 =====
  // Dlt：挑战式开关 + 维度/Ts 指数 ^0.75、gain ^0.85 + DP 覆盖
  {
    p.dlt.activeChallenge = null;
    if (sandbox.ADI_inDlt()) fails.push("Dlt：初始不应在膨胀中");
    const dltExpDim = (v) => Math.pow(10, Math.pow(Math.log10(v), 0.75));   // 维度/Ts
    const dltExpGain = (v) => Math.pow(10, Math.pow(Math.log10(v), 0.85));  // IP/CP/EP
    // 五个出口：A1D 倍率 / Tickspeed / IP gain / CP gain / EP gain
    p.a.buyables[11] = new Decimal(5);
    p.points = new Decimal("1e400");
    p.inf.points = new Decimal("1.79e308");   // Dlt 内生产 dt 的 IP 门槛
    p.ctn.points = new Decimal("1e50");
    const before = {
      a1: sandbox.ADI_dimMult(1).toNumber(),
      ts: sandbox.ADI_tsMult().toNumber(),
      ip: sandbox.ADI_infIPGain().toNumber(),
      cp: sandbox.ADI_ctnGain().toNumber(),
      ep: sandbox.ADI_eternityGain().toNumber(),
    };
    p.dlt.activeChallenge = 11;
    if (!sandbox.ADI_inDlt()) fails.push("Dlt：activeChallenge=11 应在膨胀中");
    const after = {
      a1: sandbox.ADI_dimMult(1).toNumber(),
      ts: sandbox.ADI_tsMult().toNumber(),
      ip: sandbox.ADI_infIPGain().toNumber(),
      cp: sandbox.ADI_ctnGain().toNumber(),
      ep: sandbox.ADI_eternityGain().toNumber(),
    };
    for (const k of ["a1", "ts", "ip", "cp", "ep"]) {
      if (before[k] <= 1 || after[k] <= 1) continue;   // 值为 1 时幂恒为 1，跳过
      const isDim = (k === "a1" || k === "ts");
      const want = (isDim ? dltExpDim : dltExpGain)(before[k]);
      if (Math.abs(after[k] - want) > Math.abs(want) * 1e-6) fails.push("Dlt：" + k + " 应 10^(lg v^" + (isDim ? "0.75" : "0.85") + ")");
    }
    // YG 2026-12-20：DPgain=(lg(IP)÷30)^1.5 × 9^(lg(EPgain)^0.5)；DP 每秒 += ×dtB1.1×0.05（累积）
    const wantDp = Math.pow(Math.log10(1.79e308) / 30, 1.5) * Math.pow(9, Math.pow(Math.log10(after.ep), 0.5));
    p.dlt.dp = new Decimal(0);
    p.dlt.points = new Decimal(0); p.dlt.peakDt = new Decimal(0);
    sandbox.ADI_dltTick(1);
    const perSecWant = wantDp * 0.05;
    if (Math.abs(p.dlt.dp.toNumber() - perSecWant) > Math.abs(perSecWant) * 1e-6) fails.push("Dlt：每秒应累积可得DP的5%");
    // 累积：第二次 tick 后应继续增加，不是覆盖
    const dp1 = p.dlt.dp.toNumber();
    sandbox.ADI_dltTick(1);
    if (Math.abs(p.dlt.dp.toNumber() - dp1 * 2) > Math.abs(dp1 * 2) * 1e-6) fails.push("Dlt：DP 应按秒累积（第二次 tick 继续增加）");
    // 退出 Dlt 后不再削弱
    p.dlt.activeChallenge = null;
    if (Math.abs(sandbox.ADI_dimMult(1).toNumber() - before.a1) > 1e-6) fails.push("Dlt：退出后倍率应恢复");
    p.dlt.dp = new Decimal(0);
    p.a.buyables[11] = new Decimal(0);

    // dtB1.1：可得DP 每秒 ×3^eff
    p.dlt.activeChallenge = 11;
    p.dlt.buyables[11] = new Decimal(2);
    p.dlt.points = new Decimal(0); p.dlt.peakDt = new Decimal(0);
    sandbox.ADI_dltTick(1);
    const wantDpB = wantDp * Math.pow(3, 2) * 0.05;
    if (Math.abs(p.dlt.dp.toNumber() - wantDpB) > Math.abs(wantDpB) * 1e-6) fails.push("dtB1.1：每秒 DP 累积应 ×3^effPcs");
    // dtB1.2：dt 速率 = DP ×2^eff，每 tick 累积 + 峰值（tick 内先加 DP 再算速率）
    p.dlt.buyables[12] = new Decimal(3);
    p.dlt.points = new Decimal(0); p.dlt.peakDt = new Decimal(0);
    const dpBeforeTick = p.dlt.dp.toNumber();
    const oneSecDp = wantDp * Math.pow(3, 2) * 0.05;
    const dpAfterTick = dpBeforeTick + oneSecDp * 2;   // tick 内先按 diff=2 累积 DP
    const rateWant = dpAfterTick * Math.pow(2, 3);     // rate 基于累积后的 DP
    sandbox.ADI_dltTick(2);
    const wantPoints = rateWant * 2;
    if (Math.abs(p.dlt.points.toNumber() - wantPoints) > Math.abs(wantPoints) * 1e-6) fails.push("dtB1.2：dt 应随 DP 累积 +=新DP×2^eff×diff");
    if (Math.abs(p.dlt.peakDt.toNumber() - p.dlt.points.toNumber()) > 1e-9) fails.push("Dlt：峰值 dt 应随累积更新");
    // IP 门槛：Dlt 内 IP < 1.79e308 时 dt 速率应为 0
    const ipGateSnap = p.inf.points;
    p.inf.points = new Decimal("1e308");
    if (!sandbox.ADI_dltDtRate().eq(0)) fails.push("Dlt：IP<1.79e308 时不应生产 dt");
    p.inf.points = ipGateSnap;
    // B1.3：星系 effPcs += 7×(1+0.1×eff13)×[log(log峰值dt)]^4，inner≤0 时为 0
    p.dlt.buyables[13] = new Decimal(4);
    const gAdd = sandbox.ADI_dltGalaxyPcsAdd().toNumber();
    const _gInner = Math.log10(Math.log10(p.dlt.peakDt.toNumber()));
    const gWant = _gInner <= 0 ? 0 : 7 * (1 + 0.1 * 4) * Math.pow(_gInner, 4);
    if (Math.abs(gAdd - gWant) > Math.abs(gWant) * 1e-6) fails.push("dtB1.3：星系 effPcs 加值公式不符");
    const gEffWith = sandbox.ADI_effPcs("a", 33).toNumber();
    const peakSnap = p.dlt.peakDt;
    p.dlt.peakDt = new Decimal(0);
    const gEffWithout = sandbox.ADI_effPcs("a", 33).toNumber();
    p.dlt.peakDt = peakSnap;
    if (Math.abs(gEffWith - gEffWithout - gWant) > Math.abs(gWant) * 1e-6) fails.push("dtB1.3：星系 effPcs 应吃到峰值 dt 加值");
    // 价格公式
    if (sandbox.ADI_dltCost(11).lte(0) || sandbox.ADI_dltCost(12).lte(0) || sandbox.ADI_dltCost(13).lte(0)) fails.push("dtB：价格应 >0");
    // 峰值 dt = 0 时 U1.1 / U2.2 必须 ×1：否则退出膨胀后 ADMult / IPgain 会被乘成 0（永久死档）
    p.dlt.upgrades.push(11, 22);
    p.dlt.points = new Decimal(0); p.dlt.peakDt = new Decimal(0);
    if (!sandbox.ADI_dltU11Mult().eq(1)) fails.push("DltU1.1：峰值dt=0 时应 ×1（不能把 ADMult 乘成 0）");
    if (!sandbox.ADI_dltU22Mult().eq(1)) fails.push("DltU2.2：峰值dt=0 时应 ×1（不能把 IPgain 乘成 0）");
    p.dlt.upgrades.length = 0;
    // 口径：dtB 的效果读 effPcs（目前没有 dlt 的 effPcs 加成规则，两者相等）
    p.dlt.buyables[11] = new Decimal(7);
    if (!sandbox.ADI_dltEff(11).eq(sandbox.ADI_effPcs("dlt", 11))) fails.push("Dlt：ADI_dltEff 应读 effPcs 而不是 pcs");
    p.dlt.buyables[11] = new Decimal(0);
    p.dlt.activeChallenge = null;
    p.dlt.buyables[11] = new Decimal(0); p.dlt.buyables[12] = new Decimal(0); p.dlt.buyables[13] = new Decimal(0);
    // 峰值 dt 不随进出清零（YG 2026-12-07）：只清 dt，peakDt 保留 → B1.3 / U1.2 退出后仍生效
    p.dlt.peakDt = new Decimal(1234);
    p.dlt.points = new Decimal(99);
    p.dlt.activeChallenge = null;
    sandbox.ADI_dltResetTimer();
    if (!p.dlt.points.eq(0)) fails.push("Dlt：进出膨胀应清 dt");
    if (!p.dlt.peakDt.eq(1234)) fails.push("Dlt：进出膨胀不应清 peakDt（历史最高）");
    p.dlt.upgrades.push(12);
    if (!sandbox.ADI_dltU12Add().eq(new Decimal(1234).log10().times(2))) fails.push("DltU1.2：退出膨胀后 ET 加值应仍为 2×lg(峰值dt)");
    p.dlt.upgrades.length = 0;
    p.dlt.buyables[13] = new Decimal(4);
    if (!sandbox.ADI_dltGalaxyPcsAdd().gt(0)) fails.push("dtB1.3：退出膨胀后仍应按历史峰值给星系加值");
    p.dlt.buyables[13] = new Decimal(0);
    p.dlt.points = new Decimal(0); p.dlt.peakDt = new Decimal(0); p.dlt.dp = new Decimal(0);
  }

  // DltU1.1–U2.3：六个升级效果
  {
    const up = p.dlt.upgrades;
    // U1.1：ADMult ×峰值dt^800（Dlt 内 峰值dt^2000）；当前 dt 归零也不影响效果
    p.a.buyables[11] = new Decimal(3);
    p.dlt.activeChallenge = null;
    const adBase = sandbox.ADI_dimMult(1).toNumber();
    up.push(11);
    p.dlt.peakDt = new Decimal(1.1); p.dlt.points = new Decimal(0);
    if (Math.abs(sandbox.ADI_dimMult(1).toNumber() - adBase * Math.pow(1.1, 800)) > adBase * Math.pow(1.1, 800) * 1e-6) fails.push("DltU1.1：ADMult 应 ×峰值dt^800");
    // U1.1 在膨胀前：Dlt 内膨胀 dltExp(v)=10^((lg v)^0.75)，×dt^2000 发生在膨胀前。
    // 未买时 before=dltExp(B) → lgB=(lg before)^(1/0.75)；买后 want=dltExp(B×1.1^2000)。
    p.dlt.activeChallenge = 11;
    up.splice(up.indexOf(11), 1);
    const adBeforeU11 = sandbox.ADI_dimMult(1).toNumber();
    const lgB = Math.pow(Math.log10(adBeforeU11), 1 / 0.75);
    const wantU11 = Math.pow(10, Math.pow(lgB + 2000 * Math.log10(1.1), 0.75));
    // A0D 同吃 U1.1：膨胀前 ×dt^2000，端到端同样 = 把 2000×lg1.1 加到 lgB 后再 ^0.75
    const a0BeforeU11 = sandbox.ADI_a0Mult().toNumber();
    const lgB0 = Math.pow(Math.log10(a0BeforeU11), 1 / 0.75);
    const wantA0U11 = Math.pow(10, Math.pow(lgB0 + 2000 * Math.log10(1.1), 0.75));
    up.push(11);
    if (Math.abs(sandbox.ADI_dimMult(1).toNumber() - wantU11) > wantU11 * 1e-6) fails.push("DltU1.1：Dlt 内应在膨胀前 ×峰值dt^2000");
    if (Math.abs(sandbox.ADI_a0Mult().toNumber() - wantA0U11) > wantA0U11 * 1e-6) fails.push("DltU1.1：全体 AD 含 A0D，Dlt 内 A0D 应在膨胀前 ×峰值dt^2000");
    up.splice(up.indexOf(11), 1);
    p.dlt.points = new Decimal(0); p.dlt.peakDt = new Decimal(0); p.dlt.activeChallenge = null;
    // 顺序验证：U1.1 是倍率，须在 Nerf2.3 指数之前。令 NG=1（nerfExp≠1），
    // 则 dt^2000 会被 Nerf2.3 指数再作用一次：after=10^(((lg before)^1.25 + E×2000×lg1.1)^0.75)
    {
      const ngSnap = p.ng.points;
      p.ng.points = new Decimal(1);
      const E = sandbox.ADI_nerf23Exp().toNumber();
      p.dlt.activeChallenge = 11;
      p.dlt.peakDt = new Decimal(1.1); p.dlt.points = new Decimal(0);
      const beforeAD = sandbox.ADI_dimMult(1).toNumber();
      const beforeA0 = sandbox.ADI_a0Mult().toNumber();
      up.push(11);
      const lgK = E * 2000 * Math.log10(1.1);
      const wantAD = Math.pow(10, Math.pow(Math.pow(Math.log10(beforeAD), 1 / 0.75) + lgK, 0.75));
      const wantA0 = Math.pow(10, Math.pow(Math.pow(Math.log10(beforeA0), 1 / 0.75) + lgK, 0.75));
      if (Math.abs(sandbox.ADI_dimMult(1).toNumber() - wantAD) > wantAD * 1e-6) fails.push("DltU1.1：倍率应在 Nerf2.3 指数之前（AD 端到端不符）");
      if (Math.abs(sandbox.ADI_a0Mult().toNumber() - wantA0) > wantA0 * 1e-6) fails.push("DltU1.1：倍率应在 Nerf2.3 指数之前（A0D 端到端不符）");
      up.splice(up.indexOf(11), 1);
      p.ng.points = ngSnap;
      p.dlt.peakDt = new Decimal(0); p.dlt.activeChallenge = null;
    }
    // U2.1：乘方在膨胀前，Dlt 内 AD/A0D/Ts ^1.5。
    // 膨胀后端到端：after=dltExp(B^1.5)=dltExp(B)^(1.5^0.75)=before^(1.5^0.75)。
    p.dlt.activeChallenge = 11;
    const adBefore = sandbox.ADI_dimMult(1).toNumber();
    const a0Before = sandbox.ADI_a0Mult().toNumber();
    const tsBefore = sandbox.ADI_tsMult().toNumber();
    up.push(21);
    const u21Ratio = Math.pow(1.5, 0.75);
    const chkU21 = (before, after, label) => {
      const want = Math.pow(before, u21Ratio);
      if (Math.abs(after - want) > want * 1e-6) fails.push("DltU2.1：Dlt 内 " + label + " 应在膨胀前 ^1.5（膨胀后比值=1.5^0.75），before=" + before + " after=" + after + " want=" + want);
    };
    chkU21(adBefore, sandbox.ADI_dimMult(1).toNumber(), "AD");
    chkU21(a0Before, sandbox.ADI_a0Mult().toNumber(), "A0D");
    chkU21(tsBefore, sandbox.ADI_tsMult().toNumber(), "Ts");
    p.dlt.activeChallenge = null;
    // Dlt 外不该 ^1.5：与未买时的 Dlt 外值对比（膨胀与 U2.1 在 Dlt 外均不生效）
    const adDltOut = sandbox.ADI_dimMult(1).toNumber();
    up.splice(up.indexOf(21), 1);
    if (Math.abs(sandbox.ADI_dimMult(1).toNumber() - adDltOut) > 1e-6) fails.push("DltU2.1：Dlt 外 AD 不该 ^1.5");
    // U1.2：ET（ER 永恒定理）总数 +2×lg(峰值dt)
    const etBefore = sandbox.ADI_eternityTheorems().toNumber();
    p.dlt.peakDt = new Decimal(1e6);
    up.push(12);
    if (Math.abs(sandbox.ADI_eternityTheorems().toNumber() - etBefore - 12) > 1e-6) fails.push("DltU1.2：ET 总数应 +2×lg(峰值dt)");
    if (Math.abs(sandbox.ADI_etAvailable().toNumber() - (sandbox.ADI_eternityTheorems().toNumber() - sandbox.ADI_etSpent().toNumber())) > 1e-6) fails.push("DltU1.2：可用 ET 应同步吃到加值");
    up.splice(up.indexOf(12), 1); p.dlt.peakDt = new Decimal(0);
    // U2.3：DB/TB/G Basescale ×0.9（价格应更便宜）
    p.a.buyables[32] = new Decimal(5); p.a.buyables[33] = new Decimal(5); p.a.buyables[34] = new Decimal(5);
    const dbN = sandbox.ADI_dbCost().toNumber(), tbN = sandbox.ADI_tbCost().toNumber(), gN = sandbox.ADI_gCost().toNumber();
    up.push(23);
    if (!(sandbox.ADI_dbCost().toNumber() < dbN && sandbox.ADI_tbCost().toNumber() < tbN && sandbox.ADI_gCost().toNumber() < gN)) fails.push("DltU2.3：DB/TB/G 价格应变便宜（Basescale×0.9）");
    up.splice(up.indexOf(23), 1);
    p.a.buyables[32] = new Decimal(0); p.a.buyables[33] = new Decimal(0); p.a.buyables[34] = new Decimal(0);
    // U1.3 + U2.2：dt 速率 ×TD总eff；IPgain ×dt^50/150
    p.inf.points = new Decimal("1.79e308");
    p.dlt.dp = new Decimal(2); p.dlt.activeChallenge = 11;
    up.push(13);
    const rateNoU13 = sandbox.ADI_dltDtRate().toNumber();
    // 买一个 TD1 让 TD 总 eff >0
    p.e.buyables[11] = new Decimal(7);
    const rateWithU13 = sandbox.ADI_dltDtRate().toNumber();
    if (!(rateWithU13 > rateNoU13)) fails.push("DltU1.3：dt 速率应 ×TD 总有效购买数");
    up.splice(up.indexOf(13), 1); p.e.buyables[11] = new Decimal(0);
    p.dlt.points = new Decimal(0); p.dlt.activeChallenge = null;
    const ipBase = sandbox.ADI_infIPGain().toNumber();
    p.dlt.peakDt = new Decimal(1.1); p.dlt.points = new Decimal(0); up.push(22);
    if (Math.abs(sandbox.ADI_infIPGain().toNumber() - ipBase * Math.pow(1.1, 50)) > ipBase * Math.pow(1.1, 50) * 1e-6) fails.push("DltU2.2：IPgain 应 ×峰值dt^50");
    up.splice(up.indexOf(22), 1);
    p.dlt.points = new Decimal(0); p.dlt.peakDt = new Decimal(0); p.dlt.dp = new Decimal(0); p.inf.points = new Decimal(0);
    p.a.buyables[11] = new Decimal(0);
  }
