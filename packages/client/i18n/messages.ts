// (G15.79 · แชมป์ 2 ม.ค. 2027 · เจ้าของสั่งทำเกม 2 ภาษา)
// หาข้อความไทยที่ผู้เล่นอ่านได้ในไฟล์ต้นฉบับ แล้วเขียนไฟล์เดียวกันเป็นภาษาอังกฤษตอน build หน้าอังกฤษ
// ไฟล์ต้นฉบับไม่เปลี่ยน · หน้าไทยไม่ผ่านไฟล์นี้เลย · คีย์ = ข้อความไทย ค่าที่แทรกเขียนเป็น {0} {1}
interface Ast { type: string; start: number; end: number; [key: string]: any }
export interface Segment { from: number; to: number; key: string; args: number[] }
export interface Site { start: number; end: number; text: string; exprs: { start: number; end: number }[]; segs: Segment[]; kind: "string" | "key" | "template" | "regex" }
export interface Risky { line: number; what: string; text: string }

export const THAI = /[\u0E01-\u0E5B]/;
const MARK = 0xe000, FORMS = 500; // an expression inside a template, kept as one private character while we cut the text
const isMark = (c: number) => c >= MARK && c < MARK + 1000;
const KEEP_INSIDE = new Set(["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSTypeAssertion", "TSEnumDeclaration", "TSEnumBody", "TSEnumMember", "TSExportAssignment", "TSParameterProperty", "TSInstantiationExpression"]);
const TYPE_KEYS = new Set(["typeAnnotation", "typeParameters", "typeArguments", "returnType", "superTypeArguments", "implements"]);

/** Cuts readable Thai pieces out of a text: HTML by tag, CSS without its comments, plain text whole. */
export function pieces(text: string): [number, number][] {
  const out: [number, number][] = [];
  const add = (from: number, to: number) => {
    while (from < to && /\s/.test(text[from]!)) from++;
    while (to > from && /\s/.test(text[to - 1]!)) to--;
    if (from < to && THAI.test(text.slice(from, to))) out.push([from, to]);
  };
  const css = (from: number, to: number) => {
    const part = text.slice(from, to).replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));
    for (const m of part.matchAll(/(["'])((?:\\.|(?!\1)[^\\])*)\1/g)) add(from + m.index + 1, from + m.index + 1 + m[2]!.length);
  };
  const html = /<\/?[a-zA-Z][^<>]*>|<!--/.test(text);
  if (!html) {
    if (/\{[^{}]*:[^{}]*[;}]/.test(text) && /[.#@a-z][^{}]*\{/.test(text)) css(0, text.length);
    else add(0, text.length);
    return out;
  }
  const re = /<!--[\s\S]*?-->|<style\b[^>]*>([\s\S]*?)<\/style>|<\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^"'>])*>/g;
  let at = 0;
  for (const m of text.matchAll(re)) {
    add(at, m.index);
    at = m.index + m[0].length;
    if (m[0].startsWith("<!--")) continue;
    if (m[1] !== undefined) { const s = m.index + m[0].indexOf(">") + 1; css(s, s + m[1].length); continue; }
    for (const a of m[0].matchAll(/=\s*(["'])([\s\S]*?)\1/g)) add(m.index + a.index + a[0].length - 1 - a[2]!.length, m.index + a.index + a[0].length - 1);
  }
  add(at, text.length);
  return out;
}

/** "ใส่แล้ว <mark>/<mark> ชิ้น" → key "ใส่แล้ว {0}/{1} ชิ้น" and the expressions it holds. */
export function keyOf(part: string): { key: string; args: number[] } {
  const args: number[] = [];
  let key = "";
  for (const c of part) { const n = c.charCodeAt(0); if (isMark(n)) { key += `{${args.length}}`; args.push(n - MARK); } else key += c; }
  return { key, args };
}

/** Every place with Thai text, outermost first. `risky` = code that compares or searches text. */
export function scan(code: string, program: unknown): { sites: Site[]; risky: Risky[] } {
  const sites: Site[] = [], risky: Risky[] = [];
  const line = (pos: number) => { let n = 1; for (let i = code.indexOf("\n"); i >= 0 && i < pos; i = code.indexOf("\n", i + 1)) n++; return n; };
  const make = (node: Ast, text: string, exprs: Site["exprs"], kind: Site["kind"]) => {
    const segs = pieces(text).map(([from, to]) => ({ from, to, ...keyOf(text.slice(from, to)) }));
    if (segs.length) sites.push({ start: node.start, end: node.end, text, exprs, segs, kind });
  };
  const walk = (node: any, parent: Ast | null, slot: string): void => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { for (const n of node) walk(n, parent, slot); return; }
    if (typeof node.type !== "string") return;
    if (node.type.startsWith("TS") && !KEEP_INSIDE.has(node.type)) return;
    if (/^(Import|Export)/.test(node.type)) { for (const k of ["declaration", "expression"]) if (node[k]) walk(node[k], node, k); return; }
    if (node.type === "ExpressionStatement" && node.directive) return;
    if (node.type === "Literal") {
      if (node.regex) { if (THAI.test(node.regex.pattern)) {
        // a pattern that reads Thai needs its own English line: "/กด E/g": "/Press E/g"
        const text = code.slice(node.start, node.end);
        sites.push({ start: node.start, end: node.end, text, exprs: [], segs: [{ from: 0, to: text.length, key: text, args: [] }], kind: "regex" });
        risky.push({ line: line(node.start), what: "regex", text });
      }
      return; }
      if (typeof node.value !== "string" || !THAI.test(node.value)) return;
      const key = parent && /^(Property|PropertyDefinition|MethodDefinition)$/.test(parent.type) && slot === "key" && !parent.computed;
      make(node, node.value, [], key ? "key" : "string");
      if ((parent?.type === "BinaryExpression" && parent.operator !== "+") || parent?.type === "SwitchCase") risky.push({ line: line(node.start), what: "compare", text: node.value });
      return;
    }
    if (node.type === "Identifier") {
      if (!THAI.test(node.name)) return;
      // { มีนา: … } is the same key as { "มีนา": … }
      if (parent?.type === "Property" && slot === "key" && !parent.computed && !parent.shorthand) make(node, node.name, [], "key");
      else risky.push({ line: line(node.start), what: "name", text: node.name });
      return;
    }
    if (node.type === "TemplateLiteral") {
      let text = "";
      node.quasis.forEach((q: any, i: number) => { text += q.value.cooked ?? q.value.raw; if (i < node.expressions.length) text += String.fromCharCode(MARK + i); });
      if (THAI.test(text)) make(node, text, node.expressions.map((e: Ast) => ({ start: e.start, end: e.end })), "template");
      for (const e of node.expressions) walk(e, node, "expressions");
      return;
    }
    if (node.type === "BinaryExpression" && node.operator === "+") {
      // "เหลือ " + n + " วิ" reads as one sentence, so it is translated as one
      const parts: Ast[] = [];
      const flat = (n: any): void => { if (n.type === "BinaryExpression" && n.operator === "+") { flat(n.left); parts.push(n.right); } else parts.push(n); };
      flat(node);
      const isText = (n: Ast) => n.type === "TemplateLiteral" || (n.type === "Literal" && typeof n.value === "string");
      const first = parts.findIndex(isText);
      if (first >= 0 && parts.some((n) => isText(n) && THAI.test(code.slice(n.start, n.end)))) {
        // numbers before the first text are added up before they join it
        const list: any[] = first > 1 ? [{ start: node.start, end: parts[first - 1]!.end, whole: parts.slice(0, first) as Ast[] }, ...parts.slice(first)] : parts;
        let text = "";
        const exprs: Site["exprs"] = [], inner: Ast[] = [];
        for (const n of list) {
          if (!n.whole && n.type === "Literal" && typeof n.value === "string") text += n.value;
          else if (!n.whole && n.type === "TemplateLiteral") n.quasis.forEach((q: any, i: number) => {
            text += q.value.cooked ?? q.value.raw;
            if (i < n.expressions.length) { text += String.fromCharCode(MARK + exprs.length); exprs.push({ start: n.expressions[i].start, end: n.expressions[i].end }); inner.push(n.expressions[i]); }
          });
          else { text += String.fromCharCode(MARK + exprs.length); exprs.push({ start: n.start, end: n.end }); inner.push(...(n.whole ?? [n])); }
        }
        make(node, text, exprs, "template");
        for (const e of inner) walk(e, node, "expressions");
        return;
      }
    }
    if (node.type === "CallExpression") {
      const callee = node.callee, name: string = callee?.property?.name ?? "";
      if (callee?.object?.name === "console") return; // for developers only
      if (/^(includes|startsWith|endsWith|indexOf|lastIndexOf|replace|replaceAll|split|match|search|test)$/.test(name))
        for (const a of node.arguments) if (a.type === "Literal" && typeof a.value === "string" && THAI.test(a.value)) risky.push({ line: line(a.start), what: name, text: a.value });
    }
    for (const k of Object.keys(node)) {
      if (k === "type" || k === "start" || k === "end" || k === "range" || k === "loc" || TYPE_KEYS.has(k)) continue;
      const v = node[k];
      if (v && typeof v === "object") walk(v, node, k);
    }
  };
  walk((program as Ast).body, program as Ast, "body");
  sites.sort((a, b) => a.start - b.start || b.end - a.end);
  return { sites, risky };
}

const quote = (s: string) => JSON.stringify(s).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

/** The same source with English text. Words missing from the list stay Thai and are reported. */
export function toEnglish(code: string, program: unknown, words: (key: string) => string | undefined, missing: (key: string) => void = () => {}): string | undefined {
  const { sites } = scan(code, program);
  if (!sites.length) return undefined;
  let i = 0;
  const range = (from: number, to: number): string => {
    let out = "", at = from;
    while (i < sites.length && sites[i]!.start < to) {
      const s = sites[i++]!;
      out += code.slice(at, s.start) + site(s);
      at = s.end;
    }
    return out + code.slice(at, to);
  };
  const site = (s: Site): string => {
    if (s.kind === "regex") { const en = words(s.text); if (en === undefined) missing(s.text); return en ?? s.text; }
    let text = "", at = 0;
    const forms: [number, string, string][] = [];
    for (const g of s.segs) {
      const en = words(g.key);
      text += s.text.slice(at, g.from);
      if (en === undefined) { missing(g.key); text += s.text.slice(g.from, g.to); }
      else text += en.replace(/\{(\d+)(?:#([^{}|]*)\|([^{}|]*))?\}/g, (_, n: string, one?: string, many?: string) => {
        const arg = g.args[Number(n)];
        if (arg === undefined) throw new Error(`{${n}} is not in the Thai text: ${g.key}`);
        if (one === undefined) return String.fromCharCode(MARK + arg);
        forms.push([arg, one, many!]);
        return String.fromCharCode(MARK + FORMS + forms.length - 1);
      });
      at = g.to;
    }
    text += s.text.slice(at);
    if (s.kind !== "template") return quote(text);
    // expressions may hold Thai of their own and may have changed places
    const done = s.exprs.map((e) => range(e.start, e.end));
    const put = (n: number) => { if (n < FORMS) return done[n]; const [arg, one, many] = forms[n - FORMS]!; return `Number(${done[arg]}) === 1 ? ${quote(one)} : ${quote(many)}`; };
    let out = "`";
    for (const c of text) { const n = c.charCodeAt(0); out += isMark(n) ? "${" + put(n - MARK) + "}" : c === "`" || c === "\\" ? "\\" + c : c === "$" ? "\\$" : c; }
    return out + "`";
  };
  return range(0, code.length);
}
