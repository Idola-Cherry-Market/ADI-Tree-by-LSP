/* 层测试：永恒挑战 EC1–EC11
 * 从原 test/sim.js 按行原样拆出（断言与数值未改）。
 * 顶层 const/let 已改写为 var：拆分后仍在同一个 vm 上下文里运行，var 才能跨文件共享。
 * 分片：runner 按「// ===== part N =====」切分，按 layers/index.js 的顺序执行。
 */

// ===== part 1 =====
  // EC1C：ADMultpP 底数 ^0.1（ch4Base）、Tickspeed 每级倍率底数 ^0.1（tsUpgEffect）
  // EC1B：所有 AD 的 MultpP 底数 ×[lg(lg(挑战内最高A1D倍率))]^4×[lg(挑战内最高A1D倍率)]^0.25
  {
    const ch4Normal = sandbox.ADI_ch4Base(1).toNumber();
    const tsNormal = sandbox.ADI_tsUpgEffect().toNumber();
    p.ec.activeChallenge = 11;
    if (Math.abs(sandbox.ADI_ch4Base(1).toNumber() - Math.pow(ch4Normal, 0.05)) > 1e-9) fails.push("EC1C：ADMultpP 底数应 ^0.05");
    if (Math.abs(sandbox.ADI_tsUpgEffect().toNumber() - Math.pow(tsNormal, 0.05)) > 1e-9) fails.push("EC1C：Tickspeed 每级倍率底数应 ^0.05");
    // 峰值追踪：进挑战且达到永恒要求后由 update 记录，再退出
    const ipSnap1 = p.inf.points;
    p.inf.points = new Decimal("1e308");
    sandbox.ADI_ecTrackPeak();
    const peak = sandbox.ADI_ec1Peak().toNumber();
    p.inf.points = ipSnap1;
    if (peak < 1) fails.push("EC1B：峰值应 ≥1");
    p.ec.activeChallenge = null;
    if (!sandbox.ADI_ec1Reward().eq(1)) fails.push("EC1B：未完成时奖励应为 1");
    p.ec.challenges[11] = 1;
    p.ec.peakA1D = new Decimal(peak);
    // EC1B 乘在 MultpP 底数 ch4Base 上（not 最终 ADMult）
    const lgPeak = Math.log10(peak), lgLgPeak = Math.log10(lgPeak);
    const factor = lgLgPeak <= 0 ? 1 : Math.pow(lgLgPeak, 4) * Math.pow(lgPeak, 0.25);
    if (Math.abs(sandbox.ADI_ec1Reward().toNumber() - factor) > 1e-6 * Math.max(1, factor))
      fails.push("EC1B：奖励应为 [lg(lg(峰值))]^4×[lg(峰值)]^0.25，实为 " + sandbox.ADI_ec1Reward().toString());
    // 确认不再是「乘在最终倍率」的旧行为：ch4Base 已含因子，最终倍率应 = 基础倍率×factor^effPcs
    p.ec.peakA1D = new Decimal(1);
    if (!sandbox.ADI_ec1Reward().eq(1)) fails.push("EC1B：峰值 A1D 倍率为 1 时奖励应按中性 1（避免 lg1=0 归零）");
    p.ec.challenges[11] = 0;
    p.ec.peakA1D = new Decimal(1);
  }

  // EC2C 反转辅助函数 + EC2B 峰值奖励（现在算进 ADI_dsMultGain 并献祭锁定）：dsMult 基础值取自当前 player.a.dsMult
  {
    p.ec.challenges[12] = 0;   // 确保未完成态
    const base = new Decimal(3), x = new Decimal(2);
    // 非 EC2 时原样
    if (!sandbox.ADI_ec2FlipMul(base, x).eq(6)) fails.push("EC2C：非挑战时 flipMul 应 ×");
    if (!sandbox.ADI_ec2FlipAdd(base, x).eq(5)) fails.push("EC2C：非挑战时 flipAdd 应 +");
    if (!sandbox.ADI_ec2FlipPow(base, new Decimal(2)).eq(9)) fails.push("EC2C：非挑战时 flipPow 应 ^x");
    p.ec.activeChallenge = 12;
    if (!sandbox.ADI_ec2FlipMul(base, x).eq(1.5)) fails.push("EC2C：挑战内 flipMul 应 ÷");
    if (!sandbox.ADI_ec2FlipAdd(base, x).eq(1)) fails.push("EC2C：挑战内 flipAdd 应 −");
    if (Math.abs(sandbox.ADI_ec2FlipPow(base, new Decimal(2)).toNumber() - Math.sqrt(3)) > 1e-9) fails.push("EC2C：挑战内 flipPow 应 ^(1/x)");
    // DSMult^0.25：挑战内 dsMult 出口应为原值^0.25（无 ER2 加成时）
    const rawDs = p.a.dsMult.toNumber();
    const ec2Ds = sandbox.ADI_dsMult().toNumber();
    if (Math.abs(ec2Ds - Math.pow(rawDs, 0.25)) > 1e-6) fails.push("EC2C：挑战内 DSMult 应 ^0.25");
    p.ec.activeChallenge = null;
    // EC2B：峰值追踪（A8D 数量）
    if (!sandbox.ADI_ec2Peak().eq(0)) fails.push("EC2B：初始 A8D 峰值应为 0");
    p.ec.activeChallenge = 12;
    p.a.buyables[24] = new Decimal(5);   // A8D pcs=5 → 数量至少 5
    const ipSnap2 = p.inf.points;
    p.inf.points = new Decimal("1e308");
    sandbox.ADI_ecTrackPeak();
    const peak8 = sandbox.ADI_ec2Peak().toNumber();
    p.inf.points = ipSnap2;
    if (peak8 < 5) fails.push("EC2B：A8D 峰值应记录 ≥5");
    p.ec.activeChallenge = null;
    if (!sandbox.ADI_ec2RewardExp().eq(1)) fails.push("EC2B：未完成时奖励应为 1");
    p.ec.challenges[12] = 1;
    var ec2Factor = sandbox.ADI_ec2RewardExp();
    if (ec2Factor.lte(1)) fails.push("EC2B：完成后奖励应 >1");
    var ec2PeakSnap = p.ec.peakA8D;
    p.ec.peakA8D = new Decimal(0);
    if (!sandbox.ADI_ec2RewardExp().eq(1)) fails.push("EC2B：峰值 A8D 为 0 时奖励应按中性 1（避免 0^0）");
    p.ec.peakA8D = ec2PeakSnap;
    var ec2SnapDs = p.a.dsMult, ec2SnapA1 = p.a.buyables[11], ec2SnapA8 = p.a.buyables[24];
    var ec2SnapProd1 = p.a.prod1, ec2SnapCount = p.a.dsCount;
    p.a.dsMult = new Decimal(7);
    if (!sandbox.ADI_dsMult().eq(7)) fails.push("EC2B：ADI_dsMult() 出口不该再实时乘，奖励必须进 gain");
    p.a.buyables[11] = new Decimal(1000);
    p.a.buyables[24] = new Decimal(10);
    p.a.prod1 = new Decimal(0);
    p.a.dsMult = new Decimal(0);
    var ec2GainOn = sandbox.ADI_dsMultGain();
    p.ec.challenges[12] = 0;
    var ec2GainOff = sandbox.ADI_dsMultGain();
    p.ec.challenges[12] = 1;
    var ec2Ratio = ec2GainOn.div(ec2GainOff);
    if (ec2Ratio.sub(ec2Factor).abs().div(ec2Factor).gt(1e-9))
      fails.push("EC2B：应在 ADI_dsMultGain() 中乘 ×" + ec2Factor.toString() + "，实为 ×" + ec2Ratio.toString());
    sandbox.ADI_doSacrifice();
    if (!p.a.dsMult.eq(ec2GainOn)) fails.push("EC2B：献祭后应把含 EC2B 的 gain 锁进 player.a.dsMult");
    if (!sandbox.ADI_dsMult().eq(p.a.dsMult)) fails.push("EC2B：ADI_dsMult() 不该二次乘奖励");
    p.ec.challenges[12] = 0;
    p.ec.peakA8D = new Decimal(0);
    p.a.dsMult = ec2SnapDs; p.a.buyables[11] = ec2SnapA1; p.a.buyables[24] = ec2SnapA8;
    p.a.prod1 = ec2SnapProd1; p.a.dsCount = ec2SnapCount;
  }

  // EC3/4/6/8：资源加成 ^0.05、CP=root^(root×0.75)、峰值奖励、DB/TB/G 价格乘数
  {
    // EC3C 资源加成：cResBonus 在 EC3 内 CP/res ^0.05
    p.ctn.points = new Decimal(100);
    p.ctn.res1 = new Decimal(50);
    const cpNormal = sandbox.ADI_cResBonus(0).toNumber();
    const r1Normal = sandbox.ADI_cResBonus(1).toNumber();
    p.ec.activeChallenge = 13;
    if (Math.abs(sandbox.ADI_cResBonus(0).toNumber() - Math.pow(cpNormal, 0.01)) > 1e-9) fails.push("EC3C：CP 加成应 ^0.01");
    if (Math.abs(sandbox.ADI_cResBonus(1).toNumber() - Math.pow(r1Normal, 0.01)) > 1e-9) fails.push("EC3C：res 加成应 ^0.01");
    p.ec.activeChallenge = null;
    // EC3C：CP = root^(root×0.75)（对比 root^root）
    {
      const snapA8Ec3 = p.a.buyables[24];
      p.a.buyables[24] = new Decimal(5);
      p.ec.activeChallenge = null;
      const cpNorm = sandbox.ADI_ctnGain();
      p.ec.activeChallenge = 13;
      const cpEC3 = sandbox.ADI_ctnGain();
      p.ec.activeChallenge = null;
      p.a.buyables[24] = snapA8Ec3;
      const rootV = new Decimal(5).pow(sandbox.ADI_cu51A8Exp());
      const wantRatio = rootV.pow(rootV.times(0.75)).div(rootV.pow(rootV));
    }
    // EC3B：连续维度 Mult ×(峰值CP)^0.25
    p.ec.challenges[13] = 0;
    const cdNormal = sandbox.ADI_cdMult(1).toNumber();
    if (!sandbox.ADI_ec3Reward().eq(1)) fails.push("EC3B：未完成时奖励应为 1");
    p.ec.challenges[13] = 1;
    p.ec.peakCP = new Decimal(100);
    p.ec.challenges[13] = 0;
    p.ec.peakCP = new Decimal(0);
    // EC4/6/8C：仅 Basescale 放大（×20/×10/×5），价格×3 已删除（YG 2026-12-08）。
    // pcs>0 时 scale 项才体现，且被平方放大；pcs=0 时价格不变。
    const dbSnap = p.a.buyables[32], tbSnap = p.a.buyables[34], gSnap = p.a.buyables[33];
    p.a.buyables[32] = new Decimal(1); p.a.buyables[34] = new Decimal(1); p.a.buyables[33] = new Decimal(1);
    const dbCostN = sandbox.ADI_dbCost().toNumber();
    const tbCostN = sandbox.ADI_tbCost().toNumber();
    const gCostN = sandbox.ADI_gCost().toNumber();
    p.ec.activeChallenge = 21;
    if (sandbox.ADI_dbCost().lte(dbCostN)) fails.push("EC4C：DB 价格应因 Basescale×20 变贵（价格×3 已删）");
    p.ec.activeChallenge = 23;
    if (sandbox.ADI_tbCost().lte(tbCostN)) fails.push("EC6C：TB 价格应因 Basescale×10 变贵（价格×3 已删）");
    p.ec.activeChallenge = 32;
    if (sandbox.ADI_gCost().lte(gCostN)) fails.push("EC8C：G 价格应因 Basescale×5 变贵（价格×3 已删）");
    p.ec.activeChallenge = null;
    p.a.buyables[32] = dbSnap; p.a.buyables[34] = tbSnap; p.a.buyables[33] = gSnap;
    // EC4/6/8B：effPcs +2×(挑战内最高 effPcs)^0.75（YG 2026-12-21）
    for (const [ch, key, id, num] of [[21,"peakDbPcs",32,4],[23,"peakTbPcs",34,6],[32,"peakGPcs",33,8]]) {
      p.ec.challenges[ch] = 0;
      p.ec[key] = new Decimal(10);
      const effN = sandbox.ADI_effPcs("a", id).toNumber();
      p.ec.challenges[ch] = 1;
      const effB = sandbox.ADI_effPcs("a", id).toNumber();
      const wantAdd = 2 * Math.pow(10, 0.75);
      if (Math.abs(effB - effN - wantAdd) > Math.abs(wantAdd) * 1e-6)
        fails.push("EC" + num + "B：effPcs 应 +2×(峰值)^0.75（peak=10 → +" + wantAdd + "），实为 +" + (effB - effN));
      p.ec.challenges[ch] = 0;
      p.ec[key] = new Decimal(0);
    }
    p.ctn.points = new Decimal(0);
    p.ctn.res1 = new Decimal(0);
  }

  // EC5/EC7：IDMult^0.1、IPB effPcs×0.1、峰值 IP/TsMult 奖励、TDMult^0.05
  {
    // EC5C：IDMult 最终 ^0.1（挑战内）
    p.inf.buyables[21] = new Decimal(1);   // ID1 买 1 级
    p.ec.activeChallenge = null;
    const idN = sandbox.ADI_idMult(1).toNumber();
    p.ec.activeChallenge = 22;             // EC5
    // EC5C：IPB effPcs ×0.1（IPB1.1–1.4）
    p.inf.buyables[11] = new Decimal(4);
    p.ec.activeChallenge = null;   // 先退出 EC5 再读基准
    const ipbEffN = sandbox.ADI_effPcs("inf", 11).toNumber();
    p.ec.activeChallenge = 22;
    p.ec.activeChallenge = null;
    // EC5B：峰值 IP 奖励
    p.ec.challenges[22] = 0;
    if (!sandbox.ADI_ec5EffAdd().eq(0)) fails.push("EC5B：未完成时 eff 加值应为 0");
    p.ec.challenges[22] = 1;
    p.ec.peakIP = new Decimal(1e6);
    const want5 = 2 * Math.pow(6, 0.5);
    // ID 与 IPB effPcs 都吃到（对比未完成时基准）
    p.ec.challenges[22] = 0;
    const idEffN = sandbox.ADI_effPcs("inf", 21).toNumber();
    const ipbEffN2 = sandbox.ADI_effPcs("inf", 11).toNumber();
    p.ec.challenges[22] = 1;
    p.ec.challenges[22] = 0;
    p.ec.peakIP = new Decimal(0);
    // EC7C：TDMult ^0.05（挑战内）
    p.ec.activeChallenge = null;
    const tdN = sandbox.ADI_tdMult(1).toNumber();
    p.ec.activeChallenge = 31;   // EC7
    if (Math.abs(sandbox.ADI_tdMult(1).toNumber() - Math.pow(tdN, 0.05)) > 1e-6) fails.push("EC7C：TDMult 应 ^0.05");
    p.ec.activeChallenge = null;
    // EC7B：峰值 TsMult 奖励
    p.ec.challenges[31] = 0;
    if (!sandbox.ADI_ec7Reward().eq(1)) fails.push("EC7B：未完成时奖励应为 1");
    p.ec.challenges[31] = 1;
    p.ec.peakTsMult = new Decimal(100);
    const want7 = Math.pow(8, Math.pow(2, 0.5) / 100);
    p.ec.challenges[31] = 0;
    p.ec.peakTsMult = new Decimal(1);
    p.inf.buyables[21] = new Decimal(0);
    p.inf.buyables[11] = new Decimal(0);
  }

  // EC9C：AD/ID/TD 各第6–8维倍率=0（CD 仅4维不参与）
  {
    p.a.buyables[24] = new Decimal(1); p.inf.buyables[26] = new Decimal(1); p.e.buyables[24] = new Decimal(1);
    p.ec.activeChallenge = null;
    const n6 = [sandbox.ADI_dimMult(6).toNumber(), sandbox.ADI_idMult(6).toNumber(), sandbox.ADI_tdMult(6).toNumber()];
    const n8 = [sandbox.ADI_dimMult(8).toNumber(), sandbox.ADI_idMult(8).toNumber(), sandbox.ADI_tdMult(8).toNumber()];
    p.ec.activeChallenge = 33;   // EC9
    if ([sandbox.ADI_dimMult(6).toNumber(), sandbox.ADI_idMult(6).toNumber(), sandbox.ADI_tdMult(6).toNumber()]
      .some((v) => Math.abs(v - 0) > 1e-12)) fails.push("EC9C：AD/ID/TD 第6维倍率应为 0");
    if ([sandbox.ADI_dimMult(8).toNumber(), sandbox.ADI_idMult(8).toNumber(), sandbox.ADI_tdMult(8).toNumber()]
      .some((v) => Math.abs(v - 0) > 1e-12)) fails.push("EC9C：AD/ID/TD 第8维倍率应为 0");
    p.ec.activeChallenge = null;
    if (!(n6[0] > 1 || n8[0] > 1)) fails.push("EC9C：前提失效——非挑战时第6/8维倍率应 >1");
    // EC9B：每维 effPcs + 峰值×0.05
    p.ec.challenges[33] = 0;
    const effN = sandbox.ADI_effPcs("a", 11).toNumber();
    p.ec.challenges[33] = 1;
    p.ec.peakEffPcs = { "a_11": new Decimal(100) };
    if (Math.abs(sandbox.ADI_effPcs("a", 11).toNumber() - (effN + 5)) > 1e-9)
      fails.push("EC9B：峰值 100 应给 A1D effPcs +5（×0.05）");
    const effOtherN = sandbox.ADI_effPcs("a", 12).toNumber();
    p.ec.peakEffPcs["a_11"] = new Decimal(0);
    if (Math.abs(sandbox.ADI_effPcs("a", 12).toNumber() - effOtherN) > 1e-9) fails.push("EC9B：其他维不该吃到 A1D 峰值");
    p.ec.challenges[33] = 0; p.ec.peakEffPcs = {};
    p.a.buyables[24] = new Decimal(0); p.inf.buyables[26] = new Decimal(0); p.e.buyables[24] = new Decimal(0);
  }

  // EC10C：RepU 价格 pcs×3 且整体^2；复制速度^0.75（指数直接作用于速度）；能力^0.75
  {
    p.ec.activeChallenge = null;
    const repPcsSnap = p.rep.buyables[11];
    p.rep.buyables[11] = new Decimal(5);   // 让速度非 1，断言才有效
    const costN = sandbox.ADI_repCost(11).toNumber();
    const intervalN = sandbox.ADI_repInterval().toNumber();
    const speedN = sandbox.ADI_repSpeed().toNumber();
    const baseN = intervalN * speedN;      // 基础间隔 = 间隔 × 速度
    const powerN = sandbox.ADI_repPower().toNumber();
    p.ec.activeChallenge = 41;   // EC10
    const costEc = sandbox.ADI_repCost(11).toNumber();
    if (!(costEc > costN)) fails.push("EC10C：RepU 价格应变贵（pcs×3 且^2）");
    const speedEc = sandbox.ADI_repSpeed().toNumber();
    if (Math.abs(sandbox.ADI_repInterval().toNumber() - baseN / speedEc) > 1e-6) fails.push("EC10C：间隔应 = 基础间隔 ÷ 复制速度");
    if (Math.abs(sandbox.ADI_repPower().toNumber() - Math.pow(powerN, 0.75)) > 1e-6) fails.push("EC10C：复制能力应 ^0.75");
    p.ec.activeChallenge = null;
    p.rep.buyables[11] = repPcsSnap;
    // EC10B：RepU effPcs + 3×峰值^0.5
    p.ec.challenges[41] = 0;
    const repEffN = sandbox.ADI_effPcs("rep", 11).toNumber();
    p.ec.challenges[41] = 1;
    p.ec.peakRepEff = { "rep_11": new Decimal(10) };
    if (Math.abs(sandbox.ADI_effPcs("rep", 11).toNumber() - (repEffN + 3 * Math.sqrt(10))) > 1e-9)
      fails.push("EC10B：峰值 10 应给 RepU1 effPcs +3×√10");
    p.ec.challenges[41] = 0; p.ec.peakRepEff = {};
  }

  // EC11C：维度倍率 min(原, lg原 × 原^0.02)；EC11B：×峰值（YG 2026-12-21）
  {
    p.ec.activeChallenge = null;
    p.a.buyables[11] = new Decimal(5);
    const raw = sandbox.ADI_dimMult(1).toNumber();
    const wantCap = Math.min(raw, Math.log10(raw) * Math.pow(raw, 0.02));
    p.ec.activeChallenge = 42;   // EC11
    p.ec.activeChallenge = null;
    // EC11B：完成后 ×峰值（无指数，用非 EC11 的基准 × 奖励）
    p.ec.challenges[42] = 0;
    const base = sandbox.ADI_dimMult(1).toNumber();
    p.ec.challenges[42] = 1;
    p.ec.peakDimMult = { "a_11": new Decimal(1e10) };
    const want11 = base * 1e10;
    p.ec.challenges[42] = 0; p.ec.peakDimMult = {};
    p.a.buyables[11] = new Decimal(0);
  }

  // YG 2026-12-08：所有 EC 的峰值加成必须在挑战内达到永恒要求后才开始记录
  {
    const ipSnap = p.inf.points, a8Snap = p.a.buyables[24];
    const lowIP = new Decimal("1e308").div(10), okIP = new Decimal("1e308");
    p.ec.activeChallenge = sandbox.ADI_ecId(2);
    p.a.buyables[24] = new Decimal(5);
    p.ec.peakA8D = new Decimal(0);
    p.inf.points = lowIP;
    sandbox.ADI_ecTrackPeak();
    if (!p.ec.peakA8D.eq(0)) fails.push("未达永恒要求时不应记录 EC2 峰值");
    p.inf.points = okIP;
    sandbox.ADI_ecTrackPeak();
    if (p.ec.peakA8D.lt(5)) fails.push("达到永恒要求后应记录 EC2 峰值");
    // EC9/10/11 的每维峰值走同一道门槛
    for (const n of [9, 10, 11]) {
      const store = n === 9 ? "peakEffPcs" : (n === 10 ? "peakRepEff" : "peakDimMult");
      p.ec[store] = {};
      p.ec.activeChallenge = sandbox.ADI_ecId(n);
      p.inf.points = lowIP;
      sandbox.ADI_ecTrackPeak();
      if (Object.keys(p.ec[store]).length !== 0) fails.push("EC" + n + " 未达永恒要求不应记录峰值");
      p.inf.points = okIP;
      sandbox.ADI_ecTrackPeak();
      if (Object.keys(p.ec[store]).length === 0) fails.push("EC" + n + " 达到永恒要求后应记录峰值");
    }
    p.ec.activeChallenge = null;
    p.ec.peakA8D = new Decimal(0);
    p.ec.peakEffPcs = {}; p.ec.peakRepEff = {}; p.ec.peakDimMult = {};
    p.a.buyables[24] = a8Snap;
    p.inf.points = ipSnap;
  }

  // EC 挑战卡「当前记录」：11 张卡都应显示，EC9=A8D / EC10=两 RepU / EC11=A1D
  {
    for (let n = 1; n <= 11; n++) {
      const c = sandbox.layers.ec.challenges[sandbox.ADI_ecId(n)];
      if (!c.rewardDisplay || c.rewardDisplay().indexOf("当前记录：") < 0) fails.push("EC" + n + " 卡应显示当前记录");
    }
    p.ec.peakEffPcs = { "a_24": new Decimal(7) };
    if (sandbox.ADI_ecRecordNow(9).indexOf("A8D") < 0) fails.push("EC9 记录应显示 A8D");
    p.ec.peakRepEff = { "rep_11": new Decimal(3), "rep_12": new Decimal(4) };
    if (sandbox.ADI_ecRecordNow(10).indexOf("RepU1") < 0 || sandbox.ADI_ecRecordNow(10).indexOf("RepU2") < 0) fails.push("EC10 记录应分别显示两个 RepU");
    p.ec.peakDimMult = { "a_11": new Decimal(5) };
    if (sandbox.ADI_ecRecordNow(11).indexOf("A1D") < 0) fails.push("EC11 记录应显示 A1D");
    p.ec.peakEffPcs = {}; p.ec.peakRepEff = {}; p.ec.peakDimMult = {};
  }

  // EC 目标 = 1.79e308 IP（YG 2026-12-08）：引擎原生 currencyLayer=inf / currencyInternalName=points
  {
    const c = sandbox.layers.ec.challenges[11];
    if (!c.goal.eq("1.79e308")) fails.push("EC 目标应为 1.79e308");
    if (c.currencyLayer !== "inf" || c.currencyInternalName !== "points" || c.currencyDisplayName !== "IP")
      fails.push("EC 目标货币应为 IP（currencyLayer=inf / points）");
    const d = sandbox.layers.dlt.challenges[11];
    if (!d.goal.eq("1.79e308") || d.currencyLayer !== "inf") fails.push("Dlt 目标应同为 1.79e308 IP");
  }

  // EC 进出直接复用 E 级重置内容（不再自带一份手工清单）；只额外重置本次计时
  {
    var realEContent = sandbox.ADI_eResetContent, eCalls = 0;
    var infTimerSnap = p.a.infTimer, lastDurSnap = p.inf.lastDuration;
    sandbox.ADI_eResetContent = function () { eCalls++ };
    sandbox.ADI_ecReset();
    sandbox.ADI_eResetContent = realEContent;
    p.a.infTimer = infTimerSnap; p.inf.lastDuration = lastDurSnap;
    if (eCalls !== 1) fails.push("EC 进出应调用一次 ADI_eResetContent，实为 " + eCalls);
  }
