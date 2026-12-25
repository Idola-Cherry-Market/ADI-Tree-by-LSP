/* 层测试：永恒 E
 * 从原 test/sim.js 按行原样拆出（断言与数值未改）。
 * 顶层 const/let 已改写为 var：拆分后仍在同一个 vm 上下文里运行，var 才能跨文件共享。
 * 分片：runner 按「// ===== part N =====」切分，按 layers/index.js 的顺序执行。
 */

// ===== part 1 =====
  // 永恒 E：层已注册、级别 7 > I 的 6、EP gain = 9^(lg(IP)/300)、门槛 IP≥1e308、永恒次数
  if (!layers.e) fails.push("永恒层 e 未注册");
  // YG 2026-12-02：Ctn 右侧 CC；E 右侧 ER / EC / Dlt（骨架占位，位置与显示条件固定）
  var sideNodes = [
    { id: "cc",  name: "连续挑战", symbol: "CC",  displayRow: 1, position: 1 },
    { id: "er",  name: "永恒研究", symbol: "ER",  displayRow: 3, position: 1 },
    { id: "ec",  name: "永恒挑战", symbol: "EC",  displayRow: 3, position: 2 },
    { id: "dlt", name: "时间膨胀", symbol: "Dlt", displayRow: 3, position: 3 },
  ];
  for (const n of sideNodes) {
    const def = layers[n.id];
    if (!def) { fails.push("层 " + n.id + " 未注册"); continue; }
    if (def.name !== n.name || def.symbol !== n.symbol) fails.push(n.id + " 显示名/符号不符");
    if (def.displayRow !== n.displayRow || def.position !== n.position) {
      fails.push(n.id + " 树位置应为 displayRow " + n.displayRow + " / position " + n.position);
    }
    if ((def.type || "none") !== "none" || !def.tooltip) fails.push(n.id + " 应为自带 tooltip 的占位层");
  }
  if ((layers.ctn.branches || []).indexOf("cc") < 0) fails.push("ctn.branches 应含 cc（右侧支线）");
  if ((layers.e.branches || []).join(",") !== "er,ec,dlt") fails.push("e.branches 应为 er,ec,dlt");
  if (sandbox.ADI_baseKeepLevel("e") !== 7 || sandbox.ADI_keepLevel("e") !== 7) fails.push("E 保留级别应为 7");
  if (sandbox.ADI_baseKeepLevel("eTimes") !== 7 || sandbox.ADI_baseKeepLevel("ctnTimes") !== 2 ||
      sandbox.ADI_baseKeepLevel("infTimes") !== 6) fails.push("三种次数的保留级别应等于所属层级 2/6/7");
  // 永恒里程碑（YG 2026-12-08）：永恒次数 1/2/4 分别把 cc/ch/ic 的动态保留级别提到 E(7)
  {
    var emSnapTimes = p.e.times;
    p.e.times = new Decimal(0);
    if (sandbox.ADI_keepLevel("cc") !== 6 || sandbox.ADI_keepLevel("ch") !== 6 || sandbox.ADI_keepLevel("ic") !== 6)
      fails.push("永恒次数 0 时三类挑战保留级别应为 I(6)");
    if (sandbox.ADI_keepLevel("cu") !== 2 || sandbox.ADI_keepLevel("iu") !== 6)
      fails.push("永恒次数 0 时 CU/IU 保留级别应为基础 2/6");
    if (sandbox.ADI_eResetKeep("ctn").length || sandbox.ADI_eResetKeep("inf").length)
      fails.push("永恒次数 0 时 E 重置不该保留 ctn/inf 的 upgrades");
    if (sandbox.layers.e.milestones[11].done() || sandbox.layers.e.milestones[12].done() ||
        sandbox.layers.e.milestones[13].done() || sandbox.layers.e.milestones[15].done())
      fails.push("永恒次数 0 时四个永恒里程碑都不该达成");
    if (sandbox.layers.e.milestones[14] || sandbox.layers.e.milestones[18])
      fails.push("已删除的永恒里程碑 14（7 次）/18（100 次）不该存在");
    for (const id of ["cc", "ch", "ic"]) {
      if (sandbox.ADI_eResetLayers().indexOf(id) < 0) fails.push("E 重置默认应清 " + id);
    }
    p.e.times = new Decimal(1);
    if (sandbox.ADI_keepLevel("cc") !== 7 || sandbox.ADI_keepLevel("ch") !== 6 || sandbox.ADI_keepLevel("ic") !== 6 ||
        !sandbox.layers.e.milestones[11].done() || sandbox.layers.e.milestones[12].done())
      fails.push("永恒里程碑1：仅 CC 保留级别应提到 E(7)");
    if (sandbox.ADI_eResetLayers().indexOf("cc") >= 0) fails.push("里程碑1 后 E 重置不该清 CC");
    p.e.times = new Decimal(2);
    if (sandbox.ADI_keepLevel("ch") !== 7 || sandbox.ADI_keepLevel("ic") !== 6 || !sandbox.layers.e.milestones[12].done())
      fails.push("永恒里程碑2：仅 C 保留级别应提到 E(7)");
    if (sandbox.ADI_eResetLayers().indexOf("ch") >= 0) fails.push("里程碑2 后 E 重置不该清 C");
    p.e.times = new Decimal(4);
    if (sandbox.ADI_keepLevel("ic") !== 7 || !sandbox.layers.e.milestones[13].done())
      fails.push("永恒次数 4：IC 保留级别应提到 E(7)");
    if (sandbox.ADI_keepLevel("ctn") !== 6 || sandbox.ADI_eResetKeep("ctn").indexOf("upgrades") < 0)
      fails.push("永恒次数 4：Ctn 保留级别应提高到 I(6) 且 E 重置保留连续升级");
    if (sandbox.ADI_keepLevel("cu") !== 2) fails.push("永恒次数 4 不该提高 CU 保留级别");
    for (const id of ["cc", "ch", "ic"]) {
      if (sandbox.ADI_eResetLayers().indexOf(id) >= 0) fails.push("三个里程碑都达成后 E 重置不该清 " + id);
    }
    p.e.times = new Decimal(7);
    if (sandbox.ADI_keepLevel("cu") !== 2) fails.push("已删除连续升级保留级别提升到 E：7 次时 CU 保留级别应仍为基础 I(2)");
    if (!sandbox.layers.e.milestones[14]) fails.push("永恒次数 7 的里程碑节点应已删除");
    p.e.times = new Decimal(15);
    if (sandbox.ADI_keepLevel("iu") !== 7 || !sandbox.layers.e.milestones[15].done() ||
        sandbox.ADI_eResetKeep("inf").indexOf("upgrades") < 0)
      fails.push("永恒里程碑5：IU 保留级别应提到 E(7) 且 E 重置保留无限升级");
    p.e.times = emSnapTimes;
  }
  // 永恒里程碑 10/20/40（YG 2026-12-19）：AM/Ctn/I 三层里程碑数组保留级别提到 E(7)
  {
    var emSnap = { times: p.e.times, ms: p.e.milestones.slice() };
    p.e.milestones = [];
    p.e.times = new Decimal(0);
    // 基础保留级别：aMilestones=G(5)、ctnMilestones=Ctn(2)、infMilestones=I(6)
    if (sandbox.ADI_keepLevel("aMilestones") !== 5 || sandbox.ADI_keepLevel("ctnMilestones") !== 2 ||
        sandbox.ADI_keepLevel("infMilestones") !== 6)
      fails.push("永恒 0 次时 AM/Ctn/I 里程碑保留级别应为 G(5)/Ctn(2)/I(6)");
    if (sandbox.layers.e.milestones[19].done() || sandbox.layers.e.milestones[20].done() ||
        sandbox.layers.e.milestones[21].done())
      fails.push("永恒 0 次时 10/20/40 次里程碑不该达成");
    // 10 次：AM 里程碑保留级别 → E，I 级(6)重置不再清 a.milestones
    p.e.times = new Decimal(10);
    if (!sandbox.layers.e.milestones[19].done() || sandbox.layers.e.milestones[20].done())
      fails.push("永恒 10 次应达成里程碑19（AM 里程碑保留→E），不该达成 20");
    if (sandbox.ADI_keepLevel("aMilestones") !== 7) fails.push("永恒 10 次后 AM 里程碑保留级别应为 E(7)");
    if (sandbox.ADI_isResetBy("aMilestones", 6)) fails.push("AM 里程碑保留提到 E 后 I 级重置不该清");
    if (sandbox.ADI_eResetKeep("a").indexOf("milestones") < 0) fails.push("AM 里程碑保留提到 E 后 E 重置应保留 a.milestones");
    // 20 次：Ctn 里程碑保留级别 → E
    p.e.times = new Decimal(20);
    if (!sandbox.layers.e.milestones[20].done() || sandbox.layers.e.milestones[21].done())
      fails.push("永恒 20 次应达成里程碑20（Ctn 里程碑保留→E），不该达成 21");
    if (sandbox.ADI_keepLevel("ctnMilestones") !== 7) fails.push("永恒 20 次后 Ctn 里程碑保留级别应为 E(7)");
    if (sandbox.ADI_eResetKeep("ctn").indexOf("milestones") < 0) fails.push("Ctn 里程碑保留提到 E 后 E 重置应保留 ctn.milestones");
    // 40 次：I 里程碑保留级别 → E
    p.e.times = new Decimal(40);
    if (!sandbox.layers.e.milestones[21].done()) fails.push("永恒 40 次应达成里程碑21（I 里程碑保留→E）");
    if (sandbox.ADI_keepLevel("infMilestones") !== 7) fails.push("永恒 40 次后 I 里程碑保留级别应为 E(7)");
    if (sandbox.ADI_eResetKeep("inf").indexOf("milestones") < 0) fails.push("I 里程碑保留提到 E 后 E 重置应保留 inf.milestones");
    p.e.times = emSnap.times; p.e.milestones = emSnap.ms;
  }
  // 永恒次数达到 4（里程碑 id 13）：解锁被动连续次数（同 IU3.3 的 10%）；100 次里程碑已删除
  {
    var em13Snap = { times: p.e.times, ms: p.e.milestones.slice(), ct: p.ctn.times };
    p.e.milestones = [];
    p.e.times = new Decimal(3);
    if (sandbox.layers.e.milestones[13].done()) fails.push("永恒次数 3 不该达成里程碑13");
    if (sandbox.ADI_ctnPassiveOn()) fails.push("里程碑13 未达成不该解锁被动连续次数");
    p.e.times = new Decimal(4);
    if (!sandbox.layers.e.milestones[13].done()) fails.push("永恒次数 4 应达成里程碑13");
    if (sandbox.ADI_ctnPassiveOn()) fails.push("里程碑 done 但未登记时不应解锁（引擎按 hasMilestone）");
    p.e.milestones.push(13);
    if (!sandbox.ADI_ctnPassiveOn()) fails.push("里程碑13 登记后应解锁被动连续次数");
    var ctGain13 = sandbox.ADI_ctnTimesGain();
    var ctRate13 = ctGain13.times(0.1);
    if (sandbox.ADI_ctnTimesPassiveRate().sub(ctRate13).abs().gt(ctRate13.times(1e-12)))
      fails.push("被动连续次数应同 IU3.3：每秒获得本次可获连续次数的 10%");
    var ctBefore13 = sandbox.ADI_ctnTimes();
    sandbox.ADI_ctnPassiveTimes(2);
    if (!p.ctn.times.eq(ctBefore13.add(ctGain13.times(ctRate13).times(2))))
      fails.push("被动连续次数 2 秒入账应为 CTgain×系数×2，实为 " + p.ctn.times.toString());
    p.e.milestones = [];
    var ctLocked13 = sandbox.ADI_ctnTimes();
    sandbox.ADI_ctnPassiveTimes(5);
    if (!p.ctn.times.eq(ctLocked13)) fails.push("里程碑13 未登记时不该被动加连续次数");
    if (sandbox.layers.e.milestones[18]) fails.push("永恒次数 100 的里程碑应已删除");
    p.e.times = em13Snap.times; p.e.milestones = em13Snap.ms; p.ctn.times = em13Snap.ct;
  }
  // EP gain：IP=1e300 → 9^1=9；IP=1e600 → 9^2=81
  p.inf.points = new Decimal("1e300");
  if (!sandbox.ADI_eternityGain().sub(9).abs().lt(1e-9)) fails.push("EP gain(IP=1e300) 应为 9，实为 " + sandbox.ADI_eternityGain().toString());
  if (sandbox.ADI_canEternity() !== false) fails.push("IP=1e300 不该达到永恒门槛");
  p.inf.points = new Decimal("1e308");
  if (sandbox.ADI_canEternity() !== true) fails.push("IP=1e308 应达到永恒门槛");
  if (!sandbox.ADI_eternityGain().sub(new Decimal(9).pow(1.0266666666666666)).abs().div(9).lt(1e-9)) {
    fails.push("EP gain(IP=1e308) 应为 9^(308/300)");
  }
  // 永恒次数：初值 0、E 重置累加 +1、NG 清回 0
  if (!sandbox.ADI_eternityTimes().eq(0)) fails.push("永恒次数初值应为 0");
  p.e.times = new Decimal(5);
  p.ctn.points = new Decimal("1e50"); p.ctn.buyables[11] = new Decimal(2);
  p.inf.points = new Decimal("1e50"); p.inf.times = new Decimal(9);
  p.rep.points = new Decimal("1e50");
  p.a.buyables[11] = new Decimal(3);
  p.points = new Decimal("1e50");
  p.e.shards = new Decimal(7);
  // YG 2026-12-08：tdAmt 保留级别 I(6)，E 重置清链式生产累积、保留主动购买数
  if (sandbox.ADI_keepLevel("tdAmt") !== 6) fails.push("tdAmt 保留级别应为 I(6)，实为 " + sandbox.ADI_keepLevel("tdAmt"));
  const snapTdBuyE = {}, snapTdProdE = {};
  for (let i = 1; i <= 8; i++) {
    const tid = sandbox.ADI_tdBuyableId(i);
    snapTdBuyE[tid] = new Decimal(p.e.buyables[tid]);
    snapTdProdE[i] = new Decimal(p.e["tdProd" + i]);
    p.e.buyables[tid] = new Decimal(3);
    p.e["tdProd" + i] = new Decimal(7);
  }
  sandbox.ADI_onEternityPrestige();
  if (!p.e.shards.eq(0)) fails.push("E 级重置内容应清时间碎片，实为 " + p.e.shards.toString());
  for (let i = 1; i <= 8; i++) {
    const tid = sandbox.ADI_tdBuyableId(i);
    if (!p.e["tdProd" + i].eq(0)) fails.push("E 重置应清 TD 链式生产累积 tdProd" + i);
    if (!p.e.buyables[tid].eq(3)) fails.push("E 重置应保留 TD 主动购买数 buyables " + tid);
  }
  for (let i = 1; i <= 8; i++) {
    const tid = sandbox.ADI_tdBuyableId(i);
    p.e.buyables[tid] = snapTdBuyE[tid]; p.e["tdProd" + i] = snapTdProdE[i];
  }
  // Rep 的 startData 初值是 1（复制品数量初值），重置后回到 1 即为清干净
  if (!p.points.eq(0) || !p.ctn.points.eq(0) || !p.ctn.buyables[11].eq(0) ||
      !p.inf.points.eq(0) || !p.inf.times.eq(0) || !p.rep.points.eq(1) || !p.a.buyables[11].eq(0)) {
    fails.push("E 重置应清 I 及以下全部（a/ctn/inf/rep）");
  }
  if (!sandbox.ADI_eternityTimes().eq(6)) fails.push("E 重置后永恒次数应 5+1=6，实为 " + sandbox.ADI_eternityTimes().toString());
  p.ng.points = new Decimal(3);
  sandbox.ADI_doNGReset();
  if (!sandbox.ADI_ngPoints().eq(3)) fails.push("NG 重置不该清 NG 点");
  if (!sandbox.ADI_eternityTimes().eq(0)) fails.push("NG 应清永恒次数回初值 0，实为 " + sandbox.ADI_eternityTimes().toString());
  p.ng.points = new Decimal(0);
  p.ctn.points = new Decimal(0);
  for (let i = 1; i <= 4; i++) { p.ctn.buyables[10 + i] = new Decimal(0); p.ctn["res" + i] = new Decimal(0); }

  // TD 倍率 = MultpP^effPcs × EU2.2（YG 2026-12-07）：effPcs 0 时倍率 = 1；链式产出不进指数
  {
    var tdMultp = [3, 4, 5, 6, 7, 8, 9, 10];
    var tdSnap = { buy: {}, prod: {}, eu: p.e.upgrades.slice(), er1: p.ert1.upgrades.slice(), er2: p.ert2.upgrades.slice(),
      ec: p.ec.activeChallenge, dlt: p.dlt.activeChallenge, peakTs: p.ec.peakTsMult };
    for (var ti = 1; ti <= 8; ti++) {
      var tid = sandbox.ADI_tdBuyableId(ti);
      tdSnap.buy[tid] = p.e.buyables[tid]; tdSnap.prod[ti] = p.e["tdProd" + ti];
      p.e.buyables[tid] = new Decimal(0); p.e["tdProd" + ti] = new Decimal(0);
    }
    p.e.upgrades = []; p.ert1.upgrades = []; p.ert2.upgrades = [];
    p.ec.activeChallenge = null; p.dlt.activeChallenge = null; p.ec.peakTsMult = new Decimal(0);
    // 数量 0：MultpP^0 = 1（EU2.2 未买中性值 1）
    for (var ti = 1; ti <= 8; ti++) {
      if (!sandbox.ADI_tdMult(ti).eq(1)) fails.push("T" + ti + "D 数量0时倍率应为1，实为 " + sandbox.ADI_tdMult(ti).toString());
    }
    // 数量 1：倍率 = MultpP；数量 2：倍率 = MultpP^2
    for (var n = 1; n <= 2; n++) {
      for (var ti = 1; ti <= 8; ti++) p.e.buyables[sandbox.ADI_tdBuyableId(ti)] = new Decimal(n);
      for (var ti = 1; ti <= 8; ti++) {
        var want = new Decimal(tdMultp[ti - 1]).pow(n);
        if (!sandbox.ADI_tdMult(ti).sub(want).abs().div(want).lt(1e-12))
          fails.push("T" + ti + "D 数量" + n + "时倍率应为 MultpP^" + n + "=" + want.toString() + "，实为 " + sandbox.ADI_tdMult(ti).toString());
      }
    }
    // 链式产出不进指数：主动购买 0、tdProd=2 时倍率仍 = 1（只有 effPcs 决定指数）
    for (var ti = 1; ti <= 8; ti++) { p.e.buyables[sandbox.ADI_tdBuyableId(ti)] = new Decimal(0); p.e["tdProd" + ti] = new Decimal(2); }
    for (var ti = 1; ti <= 8; ti++) {
      if (!sandbox.ADI_tdMult(ti).eq(1)) fails.push("T" + ti + "D 链式产出不该影响倍率（effPcs=0 应=1），实为 " + sandbox.ADI_tdMult(ti).toString());
    }
    // 恢复快照
    for (var ti = 1; ti <= 8; ti++) { var tid = sandbox.ADI_tdBuyableId(ti); p.e.buyables[tid] = tdSnap.buy[tid]; p.e["tdProd" + ti] = tdSnap.prod[ti]; }
    p.e.upgrades = tdSnap.eu; p.ert1.upgrades = tdSnap.er1; p.ert2.upgrades = tdSnap.er2;
    p.ec.activeChallenge = tdSnap.ec; p.dlt.activeChallenge = tdSnap.dlt; p.ec.peakTsMult = tdSnap.peakTs;
  }
