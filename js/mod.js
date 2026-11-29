// ADI-Tree-by-LSP（TMT 2.7 引擎，含 break_eternity 大数）
// 铁律：所有数值 / 公式由 YG 指定。这里不放任何「平衡参数」，也不从旧项目照抄数值。
// 本文件只管 mod 级配置、文件加载顺序、版本号；机制常量与计算函数在 js/layers/core.js。

const modInfo = {
	name: "ADI-Tree-by-LSP",
	id: "adi-tree-by-lsp",   // localStorage 存档 key；与旧项目（lsps-adi-tree）完全隔离
	author: "LSP",
	pointsName: "反物质",
	// 加载顺序不能乱：core（常量+函数）→ ui-text（说明页文字）→ side（侧边栏层）
	// → 按树行 row1/row2/row3 → tree.js 最后
	modFiles: [
		"layers/core.js",
		"layers/ui-text.js",
		"layers/side.js",
		"layers/row1.js",
		"layers/row2.js",
		"layers/row3.js",
		"tree.js",
	],

	discordName: "",
	discordLink: "",
	initialStartPoints: new Decimal(10),
	offlineLimit: 1,
}

let VERSION = {
	// 与 git tag 同步；YG 未指定版本号时每次对话只递增最后一位
	num: "0.1.70",
	name: "ADI-Tree-by-LSP",
}

let changelog = `<h1>更新日志</h1><br>
	<h3>v0.1.70</h3><br>
		- DB / TB / G 价格公式改为 Startcost + Basecost×pcs + (ScaleBase×pcs)^2；参数 DB 2/1.25/0.2、TB 3/2/0.4、G 5.05/4.25/0.75。<br>
	<h3>v0.1.69</h3><br>
		- C8C：献祭重置所有维度（A1D–A8D 购买次数 + 生产累积全清），倍率仍为 当前 × 获得。<br>
		- 任何挑战中（普通 / 无限）进行无限重置都不获得 IP；重置本身照常执行。<br>
		- 每个无限挑战完成数视为 2 个额外普通挑战完成数（IU2.2）。<br>
		- 常量：星系价格 4.5/3.5→4.25/3.75；PU0.2 指数 0.5→0.75。<br>
	<h3>v0.1.68</h3><br>
		- 修复：免费模式下 AD / Tickspeed 按钮价格改为与实际购买同源（原先多显示一级）。<br>
		- TB 第二效果指数 0.5 → 0.75（系数 10 不变）。<br>
	<h3>v0.1.67</h3><br>
		- 星系价格 Startcost 5→4.5 / Basecost 3→3.5。<br>
		- TB 第二效果 12×TB^0.75 → 10×TB^0.5（C12C 的 −6 不变）。<br>
		- IPB1.1 效果 0.5/0.25→0.25/0.5、价格改 6^(1+costPcs)；IPB1.2 效果 0.25/0.5→0.1/0.75。<br>
	<h3>v0.1.66</h3><br>
		- 修复：DB 重置后不再重复弹「里程碑达成」窗（本层重置保留里程碑数组）。<br>
		- 修复：一键买满恢复；免费=只免花费、不免价格门槛——反物质不足时按钮变灰、买满停在买得起的最高等级。<br>
	<h3>v0.1.65</h3><br>
		- 免费购买里程碑改为「达成一次即锁存」：AM 免费在无限重置 / NG 重置后失效，ID 免费只在 NG 重置后失效（本层重置不失效）。<br>
		- 免费模式下 AD/Ts 按钮价格改为显示当前购买数 +1 对应的价格。<br>
		- 复制品两条升级价格分母 (pcs÷10) 改为 (pcs÷8)。<br>
	<h3>v0.1.64</h3><br>
		- 同步常量：AD 各维 Basescale 2/3/4/5/6/7/8/9→3/4/6/9/13/18/24/31、价格分母 ÷10→÷8、Tkspd Basescale 2.5→3、PU0.1 系数 0.25/3/0.15→0.2/2/0.05。<br>
		- 反物质 >1.79e308 后 AD/Ts 按钮价格改为显示「下次买满会跳到的等级」的价格。<br>
		- IP >1e1000 后买 ID 不消耗 IP；免费购买效果做成里程碑（a 层 AM 免费 / inf 层 ID 免费）。<br>
	<h3>v0.1.63</h3><br>
		- AD / Tickspeed / ID 价格 Basescale 指数的 (pcs/5) 改为 (pcs/10)，即 Basescale^((pcs/10)^2)。<br>
	<h3>v0.1.62</h3><br>
		- Geffect1 改为 0.015 × (1+G)^1.5（G=0 时也有 0.015 加成）；C11B 的系数 +0.01 不变。<br>
		- 同步 YG 未提交的 PU0.1 数值：系数 0.2→0.25、指数 2→3、全体项系数 0.05→0.15（公式数值优先）。<br>
	<h3>v0.1.61</h3><br>
		- 星系第一效果系数 0.01→0.02（C11B 的 +0.01 奖励不变）。<br>
	<h3>v0.1.60</h3><br>
		- IU1.1 效果改为 (log10(10 + 4×游玩分钟数))^2。<br>
	<h3>v0.1.59</h3><br>
		- 复制品数量下限改为 1；ID 价格指数 ^1.7→^2；新增 NG1 开局存档（PU0.1 / PU1.1，最高反物质 1e400，游玩 1h）。<br>
	<h3>v0.1.58</h3><br>
		- 免费购买改为一次跳到当前反物质能买得起的最高 AD / Tickspeed 等级（二分求上限，不逐单位循环）；价格函数支持对假设等级求价。<br>
	<h3>v0.1.57</h3><br>
		- 反物质超过 1.79e308 后购买 AD / Tickspeed 不扣反物质（等于门槛仍扣）。自动化买满优化：买不起提前跳过、单次购买价格只算一次、每 tick 末尾只刷一次 tmp。<br>
	<h3>v0.1.56</h3><br>
		- AD / Tickspeed 价格 Basescale^((costpcs÷5)^1.7) 的指数改 ^2；DB / TB / G 的 ScaleBase ×2（0.05→0.1 / 0.1→0.2 / 0.2→0.4）。ID 价格仍为 ^1.7。<br>
	<h3>v0.1.55</h3><br>
		- 自动化提效：A1D–A8D / Tickspeed 买满改为每帧；重置类 / DS / ID 检查间隔 0.25s→0.05s；DB/TB/G 同时可买时按 G > TB > DB 顺序各自买满。<br>
	<h3>v0.1.54</h3><br>
		- Nerf1.1 改为 AD Basecost ×(5×2^序号)^(0.5+0.5NG)、Tickspeed Basecost ×3^(0.5+0.5NG)；同步公式说明与测试断言。<br>
	<h3>v0.1.53</h3><br>
		- IC1B 改为 ID倍率 ×log10(Tickspeed 效果)；Nerf1.1 改 AD Basecost ×(3×5^序号)^(1+0.5NG)、Tickspeed Basecost ×4^(1+0.5NG)；TB 系数 8→4 / 20→12、C12C −15→−6、IU1.3 +2→+1；同步 YG 新 IU 价格，9 张 IU 卡显示实际效果值。<br>
	<h3>v0.1.52</h3><br>
		- 维度提升（DB）不再重置 TB：保留 DB / TB / 星系次数与 dsCount；sim 加 TB 保留断言。<br>
	<h3>v0.1.51</h3><br>
		- C13 被动 IP 归为自动化（开关开启即生效、跨 NG），无限次数增加才是挑战奖励。<br>
		- 无限挑战 IC1–IC8 实装：目标 1e(308×n²)；进行中限制与完成奖励按 YG 数值接入；自动 I1D–I8D / 自动 DS 加入自动化页（共 22 个开关）。<br>
	<h3>v0.1.50</h3><br>
		- 自动化层实装：C1–C13 完成时永久解锁对应开关（player.auto.owned），开关在自动化页显示并可随时开/关；auto 层加入 NG 保留层，已解锁自动化永久保留、挑战倍率奖励仍随 NG 失效。<br>
	<h3>v0.1.49</h3><br>
		- 同步 YG 改动：C2B 的 G 系数 1.5→0.5；NG / PU / AM / 无限 / 挑战说明页文案精简，挑战目标文案去空格；NG 里程碑文案补上 TB。<br>
	<h3>v0.1.48</h3><br>
		- 所有三段式加减段显式初值：有加减项从 0 起算、无加减项从 1 起算，乘除段统一从初值继续乘/除；数值不变。挑战卡 220→200px（高 300→280px）。<br>
	<h3>v0.1.47</h3><br>
		- 星系 Geffect1 的 C11B 系数 +0.01、TB 第一效果的 IU1.3 系数 +2（以及第二效果 C12C 系数 −15）移到三段式的加减段；数值不变。<br>
	<h3>v0.1.46</h3><br>
		- C10C 改为 ADcost ÷ DBMult²（原「以 ^2 降价」取消）；挑战 ID 改为 3+3+3+3+1（c12=43、c13=51）并迁移旧存档；挑战卡宽 300→220px，每行 3 个。<br>
	<h3>v0.1.45</h3><br>
		- core.js 加定位索引：17 个 @@ 章节锚点 + 挑战 CnC/CnB 效果函数索引；只加注释、不改代码顺序。<br>
	<h3>v0.1.44</h3><br>
		- 清理代码注释与 HANDOFF 中的加入时间/版本标注与已废弃公式说明，只保留现行规则。<br>
	<h3>v0.1.43</h3><br>
		- C1C / C7C 数量口径改按效果 pcs（effPcs）：A1D 数量 = (pcs×0.5)^0.5，奇数维度数量 = (pcs×0.5)^0.75；sim 断言与界面说明同步。<br>
	<h3>v0.1.42</h3><br>
		- 普通挑战 C1–C13 实装：13 张挑战卡（目标 1.79e308 反物质），进出做 fullReset（不给 IP / 无限次数）；完成数驱动自动购买与各项永久奖励。<br>
		- CnC：数量/效果数打折、倍率 ÷3^序号、买后倍率 0.1% 每秒 +0.1%、MultpP^0.75、costPcs ×1.25、A7D/A8D ×0、奇数维度链式、DB/星系失效、Ts 减半、TB 系数 −15、IU 全失效等。<br>
		- CnB：AD Startcost ÷4^完成数、倍率 ×(1+DB×0.1+TB×0.25+G×0.5)^2、自动 A1D–A8D/Ts/DB/G/TB、C13B 被动 IP 与无限次数获取（DB 峰值^0.75）。<br>
		- Rep 倍率按 YG 改动同步为 (lg(10+Rep))^3；sim 加 C1–C13 断言；三关与浏览器实测通过。<br>
	<h3>v0.1.41</h3><br>
		- 复制品 Rep 实装（数值照旧版 v0.1.20、写法按新版四类口径+三段式）：初值 1，两条升级花 IP；间隔 2×(1+0.01×lg(1+Rep))×2^(lg(1+Rep)/500)×0.95^pcs，能力 1+pcs/100，每间隔秒数量×能力。<br>
		- 价格 RepU1 = 10^(50+20×pcs+(pcs÷10)^2)、RepU2 = 10^(50+10×pcs+0.2×(pcs÷10)^1.5)；Rep 倍率 (lg(10+Rep))^3 接进 ID 倍率（YG 2026-11-28 改；原 (1+lg(1+Rep))^3 已废）。<br>
		- 无限重置清 Rep 数量与计时、等级保留；IC6/IC7 分支因 IC 层占位暂不接。sim 加价格/间隔/能力/倍率/tick/购买/重置断言；三关与浏览器实测通过。<br>
	<h3>v0.1.40</h3><br>
		- 无限维度产量按 YG 定：「效果就是 IDMult」，删除旧版 ADL_prodFactor() 带来的固定 ×2.5；产量 = amt × IDMult（仍不吃 Tickspeed）。<br>
		- 界面 tooltip「效果 = IDMult = MultpP^effPcs」、主页/说明/文档同步；sim 链式生产断言按新值重算。<br>
	<h3>v0.1.39</h3><br>
		- 删除写法自检里的「变化项不许包函数」命名禁令；只保留三段顺序与「有底数的幂全归乘除」检查。<br>
		- 无限层 inf 改 type:"normal"：原生 prestige-button → doReset("inf")；getResetGain/getNextAt/canReset/baseAmount + onPrestige（范围）+ resetsNothing，IP 入账交给引擎 addPoints；ADL_doInfReset 只做转发。<br>
		- 无限次数收益 ADL_infTimesGain() 改三段式（当前仍固定 1，为后续次数获取升级留位）。<br>
		- 无限页重排：ID1–ID8 改 4 行 2 列；IPB1.1–1.3 放大竖排、与 ID 平行；9 个 IU 移到下方。<br>
	<h3>v0.1.38</h3><br>
		- 9 个无限升级 IU1.1–3.3：固定价格、一次性买断（原生 upgrades，花 IP）；新增「无限次数」player.inf.times，每次无限重置 +1，IU3.3 还会每秒自动加 1%。<br>
		- 效果：IU1.1 AD倍率×log10(10+游玩分钟)；IU1.2 AD价÷(1+无限次数)^2；IU1.3 TB第一系数+2；IU2.1 AD effPcs+log10(1+无限次数)；IU2.2 Tkspd×2^完成挑战数；IU2.3 AD倍率×IP^0.1×log10(100+IP)；IU3.1 TS价÷log10(100+AM)^2；IU3.2 DB/TB/G Startcost−1.5；IU3.3 每秒自动次数。<br>
		- 挑战层仍是占位（完成挑战数=0）、IU3.3 的「本次可获无限次数」暂固定 1；sim 加九项效果/接入/次数断言。<br>
	<h3>v0.1.37</h3><br>
		- 无限升级 IPB1.1–1.3：花 IP 买，效果分别抬 DBMult 底数 ×(1+0.5×effPcs^0.25)、ADMult 底数 ×(1+0.25×effPcs^0.5)、IP gain ×2^effPcs。<br>
		- 价格：IPB1.1 = (1+costPcs)^(1+costPcs^0.75)、IPB1.2 = 10^(costPcs²)、IPB1.3 = 16^(costPcs^1.1)。<br>
		- 数值按 YG 给定；公式按新版四类口径 + 三段式；sim 加效果/价格/购买/三处接入断言。<br>
	<h3>v0.1.36</h3><br>
		- 无限维度 ID1–ID8 实装：数值照旧版 v0.1.20（multpP 15..50、start/base/scale 逐维给定），写法按新版四类口径 + 三段式。<br>
		- 价格 = Startcost × Basecost^pricePcs × Basescale^((pricePcs/5)^1.7)；效果 = IDMult = MultpP^effPcs；产量 = amt × IDMult（不吃 Tickspeed）。<br>
		- 链式生产 ID8→…→ID1→Infinity Power；AD 倍率 × max(1,power)^4；无限重置时等级保留、数量回到价格次数、power 清零。<br>
		- Rep / IC 相关倍率因子暂不接（对应层仍是占位）；sim 加逐维数值/价格/倍率/生产/购买/重置断言。<br>
	<h3>v0.1.35</h3><br>
		- 无限重置门槛落地：当前反物质 ≥ 1.79e308 才能重置（此前无条件）。<br>
		- IP 公式与重置范围不变：IP = 10^(log10(当前反物质) ÷ (300 + 20×NG点))；完全重置 AM 层，不重置挑战层。<br>
	<h3>v0.1.34</h3><br>
		- NG 重置门槛改为「已购买 PU 数 ≥ 需求数」：需求初值 = 当前已解锁 PU 数，每次 NG 后 += 本次新解锁的 PU 数（NG1 解锁 2 个 → 需求 2→4）。<br>
		- 价格待定的 PU 计入需求（YG 指定）——PU1.1/PU1.2 给价格前会卡住第二次 NG；NG 页与按钮改显示「已购 X / 需求 Y」。<br>
	<h3>v0.1.33</h3><br>
		- AM 层重置改用引擎原生 keep 语义：layerDataReset("a", ["buyables","dsCount"]) 保留全部已达成购买次数，再用原生 setBuyableAmount 清掉本次不该留的项；无限 IP 入账改用原生 addPoints。<br>
		- NG 层改为 type:"static"：NG 点 = 本层原生资源 player.ng.points，+1 由引擎 doReset("ng") 入账；范围重置挂 onPrestige，按钮换成原生 prestige-button；旧存档 ngPoints 自动迁移。<br>
		- 同步已有公式改动的文本与自测：DS 除数 7、TB 指数 0.75。<br>
	<h3>v0.1.32</h3><br>
		- 按「有底数的幂都归乘除」定稿：DBMult 2.5^effpcs、Geffect2 1.01^G、DS (log10÷10)^2、PU0.2 (log10)^0.5、IP 10^(…)、Nerf1.1 的幂全部移入乘除步（数值不变）。<br>
		- DB / 星系 / TB 价格里的 (1 + Scalebase×costpcs)^2 是加数内部构成 → 整条价格归加减步。<br>
		- 结果：所有「第三步：乘方」都空着（乘方步只留给「没有底数、对最终结果生效」的乘方，当前项目没有）。sim 自检改为全文件扫描：乘方标记之后不得出现幂。<br>
	<h3>v0.1.31</h3><br>
		- 按 YG 的纠正再归位：<b>MultpP^effpcs 与 Tkspd_upg_effect^effpcs 都是「来源倍率的幂」，归入乘除步</b>（ADMult / Tkspd 效果本身没有对最终结果的乘方，乘方步留空）。数值不变。<br>
		- sim 写法自检扩展到 8 个 ADMult 与 ADL_tsMult：第三步里不得出现幂运算，且乘除步必须含该幂。<br>
	<h3>v0.1.30</h3><br>
		- 按「作用域归位」重排：乘方作用于某个乘除来源时归<b>乘除</b>步，只有「对最终结果的乘方」留在乘方步（数值全部不变）。<br>
		- 价格（8 个维度 + Tkspd）的 Basecost^pcs / Basescale^(…) 全部移到乘除步，乘方步留空；PU0.1 的 (…)²、TB 的 20×TB^0.5、Geffect1 的 0.01×G^1.25 同样归乘除。<br>
		- sim 增加源码级自检：这些函数的「第三步」里不得出现幂运算。<br>
	<h3>v0.1.29</h3><br>
		- 按 YG 的解释重排 ADMult：<b>乘方步只放「对整个 ADMult 的乘方」= MultpP^effpcs</b>；DBMult / PU0.1 / PU0.2 / DSMult 全部归入<b>乘除步</b>连乘（数值不变，乘法可交换）。<br>
		- sim 增加源码级自检：ADMult 里 .pow( 只允许出现一次，且必须是 _MultpP.pow(effpcs)。<br>
	<h3>v0.1.28</h3><br>
		- 新增 <b>TB（Tickspeed Boost / 计数频率强化）</b>：花 A8D 购买，按钮排在 DB 与星系之间。<br>
		- 解锁条件：<b>1 NG 点里程碑</b>；价格 = 2 + 2×costpcs + (1 + 0.1×costpcs)^2。<br>
		- 重置 <b>DB 及 DB 之前</b>的一切（维度 / Tkspd / DS / DB / 反物质），保留 TB 与星系；<b>星系会重置 TB</b>。<br>
		- 没有 MultpP；效果加在 Tkspd 的有效购买数上：第一效果 +8×TB，第二效果 +20×TB^0.5，按钮显示总效果。<br>
	<h3>v0.1.27</h3><br>
		- 无限（I）层实装：重置<b>反物质层（AM）的所有内容</b>（维度购买次数与生产累积、Tkspd、DS、DB、星系、反物质归 0），<b>不重置挑战层</b>。<br>
		- IP 收益 = 10^(log10(当前反物质) ÷ (300 + 20 × NG点))，即 Nerf1.2 的公式（NG 点越多 IP 越少）。<br>
		- 无限层在「1 NG 点」里程碑后显示；门槛 YG 尚未给定，目前无条件可重置；IP 存在 player.inf.points，NG 会把它清掉。<br>
	<h3>v0.1.26</h3><br>
		- 永久升级重新编号（只改显示名，存档不动）：PU1.1/1.2 → <b>PU0.1/0.2</b>，PU2.1/2.2 → <b>PU1.1/1.2</b>。<br>
		- <b>Nerf1.1</b> 生效：AD 的 Basecost × (2 + 序号²)^(1 + NG点) —— 1 NG 点后所有维度变贵。<br>
		- <b>Nerf1.2</b> 生效：IP gain = 10^(log10(当前反物质) ÷ (300 + 20 × NG点)) —— 分母随 NG 点变大，IP 变少（无限层实装后接上）。<br>
	<h3>v0.1.25</h3><br>
		- NG 门槛实装：<b>已购买当前所有 PU</b> 才能 NG；价格待定的 PU 不计入门槛（避免死锁），NG 页会写出还差哪几个。<br>
		- NG 里程碑上线：<b>1 NG 点</b> → 无限 / 复制品 / 无限挑战 三层开始显示，Nerf1.1、Nerf1.2 开始生效，PU2.1、PU2.2 开始显示。<br>
		- Nerf1.1 / Nerf1.2 与 PU2.1 / PU2.2 先做占位（效果/价格待 YG 给定），Nerf 现为 ×1 且未挂载到任何公式。<br>
	<h3>v0.1.24</h3><br>
		- 新游戏（NG）层实装：每次 NG 重置 <b>+1 NG 点</b>；重置 stat / pu / ng 之外的所有层级（反物质全部内容、挑战、无限、复制品、无限挑战、自动化），反物质归 0 由保底补回。<br>
		- 保留项：游玩时间、历史最高反物质、已买的 PU、NG 点；NG 点存在 player.ng.ngPoints，任何重置都不减少。<br>
		- NG 点的用途与重置门槛 YG 尚未给定——目前只累计显示、无条件可点。<br>
	<h3>v0.1.23</h3><br>
		- Tickspeed 按钮新增一行「每个有效购买数 ×Tkspd_upg_effect」，悬停提示同步说明每级倍率。<br>
		- PU1.2 效果改为 (log10(历史最高反物质))^0.5（原来直接取 log10）。<br>
	<h3>v0.1.22</h3><br>
		- 新增 <code>tools/gates.ps1</code>：一条命令跑完验证三关（语法 / sim / 重灌单文件版 / 浏览器），自动定位本机 node 与 python。<br>
		- 本机 PATH 没有 node / python / git，HANDOFF 记下绝对路径与「WindowsApps 空壳别名」这个坑。<br>
		- HANDOFF 另记一条环境坑：本机 360 主动防御会让 git 在旧目录对象上写 .git 时报 Permission denied，恢复办法见 HANDOFF 6.5 第 20 条。<br>
		- 机制、数值、界面文案与 v0.1.21 完全一致（纯工具链版本）。<br>
	<h3>v0.1.21</h3><br>
		- PU1.1 追加一项：(1 + 0.05 × 同种维度的总有效购买数)——目前 = 8 个反物质维度的 effpcs 之和。<br>
		- 调整各层配色：AM 浅绿、C 更浅的绿、I 土黄、IC 更浅的土黄、Rep 天蓝、PU 灰、NG 白。<br>
	<h3>v0.1.20</h3><br>
		- 永久升级 PU1.1（1e67 反物质）：所有维度倍率 ×(1 + 0.2 × 自己的 effpcs)^2。<br>
		- 永久升级 PU1.2（1.79e308 反物质）：所有反物质维度倍率 × log10(历史最高反物质)，倍率显示在按钮上。<br>
		- 新增 player.maxPoints（历史最高反物质）；它和游玩时间永不重置，统计页已标出。<br>
	<h3>v0.1.19</h3><br>
		- 新增测试工具「游戏倍速」：统计页 8 档按钮（1–1000）+ 快捷键 [ 减速 / ] 加速 / 0 复位，走引擎原生 devSpeed。<br>
		- 反物质页在倍速 ≠ 1 时显示「测试倍速 ×N」提示；统计说明页补原理与注意事项。<br>
	<h3>v0.1.18</h3><br>
		- 快捷键 M = 一键买满（引擎原生 hotkeys，输入框内不会触发）。<br>
		- 修正星系卡提示里过期的「反物质保留」文字。<br>
		- HANDOFF 新增「数值 / 公式 / 文本位置索引」，方便手动调平衡与改文案。<br>
<h3>v0.1.17</h3><br>
		- 新增「一键买满」：用引擎 buyMaxBuyable 把 8 个维度和 Tkspd 各买到买不起为止。<br>
		- 反物质页重排：Tkspd 加宽独立一行（右侧一键买满），8 个维度 4×2，DS/DB/星系隔开单独一行。<br>
<h3>v0.1.16</h3><br>
		- 星系也重置反物质（归 0，由保底补回）。<br>
		- DB 与星系的重置改用引擎原生 layerDataReset（保留 DB/星系次数与献祭次数）；附全量原生函数审查表。<br>
<h3>v0.1.15</h3><br>
		- 新机制：星系 G —— 花 A8D，重置所有维度/Tkspd/DS/DB（反物质保留）。<br>
		- Geffect1 = 0.01×G^1.25，Geffect2 = 1.01^G；Tkspd_upg_effect = (1.13 + Geffect1) × Geffect2。<br>
		- Tkspd 效果由 1.13^effpcs 改为 Tkspd_upg_effect^effpcs（G=0 时数值不变）。<br>
<h3>v0.1.14</h3><br>
		- DB 改为花费 A8D（不是反物质），线性项与平方项统一用价格购买数 costpcs。<br>
		- DB 也重置 DSMult（归 1）；反物质归 0。<br>
		- 新增保底：没有 A1D 又买不起 A1D 时，自动把反物质补到 1 个 A1D 的价格。<br>
<h3>v0.1.13</h3><br>
		- 新机制：维度提升 DB —— 重置所有维度/Tkspd/反物质（反物质回 10），DBMult = 2.5^effpcs 乘在所有维度倍率上。<br>
		- DBcost = 1 + 1.2×costpcs + (1 + 0.05×pcs)^2；DB 次数保留、DSMult 保留。<br>
<h3>v0.1.12</h3><br>
		- 维度献祭改为只清 A1D–A7D 的生产累积，购买次数保留（价格不回落，数量降到有效购买数）。<br>
		- 献祭按钮文案简化：只显示本次倍率与当前倍率，条件不满足时不可点。<br>
	<h3>v0.1.11</h3><br>
		- 新机制：维度献祭 DS —— 清 A1D–A7D 数量，获得 DSMult = (log10(A1D数量) ÷ 10)^2，乘在 A8D 倍率上。<br>
		- DS 条件：有 A8D 且本次倍率高于上次；存档 player.a.dsMult（初值 1）/ dsCount。<br>
	<h3>v0.1.10</h3><br>
		- 数量口径定案：A[n]D数量 = effpcs + 上一维度生产出来的数量；数量不再单独存储（生产累积存 prod1–8），买维度只涨购买次数。<br>
	<h3>v0.1.9</h3><br>
		- 维度倍率 ADMult = MultpP^effpcs；产量 = 数量 × ADMult × Tkspd。<br>
		- 计数频率实装：MultpP 1.13 / 价格 1 × 20^costpcs × 2.5^((costpcs÷5)^1.7)，效果 1.13^effpcs。<br>
	<h3>v0.1.8</h3><br>
		- 维度价格实装：A[n]Dcost = Startcost × Basecost^costpcs × Basescale^((costpcs ÷ 5)^1.7)。<br>
		- 每维的 MultpP / Startcost / Basecost / Basescale 与价格函数各自单列（A1D–A8D 共 8 组），不共用参数表。<br>
	<h3>v0.1.7</h3><br>
		- 反物质层实装结构：8 个反物质维度（A1D–A8D）+ 计数频率（Tkspd）。<br>
		- 产量：A1D→反物质，A(n)D→A(n−1)D，8 个维度都 × Tkspd；数量存 amt1…amt8。<br>
		- 价格与 Tkspd 效果数值待定：未给时按钮禁用、显示「待定」。<br>
	<h3>v0.1.6</h3><br>
		- 定稿：② effPcs / ③ pricePcs 保留取值函数（YG 允许自造），变化项一律写在函数体内，按「先加减 → 后乘除 → 再乘方」三段写；升级效果同规则。<br>
		- sim 增加写法自检：禁止把变化项包成 xxxBonus / xxxReduction，三段标记缺失即报。<br>
	<h3>v0.1.5</h3><br>
		- 运算顺序定死：先加减 → 后乘除 → 最后乘方（升级效果同规则）。<br>
		- 变化项不再包函数：删掉 ADL_effPcsBonus / ADL_pricePcsReduction，算式直接写进 ADL_effPcs / ADL_pricePcs 的函数体。<br>
	<h3>v0.1.4</h3><br>
		- 查证 TMT 原生能力：购买次数改用原生 getBuyableAmount；数量口径文档补「原生对应」表。<br>
		- sim 补 getBuyableAmount / setBuyableAmount / addBuyables / updateBuyableTemp 四个 shim。<br>
	<h3>v0.1.3</h3><br>
		- 四类数量定口径：购买次数（pcs）/ 有效购买数（effPcs）/ 价格购买数（pricePcs）/ 数量（amt）。<br>
		- 价格只读 pricePcs、效果只读 effPcs、生产只读 amt；<br>
	<h3>v0.1.2</h3><br>
		- 树层：第 1 行 反物质（AM）/ 挑战（C）；第 2 行 无限（I）/ 复制品（Rep）/ 无限挑战（IC）。<br>
		- 五层均为页面骨架（占位说明），机制与数值待定；树连线 AM→C、AM→I、I→Rep、Rep→IC。<br>
	<h3>v0.1.1</h3><br>
		- 项目定名 <b>ADI-Tree-by-LSP</b>（modInfo.name / VERSION.name / 存档 key 同步）。<br>
		- 侧边栏四层：统计（Stat）/ 自动化（Auto）/ 新游戏（NG）/ 永久升级（PU），均为页面骨架，内容待定。<br>
	<h3>v0.1.0</h3><br>
		- 重建骨架：内嵌 TMT 2.7 引擎、层文件结构（core / ui-text / row1-3 / tree）、无头模拟、单文件版构建脚本。<br>
		- 尚无任何机制内容——数值与公式等 YG 给定后填入。`

let winText = `待 YG 给定。`

// 副作用函数清单：不在引擎 activeFunctions 白名单里的函数必须登记在此，否则会被每 tick 误调
var doNotCallTheseFunctionsEveryTick = []

function getStartPoints() {
	return new Decimal(modInfo.initialStartPoints)
}

function canGenPoints() {
	return true
}

// 主资源产量。由 core.js 提供 ADL_pointGen()；未实现时返回 0（骨架阶段不产出）
function getPointGen() {
	if (typeof ADL_pointGen !== "function") return new Decimal(0)
	return ADL_pointGen()
}

function addedPlayerData() {
	// player 根字段（不属于任何层 → 任何 layerDataReset 都不会清）
	// maxPoints = 历史最高反物质：PU1.2 的效果读它，统计页展示它；只涨不跌
	// ⚠️ 要写成 Decimal，getStartPlayer → fixSave → fixData 才会在读档时把字符串转回 Decimal
	return {
		maxPoints: new Decimal(0),
		// 免费购买里程碑的达成标记：一旦达成一次就锁存（跨本层重置保留），只在更高层重置时清除。
		// adAmFree：a 层「反物质 > 1.79e308 → AD/Ts 免费」，在 inf 无限重置 / NG 重置时清。
		// adIdFree：inf 层「IP > 1e1000 → ID 免费」，只在 NG 重置时清。
		adAmFree: false,
		adIdFree: false,
	}
}

var displayThings = []

function isEndgame() {
	return false
}

var backgroundStyle = {}

function maxTickLength() {
	return 3600
}

// 旧存档迁移：机制逐批实装后再按需写（每次改存档结构时记得在这里补迁移）
function fixOldSave(oldVersion) {
	// v0.1.33：NG 点从自定义字段 player.ng.ngPoints 迁到 ng 层原生资源 player.ng.points。
	// 新存档的 startData 已有 points；旧存档只有 ngPoints → 搬过去并删旧字段，避免两处并存。
	if (player && player.ng) {
		if (player.ng.points === undefined && player.ng.ngPoints !== undefined) {
			player.ng.points = new Decimal(player.ng.ngPoints)
		}
		delete player.ng.ngPoints
	}
	// 挑战 ID 改为 3+3+3+3+1：旧 51(c12)→43，旧 52(c13)→51
	if (player && player.ch && player.ch.challenges) {
		const c = player.ch.challenges
		if (c[51] !== undefined && c[43] === undefined) { c[43] = c[51]; delete c[51] }
		if (c[52] !== undefined) { if (c[51] === undefined) c[51] = c[52]; delete c[52] }
		if (player.ch.activeChallenge === 51) player.ch.activeChallenge = 43
		else if (player.ch.activeChallenge === 52) player.ch.activeChallenge = 51
	}
}
