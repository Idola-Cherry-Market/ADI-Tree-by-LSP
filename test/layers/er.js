/* 层测试：永恒研究 ER（TD / ER / ET）
 * 从原 test/sim.js 按行原样拆出（断言与数值未改）。
 * 顶层 const/let 已改写为 var：拆分后仍在同一个 vm 上下文里运行，var 才能跨文件共享。
 * 分片：runner 按「// ===== part N =====」切分，按 layers/index.js 的顺序执行。
 */

// ===== part 1 =====
  // ⑳ 时间维度 TD1–TD8 / 时间碎片 / 6×6 永恒研究 ER / 永恒定理 ET
  {
    const snapShards = p.e.shards, snapTs = p.a.buyables[31], snapET = p.er.points;
    const snapEtBuy = {}, snapEtRes = [p.points, sandbox.ADI_infPoints(), sandbox.ADI_ctnPoints(), sandbox.ADI_eternityPoints()];
    for (const k in (p.er.buyables || {})) snapEtBuy[k] = p.er.buyables[k];
    const snapEbuy = {}, snapTdProd = {};
    for (const k in p.e.buyables) snapEbuy[k] = p.e.buyables[k];
    for (let i = 1; i <= 8; i++) snapTdProd[i] = p.e["tdProd" + i];
    if (!sandbox.ADI_timeShards().eq(0)) fails.push("时间碎片初值应为 0");
    if (!sandbox.ADI_tsShardEffPcs().eq(0)) fails.push("0 碎片时 Tickspeed 不该吃到加成");
    p.e.shards = new Decimal(90);
    const want = new Decimal(2).pow(0.8).times(12);
    if (!sandbox.ADI_tsShardEffPcs().sub(want).abs().lt(1e-9)) fails.push("碎片加成应为 12×(lg(10+TS))^0.8");
    p.a.buyables[31] = new Decimal(0);
    if (!sandbox.ADI_effPcs("a", 31).sub(want).abs().lt(1e-9)) fails.push("Ts 效果 pcs 应加碎片加成");
    // TD 链式（MultpP^effPcs，YG 2026-12-07）：TD2 买 2 → effPcs2 倍率 4^2=16、产出 2×16=32 → TD1 收到 32
    for (let i = 1; i <= 8; i++) {
      p.e["tdProd" + i] = new Decimal(0);
      p.e.buyables[sandbox.ADI_tdBuyableId(i)] = new Decimal(0);
    }
    p.e.buyables[sandbox.ADI_tdBuyableId(2)] = new Decimal(2);
    const wantProd1 = new Decimal(2).times(new Decimal(4).pow(2));   // 32
    const beforeChain = sandbox.ADI_timeShards();
    sandbox.ADI_tdProduce(1);
    if (!sandbox.ADI_tdProdAmt(1).sub(wantProd1).abs().lt(1e-9)) fails.push("TD2→TD1 链式 1 秒应产 2×4^2=32，实为 " + sandbox.ADI_tdProdAmt(1).toString());
    // AD / ID / TD 统一快照口径：本 tick 新增的 TD1 数量不参与本 tick 碎片生产
    const wantShard1 = new Decimal(0);
    const gotShard1 = sandbox.ADI_timeShards().sub(beforeChain);
    if (!gotShard1.sub(wantShard1).abs().lt(1e-9)) fails.push("同 tick 新增的 TD1 不应参与本 tick 碎片生产，实为 " + gotShard1.toString());
    // 下一 tick：TD1 买 1（effPcs1 倍率 3），tick 开始时数量 1 → 碎片 +3；TD2 本 tick 再产 32 给 TD1
    p.e.tdProd1 = new Decimal(0);
    p.e.buyables[11] = new Decimal(1);
    const afterFirst = sandbox.ADI_timeShards();
    sandbox.ADI_tdProduce(1);
    const wantShard2 = new Decimal(1).times(3);
    const gotShard2 = sandbox.ADI_timeShards().sub(afterFirst);
    if (!gotShard2.sub(wantShard2).abs().div(wantShard2).lt(1e-9)) fails.push("TD1→碎片 1 秒应产 1×3=3，实为 " + gotShard2.toString());
    // 再下一 tick：TD1 上一 tick 已累积 32，本 tick 开始数量 33 → 碎片 +99
    const afterSecond = sandbox.ADI_timeShards();
    sandbox.ADI_tdProduce(1);
    const wantShard3 = new Decimal(33).times(3);
    const gotShard3 = sandbox.ADI_timeShards().sub(afterSecond);
    if (!gotShard3.sub(wantShard3).abs().div(wantShard3).lt(1e-9)) fails.push("TD1→碎片 1 秒应产 33×3=99，实为 " + gotShard3.toString());
    const tdIds = Object.keys(p.e.buyables).filter(function (k) { return !isNaN(k) && +k < 30 });
    if (tdIds.length !== 8) fails.push("TD 应有 8 个 buyable，实为 " + tdIds.length);
    // EU1.1–2.3 / EPB1.1–1.3 效果与价格
    const snapEups = p.e.upgrades.slice(), snapEP = p.e.points, snapETimes = p.e.times;
    const snapInfTimes = p.inf.times, snapPlay = p.timePlayed, snapEB = {};
    for (const id of [31, 32, 33]) snapEB[id] = p.e.buyables[id];
    const eu11ChSnap = p.ch.activeChallenge, eu11IcSnap = p.ic.activeChallenge, eu11AmSnap = p.points;
    p.ch.activeChallenge = null; p.ic.activeChallenge = null;
    p.points = new Decimal("1e300");
    p.e.upgrades = [12, 13, 21, 22, 23];   // 除 EU1.1 外全保留，避免 EU2.3 干扰 IP gain
    p.e.points = new Decimal(1000);
    const eu11A8Snap = p.a.buyables[24], eu11CdSnap = p.ctn.buyables[11];
    p.a.buyables[24] = new Decimal(10);    // 让 CP gain 有非零基数
    p.ctn.buyables[11] = new Decimal(1);   // 让 CD 倍率有非零基数
    const ipNoEu11 = sandbox.ADI_infIPGain();
    const cpNoEu11 = sandbox.ADI_ctnGain();
    const cdNoEu11 = sandbox.ADI_cdMult(1);
    p.e.upgrades = [11, 12, 13, 21, 22, 23];
    p.e.points = new Decimal(1000); p.e.times = new Decimal(2);
    p.inf.times = new Decimal(9); p.timePlayed = 7200;
    const eu11Want = new Decimal(1050).log10().pow(3);
    if (!sandbox.ADI_euEffect(11).sub(eu11Want).abs().div(eu11Want).lt(1e-9)) fails.push("EU1.1 应 ×lg(50+当前EP)^3");
    if (!sandbox.ADI_infIPGain().sub(ipNoEu11.times(eu11Want)).abs().div(ipNoEu11.times(eu11Want)).lt(1e-9)) fails.push("EU1.1 也应乘进 IP gain");
    if (!sandbox.ADI_ctnGain().sub(cpNoEu11.times(eu11Want)).abs().div(cpNoEu11.times(eu11Want)).lt(1e-9)) fails.push("EU1.1 也应乘进 CP gain");
    if (!sandbox.ADI_cdMult(1).sub(cdNoEu11.times(eu11Want)).abs().div(cdNoEu11.times(eu11Want)).lt(1e-9)) fails.push("EU1.1 也应乘进 CD 倍率");
    if (!sandbox.ADI_euEffect(12).sub(8).abs().lt(1e-9)) fails.push("EU1.2 应 ×(1+0.5×永恒次数)^3 = (1+0.5×2)^3 = 8，实为 " + sandbox.ADI_euEffect(12).toString());
    // EU1.3：按当前 IP 反解 A8D 原价格购买数 ×3，作为 A8D effPcs 加值（不再用 IP 直接买 A8D）
    {
      const ipSnap = p.inf.points, upsSnap = p.e.upgrades.slice();
      p.inf.points = new Decimal("1e40");
      sandbox.ADI_continuumClearCache();
      const want13 = sandbox.ADI_curveCached("eu13:a8", p.inf.points,
        (q) => sandbox.ADI_dimCost(8, q), sandbox.ADI_costPcs("a", 24, 1)).times(3);
      const got13 = sandbox.ADI_eu13A8EffPcs();
      if (!got13.sub(want13).abs().div(want13.max(1)).lt(1e-9)) fails.push("EU1.3 应为 3×按 IP 反解的 A8D 购买数");
      // EU1.3 按钮 effectDisplay 显示当前 effPcs 加值 "+当前值"
      const disp13 = layers.e.upgrades[13].effectDisplay();
      if (disp13 !== "+" + format(got13)) fails.push("EU1.3 按钮应显示当前 effPcs 加值 +" + format(got13) + "，实为 " + disp13);
      const effWith = sandbox.ADI_effPcs("a", 24);
      p.e.upgrades = upsSnap.filter(function (x) { return Number(x) !== 13 });
      sandbox.ADI_continuumClearCache();
      const effWithout = sandbox.ADI_effPcs("a", 24);
      p.e.upgrades = upsSnap;
      sandbox.ADI_continuumClearCache();
      if (!effWith.sub(effWithout).sub(got13).abs().div(got13.max(1)).lt(1e-9))
        fails.push("EU1.3 应作为 A8D effPcs 加值生效");
      p.inf.points = ipSnap;
    }
    if (!sandbox.ADI_euEffect(21).sub(new Decimal(109).log10()).abs().lt(1e-9)) fails.push("EU2.1 应 ×lg(100+无限次数)");
    if (!sandbox.ADI_euEffect(22).eq(4)) fails.push("EU2.2 应 ×游玩小时2×永恒次数2=4");
    if (!sandbox.ADI_euEffect(23).sub(new Decimal(11000).log10().pow(0.5).times(5)).abs().lt(1e-9)) fails.push("EU2.3 应 +5×(lg(10000+EP))^0.5");
    p.e.upgrades = [];
    for (const id of [31, 32, 33]) p.e.buyables[id] = new Decimal(1);
    if (!sandbox.ADI_ebEffect(31).eq(3)) fails.push("EPB1.1 一级应 ×3^(1^0.9)=3");
    if (!sandbox.ADI_ebEffect(32).sub(0.05).abs().lt(1e-9)) fails.push("EPB1.2 一级应给 IPB1.3 底数 +0.05");
    if (!sandbox.ADI_ebEffect(33).sub(1.1).abs().lt(1e-9)) fails.push("EPB1.3 一级应 ×1.1（1+0.1×effPcs）");
    if (!sandbox.ADI_ebCost(33).sub(new Decimal(10).pow(new Decimal(2.5).add(new Decimal("1.2").pow(new Decimal(1).div(sandbox.ADI_costScaleDiv()))))).abs().lt(1e-6)) fails.push("EPB1.3 一级价格应为 10^(2.5+1.2^(1/7))");
    p.e.buyables[11] = new Decimal(0);
    if (!sandbox.ADI_tdCost(1).eq(10)) fails.push("T1D 首价应为 10，实为 " + sandbox.ADI_tdCost(1).toString());
    if (!sandbox.ADI_tdCost(8).eq(new Decimal("1e50"))) fails.push("T8D 首价应为 1e50");
    p.e.upgrades = snapEups; p.e.points = snapEP; p.e.times = snapETimes;
    p.inf.times = snapInfTimes; p.timePlayed = snapPlay; p.a.buyables[24] = eu11A8Snap; p.ctn.buyables[11] = eu11CdSnap;
    p.ch.activeChallenge = eu11ChSnap; p.ic.activeChallenge = eu11IcSnap; p.points = eu11AmSnap;
    for (const id of [31, 32, 33]) p.e.buyables[id] = snapEB[id];
    if (layers.er.upgrades) fails.push("ER 主页不应再挂研究网格（两页表已拆到嵌入层）");
    const trs1 = layers.ert1 && layers.ert1.upgrades, trs2 = layers.ert2 && layers.ert2.upgrades;
    if (!trs1 || !trs2) fails.push("ER 两页表缺嵌入层 ert1/ert2 的 upgrades");
    else {
      const ids1 = Object.keys(trs1).filter(function (k) { return !isNaN(k) });
      const ids2 = Object.keys(trs2).filter(function (k) { return !isNaN(k) });
      if (ids1.length !== 30 || trs1.rows !== 6 || trs1.cols !== 5) fails.push("表1 应严格 6 行×5 列=30 项");
      if (ids2.length !== 30 || trs2.rows !== 5 || trs2.cols !== 6) fails.push("表2 应严格 5 行×6 列=30 项（表1 转置）");
      for (const id of [11, 15, 61, 65]) if (!trs1[id]) fails.push("表1 缺节点 " + id);
      for (const id of [11, 16, 51, 56]) if (!trs2[id]) fails.push("表2 缺节点 " + id);
      if (trs1[11].title !== "ER1.1.1") fails.push("表1 首节点标题应为 ER1.1.1");
    if (typeof trs1[11].cost !== "function") fails.push("ER1.1.1 应为花 ET 的可购买研究节点");
      if (trs2[11].title !== "ER2.1.1" || typeof trs2[11].cost !== "function") fails.push("表2 首节点应为可购买的研究节点");
      if (trs1[23].title !== "ER1.2.3" || trs2[32].title !== "ER2.3.2") fails.push("表2 应为表1 的转置（节点名随表号+行列位置变化）");
    if (typeof trs2[11].cost !== "function") fails.push("ER2.1.1 应为花 ET 的可购买研究节点");
    }
    // ER 表1 第1行：价格公式与 5 条效果
    {
      const snapERUp = p.ert1.upgrades.slice(), snapET = p.er.points;
      p.ert1.upgrades = [];
      if (!sandbox.ADI_erCost(1).eq(1)) fails.push("ER0 已购数=0 时标价应等于基础价");
      if (!sandbox.ADI_erExtraCost().eq(0)) fails.push("ER0 已购数=0 时递增项应为 0");
      p.ert1.upgrades = [11];
      if (!sandbox.ADI_erCost(1).eq(1)) fails.push("ER 标价应恒等于基础价（递增项单独扣）");
      if (!sandbox.ADI_erExtraCost().eq(new Decimal(0.26))) fails.push("ER1 已购数=1 递增项应为 0.26");
      // 在 EC 中时每个 ER 加价 = 2 + 0.5×EC序号（不在 EC 为 0）
      {
        const snapECActive = p.ec.activeChallenge;
        p.ec.activeChallenge = sandbox.ADI_ecId(3);
        if (!sandbox.ADI_erCost(1).eq(4.5)) fails.push("EC3 中 ER 标价应为 1 + (2+0.5×3) = 4.5，实为 " + sandbox.ADI_erCost(1).toString());
        const wantTotal = new Decimal(4.5).add(sandbox.ADI_erExtraCost());
        if (!sandbox.ADI_erNodeCost("ert1", 11).eq(wantTotal)) fails.push("EC3 中 ER 总价应为 标价+递增项");
        p.ec.activeChallenge = snapECActive;
        if (!sandbox.ADI_erCost(1).eq(1)) fails.push("不在 EC 中 ER 标价应恢复基础价");
      }
      {
        const snapNG2 = p.ng && p.ng.points;
        if (p.ng) p.ng.points = new Decimal(4);
        // n' = 1×(1+0.025×4)=1.1 → 1.1×(0.25+0.011)=0.2871
        if (!sandbox.ADI_erExtraCost().eq(new Decimal(1.1).times(new Decimal(0.25).add(new Decimal(1.1).times(0.01))))) fails.push("ER 递增项应乘 (1+0.025×NG点)");
        if (p.ng) p.ng.points = snapNG2;
      }
      p.ert1.upgrades = [];
      const tdBase = sandbox.ADI_effPcs("e", 11);
      p.ert1.upgrades = [11];
      if (sandbox.ADI_effPcs("e", 11).sub(tdBase).abs().gt(1e-9)) fails.push("ER1.1 不应再给 T1D effPcs 加成");
      if (!sandbox.ADI_costScaleDiv().eq(8)) fails.push("ER1.1 价格超增长分母应为 8");
      const a8Base = (function(){ p.ert1.upgrades=[]; return sandbox.ADI_effPcs("a", 24) })();
      p.ert1.upgrades = [12];
      if (!sandbox.ADI_effPcs("a", 24).sub(a8Base.times(1.1)).abs().div(a8Base.max(1)).lt(1e-9)) fails.push("ER1.2 应给 A8D effPcs ×1.1");
      p.ert1.upgrades = [13];
      const cdBase = (function(){ p.ert1.upgrades=[]; return sandbox.ADI_cdMult(1) })();
      p.ert1.upgrades = [13];
      if (!sandbox.ADI_cdMult(1).sub(cdBase.times(new Decimal(14).pow(sandbox.ADI_cdEffPcs(1)))).abs().div(cdBase).lt(1e-9)) fails.push("ER1.3 应给连续维度 MultpP 底数 ×14");
      p.ert1.upgrades = [];
      // YG 2026-12-19：ER1.3.5 显示须与实际 TD 倍率同源（最终 DB MultpP^(DB effPcs^0.25)，不是 dbDimMult）
      {
        const savedDb = p.a.buyables[32];
        p.a.buyables[32] = new Decimal(9);
        const er135 = sandbox.ADI_er135Mult();
        const want135 = sandbox.ADI_dbFinalMultpP().pow(new Decimal(9).pow(0.25));   // 最终 MultpP^(9^0.25)
        if (!er135.sub(want135).abs().div(want135).lt(1e-9)) fails.push("ER1.3.5 倍率应为 最终MultpP^(DB effPcs^0.25)，实为 " + er135.toString());
        const tdBase = (function(){ p.ert1.upgrades=[]; return sandbox.ADI_tdAmt(1) })();
        p.ert1.upgrades = [35];
        const tdOn = sandbox.ADI_tdAmt(1);
        if (!tdOn.sub(tdBase.times(er135)).abs().div(tdBase.max(1)).lt(1e-9)) fails.push("ER1.3.5 实际 TD 倍率应等于显示值 ADI_er135Mult");
        p.ert1.upgrades = [];
        p.a.buyables[32] = savedDb;
      }
      // 表2 第1行六项（逐个购买比对前后）
      const snapERT2 = p.ert2.upgrades.slice();
      function withER2(id, fn) { p.ert2.upgrades = [id]; const r = fn(); p.ert2.upgrades = []; return r }
      const it0 = sandbox.ADI_infTimes();
      p.inf.upgrades = [];  // 关掉 IU2.1 才能看 ER2.1 对底数的影响（用 iu21 shim 间接测太绕，改测函数本身）
      p.ert2.upgrades = [11];
      if (!sandbox.ADI_iu21Effect().eq(0)) fails.push("ER2.1 未买 IU2.1 时应仍为 0");
      p.ert2.upgrades = [];
      // ER2.1.1：无限次数获取 ×星系数量（效果公式里的次数不再 ^3）
      {
        const snapT = p.inf.times, snapG = p.a.buyables[33];
        p.inf.times = new Decimal(2);
        p.a.buyables[33] = new Decimal(3);
        p.ert2.upgrades = [];
        if (!sandbox.ADI_infTimesEff().eq(2)) fails.push("ER2.1.1 未买时效果用无限次数应等于原值");
        const gainWithout = sandbox.ADI_infTimesGain();
        p.ert2.upgrades = [11];
        if (!sandbox.ADI_infTimesEff().eq(2)) fails.push("ER2.1.1 买后效果取值仍为原始次数");
        if (!sandbox.ADI_infTimesGain().sub(gainWithout.times(3)).abs().lt(1e-9))
          fails.push("ER2.1.1 买后本次无限次数应 ×星系数量 3");
        p.ert2.upgrades = [];
        p.inf.times = snapT; p.a.buyables[33] = snapG;
      }
      const dsBase = sandbox.ADI_dsMult();
      const dsGainBase12 = sandbox.ADI_dsMultGain();
      if (!withER2(12, sandbox.ADI_dsMultGain).sub(dsGainBase12.pow(1.6)).abs().div(dsGainBase12.max(1)).lt(1e-8)) fails.push("ER2.2 应给 DSMult^1.6");
      const dbBase = sandbox.ADI_dbMult();
      if (!withER2(13, sandbox.ADI_dbMult).sub(dbBase.pow(2.5)).abs().div(dbBase).lt(1e-9)) fails.push("ER2.3 应给 DBMult^2.5");
      if (!withER2(14, sandbox.ADI_tbEff1Coef).sub(sandbox.ADI_tbEff1Coef().add(3)).abs().lt(1e-9)) fails.push("ER2.4 第一效果系数应 +3");
      p.a.buyables[33] = new Decimal(3);   // G costPcs>0 时 Basecost 才进价格
      const gBase = sandbox.ADI_gCost();
      if (!withER2(15, sandbox.ADI_gCost).lt(gBase)) fails.push("ER2.5 应降低 G Basescale（×0.8）");
      p.a.buyables[33] = new Decimal(0);
      const repBase = sandbox.ADI_repInterval();
      // 表1 第6行：Rep → （62 / 63 / 64 / 65）
      {
        const snapRep6 = p.rep.points, snapA86 = p.a.buyables[24], snapIP6 = p.inf.points;
        p.rep.points = new Decimal(100);
        p.a.buyables[24] = new Decimal(5);
        p.inf.points = new Decimal("1e400");
        p.ert1.upgrades = [];
        const adCostB = sandbox.ADI_dimCost(1);
        const cpB = sandbox.ADI_ctnGain();
        const idB = sandbox.ADI_ID1mult();
        const epB = sandbox.ADI_eternityGain();
        p.ert1.upgrades = [62];
        if (!sandbox.ADI_dimCost(1).sub(adCostB.div(new Decimal(100).pow(3))).abs().div(adCostB.max(1)).lt(1e-9)) fails.push("ER6.2 应让 ADcost ÷ Rep^3");
        p.ert1.upgrades = [63];
        p.ert1.upgrades = [64];
        p.ert1.upgrades = [65];
        if (!sandbox.ADI_eternityGain().sub(epB.times(new Decimal(2).pow(5))).abs().div(epB.max(1)).lt(1e-9)) fails.push("ER6.5 应让 EPgain ×(lg(Rep))^5");
        p.ert1.upgrades = [];
        p.rep.points = snapRep6; p.a.buyables[24] = snapA86; p.inf.points = snapIP6;
      }
      // 表2 第6列：Rep 列（26 / 36 / 46 / 56）
      {
        const snapTs6 = p.a.buyables[31], snapEP6 = p.e.points, snapRepU6 = p.rep.buyables[12], snapRepU1 = p.rep.buyables[11], snapPwr6 = p.inf.power;
        const snapCD6 = [p.ctn.res1, p.ctn.res2, p.ctn.res3, p.ctn.res4];
        const snapCP6 = p.ctn.points;
        p.a.buyables[31] = new Decimal(16);
        p.rep.buyables[12] = new Decimal(5);   // 复制能力 >1，才测得出 ^(无限力量效果)
        p.inf.power = new Decimal("1e6");       // 力量效果 >1，否则 ^1 无变化
        p.e.points = new Decimal("1e30");
        p.ctn.res1 = new Decimal(4); p.ctn.res2 = new Decimal(4);
        p.ctn.res3 = new Decimal(4); p.ctn.res4 = new Decimal(4);
        p.ctn.points = new Decimal(10);   // ER2.36 的 Ctn5 乘积含 CP，须非零
        p.rep.buyables[11] = new Decimal(5);   // 让复制速度非 1，ER2.46 幂断言才有效
        p.ert2.upgrades = [];
        const ivB = sandbox.ADI_repInterval();
        const spB = sandbox.ADI_repSpeed();
        const rmB = sandbox.ADI_repMult();
        const rpB = sandbox.ADI_repPower();
        const rcB = sandbox.ADI_repCost(11);
        p.ert2.upgrades = [26];
        if (!sandbox.ADI_repInterval().lt(ivB)) fails.push("ER2.26 应让复制速度 ×Ts有效数量^1.75（间隔变小）");
        p.ert2.upgrades = [36];
        if (!sandbox.ADI_repCost(11).lt(rcB)) fails.push("ER2.36 应让 RepU 价格 ÷(Ctn5资源乘积)^7");
        p.ert2.upgrades = [46];
        const er246Mul = new Decimal(49).pow(sandbox.ADI_powerExp().times(2));
        p.ert2.upgrades = [56];
        if (!sandbox.ADI_repCost(11).sub(rcB.div(new Decimal("1e30").pow(25))).abs().div(rcB.max(1)).lt(1e-6)) fails.push("ER2.56 应让 RepU 价格 ÷ EP^25");
        p.ert2.upgrades = [];
        p.a.buyables[31] = snapTs6; p.e.points = snapEP6; p.rep.buyables[12] = snapRepU6; p.rep.buyables[11] = snapRepU1; p.inf.power = snapPwr6;
        p.ctn.res1 = snapCD6[0]; p.ctn.res2 = snapCD6[1];
        p.ctn.res3 = snapCD6[2]; p.ctn.res4 = snapCD6[3]; p.ctn.points = snapCP6;
      }
      // 表2 第5列：E → G（25 / 35 / 45 / 55）
      {
        const snapAM25 = p.points, snapT45 = p.inf.times, snapG55 = p.a.buyables[33];
        const snapEB = [];
        for (let i = 31; i <= 33; i++) { snapEB.push(p.e.buyables[i]); p.e.buyables[i] = new Decimal(2); }
        if (!p.ctn.buyables) p.ctn.buyables = {};
        const snapCD = [];
        for (let i = 11; i <= 14; i++) { snapCD.push(p.ctn.buyables[i]); p.ctn.buyables[i] = new Decimal(2); }
        p.a.buyables[33] = new Decimal(4);
        p.points = new Decimal("1e100");
        p.inf.times = new Decimal(3);
        p.ert2.upgrades = [];
        const e1Base = sandbox.ADI_geffect1();
        const gCostBase = sandbox.ADI_gCost();
        const gPcsBase = sandbox.ADI_effPcs("a", 33);
        const e2Base = sandbox.ADI_geffect2();
        p.ert2.upgrades = [25];
        if (!sandbox.ADI_geffect1().gt(e1Base)) fails.push("ER2.25 应抬 G 第一效果指数");
        p.ert2.upgrades = [35];
        if (!sandbox.ADI_gCost().lt(gCostBase)) fails.push("ER2.35 应降 G Startcost（CD有效数>0）");
        p.ert2.upgrades = [45];
        if (!sandbox.ADI_effPcs("a", 33).gt(gPcsBase)) fails.push("ER2.45 应给 G 有效数量 +lg(10+无限次数)");
        p.ert2.upgrades = [55];
        if (!sandbox.ADI_geffect2().gt(e2Base)) fails.push("ER2.55 应抬 G 第二效果底数（EPB有效数>0）");
        // ER2.54（E→TB）：TB effPcs +lg(1e10+EP)^0.75（YG 2026-12-19）
        {
          const snapEP54 = [p.inf.points, p.points];
          p.inf.points = new Decimal("1e400"); p.points = new Decimal("1e400");
          const tbB54 = sandbox.ADI_effPcs("a", 34);
          p.ert2.upgrades = [54];
          const want54 = new Decimal(10).times(new Decimal("1e10").add(sandbox.ADI_eternityPoints()).log10().pow(0.5));
          if (!sandbox.ADI_effPcs("a", 34).sub(tbB54.add(want54)).abs().lt(tbB54.times(1e-6).add(1)))
            fails.push("ER2.54：TB effPcs 应 +10×lg(1e10+EP)^0.5，实为 " + sandbox.ADI_effPcs("a", 34).sub(tbB54).toString());
          p.ert2.upgrades = [];
          p.inf.points = snapEP54[0]; p.points = snapEP54[1];
        }
        p.ert2.upgrades = [];
        p.a.buyables[33] = snapG55;
        p.points = snapAM25;
        p.inf.times = snapT45;
        for (let i = 0; i < 3; i++) p.e.buyables[31 + i] = snapEB[i];
        for (let i = 0; i < 4; i++) p.ctn.buyables[11 + i] = snapCD[i];
      }
      // 表2 第2~5行第1列
      const tsBase = sandbox.ADI_effPcs("a", 31);
      const lgBase = sandbox.ADI_cLog10(new Decimal(100));
      const idBase = sandbox.ADI_ID1mult();
      {
        const snapIP51 = p.inf.points, snapAM51 = p.points;
        p.inf.points = new Decimal("1e400"); p.points = new Decimal("1e400");
        const epBase51 = sandbox.ADI_eternityGain();
        p.ert2.upgrades = [51];
        const factor = new Decimal(5).add(sandbox.ADI_erEffCount()).pow(4);
        const epWith51 = sandbox.ADI_eternityGain();
        p.ert2.upgrades = [];
        p.inf.points = snapIP51; p.points = snapAM51;
      }
      p.ert2.upgrades = snapERT2;
      // 表1 第2~6行第1列 + 1.4/1.5 替换效果
      function withER1(id, fn) { p.ert1.upgrades = [id]; const r = fn(); p.ert1.upgrades = []; return r }
      p.a.buyables[24] = new Decimal(5); p.a.buyables[32] = new Decimal(2);
      // 表1 第2行第2~5列（DSMult 相关）
      {
        const snapDS = p.a.dsMult;
        p.a.dsMult = new Decimal(100);
        const ds = sandbox.ADI_dsMult();
        const a7Base = sandbox.ADI_dimMultBase(1), a8Base = sandbox.ADI_dimMultBase(8);
        p.ert1.upgrades = [22];
        const a7With = sandbox.ADI_dimMultBase(1), a8With = sandbox.ADI_dimMultBase(8);
        p.ert1.upgrades = [];
        if (!a8With.sub(a8Base).abs().div(a8Base.max(1)).lt(1e-8)) fails.push("ER2.2 不应作用于 A8D");
        const cdBase = sandbox.ADI_cdMult(1);
        p.ert1.upgrades = [23];
        const cdWith = sandbox.ADI_cdMult(1);
        p.ert1.upgrades = [];
        // YG 2026-12-19：ER2.3 已整体移到 CPgain 底数，CD 倍率不再吃它
        if (!cdWith.sub(cdBase).abs().div(cdBase.max(1)).lt(1e-8)) fails.push("ER2.3 已从 CD 倍率移除，CD 不应再受其影响");
        const cpBase23 = (function(){ p.ert1.upgrades=[]; return sandbox.ADI_ctnGain() })();
        const cpWith23 = (function(){ p.ert1.upgrades=[23]; return sandbox.ADI_ctnGain() })();
        p.ert1.upgrades = [];
        const wantBaseMult = sandbox.ADI_er123CpBaseMult();
        const cpRoot23 = sandbox.ADI_effPcs("a", 24).pow(sandbox.ADI_cu51A8Exp()).times(sandbox.ADI_cu51CoefMult());
        if (cpBase23.lte(0) || cpWith23.div(cpBase23).sub(wantBaseMult.pow(cpRoot23)).abs().div(cpBase23.max(1)).gt(1e-6))
          fails.push("ER2.3 应让 CPgain 底数 ×log(log(1e10+DSMult))，不进入 A8D 乘方（端到端）");
        const idBase23 = sandbox.ADI_ID1mult();
        p.ert1.upgrades = [24];
        const idWith24 = sandbox.ADI_ID1mult();
        p.ert1.upgrades = [];
        const tdBase = sandbox.ADI_tdMult(1), td4Base = sandbox.ADI_tdMult(4);
        p.ert1.upgrades = [25];
        const tdWith = sandbox.ADI_tdMult(1), td4With = sandbox.ADI_tdMult(4);
        p.ert1.upgrades = [];
        const eff1 = sandbox.ADI_effPcs("e", 11);
        const f125 = ds.add("1e100").log10().log10().pow(1.5);
        if (!tdWith.sub(tdBase.times(f125.pow(eff1))).abs().div(tdBase.max(1)).lt(1e-8)) fails.push("ER2.5 应给 TD MultpP ×lg(lg(1e100+DSMult))^1.5");
        const eff4 = sandbox.ADI_effPcs("e", 13);
        if (!td4With.sub(td4Base.times(f125.pow(eff4))).abs().div(td4Base.max(1)).lt(1e-8)) fails.push("ER2.5 应给 T4D 同样 ×lg(lg(1e100+DSMult))^1.5");
        p.a.dsMult = snapDS;
      }
      // 表1 第4行（TB→AM/Ctn/Inf/E）
      {
        const snapTb4 = p.a.buyables[34];
        p.a.buyables[34] = new Decimal(4);   // TB=4
        const tb4 = new Decimal(4);
        const adBase = sandbox.ADI_effPcs("a", 11);
        p.ert1.upgrades = [42];
        const adWith = sandbox.ADI_effPcs("a", 11);
        p.ert1.upgrades = [];
        if (!adWith.sub(adBase).sub(tb4).abs().lt(1e-9)) fails.push("ER4.2 应给所有 AD effPcs +TB有效数量");
        const cpBase = sandbox.ADI_ctnGain();
        p.ert1.upgrades = [43];
        const cpWith = sandbox.ADI_ctnGain();
        p.ert1.upgrades = [];
        const snapPw4 = p.inf.power;
        p.inf.power = new Decimal(1e10);
        const pwBase = sandbox.ADI_powerMult();
        p.ert1.upgrades = [44];
        const pwWith = sandbox.ADI_powerMult();
        p.ert1.upgrades = [];
        if (!pwWith.gt(pwBase)) fails.push("ER4.4 应提高无限力量指数");
        const snapSh4 = p.e.shards;
        p.e.shards = new Decimal(1e10);
        const tsBase4 = sandbox.ADI_tsShardEffPcs();
        p.ert1.upgrades = [45];
        const tsWith4 = sandbox.ADI_tsShardEffPcs();
        p.ert1.upgrades = [];
        if (!tsWith4.gt(tsBase4)) fails.push("ER4.5 应提高时间碎片效果系数");
        p.e.shards = snapSh4; p.inf.power = snapPw4; p.a.buyables[34] = snapTb4;
        p.ert1.upgrades = [];
      }
      // 表1 第5行（G→AM/Ctn/TB/E）
      {
        const snapG5 = p.a.buyables[33], snapTs5 = p.a.buyables[31], snapRep5 = [p.rep.buyables[11], p.rep.buyables[12]];
        p.a.buyables[33] = new Decimal(4); p.a.buyables[31] = new Decimal(2);
        p.rep.buyables[11] = new Decimal(1); p.rep.buyables[12] = new Decimal(1);
        const gEff = sandbox.ADI_gPcs();
        const tsBase5 = sandbox.ADI_effPcs("a", 31);
        const cdBase5 = sandbox.ADI_cdMult(1);
        const tsU = sandbox.ADI_tsUpgEffect();
        p.ert1.upgrades = [53];
        const cdWith5 = sandbox.ADI_cdMult(1);
        p.ert1.upgrades = [];
        const repBase5 = sandbox.ADI_effPcs("rep", 12);
        const snapIP5 = p.inf.points;
        p.inf.points = new Decimal("1e400");
        const epBase5 = sandbox.ADI_eternityGain();
        p.ert1.upgrades = [55];
        const epWith5 = sandbox.ADI_eternityGain();
        p.ert1.upgrades = [];
        const gpcs = sandbox.ADI_gPcs();
        if (!epWith5.sub(epBase5.times(new Decimal(4).pow(gpcs.pow(0.5)))).abs().div(epBase5.max(1)).lt(1e-8)) fails.push("ER5.5 应给 EPgain ×4^(星系有效数量^0.5)");
        p.inf.points = snapIP5;
        p.a.buyables[33] = snapG5; p.a.buyables[31] = snapTs5;
        p.rep.buyables[11] = snapRep5[0]; p.rep.buyables[12] = snapRep5[1];
        p.ert1.upgrades = [];
      }
      // 表2 第4列 TB（第2~5行）
      {
        const snapTb4b = p.a.buyables[34], snapTb31 = p.a.buyables[31], snapCB = [];
        if (!p.ctn.buyables) p.ctn.buyables = {};
        for (let i = 21; i <= 25; i++) { snapCB.push(p.ctn.buyables[i] !== undefined ? p.ctn.buyables[i] : new Decimal(0)); p.ctn.buyables[i] = new Decimal(4); }
        p.a.buyables[34] = new Decimal(3); p.a.buyables[31] = new Decimal(9);
        const tsE = sandbox.ADI_tsEffPcs();
        const costB = sandbox.ADI_tbCost();
        if (!withER2(24, sandbox.ADI_tbCost).lt(costB)) fails.push("ER2.24 应降低 TB Startcost");
        const coefB = sandbox.ADI_tbEff1Coef();
        const eff1B = sandbox.ADI_tbEff1();
        const cbSum = sandbox.ADI_cbOnlySum();
        if (!withER2(34, sandbox.ADI_tbEff2).gt(sandbox.ADI_tbEff2())) fails.push("ER3.4 应提高 TB 第二效果系数（+CPB总和^0.5）");
        const iu21 = sandbox.ADI_iu21Effect(), iu32 = sandbox.ADI_iu32Effect();
        const tbeffB = sandbox.ADI_effPcs("a", 34);
        if (!withER2(44, function () { return sandbox.ADI_effPcs("a", 34) }).sub(tbeffB).sub(iu21.add(iu32).times(2)).abs().lt(1e-9)) fails.push("ER4.4 应让 IU2.1/IU3.2 对 TB 再生效两次");
        const epe = sandbox.ADI_eternityPoints().add("1e10").log10();
        const tbeffB2 = sandbox.ADI_effPcs("a", 34);
        p.a.buyables[34] = snapTb4b; p.a.buyables[31] = snapTb31;
        for (let i = 0; i < 5; i++) p.ctn.buyables[21 + i] = snapCB[i];
        p.ert2.upgrades = [];
      }
      // 表2 第3列 DB（第2~5行）
      {
        const snapDb2 = p.a.buyables[32], snapCtnT = p.ctn.times, snapInfT = p.inf.times, snapET2 = p.e.times;
        p.a.buyables[32] = new Decimal(4);
        p.ctn.times = new Decimal(100); p.inf.times = new Decimal(1e4); p.e.times = new Decimal(9);
        const tsEff = sandbox.ADI_tsUpgEffect();
        const dbmBase = sandbox.ADI_dbMult();
        if (!withER2(23, sandbox.ADI_dbMult).sub(dbmBase).abs().gt(0)) fails.push("ER2.3 应让 DB MultpP 乘 Tickspeed 每级效果");
        if (!withER2(33, function(){ return sandbox.ADI_effPcs("a", 32) }).gt(sandbox.ADI_effPcs("a", 32))) fails.push("ER2.33 应给 DB effPcs +连续次数^0.75");
        const dbCostBase = sandbox.ADI_dbCost();
        if (!withER2(43, sandbox.ADI_dbCost).lt(dbCostBase)) fails.push("ER2.43 应降低 DB Startcost");
        const effBase = sandbox.ADI_effPcs("a", 32);
        p.a.buyables[32] = snapDb2; p.ctn.times = snapCtnT; p.inf.times = snapInfT; p.e.times = snapET2;
        p.ert2.upgrades = [];
      }
      // 表1 第3行（DB→AM/Ctn/Inf/E）
      {
        const snapDbUp = p.a.buyables[32];
        p.a.buyables[32] = new Decimal(5);
        const dbm = sandbox.ADI_dbDimMult();
        const tsB = sandbox.ADI_tsMult();
        p.ert1.upgrades = [32];
        const tsW = sandbox.ADI_tsMult();
        p.ert1.upgrades = [];
        if (!tsW.sub(tsB.times(dbm.pow(2))).abs().div(tsB.max(1)).lt(1e-8)) fails.push("ER3.2 应让 DBMult 效果^2 对 Tickspeed 生效");
        const cdEffB = sandbox.ADI_effPcs("ctn", 11);
        p.ert1.upgrades = [33];
        const cdEffW = sandbox.ADI_effPcs("ctn", 11);
        p.ert1.upgrades = [];
        const snapAM3 = p.points, snapEP3 = p.e.points;
        p.points = new Decimal("1e400"); p.e.points = new Decimal(2);
        const ipB = sandbox.ADI_infIPGain();
        p.ert1.upgrades = [34];
        const ipW = sandbox.ADI_infIPGain();
        p.ert1.upgrades = [];
        if (!ipW.sub(ipB.times(new Decimal(3).pow(5))).abs().div(ipB.max(1)).lt(1e-8)) fails.push("ER3.4 应给 IPgain ×3^DB");
        p.inf.points = p.inf.points || new Decimal(0);
        const snapIP3 = p.inf.points;
        p.inf.points = new Decimal("1e400");
        const epB = sandbox.ADI_eternityGain();
        p.ert1.upgrades = [35];
        const epW = sandbox.ADI_eternityGain();
        p.ert1.upgrades = [];
        p.inf.points = snapIP3; p.points = snapAM3; p.e.points = snapEP3; p.a.buyables[32] = snapDbUp;
      }
      // 表2 第2行（AM→DS）四项：都乘在 DSMult 上
      {
        const snapDS2 = p.a.dsMult, snapCtn = [p.ctn.points, p.ctn.res1, p.ctn.res2, p.ctn.res3, p.ctn.res4];
        const snapDim = [p.a.buyables[12], p.a.buyables[13], p.a.buyables[14], p.a.buyables[21], p.a.buyables[22], p.a.buyables[23]];
        const snapPw = p.inf.power, snapSh = p.e.shards;
        p.a.dsMult = new Decimal(1); p.ert2.upgrades = [];
        for (const k of [12, 13, 14, 21, 22, 23]) p.a.buyables[k] = new Decimal(10);
        p.ctn.points = new Decimal(100); p.ctn.res1 = p.ctn.res2 = p.ctn.res3 = p.ctn.res4 = new Decimal(10);
        p.inf.power = new Decimal(1e6); p.e.shards = new Decimal(1e6);
        const dsBase = sandbox.ADI_dsMult();
        const dsGainBase = sandbox.ADI_dsMultGain();
        const prodA = sandbox.ADI_erA2to7Product();
        if (!withER2(22, sandbox.ADI_dsMultGain).sub(dsGainBase.times(prodA.pow(0.006))).abs().div(dsGainBase.max(1)).lt(1e-8)) fails.push("ER2.2 应给 DSMult ×(A2D–A7D 连乘)^0.006");
        const prodC = sandbox.ADI_erCtn5Product();
        if (!withER2(32, sandbox.ADI_dsMultGain).sub(dsGainBase.times(prodC.pow(2.1))).abs().div(dsGainBase.max(1)).lt(1e-8)) fails.push("ER2.3 应给 DSMult ×(Ctn 五资源连乘)^2.1");
        if (!withER2(42, sandbox.ADI_dsMultGain).sub(dsGainBase.pow(sandbox.ADI_powerExp().times(1.3))).abs().div(dsGainBase.max(1)).lt(1e-8)) fails.push("ER2.4 应给 DSMult ^(1.3×无限力量指数)");
        const tsF = sandbox.ADI_tsUpgEffect().pow(sandbox.ADI_tsShardEffPcs());
        if (!withER2(52, sandbox.ADI_dsMultGain).sub(dsGainBase.times(tsF.pow(3))).abs().div(dsGainBase.max(1)).lt(1e-8)) fails.push("ER2.5 应给 DSMult ×（时间碎片带来的 Tickspeed）^3");
        p.a.dsMult = snapDS2; p.ert2.upgrades = [];
        for (let k = 0; k < 5; k++) p.ctn[["points", "res1", "res2", "res3", "res4"][k]] = snapCtn[k];
        [12, 13, 14, 21, 22, 23].forEach(function (id, i) { p.a.buyables[id] = snapDim[i] });
        p.inf.power = snapPw; p.e.shards = snapSh;
      }
      p.a.prod1 = new Decimal(1e10);
      const dsGainBase = sandbox.ADI_dsMultGain();
      p.a.prod1 = new Decimal(0); p.a.buyables[24] = new Decimal(0); p.a.buyables[32] = new Decimal(0);
      p.a.buyables[32] = new Decimal(3);
      if (!withER1(31, sandbox.ADI_dbCost).lt(sandbox.ADI_dbCost())) fails.push("ER3.1 应降低 DB Basescale（×0.8）");
      p.a.buyables[32] = new Decimal(0);
      p.a.buyables[34] = new Decimal(3);
      if (!withER1(41, sandbox.ADI_tbCost).lt(sandbox.ADI_tbCost())) fails.push("ER4.1 应降低 TB Basescale（×0.8）");
      p.a.buyables[34] = new Decimal(0);
      p.a.buyables[33] = new Decimal(3);
      const ge2Base = sandbox.ADI_geffect2();
      if (!withER1(51, sandbox.ADI_geffect1).gt(sandbox.ADI_geffect1())) fails.push("ER5.1 应提高 G 第一效果底数");
      p.a.buyables[33] = new Decimal(0);
      const rpBase = sandbox.ADI_repPower();
      // 1.4 替换：NG 点系数 −5（分母变小 → IPgain 变大）；挑战中 IPgain 恒 0，故显式清挑战状态
      {
        const snapNG = p.ng && p.ng.points, snapAM14 = p.points;
        const chSnap = [p.ch.activeChallenge, p.ic && p.ic.activeChallenge, p.cc && p.cc.activeChallenge];
        p.ch.activeChallenge = null;
        if (p.ic) p.ic.activeChallenge = null;
        if (p.cc) p.cc.activeChallenge = null;
        if (p.ng) p.ng.points = new Decimal(3);
        p.points = new Decimal("1e400");
        const ipBase = sandbox.ADI_infIPGain();
        p.ert1.upgrades = [14];
        if (!sandbox.ADI_infIPGain().gt(ipBase)) fails.push("ER1.4 应让 NG 点系数 −5（IPgain 变大）");
        p.ert1.upgrades = [];
        if (p.ng) p.ng.points = snapNG;
        p.points = snapAM14;
        p.ch.activeChallenge = chSnap[0];
        if (p.ic) p.ic.activeChallenge = chSnap[1];
        if (p.cc) p.cc.activeChallenge = chSnap[2];
      }
      // 1.5 替换：EPB1.1 底数 +0.6
      {
        const snapEB = p.e.buyables[31], snapIP = p.inf.points;
        p.e.buyables[31] = new Decimal(2);
        p.inf.points = new Decimal("1e400");
        p.ert1.upgrades = [];
        const epBase = sandbox.ADI_eternityGain();
        p.ert1.upgrades = [15];
        if (!sandbox.ADI_eternityGain().gt(epBase)) fails.push("ER1.5 应让 EPB1.1 底数 +0.6（EPgain 变大）");
        p.ert1.upgrades = [];
        p.e.buyables[31] = snapEB; p.inf.points = snapIP;
      }
      p.ert1.upgrades = snapERUp; p.er.points = snapET;
    }
    const etBuys = layers.er.buyables;
    p.er.buyables = p.er.buyables || {};
    for (const id of [11, 12, 13, 14]) {
      p.er.buyables[id] = new Decimal(0);
      if (!etBuys[id] || typeof etBuys[id].canAfford !== "function" || typeof etBuys[id].buy !== "function") {
        fails.push("ER 顶部 ET buyable " + id + " 应可购买");
      }
    }
    // ET 四种价格（costPcs = pcs × Nerf2.1）
    const etNerf = new Decimal(1).add(sandbox.ADI_ngPoints().times(0.02));
    const etPcs = new Decimal(1).times(etNerf);
    const etCostWant = [
      new Decimal(10).pow(new Decimal(30000).add(etPcs.times(5000).div(sandbox.ADI_costScaleDiv())).times(etPcs)),
      new Decimal(10).pow(new Decimal(90).add(etPcs.times(10).div(sandbox.ADI_costScaleDiv())).times(etPcs)),
      new Decimal(10).pow(new Decimal(40).add(etPcs.times(4).div(sandbox.ADI_costScaleDiv())).times(etPcs)),
      new Decimal(64).pow(etPcs.div(sandbox.ADI_costScaleDiv()).pow(1.5)),
    ];
    for (let i = 1; i <= 4; i++) {
      const baseCost = sandbox.ADI_etCost(i);
      if (!baseCost.eq(1)) fails.push("ET←" + sandbox.ADI_etResourceName(i) + " 首价应为 1，实为 " + baseCost.toString());
      p.er.buyables[10 + i] = new Decimal(1);
      if (!sandbox.ADI_etCost(i).sub(etCostWant[i - 1]).abs().div(etCostWant[i - 1]).lt(1e-9)) {
        fails.push("ET←" + sandbox.ADI_etResourceName(i) + " 二级价格不符，实为 " + sandbox.ADI_etCost(i).toString());
      }
      p.er.buyables[10 + i] = new Decimal(0);
    }
    // 四种资源各买 1 次：各扣首价 1，ET +4
    p.points = new Decimal(10);
    p.inf.points = new Decimal(10);
    p.ctn.points = new Decimal(10);
    p.e.points = new Decimal(10);
    p.er.points = new Decimal(0);
    const etBefore = sandbox.ADI_eternityTheorems();
    for (let i = 1; i <= 4; i++) {
      if (!sandbox.ADI_etCanBuy(i) || !sandbox.ADI_buyEt(i)) fails.push("ET←" + sandbox.ADI_etResourceName(i) + " 首价 1 应可买");
      if (!p.er.buyables[10 + i].eq(1)) fails.push("ET←" + sandbox.ADI_etResourceName(i) + " 购买后 pcs 应为 1");
    }
    if (!sandbox.ADI_eternityTheorems().sub(etBefore.add(4)).abs().lt(1e-9)) fails.push("四次 ET 购买应共 +4 ET（有效数量）");
    if (!p.er.points.eq(0)) fails.push("买 ET Buyable 不应改 player.er.points（该字段记作已花费）");
    if (!sandbox.ADI_etAvailable().sub(etBefore.add(4)).abs().lt(1e-9)) fails.push("可用 ET 应随有效数量同步增长");
    if (!p.points.eq(9) || !sandbox.ADI_infPoints().eq(9) || !sandbox.ADI_ctnPoints().eq(9) || !sandbox.ADI_eternityPoints().eq(9)) {
      fails.push("ET 四种购买应各扣 1 单位对应资源");
    }
    p.e.shards = snapShards; p.er.points = snapET; p.a.buyables[31] = snapTs;
    for (const k in snapEtBuy) p.er.buyables[k] = snapEtBuy[k];
    p.points = snapEtRes[0]; p.inf.points = snapEtRes[1]; p.ctn.points = snapEtRes[2]; p.e.points = snapEtRes[3];
    for (const k in snapEbuy) p.e.buyables[k] = snapEbuy[k];
    for (let i = 1; i <= 8; i++) p.e["tdProd" + i] = snapTdProd[i];
  }

// ===== part 2 =====
  // ㉒ ER 场景预设（后台）：场景 key / 买即记 / 切场景自动存档加载 / 重置清 ER+返 ET+无收益永恒
  {
    const snap = {
      erPoints: new Decimal(p.er.points), presets: p.er.presets, curScene: p.er.curScene,
      t1: p.ert1.upgrades.slice(), t2: p.ert2.upgrades.slice(),
      etBuy11: new Decimal(p.er.buyables[11] || 0),
      ecActive: p.ec.activeChallenge, dltActive: p.dlt.activeChallenge,
      eTimes: new Decimal(p.e.times), ePoints: new Decimal(p.e.points),
      aBuy11: new Decimal(p.a.buyables[11] || 0), playTime: p.timePlayed,
    }
    // 场景 key：none / ecN / dlt（Dlt 优先于 EC）
    p.ec.activeChallenge = null; p.dlt.activeChallenge = null;
    if (sandbox.ADI_erSceneKey() !== "none") fails.push("ER 预设：默认场景 key 应为 none");
    p.ec.activeChallenge = sandbox.ADI_ecId(3);
    if (sandbox.ADI_erSceneKey() !== "ec3") fails.push("ER 预设：EC3 场景 key 应为 ec3");
    p.dlt.activeChallenge = 11;
    if (sandbox.ADI_erSceneKey() !== "dlt") fails.push("ER 预设：Dlt 优先级应高于 EC");
    p.dlt.activeChallenge = null; p.ec.activeChallenge = null;
    // 给足 ET 余额（直接设 ET Buyable 的 pcs，ET 总量 = 4 项之和）
    p.er.buyables[11] = new Decimal(100);
    p.er.points = new Decimal(0);
    p.ert1.upgrades = []; p.ert2.upgrades = [];
    p.er.presets = {}; p.er.curScene = undefined;
    // YG 2026-12-18：预设改为纯手动，不再随场景/购买自动存档加载——sync/买即记/切场自动切换断言已移除
    if (!sandbox.ADI_erBuyResearch("ert1", 11)) fails.push("ER 预设：ERT1.1 应可购买（购买本身不受预设改动影响）");
    p.ec.activeChallenge = sandbox.ADI_ecId(3);
    p.ec.activeChallenge = null;
    // 手动存 none / ec3 预设（供重置验证用；不再自动存）
    sandbox.ADI_erPresetSaveKey("none");
    p.ert1.upgrades = []; p.ert2.upgrades = [11];
    sandbox.ADI_erPresetSaveKey("ec3");
    p.ert1.upgrades = [11]; p.ert2.upgrades = [];
    // 重置当前预设（none）：清 ER + 返还 ET + 无收益永恒（清 I 及以下、不给 EP/不涨次数/不结算 DP）
    p.e.times = new Decimal(7); p.e.points = new Decimal(500);
    p.a.buyables[11] = new Decimal(3);
    const dpBefore = new Decimal(p.dlt.dp || 0);
    sandbox.ADI_erResetPreset();
    if (p.ert1.upgrades.length !== 0 || p.ert2.upgrades.length !== 0) fails.push("ER 重置：当前场景 ER 应清空");
    if (!p.er.points.eq(0)) fails.push("ER 重置：ET 花费应清零（返还 ET）");
    if (!p.er.presets.none.t1 || p.er.presets.none.t1.indexOf(11) < 0) fails.push("ER 重置：手动保存的预设不应被清空");
    if (!p.e.times.eq(7) || !p.e.points.eq(500)) fails.push("ER 重置：不应给永恒次数/EP 收益");
    if (!new Decimal(p.dlt.dp || 0).eq(dpBefore)) fails.push("ER 重置：不应结算 Dlt DP");
    if (!p.a.buyables[11].eq(0)) fails.push("ER 重置：应执行 E 级重置清 I 及以下");
    if (!p.er.presets.ec3 || p.er.presets.ec3.t2.indexOf(11) < 0) fails.push("ER 重置：不应影响其他场景预设");
    // 恢复快照
    p.er.points = snap.erPoints; p.er.presets = snap.presets; p.er.curScene = snap.curScene;
    p.ert1.upgrades = snap.t1; p.ert2.upgrades = snap.t2;
    p.er.buyables[11] = snap.etBuy11;
    p.ec.activeChallenge = snap.ecActive; p.dlt.activeChallenge = snap.dltActive;
    p.e.times = snap.eTimes; p.e.points = snap.ePoints;
    p.a.buyables[11] = snap.aBuy11; p.timePlayed = snap.playTime;
  }

  // YG 2026-12-07：E 重置 ER 恢复 none 预设 + 清碎片；ET 不足按标价从便宜买
  {
    var es = { presets: p.er.presets, cur: p.er.curScene, t1: p.ert1.upgrades.slice(), t2: p.ert2.upgrades.slice(),
      spent: p.er.points, et: p.er.buyables[11], shards: p.e.shards, times: p.e.times, ep: p.e.points,
      ec: p.ec.activeChallenge, dlt: p.dlt.activeChallenge };
    p.er.presets = { none: { t1: [11, 12], t2: [], spent: new Decimal(5) } };
    p.ert1.upgrades = [21]; p.ert2.upgrades = [];
    p.er.buyables[11] = new Decimal(10); p.er.points = new Decimal(5);
    p.e.shards = new Decimal(100);
    p.ec.activeChallenge = null; p.dlt.activeChallenge = null;
    sandbox.ADI_onEternityPrestige();
    if (p.ert1.upgrades.length !== 0 || p.ert2.upgrades.length !== 0 || !p.er.points.eq(0))
      fails.push("E 重置：ER 应恢复到正常值（清空研究+返还 ET），实为 " + p.ert1.upgrades);
    if (!p.e.shards.eq(0)) fails.push("E 重置：时间碎片应清零，实为 " + p.e.shards.toString());
    p.er.presets = es.presets; p.er.curScene = es.cur; p.ert1.upgrades = es.t1; p.ert2.upgrades = es.t2;
    p.er.points = es.spent; p.er.buyables[11] = es.et; p.e.shards = es.shards;
    p.e.times = es.times; p.e.points = es.ep; p.ec.activeChallenge = es.ec; p.dlt.activeChallenge = es.dlt;
  }

  // ER 主页 16 组预设按钮（AM/IP/CP/EP/EC1–EC11/Dlt；两列排列；仅手动保存/读取）
  {
    var ks = sandbox.ADI_erPresetKeys();
    if (ks.length !== 16 || ks[0] !== "none" || ks[1] !== "ip" || ks[2] !== "cp" || ks[3] !== "ep" ||
        ks[4] !== "ec1" || ks[14] !== "ec11" || ks[15] !== "dlt")
      fails.push("ER 预设应有 16 组 key：AM/IP/CP/EP/EC1–EC11/Dlt，实为 " + ks);
    var labels = ks.map(function (k) { return sandbox.ADI_erPresetLabel(k); });
    if (labels[0] !== "AM" || labels[1] !== "IP" || labels[2] !== "CP" || labels[3] !== "EP" ||
        labels[14] !== "EC11" || labels[15] !== "Dlt")
      fails.push("ER 预设标签应为 AM/IP/CP/EP/EC11/Dlt，实为 " + labels.join(","));
    var html = sandbox.ADI_erPresetButtonsHtml();
    var saveCount = html.split("保存预设").length - 1, loadCount = html.split("读取预设").length - 1;
    if (saveCount !== 16 || loadCount !== 16)
      fails.push("ER 主页应有 16 组保存/读取按钮，实为 " + saveCount + "/" + loadCount);
    if (html.indexOf(">AM") < 0 || html.indexOf(">IP") < 0 || html.indexOf(">CP") < 0 || html.indexOf(">EP") < 0 ||
        html.indexOf("EC11") < 0 || html.indexOf("Dlt") < 0 || html.indexOf("常规") >= 0)
      fails.push("ER 预设按钮缺 AM/IP/CP/EP/EC11/Dlt 标签或残留 常规");
    if ((html.match(/<tr>/g) || []).length !== 8 || html.indexOf("border-spacing:4px") < 0)
      fails.push("ER 预设应按两列排列（8 行 × 2 列）");
    // 新增的 ip/cp/ep 预设应可独立保存/读取，且读取前执行一次永恒重置（清 I 及以下、不给 EP/不涨次数）
    var pSnap = { presets: p.er.presets, cur: p.er.curScene, t1: p.ert1.upgrades.slice(), t2: p.ert2.upgrades.slice(), spent: p.er.points,
      a11: new Decimal(p.a.buyables[11] || 0), eTimes: new Decimal(p.e.times), ePoints: new Decimal(p.e.points),
      et: new Decimal(p.er.buyables[11] || 0) };
    p.er.buyables[11] = new Decimal(50);
    p.er.presets = {}; p.er.curScene = "none"; p.ert1.upgrades = [11]; p.ert2.upgrades = []; p.er.points = new Decimal(1);
    sandbox.ADI_erPresetSaveKey("ip"); p.ert1.upgrades = []; p.ert2.upgrades = [12]; p.er.points = new Decimal(0);
    sandbox.ADI_erPresetSaveKey("cp"); p.ert1.upgrades = [13]; p.ert2.upgrades = []; p.er.points = new Decimal(0);
    sandbox.ADI_erPresetSaveKey("ep"); p.ert1.upgrades = []; p.ert2.upgrades = []; p.er.points = new Decimal(0);
    p.a.buyables[11] = new Decimal(5);
    sandbox.ADI_erPresetLoadKey("ip");
    if (p.ert1.upgrades.length !== 1 || p.ert1.upgrades[0] !== 11) fails.push("IP 预设读取应恢复保存的 ER");
    if (!new Decimal(p.a.buyables[11] || 0).eq(0)) fails.push("读取预设应先执行永恒重置（清 I 及以下）");
    if (!new Decimal(p.e.times).eq(pSnap.eTimes) || !new Decimal(p.e.points).eq(pSnap.ePoints))
      fails.push("读取预设的永恒重置不应给 EP 或涨永恒次数");
    sandbox.ADI_erPresetLoadKey("cp");
    if (p.ert2.upgrades.length !== 1 || p.ert2.upgrades[0] !== 12) fails.push("CP 预设读取应恢复保存的 ER");
    sandbox.ADI_erPresetLoadKey("ep");
    if (p.ert1.upgrades.length !== 1 || p.ert1.upgrades[0] !== 13) fails.push("EP 预设读取应恢复保存的 ER");
    p.er.presets = pSnap.presets; p.er.curScene = pSnap.cur; p.ert1.upgrades = pSnap.t1; p.ert2.upgrades = pSnap.t2; p.er.points = pSnap.spent;
    p.a.buyables[11] = pSnap.a11; p.e.times = pSnap.eTimes; p.e.points = pSnap.ePoints; p.er.buyables[11] = pSnap.et;

    var s0 = { presets: p.er.presets, cur: p.er.curScene, t1: p.ert1.upgrades.slice(), t2: p.ert2.upgrades.slice(),
      spent: p.er.points, et: p.er.buyables[11], ec: p.ec.activeChallenge, dlt: p.dlt.activeChallenge };
    p.er.presets = { none: { t1: [11], t2: [], spent: new Decimal(1) }, ec2: { t1: [12], t2: [], spent: new Decimal(4) } };
    p.er.curScene = "none"; p.ert1.upgrades = [11]; p.ert2.upgrades = []; p.er.points = new Decimal(1);
    p.er.buyables[11] = new Decimal(50);
    p.ec.activeChallenge = null; p.dlt.activeChallenge = null;
    // 手动保存/读取按指定 key，不改当前场景
    sandbox.ADI_erPresetSaveKey("ec2");
    if (p.er.curScene !== "none") fails.push("手动保存 ER 预设不应改 curScene");
    if (!p.er.presets.ec2 || p.er.presets.ec2.t1.indexOf(11) < 0) fails.push("手动保存应写入指定 key");
    sandbox.ADI_erPresetLoadKey("none");
    if (p.er.curScene !== "none") fails.push("手动读取 ER 预设不应改 curScene");
    if (p.ert1.upgrades.length !== 1 || p.ert1.upgrades[0] !== 11) fails.push("手动读取应恢复指定 key 的 ER");

    // YG 2026-12-18：进出 EC3 走 ADI_erResetToNormal——ER 恢复到正常值，但手动预设与场景存档不变
    p.er.presets = { none: { t1: [11], t2: [], spent: new Decimal(1) } };
    p.er.curScene = "none"; p.ert1.upgrades = [11]; p.ert2.upgrades = []; p.er.points = new Decimal(1);
    p.ec.activeChallenge = sandbox.ADI_ecId(3); p.dlt.activeChallenge = null;
    sandbox.ADI_erResetToNormal();
    if (p.ert1.upgrades.length !== 0 || p.ert2.upgrades.length !== 0 || !p.er.points.eq(0)) fails.push("进出 EC/Dlt 应将 ER 恢复到正常值");
    if (!p.er.presets.none.t1 || p.er.presets.none.t1.indexOf(11) < 0) fails.push("重置 ER 不应动手动预设");
    p.ec.activeChallenge = null;

    p.er.presets = s0.presets; p.er.curScene = s0.cur; p.ert1.upgrades = s0.t1; p.ert2.upgrades = s0.t2;
    p.er.points = s0.spent; p.er.buyables[11] = s0.et;
    p.ec.activeChallenge = s0.ec; p.dlt.activeChallenge = s0.dlt;
  }
