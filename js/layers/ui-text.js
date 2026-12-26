/* ui-text.js —— 各层「说明」页公式文字（modFiles 第 2 项，层定义 tabFormat 引用）
 * 统一结构：「维度」「Buyable」「升级」公式；挑战页另附「挑战内容与奖励」，其他页保留非公式说明。
 * 维度：costPcs / effPcs / Mult / Cost / amt；Buyable：costPcs / effPcs / 效果 / Cost。
 * 公式中的 C/IC/CC/EC/PU/NG/Nerf/IU/EU/ER/EPB/IPB/RepU/CPB/CU/DltU/dtB 等均为对应升级、挑战、研究或购买项简称。
 */
const ADI_NOTE_PRE_STYLE = "white-space:pre-wrap;overflow-wrap:break-word;text-align:left;font-family:Consolas,Monaco,monospace;font-size:15px;line-height:1.45;margin:0;padding:0;";

function ADI_noteBox(lines, preStyle) {
	return '<div class="side-note"><pre' + (preStyle ? ' style="' + ADI_NOTE_PRE_STYLE + '"' : '') + '>' +
		lines.join("\n") + '</pre></div>'
}

function ADI_findGroupEnd(s, start) {
	const open = s[start]
	const close = open === "(" ? ")" : open === "[" ? "]" : open === "{" ? "}" :
		open === "（" ? "）" : null
	if (!close) return -1
	let depth = 0
	for (let i = start; i < s.length; i++) {
		if (s[i] === open) depth++
		else if (s[i] === close) {
			depth--
			if (depth === 0) return i
		}
	}
	return s.length - 1
}

// 除括号外，每个数学符号前加一个空格；运算符统一 × / ÷。
function ADI_spaceMath(s) {
	let out = ""
	const syms = "+−-×÷^=→<>≤≥"
	for (let i = 0; i < s.length; i++) {
		let sym = null
		if ((s[i] === "+" || s[i] === "-") && s[i + 1] === "=") {
			sym = s[i] + "="
			i++
		} else if (syms.indexOf(s[i]) >= 0) {
			sym = s[i]
		}
		if (sym) {
			if (out.length && out[out.length - 1] !== " ") out += " "
			out += sym
		} else {
			out += s[i]
		}
	}
	return out
}

function ADI_compactLine(line) {
	return ADI_spaceMath(line.replace(/\s+/g, "").replace(/\*/g, "×"))
}

function ADI_pageBlockLabel(s) {
	return /^(?:A0D|A1D–A8D|ID1–ID8|CD1–CD4|TD1–TD8|Tickspeed upg|Tkspd|DB|TB|G|IPB1\.1–1\.4|CPB1\.1–5\.1|EPB1\.1–1\.3|dtB1\.1–1\.3|RepU1|RepU2|ET 购买项|Startcost\/Basecost\/Basescale\/MultpP|效果：|Cost)$/.test(s)
}

function ADI_pageFormulaStart(s) {
	return /^Tickspeed升级效果为/.test(s) || /^Tickspeed upg\s*的效果为/.test(s) || /^[A-Za-z][A-Za-z0-9_.'()]*\s*(?:=|的效果为)/.test(s)
}

function ADI_cleanFormulaText(s) {
	// 只保留简称与数学结构：去掉简称后的效果说明/数值说明。
	s = s.replace(/\(([^()]*?)→[^()]*\)/g, "$1")
	s = s.replace(/（([^）]*?)→[^）]*）/g, "×$1")
	s = s.replace(/（[^）]*）/g, "")
	const abbr = /(?:C|IC|CC|EC)\d+[BC]|PU\d+\.\d+|IU\d+\.\d+|EU\d+\.\d+|CU\d+\.\d+|DltU\d+\.\d+|ER\d+\.\d+\.\d+|EPB\d+\.\d+|IPB\d+\.\d+|CPB\d+\.\d+|dtB\d+\.\d+|RepU\d+|TD\d+|ID\d+|CD\d+/g
	let changed = true
	while (changed) {
		changed = false
		abbr.lastIndex = 0
		let m
		while ((m = abbr.exec(s))) {
			const at = abbr.lastIndex
			if (s[at] !== "(") continue
			const end = ADI_findGroupEnd(s, at)
			if (end < 0) continue
			s = s.slice(0, at) + s.slice(end + 1)
			changed = true
			break
		}
	}
	return s
}

function ADI_cleanEffectText(s) {
	// 效果段落保留中文括号里的条件/说明，只去掉简称后紧跟的效果数值。
	s = s.replace(/\(([^()]*?)→[^()]*\)/g, "$1")
	const abbr = /(?:C|IC|CC|EC)\d+[BC]|PU\d+\.\d+|IU\d+\.\d+|EU\d+\.\d+|CU\d+\.\d+|DltU\d+\.\d+|ER\d+\.\d+\.\d+|EPB\d+\.\d+|IPB\d+\.\d+|CPB\d+\.\d+|dtB\d+\.\d+|RepU\d+|TD\d+|ID\d+|CD\d+/g
	let changed = true
	while (changed) {
		changed = false
		abbr.lastIndex = 0
		let m
		while ((m = abbr.exec(s))) {
			const at = abbr.lastIndex
			if (s[at] !== "(") continue
			const end = ADI_findGroupEnd(s, at)
			if (end < 0) continue
			s = s.slice(0, at) + s.slice(end + 1)
			changed = true
			break
		}
	}
	return s
}

function ADI_abbrLayer(t) {
	// 分行按树上的四行分组：AM/C、Ctn/CC、Inf/Rep/IC、E/ER/EC/Dlt。
	if (/^IC\d+[BC]$/.test(t)) return "inf_rep_ic"
	if (/^CC\d+[BC]$/.test(t)) return "ctn_cc"
	if (/^EC\d+[BC]$/.test(t)) return "e_er_ec_dlt"
	if (/^C\d+[BC]$/.test(t)) return "am_c"
	if (/^PU\d+\.\d+$/.test(t)) return "pu"
	if (/^IU\d+\.\d+$|^IPB\d+\.\d+$|^ID\d+$/.test(t)) return "inf_rep_ic"
	if (/^EU\d+\.\d+$|^EPB\d+\.\d+$|^TD\d+$/.test(t)) return "e_er_ec_dlt"
	if (/^CU\d+\.\d+$|^CPB\d+\.\d+$|^CD\d+$/.test(t)) return "ctn_cc"
	if (/^ER\d+\.\d+\.\d+$/.test(t)) return "e_er_ec_dlt"
	if (/^DltU\d+\.\d+$|^dtB\d+\.\d+$|^Dlt$/.test(t)) return "e_er_ec_dlt"
	if (/^RepU\d+$/.test(t)) return "inf_rep_ic"
	if (/^Nerf\d+\.\d+$/.test(t)) return "ng"
	if (/^A[0-8]D$|^Tkspd$|^DB$|^TB$|^G$/.test(t)) return "am_c"
	return null
}

function ADI_isOpaqueParen(s, i) {
	if (s[i] !== "(") return false
	if (i > 0 && s[i - 1] === "^") return true
	let j = i - 1
	while (j >= 0 && /[A-Za-z0-9.]/.test(s[j])) j--
	return /^(?:max|min|lg|log|log10|sqrt|exp|pow|clog10)$/i.test(s.slice(j + 1, i))
}

// 只按原公式的运算符/括号边界分行，拼回去后与原文逐字一致。
function ADI_treeSplit(s, depth = 0) {
	const out = []
	let buf = ""
	const flush = function () {
		if (buf.length) {
			out.push({ text: buf, depth: depth })
			buf = ""
		}
	}
	const ops = "+−-×÷^→"
	let i = 0
	while (i < s.length) {
		const ch = s[i]
		if (ch === "（" || ch === "{") {
			const end = ADI_findGroupEnd(s, i)
			buf += s.slice(i, end + 1)
			i = end + 1
			continue
		}
		if (ch === "(" || ch === "[") {
			if (ch === "(" && ADI_isOpaqueParen(s, i)) {
				const end = ADI_findGroupEnd(s, i)
				buf += s.slice(i, end + 1)
				i = end + 1
				continue
			}
			const end = ADI_findGroupEnd(s, i)
			const inner = s.slice(i + 1, end)
			const innerParts = ADI_treeSplit(inner, depth + 1)
			if (innerParts.length <= 1) {
				buf += s.slice(i, end + 1)
				i = end + 1
				continue
			}
			buf += ch
			flush()
			out.push(...innerParts)
			buf = ch === "(" ? ")" : "]"
			i = end + 1
			continue
		}
		if (ops.indexOf(ch) >= 0) {
			if ((ch === "+" || ch === "-") && s[i + 1] === "=") {
				buf += ch + "="
				i += 2
				continue
			}
			if (/^[+\-−×÷^→]+$/.test(buf)) {
				buf += ch
				i++
				continue
			}
			flush()
			buf = ch
			i++
			continue
		}
		buf += ch
		i++
	}
	flush()
	return out
}

function ADI_lineLayer(text) {
	const abbr = /(?:IC|CC|EC|C)\d+[BC]|PU\d+\.\d+|IU\d+\.\d+|EU\d+\.\d+|CU\d+\.\d+|DltU\d+\.\d+|ER\d+\.\d+\.\d+|EPB\d+\.\d+|IPB\d+\.\d+|CPB\d+\.\d+|dtB\d+\.\d+|RepU\d+|Nerf\d+\.\d+|TD\d+|ID\d+|CD\d+|A[0-8]D|Tkspd|DB|TB|G|Dlt/g
	const layers = new Set()
	let m
	while ((m = abbr.exec(text))) {
		const start = m.index
		const end = abbr.lastIndex
		if ((start > 0 && /[A-Za-z0-9_]/.test(text[start - 1])) ||
			(end < text.length && /[A-Za-z0-9_]/.test(text[end]))) continue
		const layer = ADI_abbrLayer(m[0])
		if (layer) layers.add(layer)
	}
	if (layers.size === 0) return null
	if (layers.size === 1) return Array.from(layers)[0]
	return "__mixed__"
}

function ADI_mergeSameLayer(lines) {
	const out = []
	for (const line of lines) {
		const layer = ADI_lineLayer(line.text)
		const last = out[out.length - 1]
		const mergeBase = layer === null || (last && last.layer === null)
		const mergeLayer = layer && layer !== "__mixed__" && last && last.layer === layer
		if (last && (mergeBase || mergeLayer)) {
			last.text += line.text
			if (last.layer === null) last.layer = layer
		} else {
			out.push({ text: line.text, depth: line.depth, layer: layer })
		}
	}
	return out
}

function ADI_formatPageLines(lines) {
	const out = []
	let attachNextFormula = false
	let compactA0D = false
	for (const raw of lines) {
		if (!raw) { out.push(""); continue }
		const stripped = raw.replace(/^\s+/, "")
		const isChallenge = /^(?:内容|奖励)：/.test(stripped)
		const isFormula = !isChallenge && stripped.indexOf("=") >= 0
		const isTsEffect = !isChallenge && stripped.indexOf("Tickspeed升级效果为") === 0
		const isEffect = !isChallenge && (stripped.indexOf("的效果为") >= 0 || isTsEffect)
		const isLabel = ADI_pageBlockLabel(stripped)
		const isFormulaStart = !isChallenge && ADI_pageFormulaStart(stripped)
		const isSection = /^(?:维度|Buyable|升级|挑战内容与奖励)$/.test(stripped)
		const clean = isEffect ? ADI_cleanEffectText(stripped) : (isFormula ? ADI_cleanFormulaText(stripped) : stripped)
		const prev = out.length ? out[out.length - 1] : ""
		if (isLabel) {
			if (prev !== "" && prev !== "维度") out.push("")
		} else if (isFormulaStart && !compactA0D && !attachNextFormula && prev !== "") {
			out.push("")
		}
		const effect = isTsEffect
			? [null, "Tickspeed升级效果", clean.slice("Tickspeed升级效果为".length)]
			: isEffect && clean.match(/^([A-Za-z][A-Za-z0-9_.']*)\s*的效果为\s*([\s\S]*)$/)
		if (effect) {
			const prefix = isTsEffect ? "Tickspeed升级效果为" : effect[1] + "的效果为"
			const src = effect[2].replace(/\s+/g, "").replace(/\*/g, "×")
			const parts = ADI_mergeSameLayer(ADI_treeSplit(src))
			if (parts.map((p) => p.text).join("") === src) {
				if (!parts.length) out.push(ADI_spaceMath(prefix))
				else {
					out.push(ADI_spaceMath(prefix + parts[0].text))
					for (let i = 1; i < parts.length; i++) {
						if (parts[i].text) out.push(ADI_spaceMath(parts[i].text))
					}
				}
			} else {
				out.push(ADI_compactLine(prefix + src))
			}
		} else if (isFormula && !/[：；]/.test(clean)) {
			const src = clean.replace(/\s+/g, "").replace(/\*/g, "×")
			const parts = ADI_mergeSameLayer(ADI_treeSplit(src))
			if (parts.map((p) => p.text).join("") === src) {
				for (const part of parts) {
					if (part.text) out.push(ADI_spaceMath(part.text))
				}
			} else {
				out.push(ADI_spaceMath(src))
			}
		} else if (isChallenge) {
			out.push(ADI_compactLine(clean))
		} else {
			out.push(ADI_spaceMath(clean))
		}
		if (isLabel) {
			attachNextFormula = true
			compactA0D = stripped === "A0D"
		} else if (isFormulaStart) {
			attachNextFormula = false
		} else {
			attachNextFormula = false
			if (isSection) compactA0D = false
		}
	}
	return out
}

function ADI_formulaPage(title, dims, buys, notes, extra) {
	const lines = [title]
	if (notes && notes.length) lines.push("", ...notes)
	if ((dims && dims.length) || (buys && buys.length)) {
		lines.push("", "pcs = 购买数；costPcs = 价格购买数；effPcs = 有效购买数；amt = 数量。")
	}
	if (dims && dims.length) lines.push("", "维度", ...dims)
	if (buys && buys.length) lines.push("", "Buyable", ...buys)
	if (extra && extra.length) lines.push("", ...extra)
	if (!dims && !buys && !(extra && extra.length)) lines.push("", "本层没有维度 / Buyable 公式。")
	if ((dims && dims.length) || (buys && buys.length)) lines.push("", "s = 7；ER1.1.1 后 s = 8。")
	return ADI_noteBox(ADI_formatPageLines(lines), true)
}

function ADI_challengeLines(layerId) {
	const def = (typeof layers !== "undefined") ? layers[layerId] : null
	const list = def && def.challenges
	if (!list) return []
	const lines = ["挑战内容与奖励"]
	const ids = Object.keys(list).filter(function (k) { return /^\d+$/.test(k) })
		.sort(function (a, b) { return Number(a) - Number(b) })
	for (const id of ids) {
		const c = list[id]
		if (!c) continue
		let name = String(typeof c.name === "function" ? c.name() : c.name)
		if (/^c\d+$/i.test(name)) name = "C" + name.slice(1)
		const pair = ADI_CHALLENGE_TEXT[layerId] && ADI_CHALLENGE_TEXT[layerId][name]
		const desc = pair ? pair[0] : (typeof c.challengeDescription === "function" ? c.challengeDescription() : c.challengeDescription)
		const reward = pair ? pair[1] : (typeof c.rewardDescription === "function" ? c.rewardDescription() : c.rewardDescription)
		lines.push("", name)
		if (desc !== undefined) lines.push("内容：" + desc)
		if (reward !== undefined) lines.push("奖励：" + reward)
	}
	return lines
}

// 挑战说明专用公式（挑战卡仍保留概括文案；这里写详细内容/奖励公式，不写目标）。
const ADI_CHALLENGE_TEXT = {
	ch: {
		C1: [
			"C1C：A1D amt^0.66；A1D effPcs×0.66",
			"C1B：自动 A1D；AD Startcost÷10^(C 完成数 + CC 完成数)",
		],
		C2: [
			"C2C：ADMult÷7^维度序号",
			"C2B：自动 A2D；ADMult×(1+0.2×DBpcs)×(1+0.5×TBpcs)×(1+Gpcs)",
		],
		C3: [
			"C3C：ADMult×min(1, 0.001+0.001×距上次购买秒数)",
			"C3B：自动 A3D；ADMult×(1+0.1×本次无限秒数)",
		],
		C4: [
			"C4C：AD每级倍率^0.25",
			"C4B：自动 A4D；AD每级倍率 Base=3",
		],
		C5: [
			"C5C：AD costPcs×1.4",
			"C5B：自动 A5D；AD Basecost×0.8",
		],
		C6: [
			"C6C：A7D、A8D Mult=0；DB/TB/G 改吃 A6D 且 Cost×1.5",
			"C6B：自动 A6D；DB/TB/G Basecost×0.95",
		],
		C7: [
			"C7C：奇数维 amt^0.75；奇数维 effPcs×0.75",
			"C7B：自动 A7D；ADMult×(∏_{n=0..8} lg(100+A_nDamt))^0.25",
		],
		C8: [
			"C8C：DB/TB/G 失效；献祭 gain=本次 gain×当前 DSMult^0.9；清 A1D–A8D pcs + prod",
			"C8B：自动 A8D；DSMult gain×(1+献祭前 A8Damt)^3",
		],
		C9: [
			"C9C：TsEffPcs×0.5（不取整）",
			"C9B：自动 Ts；Tickspeed 每级倍率 +0.01",
		],
		C10: [
			"C10C：AD Cost÷DBMult",
			"C10B：自动 DB；DB 保留级别→TB(4)",
		],
		C11: [
			"C11C：G effPcs×0.2（用于 Geffect1/2）",
			"C11B：自动 G；Geffect1 系数+0.005",
		],
		C12: [
			"C12C：TBeffect1=0；TBeffect2 系数−6",
			"C12B：自动 TB；TB 保留级别→G(5)",
		],
		C13: [
			"C13C：偶数 ADMult=0；奇数维 A_nD→A_{n−2}D；IU 全失效",
			"C13B：被动 IP÷s=IPgain×0.01÷lg(1e10+IPgain)；无限次数获取×max(1, 本次最高 DB^0.75)",
		],
	},
	ic: {
		IC1: [
			"IC1C：同时启用 C1C/C2C/C3C/C4C/C5C/C9C/C11C/C12C",
			"IC1B：自动 I1D；IDMult×(lg TsMult)^1.5（对应自动 I n D 开启时）",
		],
		IC2: [
			"IC2C：无法主动献祭；自动献祭间隔=0.2×max(1, DS 次数) 秒；自动购买不关闭（照常执行）；DSMult×A1D^0.1；DB/TB/G effPcs×0.2",
			"IC2B：自动 I2D + 自动 DS；DSMult×A1D^0.02；DS 不重置改为 QoL 开关（完成 IC2 解锁）",
		],
		IC3: [
			"IC3C：TsEffPcs^0.75；TsUpgEffect×(1.08^G)",
			"IC3B：自动 I3D；Geffect2 底数+0.005",
		],
		IC4: [
			"IC4C：ADMult^0.75",
			"IC4B：自动 I4D；ADMult^1.05（含 A0D）",
		],
		IC5: [
			"IC5C：DB/TB/G costPcs×1.5",
			"IC5B：自动 I5D；DB/TB/G effPcs×1.05",
		],
		IC6: [
			"IC6C：RepU effPcs=pcs+20；IDMult 的 RepMult 改为÷RepMult；进入时 Rep 数量=1",
			"IC6B：自动 I6D；RepSpeed×max(1, TsEffPcs^0.25)",
		],
		IC7: [
			"IC7C：PowerExp×0；G effPcs^0.5；DB effPcs×G effPcs",
			"IC7B：自动 I7D；PowerExp+0.8",
		],
		IC8: [
			"IC8C：PowerExp÷5；ADMult×RepBonus^0.5",
			"IC8B：自动 I8D；Rep 保留级别→I(6)",
		],
	},
	cc: {
		CC1: [
			"CC1C：A1D–A8D effPcs^0.6",
			"CC1B：解锁 Continuum；AD effPcs+按前一维 amt 反解的价格购买数（costPcs×5）",
		],
		CC2: [
			"CC2C：DBMult 不进入 AD 等常规倍率（=1）；DS gain×DBMult",
			"CC2B：DB每级倍率 Base+1（3→4）；解锁 QoL「DB 不重置」",
		],
		CC3: [
			"CC3C：TsEffPcs÷5",
			"CC3B：TBeffect2 指数 0.75→0.80；解锁 QoL「TB 不重置」",
		],
		CC4: [
			"CC4C：G effPcs×lg(10+CP) 后^0.25",
			"CC4B：解锁 QoL「G 不重置」、被动生成 CP、自动 CPB 与自动 CD；CD 产量×TsEffPcs^(1+G effPcs×0.025)",
		],
		CC5: [
			"CC5C：Rep 数量（用于加成）^0.2；IPB1.1–1.4 与 ID1–ID8 effPcs×0.25",
			"CC5B：自动购买 IPB 与 RepU；ID Basecost^0.9",
		],
	},
	ec: {
		EC1: [
			"EC1C：AD每级倍率^0.05；Tickspeed升级效果^0.05",
			"EC1B：AD每级倍率×[lg(lg(挑战内最高 A1D 倍率))]^4×[lg(挑战内最高 A1D 倍率)]^0.25；lg(lg(峰值))≤0 时按中性 1",
		],
		EC2: [
			"EC2C：每 tick 强制献祭；DSMult 相关效果反转（×→÷、+→−、^x→^(1÷x)）",
			"EC2B：DSMult×(挑战内最高 A8D 数量)^(挑战内最高 A8D 数量)；在 DS gain 中计入并献祭时锁定",
		],
		EC3: [
			"EC3C：CP、Continum、Square、Exponent、Circle 在加成计算中^0.01；CP=root^(root×0.25)",
			"EC3B：CDMult×挑战内最高 CP^0.15",
		],
		EC4: [
			"EC4C：DB Basescale×20",
			"EC4B：DB effPcs+2×(挑战内最高 DB effPcs)^0.75",
		],
		EC5: [
			"EC5C：最终 IDMult^0.01；IPB1.1–1.4 effPcs×0.05",
			"EC5B：ID / IPB effPcs+2×lg(挑战内最高 IP)^0.5",
		],
		EC6: [
			"EC6C：TB Basescale×10",
			"EC6B：TB effPcs+2×(挑战内最高 TB effPcs)^0.75",
		],
		EC7: [
			"EC7C：TDMult^0.01",
			"EC7B：TDMult×8^(lg(挑战内最高 TsMult)^0.5÷50)",
		],
		EC8: [
			"EC8C：G Basescale×5",
			"EC8B：G effPcs+2×(挑战内最高 G effPcs)^0.75",
		],
		EC9: [
			"EC9C：AD/ID/TD 第6–8维 Mult=0；AD/ID/CD/TD Mult^0.25",
			"EC9B：AD/ID/CD/TD 每维 effPcs+该维挑战内最高 effPcs×0.05",
		],
		EC10: [
			"EC10C：RepU costPcs×3；RepU Cost^5；RepSpeed、RepPower^0.5",
			"EC10B：RepU effPcs+3×该维挑战内最高 effPcs^0.5",
		],
		EC11: [
			"EC11C：AD/ID/CD/TD Mult>1 时 Mult=min(Mult, lg(Mult)×Mult^0.02)",
			"EC11B：每维 Mult×该维挑战内最高 Mult",
		],
	},
	dlt: {
		"时间膨胀": [
			"所有维度倍率、Tkspd：10^x→10^(x^0.75)；IP/CP/EP gain：10^x→10^(x^0.85)；DP 每秒 += 可得DP的5%（持续累积，仅 Dlt 内由 DP 生产 dt）",
			"Dlt 内 IP ≥ 1.79e308 才开始生产 dt；DPgain=(lg(IP)÷30)^1.5 × 9^(lg(EPgain)^0.5)；DP=DPgain×3^effPcs(dtB1.1)×0.05",
		],
	},
}

function ADI_ui_text_stat() {
	return ADI_formulaPage("统计（Stat）", null, null, [
		"只有和 PU 相关的量永远不会重置。",
	])
}

function ADI_ui_text_auto() {
	return ADI_formulaPage("QoL（Quality of Life）", null, null, [
		"QoL 解锁后永不重置。",
		"买满：任意 Buyable 按住 Shift + 点击可一键买满；M 键/按钮买满全部维度 + Tkspd。",
		"扣费只算最贵的一次（最后一级价格），前面各级累计忽略不计。",
		"免费状态不扣费但仍需买得起。",
		"",
		"执行频率：",
		"维度 / Tkspd：每帧买满",
		"重置类 / DS / ID：每 0.05 秒一轮；单轮每种上限 1e10 次",
		"DB / TB / G 顺序：G > TB > DB",
		"",
		"DS 不重置（完成 IC2 解锁）也在本页开关；关闭后献祭照常重置 A1D–A7D 生产累积。",
		"Continuum 已并入 AD / Ts 的 effPcs 公式。",
		"价格与购买仍按整数 pcs；A0D 不受影响。",
	])
}

function ADI_ui_text_ng() {
	return ADI_formulaPage("新游戏（NG）", null, null, [
		"重置要求：购买当前所有 PU。",
		"",
		"已有新内容：",
		"计数频率提升（TB）",
		"无限层级（I）",
		"复制品（Rep）",
		"无限挑战（IC）",
		"",
		"Nerf：NG1 解锁 Nerf1.1–1.3；NG2 解锁 Nerf2.1–2.4；NG3 解锁 Nerf3.1–3.2。",
		"Nerf1.1 的效果为 A1D–A8D Basecost ×(5×2^维度序号)^NG点；Tickspeed Basecost ×3^NG点",
		"Nerf1.2 的效果为 IPgain 分母增加 20×NG点²",
		"Nerf1.3 的效果为 仅 NG1 生效：星系 costPcs ×1.08；NG2 起由 Nerf2.1 取代",
		"Nerf2.1 的效果为 所有 Buyable 的 effPcs ÷(1 + 0.02×NG点)，costPcs ×(1 + 0.02×NG点)",
		"Nerf2.2 的效果为 AD/ID/CD/TD/Ts 的 Startcost' = (Startcost×4)^1.25，Basecost' = (Basecost×36)^1.1",
		"Nerf2.3 的效果为 AD/Ts/A0D 最终倍率 ^(1 ÷(1 + 0.04×NG点))",
		"Nerf2.4 的效果为 ID 每级倍率 ÷2.5",
		"Nerf3.1 的效果为 NG3 起将 Nerf2.3 的范围扩展到所有维度/Ts/IP/CP/EP/dt 获取量 ^(1 ÷(1 + 0.04×NG点))（同指数，不叠加）",
		"Nerf3.2 的效果为 NG3 起所有 Buyable 的 costPcs 添加 extracost = 0.01×costPcs^1.5（加值，在 costPcs 倍率之前生效）",
	])
}

function ADI_ui_text_pu() {
	return ADI_formulaPage("永久升级（PU）", null, null, [
		"买断制，任何重置都不清。",
	], [
		"升级",
		"PU0.1 的效果为 所有维度倍率 ×(1 + 0.25×自己的有效购买数)^2 ×(1 + 0.1×同种维度总有效购买数)",
		"PU0.2 的效果为 所有反物质维度倍率 ×(log(历史最高反物质))^0.75",
		"PU1.1 的效果为 解锁 A0D；A0D 以自身数量^0.5 ×全体倍率^0.3 自产，并乘入 Tickspeed 倍率",
		"PU1.2 的效果为 星系第二效果底数 +0.003×PU 数量",
		"PU2.1 的效果为 星系有效购买数 +lg(Replicanti)^0.5 ÷10",
		"PU2.2 的效果为 按当前 AM 额外获得 I1D–I3D / T1D–T3D 的有效购买数，并额外增加 2%",
	])
}

function ADI_ui_text_ctn() {
	return ADI_formulaPage("连续（Ctn）", [
		"CD1–CD4",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs + ER1.3.3 + EC9B) ÷ Nerf2.1",
		"Mult = [ (CD_MultpP + CPB1.1(0.2×effPcs^0.75)) × ER1.1.3(×2.5) ]^effPcs × CPB4.1 × EU1.1 × IU1.4 × ER1.5.3(TsUpgEffect^(0.1×G_effPcs)) × EC3B × IU2.4 × EC11B → ^Nerf3.1 → EC9C(^0.25) → EC11C → Dlt",
		"  EC2C：DSMult 相关效果反转（×→÷、^x→^(1÷x)）；ER1.2.3 在 CPgain 底数",
		"  EC3C：CP / Continum / Square / Exponent / Circle 在加成计算中先 ^0.01；CP 公式指数 ×0.25",
		"Cost = Nerf2.2(Start) × Nerf2.2(Base)^costPcs × Scale^((costPcs ÷ s)^2)（花 CP）",
		"  Startcost/Basecost/Basescale/MultpP",
		"  CD1: 1/25/5/1.25",
		"  CD2: 128/300/9/√2",
		"  CD3: 5000/2560/36/e",
		"  CD4: 2e5/2e5/100/π",
		"  输出资源分别为 Continum / Square / Exponent / Circle",
		"amt = effPcs",
		"  res_i += amt × Mult × dt；CC4B：× TsEffPcs^(1 + G_effPcs×0.025)",
		"CPgain = [((A8D + ER1.6.3) ^ CU5.1) × CU5.1系数 × ER1.2.3] ^ ([((A8D + ER1.6.3) ^ CU5.1) × CU5.1系数] × (EC3C→0.25)) × CU1.1 × CU1.2 × EU1.1 × IU1.4 × ER1.4.3(×5^TB) → ^Nerf3.1 → Dlt",
		"CtnTimes = 1 × CU2.1",
	], [
		"CPB1.1–5.1",
		"costPcs = (0 + pcs) × Nerf2.1（CPB4.1 买 IU3.4 后额外 ÷1.05）",
		"effPcs = (0 + pcs + ER1.3.3) ÷ Nerf2.1",
		"效果：",
		"  CPB1.1 的效果为 所有 CD 的每级倍率 + 0.2×effPcs^0.75",
		"  CPB2.1 的效果为 ADMult × (CLog10(100+AM)^0.5 × CLog10(100+Continum))^effPcs",
		"  CPB3.1 的效果为 Tickspeed 每级倍率 + 0.01×effPcs × CLog10(max(1,Square))^0.5",
		"  CPB4.1 的效果为 所有 CD 倍率 × (CLog10(100+CP) × ∏CLog10(100+res1..4))^((0.25 + IU3.4)×effPcs)",
		"  CPB5.1 的效果为 IPgain × Circle^(0.2×effPcs^0.5)",
		"  CLog10(x) 定义为 lg(x)；ER2.3.1 时 ×2",
		"Cost",
		"  CPB1.1 = 240^costPcs × 625^((costPcs ÷ s)^2) CP",
		"  CPB2.1 = 25^costPcs × 8^((costPcs ÷ s)^2) Continum",
		"  CPB3.1 = 125^costPcs × 1800^((costPcs ÷ s)^2) Square",
		"  CPB4.1 = 1e6^costPcs × 3000^((costPcs ÷ s)^2) Exponent",
		"  CPB5.1 = 450^costPcs × 810^((costPcs ÷ s)^2) Circle",
	], [
		"ER1.3.3 已计入 effPcs；EC3C 作用于 CPB 的资源项。",
	], [
		"升级",
		"CU1.1 的效果为 连续点获取 ×(1 + 0.25×连续次数)^4",
		"CU1.2 的效果为 连续点获取 ×1.2^(Ctn 层所有 Buyable 有效购买数总和)",
		"CU2.1 的效果为 连续次数获取 ×A8D 有效数量^0.75",
		"CU2.2 的效果为 TB 第二效果系数 +2",
		"CU3.1 的效果为 Tickspeed 基础价格 ÷9",
		"CU3.2 的效果为 ID 倍率 ×Tickspeed upg^(0.25 + 0.01×星系)",
		"CU4.1 的效果为 AD 最终价格 ^0.98",
		"CU4.2 的效果为 复制能力 +0.03×(lg(100 + Exponent))^0.75",
		"CU5.1 的效果为 CP 公式中 A8D 的指数 +0.1（0.5→0.6），且底数与指数部分都 ×1.1",
		"CU5.2 的效果为 星系第二效果底数 +0.003",
	])
}

function ADI_ui_text_cc() {
	return ADI_formulaPage("连续挑战（CC）", null, null, [
		"保留级别 = 无限；进出重置级别 = 星系(5)。",
	], ADI_challengeLines("cc"))
}

function ADI_ui_text_e() {
	return ADI_formulaPage("永恒（Eternity / E）", [
		"TD1–TD8",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs + PU2.2 + EC9B) ÷ Nerf2.1",
		"Mult = [ (MultpP × ER1.2.5(lg(lg(1e100+DSMult))))^effPcs × EU2.2 × EC11B ]^(EC7C→0.01) × EC7B → ^Nerf3.1 → EC9C(第6–8维=0，其余^0.25) → EC11C → Dlt",
		"Cost = Nerf2.2(Start) × Nerf2.2(Base)^costPcs × Scale^((costPcs ÷ s)^2)（花 EP）",
		"  Startcost/Basecost/Basescale/MultpP",
		"  TD1: 10/5/2/3",
		"  TD2: 32/16/4/4",
		"  TD3: 500/125/10/5",
		"  TD4: 1e4/2.7e3/32/6",
		"  TD5: 1e7/1e4/100/7",
		"  TD6: 1e12/1e10/625/8",
		"  TD7: 1e25/1e15/5000/9",
		"  TD8: 1e50/1e20/1e5/10",
		"amt = (effPcs + tdProd) × ER1.3.5(最终DB_MultpP^(DB_effPcs^0.25))",
		"  tdProd_n += amt_{n+1} × Mult_{n+1} × dt（同 tick 快照）；TD1 的产量进入时间碎片",
		"时间碎片（TS）= TD1 产量累积；E 级重置清零",
		"时间碎片项 = [12 + ER1.4.5] × lg(10 +TS) ^0.8 × EPB1.3；TS = 0 时为 0",
		"  ER1.4.5 = 1.5×TB_effPcs^0.25；该项即转换出的计数频率升级数，加进 Tickspeed 的 effPcs",
		"EPgain = 9^(lg(IP) ÷ 300) × EU1.2 × EPB1.1 × ER2.5.1 × ER1.5.5 × ER1.6.5 → ^Nerf3.1 → Dlt",
		"EternityTimes = 1 × EU2.1",
		"永恒里程碑（按次数从小到大）：1 次连续挑战 / 2 次挑战 / 4 次无限挑战保留级别提升到 E；7 次 Ctn 保留级别提高到 I，被动生成连续次数",
		"10 次：反物质（AM）里程碑保留级别提升到 E；15 次：无限升级、连续升级保留级别提升到 E",
		"25 次：连续次数保留级别提升到 E",
		"40 次：无限（I）里程碑保留级别提升到 E；50 次：无限次数保留级别提升到 E",
		"保留级别提升到 E 后，E 级及以下重置不再清除对应里程碑",
		"CC4B（完成 CC4）：被动 CP÷s = CPgain×0.01÷lg(1e10+CPgain)",
		"永恒次数达到 7（里程碑 id 14）：被动连续次数÷s = CTgain×0.1（CTgain=1×CU2.1；同 IU3.3：每秒自动获得本次可获次数的 10%）",
	], [
		"EPB1.1–1.3",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs) ÷ Nerf2.1",
		"效果：",
		"  EPB1.1 的效果为 EPgain × (3 + ER1.1.5)^(effPcs^0.9)",
		"  EPB1.2 的效果为 IPB1.3 底数 + 0.05×effPcs^0.5",
		"  EPB1.3 的效果为 Time Shards 效果系数 × (1 + 0.1×effPcs)",
		"Cost",
		"  EPB1.1 = 25^costPcs × 13^((costPcs ÷ s)^1.5) EP",
		"  EPB1.2 = 50^costPcs × 1e4^((costPcs ÷ s)^2) EP",
		"  EPB1.3 = 10^(2.5×costPcs + 1.2^(costPcs ÷ s)) EP",
	], [
		"EPB1.3 已计入本页时间碎片项；时间碎片项见上方。",
	], [
		"升级",
		"EU1.1 的效果为 CD 倍率、ID 倍率、CP、IP ×(lg(50 + 当前 EP))^3",
		"EU1.2 的效果为 EP 获取 ×(1 + 0.5×永恒次数)^3",
		"EU1.3 的效果为 A8D 有效购买数 +3×(按当前 IP 反解的 A8D 购买数)",
		"EU2.1 的效果为 永恒次数获取 ×lg(100 + 无限次数)",
		"EU2.2 的效果为 TD 倍率 ×游玩小时数 ×永恒次数",
		"EU2.3 的效果为 无限层 Buyable 有效购买数 +5×(lg(10000 + EP))^0.5",
	])
}

function ADI_ui_text_er() {
	return ADI_formulaPage("永恒研究（ER）", null, [
		"ET 购买项",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs) ÷ Nerf2.1",
		"每级效果为增加 1 个 ET；ET 总量为 Σ effPcs(ET购买项) + DltU1.2(→+2×lg(峰值dt))",
		"Cost",
		"  ET←AM = 1e((30000 + 5000×costPcs ÷ s) × costPcs) AM",
		"  ET←IP = 1e((90 + 10×costPcs ÷ s) × costPcs) IP",
		"  ET←CP = 1e((40 + 4×costPcs ÷ s) × costPcs) CP",
		"  ET←EP = 64^((costPcs ÷ s)^1.5) EP",
	], [
		"ER1.1.1 使 s 由 7 改为 8；其余 ER 节点作为简称写入各层公式。",
	])
}

function ADI_ui_text_ec() {
	return ADI_formulaPage("永恒挑战（EC）", null, null, [
		"进入和退出挑战的重置级别为永恒。",
	], [
		...ADI_challengeLines("ec"),
		"",
		"峰值（只读）：",
		...ADI_ecPeakLines(),
	])
}

function ADI_ecPeakLines() {
	const pick = function (k, d) {
		return (typeof player !== "undefined" && player.ec && player.ec[k] !== undefined)
			? new Decimal(player.ec[k]) : new Decimal(d)
	}
	const rows = [
		"EC1 A1D 倍率峰值：" + format(pick("peakA1D", 1)),
		"EC2 A8D 数量峰值：" + format(pick("peakA8D", 0)),
		"EC3 连续点峰值：" + format(pick("peakCP", 0)),
		"EC4 DB 有效购买数峰值：" + format(pick("peakDbPcs", 0)),
		"EC5 IP 峰值：" + format(pick("peakIP", 0)),
		"EC6 TB 有效购买数峰值：" + format(pick("peakTbPcs", 0)),
		"EC7 Tickspeed 最终倍率峰值：" + format(pick("peakTsMult", 1)),
		"EC8 G 有效购买数峰值：" + format(pick("peakGPcs", 0)),
	]
	const dump = function (store, label) {
		const o = (typeof player !== "undefined" && player.ec && player.ec[store]) ? player.ec[store] : {}
		const keys = Object.keys(o)
		let best = null
		for (const k of keys) {
			const v = new Decimal(o[k])
			if (best === null || v.gt(best.v)) best = { k: k, v: v }
		}
		return label + "：" + keys.length + " 项已记录" + (best ? "（最高 " + best.k + " = " + format(best.v) + "）" : "")
	}
	rows.push(dump("peakEffPcs", "EC9B 每维 effPcs 峰值"))
	rows.push(dump("peakRepEff", "EC10B RepU effPcs 峰值"))
	rows.push(dump("peakDimMult", "EC11B 每维倍率峰值"))
	return rows
}

function ADI_ui_text_dlt() {
	return ADI_formulaPage("时间膨胀（Dlt）", null, [
		"dtB1.1–1.3",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs) ÷ Nerf2.1",
		"效果：",
		"  dtB1.1 的效果为 DPgain × 3^effPcs",
		"  DPgain 为 (lg(IP)÷30)^1.5 × 9^(lg(EPgain)^0.5)；DP 每秒 += DPgain×(dtB1.1倍率)×0.05（持续累积，仅 Dlt 内由 DP 生产 dt）",
		"  dtB1.2 的效果为 dt 生产速率为 DP × 2^effPcs × DltU1.3(→×TD总effPcs) → ^Nerf3.1；Dlt 内 IP ≥ 1.79e308 才开始生产",
		"  dtB1.3 的效果为 G effPcs + 5 × (1 + 0.1×effPcs) × log(log(峰值dt))^6，整体小于 0 时为 0",
		"Cost",
		"  dtB1.1 = 25^costPcs × 3^((costPcs ÷ s)^1.5) dt",
		"  dtB1.2 = 10^costPcs × 2^((costPcs ÷ s)^1.5) dt",
		"  dtB1.3 = 1024^((costPcs ÷ s)^2) dt",
	], [
		"进入/退出 Dlt 的重置级别与保留级别均为永恒。",
	], [
		"升级",
		"DltU1.1 的效果为全体 AD（含 A0D）倍率 ×峰值dt^800（Dlt 内 ×峰值dt^2000），膨胀前生效",
		"DltU1.2 的效果为 ET 总量 +2×lg(峰值 dt)",
		"DltU1.3 的效果为 dt 生产 ×TD 总有效购买数",
		"DltU2.1 的效果为 Dlt 内 AD（含 A0D）与 Tickspeed ^1.5，膨胀前生效",
		"DltU2.2 的效果为 IP 获取 ×峰值dt^50（Dlt 内 ×峰值dt^150），膨胀前生效",
		"DltU2.3 的效果为 DB、TB、G 的基础价格增长 ×0.9",
		"",
		...ADI_challengeLines("dlt"),
	])
}

function ADI_ui_text_a() {
	return ADI_formulaPage("反物质（AM）", [
		"A0D",
		"costPcs = —",
		"effPcs = —",
		"Mult = [ (DBMult × C2B × C3B × C7B × InfPWR × PU0.1全体项 × PU0.2 × IU1.1 × IU2.3)^0.3 ]^IC4B → ×DltU1.1 → ^Nerf2.3 → ^DltU2.1 → Dlt（膨胀最后）",
		"Cost = —",
		"amt = max(1, prod0)；prod0 += amt^0.5 × Mult × dt",
		"",
		"A1D–A8D",
		"costPcs = (0 + pcs) × C5C × Nerf2.1",
		"effPcs = [(0 + pcs + max(Continuum) + CC1B + IU2.1 + ER1.4.2 + EC9B + EU1.3) × C1C × C7C × ER1.1.2(×1.04) ÷ Nerf2.1]^(CC1C)",
		"  C1C 仅 A1D；C7C 仅奇数维；ER1.1.2 仅 A8D",
		"MultpP = [Base（C4B→3）^(C4C→0.25) ^(EC1C→0.05) × EC1B] × IPB1.2",
		"Mult = [ MultpP^effPcs × DSMult × ER1.2.2 × DBMult × PU0.1 × PU0.2 × InfPWR × IU1.1 × IU2.3 ÷ C2C × C3C × C2B × C3B × C7B × C13C × IC8C × CPB2.1 × EC11B ]^IC4C ^IC4B → ×DltU1.1 → ^Nerf2.3 → EC9C → EC11C → ^DltU2.1 → Dlt（膨胀最后）",
		"  C6C：A7D/A8D Mult = 0；EC9C：A6D–A8D Mult = 0，其余 Mult ^0.25；EC11C：Mult = min(Mult, lg(Mult) × Mult^0.02)；EC2C：DSMult 系列效果反转",
		"  Start' = Nerf2.2(Start) ÷ C1B；Base' = Nerf2.2(Base × C5B × Nerf1.1)",
		"Cost = (Start' × Base'^costPcs × Scale^((costPcs ÷ s)^2) × IU1.2 ÷ C10C(→DBMult) ÷ ER1.6.2(→Rep^3)) ^(CU4.1→0.98)",
		"amt = (effPcs + prod) ^(C1C，A1D→0.66) ^(C7C，奇数维→0.75)",
		"  prod_n += amt_{n+1} × Mult_{n+1} × Tkspd × dt（同 tick 快照）",
		"  C13C：偶数维不产出，奇数维改为 n→n−2；A1D 的产量直接进入 AM",
		"  Startcost/Basecost/Basescale/MultpP",
		"  A1D: 10/1e2/3/2.125",
		"  A2D: 100/1e3/4/2.25",
		"  A3D: 1e4/1e4/6/2.375",
		"  A4D: 1e7/1e6/9/2.5",
		"  A5D: 1e11/1e9/13/2.625",
		"  A6D: 1e15/1e12/18/2.75",
		"  A7D: 1e20/1e15/24/2.875",
		"  A8D: 1e25/1e20/31/3",
		"DSMult = [ lg(A1Damt ÷ 7)^2 × IC2C × IC2B × CC2C × ER1.2.1 × C8B × ER2.2.2(^0.001) × ER2.3.2(^3) × ER2.4.2(×InfPWR) × ER2.5.2(T1Damt^((lg(10+时间碎片转换的Tickspeed upg))^2)) ]^(ER2.1.2→1.12) × EC2B(在 gain 中锁定) × EC2C",
	], [
		"Tickspeed upg",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs + max(Continuum) + 时间碎片(见永恒说明页) + ER1.5.2) × ER2.2.1 ÷ Nerf2.1",
		"TsMult 的效果为 [ TsUpgEffect^TsEffPcs × IU2.2 × A0Damt × ER1.3.2 ]^Nerf2.3 → ^DltU2.1 → Dlt（膨胀最后）",
		"  TsEffPcs 的效果为 [ (effPcs + TBeffect1 + TBeffect2) × C9C(0.5) ÷ CC3C(5) ]^(IC3C→0.75)",
		"  Tickspeed升级效果为 [ (1.13 + C9B(0.01) + CPB3.1 + Geffect1) × Geffect2 × IC3C(1.08^G) × IU3.1 ]^(EC1C→0.05)",
		"Cost = Nerf2.2(1) × [Nerf2.2(20 × Nerf1.1 ÷ CU3.1)]^costPcs × 3^((costPcs ÷ s)^2)",
		"",
		"DB",
		"costPcs = (0 + pcs) × IC5C × Nerf2.1",
		"effPcs = (0 + pcs + IU3.2 + ER2.5.3 + ER2.3.3 + EC4B) × IC2C × IC7C × IC5B ÷ Nerf2.1",
		"DBMult 的效果为 ([ (3 + CC2B) × IPB1.1 × ER2.2.3(1+Geffect1) ]^effPcs) ^(ER2.1.3→1.5)",
		"  CC2C 时 DBMult 为 1（只加 DS）；C8C 时 DB 失效",
		"Cost = max(0, [2 − ER2.4.3(4×lg(10+IP)^0.75) + (1.25 × C6B(0.95))×costPcs + (1.5 × EC4C(20) × DltU2.3(0.9) × ER1.3.1(0.8) × costPcs ÷ s)^2] × C6C(1.5))",
		"",
		"TB",
		"costPcs = (0 + pcs) × IC5C × Nerf2.1",
		"effPcs = (0 + pcs + IU3.2 + ER2.4.4 + ER2.5.4 + EC6B) × IC2C × IC5B ÷ Nerf2.1",
		"TB 的效果为 TBeffect1 + TBeffect2",
		"  TBeffect1 的效果为 C12C 时 0；否则 [4 + ER2.1.4(3) + IU1.3(2) + ER2.4.4(IU1.3 再 +2)] × effPcs",
		"  TBeffect2 的效果为 [10 + CU2.2(2) + ER2.3.4(√CPB总effPcs) − C12C(6)] × effPcs^(0.75 + CC3B(0.05))",
		"Cost = max(0, [3 − ER2.2.4(4×TsEffPcs^0.75) + (2 × C6B(0.95))×costPcs + (3 × EC6C(10) × DltU2.3(0.9) × ER1.4.1(0.8) × costPcs ÷ s)^2] × C6C(1.5))",
		"",
		"G",
		"costPcs = (0 + pcs) × IC5C × Nerf1.3 × Nerf2.1",
		"effPcs = [(0 + pcs + IU3.2 + PU2.1 + ER2.4.5(+2×lg) + EC8B + dtB1.3) × IC2C × CC4C(×lg(10+CP)) × IC5B ÷ Nerf2.1] ^(IC7C→0.5) ^(CC4C→0.25)",
		"Tickspeed upg 的效果为 Geffect1 与 Geffect2 共同作用于底数",
		"  G' 为 effPcs × C11C",
		"  Geffect1 的效果为 (0.02 + C11B(0.005)) × (1 + G')^(1.25 + ER2.2.5(0.04×[lg(lg(1e10+AM))]^1.5))",
		"  Geffect2 的效果为 (1.01 + IC3B(0.005) + CU5.2(0.003) + ER1.5.1(0.01) + PU1.2(0.003×PU数) + ER2.5.5(0.005×EPB总effPcs^0.25))^G'",
		"Cost = max(0, [4 − ER2.3.5(所有CD和CPB的effPcs) + (4.5 × C6B(0.95))×costPcs + (6 × EC8C(5) × DltU2.3(0.9) × ER2.1.5(0.8) × costPcs ÷ s)^2] × C6C(1.5))",
	], [
		"AD 层：A0D 由 PU1.1 解锁；C8C 时 DB/TB/G 失效；C6C 时 DB/TB/G 改吃 A6D 且价格 ×1.5。",
		"C13C 时 IU 全失效。",
		"Continuum 仅作用于 A1D–A8D 与 Ts；价格/购买仍按整数 pcs。",
	])
}

function ADI_ui_text_ch() {
	return ADI_formulaPage("普通挑战（C）", null, null, [
		"挑战进入和退出的重置级别为无限。",
		"CnC = 进行中限制；CnB = 完成奖励。",
	], ADI_challengeLines("ch"))
}

function ADI_ui_text_inf() {
	return ADI_formulaPage("无限（I）", [
		"ID1–ID8",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs + PU2.2 + EC5B + EC9B) × CC5C ÷ Nerf2.1",
		"MultpP = [ ID_MultpP × ER1.2.4(lg(1e1024+DSMult)^0.25) × ER2.4.1(5) ] ÷ Nerf2.4",
		"Mult = [ MultpP^effPcs × RepMult（IC6C→÷RepMult） × ER1.6.4(RepBonus^0.006) × PU0.1(ID) × CU3.2 × EU1.1 × IC1B((lg TsMult)^1.5) × EC11B ]^(EC5C→0.1) → ^Nerf3.1 → EC9C(第6–8维=0，其余^0.25) → EC11C → Dlt",
		"  IC1B 只在对应的自动 I n D 开启时生效",
		"Cost = Nerf2.2(Start) × Base^costPcs × CC5B^costPcs × Nerf2.2^costPcs × Scale^((costPcs ÷ s)^2)",
		"  Startcost/Basecost/Basescale/MultpP",
		"  ID1: 2e8/1e3/4/15",
		"  ID2: 1e12/2e4/6/20",
		"  ID3: 1e18/1e6/10/25",
		"  ID4: 1e30/1e8/20/30",
		"  ID5: 1e48/3e12/50/35",
		"  ID6: 1e90/1e16/160/40",
		"  ID7: 1e120/1e24/700/45",
		"  ID8: 1e180/1e30/3600/50",
		"amt = effPcs + idProd",
		"  idProd_n += amt_{n+1} × Mult_{n+1} × dt（同 tick 快照，不吃 Tkspd）；ID1 的产量进入 Infinity Power",
		"IPgain = [10^(lg(AM) ÷ (300 + Nerf1.2 − 8×ER1.1.4×NG点²)) × IPB1.3 × IPB1.4 × CPB5.1 × EU1.1 × ER1.3.4(×6^DB) × DltU2.2] → ^Nerf3.1 → Dlt（膨胀最后）",
		"InfTimesGain = C13B × ER2.1.1",
		"InfTimes/s += IU3.3 × InfTimesGain",
		"PowerExp = (3.2 + IC7B + ER1.4.4) × IC7C × IC8C",
	], [
		"IPB1.1–1.4",
		"costPcs = (0 + pcs) × Nerf2.1",
		"effPcs = (0 + pcs + EU2.3 + EC5B) × CC5C × EC5C ÷ Nerf2.1",
		"效果：",
		"  IPB1.1 的效果为 1 + 0.1×effPcs（作用于 DB 底数）",
		"  IPB1.2 的效果为 1 + 0.06×effPcs（作用于 AD每级倍率）",
		"  IPB1.3 的效果为 (2 + EPB1.2(0.05×effPcs^0.5))^effPcs（作用于 IP gain）",
		"  IPB1.4 的效果为 lg(100+InfPWR)^(0.5×effPcs)（NG2 解锁；作用于 IP gain）",
		"Cost",
		"  IPB1.1 = 5^costPcs × 32^((costPcs ÷ s)^1.5) IP",
		"  IPB1.2 = 75^costPcs × 1e5^((costPcs ÷ s)^2) IP",
		"  IPB1.3 = 16^costPcs × 70^((costPcs ÷ s)^1.5) IP",
		"  IPB1.4 = 1e110 × (1e8)^costPcs × 8000^((costPcs ÷ s)^1.5) IP",
	], [
		"IP 超过 1e1000 后，ID / IPB / RepU 只免扣费，不免价格门槛。",
	], [
		"升级",
		"IU1.1 的效果为 所有反物质维度倍率 ×(log(10 + 4×游玩分钟数))^3",
		"IU1.2 的效果为 AD 价格 ÷ IP^1.5",
		"IU1.3 的效果为 TB 第一效果系数 +2",
		"IU1.4 的效果为 IU1.1 的加成同时作用于 CD 倍率与 CP 获取",
		"IU2.1 的效果为 所有 AD 的 effPcs +1.5×(log(1 + 无限次数))^1.5",
		"IU2.2 的效果为 Tickspeed ×2^(已完成挑战数)",
		"IU2.3 的效果为 所有 AD 倍率 ×IP^0.15×(log(100 + IP))^2",
		"IU2.4 的效果为 CD 倍率 ×(log(IP))^3",
		"IU3.1 的效果为 Tickspeed升级效果 ×(1 + 0.015×星系有效数量)",
		"IU3.2 的效果为 DB、TB、G 的有效购买数 +2×(log(10 + IP))^0.25",
		"IU3.3 的效果为 每秒自动获得本次无限可获得无限次数的 10%",
		"IU3.4 的效果为 CPB4.1 指数系数 +0.1，且 CPB4.1 的 costPcs ÷1.05",
		"IU1.4、IU2.4、IU3.4 在 NG2 解锁。",
	])
}

function ADI_ui_text_rep() {
	return ADI_formulaPage("复制品（Rep）", null, [
		"复制间隔 = 1.2 × (1 + 0.001×lg Rep) × 2.5^((lg Rep ÷ 5000)^1.5) ÷ RepSpeed",
		"  lg Rep = lg(复制品数量，下限 1)；RepSpeed 见下方",
		"  RepSpeed 过快导致间隔按精度视为 0 时，每 tick 强制数量 ×1.79e308（不再空转）",
		"RepU1",
		"costPcs = (0 + pcs) × Nerf2.1 × EC10C(×3)",
		"effPcs = (0 + pcs + IC6C(+20) + ER1.5.4 + EC10B) ÷ Nerf2.1",
		"RepSpeed 的效果为 [1.09^effPcs × (IC6B→TsEffPcs^0.25) × (ER2.1.6→2880) × (ER2.2.6→TsEffPcs^1.75) × (ER2.4.6→7^PowerExp)]^(EC10C→0.5)",
		"Cost = [10^(55 + 12×costPcs + 3×(costPcs ÷ s)^2) ÷ ER2.5.6(EP^69) ÷ ER2.3.6(Ctn5资源乘积^3)]^(EC10C→5)",
		"",
		"RepU2",
		"costPcs = (0 + pcs) × Nerf2.1 × EC10C(×3)",
		"effPcs = (0 + pcs + IC6C(+20) + ER1.5.4 + EC10B) ÷ Nerf2.1",
		"RepPower 的效果为 ([1 + 0.04×effPcs + CU4.2(0.03×CLog10(100+Exponent)^0.75)] × ER2.4.6(7^PowerExp))^(ER1.6.1→2) ^(EC10C→0.5)",
		"  CLog10(x) 定义为 lg(x)；ER2.3.1 时 ×2",
		"Cost = [10^(55 + 6×costPcs + 0.2×(costPcs ÷ s)^1.5) ÷ ER2.5.6(EP^69) ÷ ER2.3.6(Ctn5资源乘积^3)]^(EC10C→5)",
	], [
		"IC6C 时 Rep 倍率改为除数，进入时 Rep 数量重置为 1。",
		"ER2.5.6 / ER2.3.6 的分母为 0 时该除项按 1（避免价格 NaN）。",
	])
}

function ADI_ui_text_ic() {
	return ADI_formulaPage("无限挑战（IC）", null, null, [
		"ICnC = 进行中限制；ICnB = 完成奖励。",
		"每个 IC 完成 = 2 个额外普通挑战完成数；每个 CC 完成 = 1 个普通挑战完成数。",
	], ADI_challengeLines("ic"))
}
