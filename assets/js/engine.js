/*
 * GDScriptEngine — simulator GDScript subset untuk latihan di browser.
 * Mendukung: variabel bertipe, ekspresi, if/elif/else, for/while, fungsi,
 * array, dictionary, string formatting, dan beberapa built-in Godot.
 * Tidak terhubung ke Godot asli: ini murni untuk latihan logika.
 */
const GDScriptEngine = (() => {
  'use strict';

  class GDScriptError extends Error {
    constructor(message, line) {
      super(message);
      this.name = 'GDScriptError';
      this.line = line ?? null;
    }
  }

  const KEYWORDS = new Set([
    'var', 'func', 'if', 'elif', 'else', 'for', 'while', 'return', 'break',
    'continue', 'pass', 'in', 'and', 'or', 'not', 'true', 'false', 'null',
    'const', 'match', 'class_name', 'extends', 'signal', 'enum', 'static',
    'await', 'is', 'as', 'preload', 'load', 'self', 'super'
  ]);

  /* ------------------------------------------------------------------ */
  /* Lexer                                                              */
  /* ------------------------------------------------------------------ */

  function tokenize(src) {
    const tokens = [];
    const indents = [0];
    let i = 0;
    let line = 1;
    let bracketDepth = 0;
    let atLineStart = true;
    const n = src.length;

    const push = (type, value = null, ln = line) => {
      tokens.push({ type, value, line: ln });
    };

    while (i < n) {
      if (atLineStart) {
        if (bracketDepth === 0) {
          let col = 0;
          while (i < n && (src[i] === ' ' || src[i] === '\t')) {
            col += src[i] === '\t' ? 4 : 1;
            i++;
          }
          if (i >= n) break;
          if (src[i] === '\r') {
            i++;
            continue;
          }
          if (src[i] === '\n') {
            i++;
            line++;
            continue;
          }
          if (src[i] === '#') {
            while (i < n && src[i] !== '\n') i++;
            if (i < n) {
              i++;
              line++;
            }
            continue;
          }

          const current = indents[indents.length - 1];
          if (col > current) {
            indents.push(col);
            push('INDENT');
          } else if (col < current) {
            while (col < indents[indents.length - 1]) {
              indents.pop();
              push('DEDENT');
            }
            if (col !== indents[indents.length - 1]) {
              throw new GDScriptError(
                'Indentasi tidak konsisten. Gunakan jumlah Tab/spasi yang sama di setiap blok.',
                line
              );
            }
          }
          atLineStart = false;
        } else {
          while (i < n && (src[i] === ' ' || src[i] === '\t' || src[i] === '\r')) i++;
          if (i >= n) break;
          if (src[i] === '\n') {
            i++;
            line++;
            continue;
          }
          if (src[i] === '#') {
            while (i < n && src[i] !== '\n') i++;
            if (i < n) {
              i++;
              line++;
            }
            continue;
          }
          atLineStart = false;
        }
      }

      const ch = src[i];

      if (ch === '\r') {
        i++;
        continue;
      }

      if (ch === '\n') {
        if (bracketDepth === 0) push('NEWLINE');
        i++;
        line++;
        atLineStart = true;
        continue;
      }

      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }

      if (ch === '#') {
        while (i < n && src[i] !== '\n') i++;
        continue;
      }

      if (ch === '"' || ch === "'") {
        const quote = ch;
        const startLine = line;
        i++;
        let out = '';
        let closed = false;
        while (i < n) {
          const c = src[i];
          if (c === '\\') {
            const e = src[i + 1];
            const escapes = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'" };
            if (e !== undefined && Object.prototype.hasOwnProperty.call(escapes, e)) {
              out += escapes[e];
              i += 2;
              continue;
            }
            out += e === undefined ? '' : e;
            i += 2;
            continue;
          }
          if (c === quote) {
            i++;
            closed = true;
            break;
          }
          if (c === '\n') break;
          out += c;
          i++;
        }
        if (!closed) {
          throw new GDScriptError('String tidak ditutup. Tambahkan tanda kutip penutup.', startLine);
        }
        push('STRING', out, startLine);
        continue;
      }

      if (ch >= '0' && ch <= '9') {
        const start = i;
        while (i < n && src[i] >= '0' && src[i] <= '9') i++;
        let isFloat = false;
        if (src[i] === '.' && src[i + 1] >= '0' && src[i + 1] <= '9') {
          isFloat = true;
          i++;
          while (i < n && src[i] >= '0' && src[i] <= '9') i++;
        }
        const raw = src.slice(start, i);
        push('NUMBER', isFloat ? Number(raw) : BigInt(raw));
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        const start = i;
        while (i < n && /[A-Za-z0-9_]/.test(src[i])) i++;
        push('IDENT', src.slice(start, i));
        continue;
      }

      const two = src.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '->', ':='].includes(two)) {
        push(two, two);
        i += 2;
        continue;
      }

      const one = src[i];
      if ('+-*/%=<>()[]{},:.;'.includes(one)) {
        if (one === '(' || one === '[' || one === '{') bracketDepth++;
        else if (one === ')' || one === ']' || one === '}') bracketDepth = Math.max(0, bracketDepth - 1);
        if (one === ';') {
          if (bracketDepth === 0) push('NEWLINE');
          i++;
          continue;
        }
        push(one, one);
        i++;
        continue;
      }

      throw new GDScriptError(`Karakter tidak dikenal: '${one}'`, line);
    }

    if (bracketDepth > 0) {
      throw new GDScriptError('Kurung tutup tidak lengkap. Periksa tanda ), ], atau }.', line);
    }

    if (tokens.length === 0 || tokens[tokens.length - 1].type !== 'NEWLINE') {
      push('NEWLINE');
    }
    while (indents.length > 1) {
      indents.pop();
      push('DEDENT');
    }
    push('EOF');
    return tokens;
  }

  /* ------------------------------------------------------------------ */
  /* Parser                                                             */
  /* ------------------------------------------------------------------ */

  function describeToken(t) {
    if (!t) return 'akhir file';
    switch (t.type) {
      case 'NEWLINE': return 'akhir baris';
      case 'INDENT': return 'indentasi';
      case 'DEDENT': return 'dedentasi';
      case 'EOF': return 'akhir file';
      case 'NUMBER': return `angka ${t.value}`;
      case 'STRING': return 'string';
      case 'IDENT': return `'${t.value}'`;
      default: return `'${t.type}'`;
    }
  }

  class Parser {
    constructor(tokens) {
      this.tokens = tokens;
      this.pos = 0;
    }

    peek(offset = 0) {
      return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
    }

    is(type) {
      const t = this.peek();
      if (!t) return false;
      if (t.type === type) return true;
      return t.type === 'IDENT' && t.value === type;
    }

    match(type) {
      if (this.is(type)) {
        this.pos++;
        return true;
      }
      return false;
    }

    expect(type, message) {
      if (!this.is(type)) {
        this.error(message || `Diharapkan ${describeToken({ type })}.`);
      }
      return this.tokens[this.pos++];
    }

    error(message, token) {
      const t = token || this.peek();
      throw new GDScriptError(message, t ? t.line : null);
    }

    skipBracketGroup() {
      this.expect('[', "Diharapkan '['.");
      let depth = 1;
      while (depth > 0) {
        const tok = this.tokens[this.pos++];
        if (!tok) this.error('Kurung siku tidak ditutup.');
        if (tok.type === 'EOF') this.error('Kurung siku tidak ditutup.');
        if (tok.type === '[') depth++;
        else if (tok.type === ']') depth--;
      }
    }

    parseProgram() {
      const stmts = [];
      while (!this.is('EOF')) {
        if (this.is('NEWLINE')) {
          this.pos++;
          continue;
        }
        if (this.is('DEDENT')) this.error('Indentasi tidak terduga.');
        if (this.is('INDENT')) this.error('Baris pertama tidak boleh menjorok ke dalam.');
        stmts.push(this.parseStatement());
      }
      return stmts;
    }

    endStatement() {
      if (this.is('EOF')) return;
      if (!this.is('NEWLINE')) this.error('Diharapkan akhir baris setelah pernyataan.');
      this.pos++;
    }

    parseBlock() {
      this.expect('NEWLINE', "Diharapkan baris baru setelah ':'.");
      if (!this.is('INDENT')) {
        this.error('Blok kode harus diindentasi. Tekan Tab untuk menjorokkan baris.');
      }
      this.pos++;
      const stmts = [];
      while (!this.is('DEDENT')) {
        if (this.is('EOF')) this.error('Blok kode tidak ditutup dengan benar.');
        if (this.is('NEWLINE')) {
          this.pos++;
          continue;
        }
        stmts.push(this.parseStatement());
      }
      this.expect('DEDENT');
      if (stmts.length === 0) {
        this.error("Blok kode kosong. Gunakan 'pass' jika belum ada isi.");
      }
      return stmts;
    }

    parseStatement() {
      const t = this.peek();
      if (t.type === 'IDENT') {
        switch (t.value) {
          case 'var':
          case 'const':
            return this.parseVar();
          case 'func':
            return this.parseFunc();
          case 'if':
            return this.parseIf();
          case 'for':
            return this.parseFor();
          case 'while':
            return this.parseWhile();
          case 'return':
            return this.parseReturn();
          case 'break':
            this.pos++;
            this.endStatement();
            return { kind: 'break', line: t.line };
          case 'continue':
            this.pos++;
            this.endStatement();
            return { kind: 'continue', line: t.line };
          case 'pass':
            this.pos++;
            this.endStatement();
            return { kind: 'pass', line: t.line };
          case 'elif':
          case 'else':
            this.error(`'${t.value}' dipakai tanpa if.`);
            break;
          default:
            break;
        }
      }
      return this.parseSimpleStatement();
    }

    parseVar() {
      const startLine = this.peek().line;
      this.pos++;
      const nameTok = this.expect('IDENT', 'Diharapkan nama variabel.');
      let type = null;
      if (this.match(':')) {
        const typeTok = this.expect('IDENT', `Diharapkan tipe data untuk '${nameTok.value}'.`);
        type = typeTok.value;
        if (this.is('[')) this.skipBracketGroup();
      }
      let init = null;
      if (this.is('=') || this.is(':=')) {
        this.pos++;
        init = this.parseExpression();
      }
      this.endStatement();
      return { kind: 'var', name: nameTok.value, type, init, line: startLine };
    }

    parseFunc() {
      const startLine = this.peek().line;
      this.pos++;
      const nameTok = this.expect('IDENT', 'Diharapkan nama fungsi setelah func.');
      this.expect('(', "Diharapkan '(' setelah nama fungsi.");
      const params = [];
      while (!this.is(')')) {
        const p = this.expect('IDENT', 'Diharapkan nama parameter.');
        if (this.match(':')) {
          this.expect('IDENT', `Diharapkan tipe parameter '${p.value}'.`);
          if (this.is('[')) this.skipBracketGroup();
        }
        let def = null;
        if (this.match('=')) def = this.parseExpression();
        params.push({ name: p.value, default: def });
        if (!this.match(',')) break;
      }
      this.expect(')', "Diharapkan ')' untuk menutup daftar parameter.");
      if (this.match('->')) {
        this.expect('IDENT', 'Diharapkan tipe kembalian fungsi.');
        if (this.is('[')) this.skipBracketGroup();
      }
      this.expect(':', "Diharapkan ':' sebelum blok fungsi.");
      const body = this.parseBlock();
      return { kind: 'func', name: nameTok.value, params, body, line: startLine };
    }

    parseIf() {
      const startLine = this.peek().line;
      this.pos++;
      const branches = [];
      let cond = this.parseExpression();
      this.expect(':', "Diharapkan ':' setelah kondisi if.");
      let body = this.parseBlock();
      branches.push({ cond, body });
      while (this.is('elif')) {
        this.pos++;
        cond = this.parseExpression();
        this.expect(':', "Diharapkan ':' setelah kondisi elif.");
        body = this.parseBlock();
        branches.push({ cond, body });
      }
      let elseBody = null;
      if (this.is('else')) {
        this.pos++;
        this.expect(':', "Diharapkan ':' setelah else.");
        elseBody = this.parseBlock();
      }
      return { kind: 'if', branches, elseBody, line: startLine };
    }

    parseFor() {
      const startLine = this.peek().line;
      this.pos++;
      const varTok = this.expect('IDENT', 'Diharapkan nama variabel setelah for.');
      this.expect('in', "Diharapkan 'in' pada perulangan for.");
      const iterable = this.parseExpression();
      this.expect(':', "Diharapkan ':' setelah for.");
      const body = this.parseBlock();
      return { kind: 'for', variable: varTok.value, iterable, body, line: startLine };
    }

    parseWhile() {
      const startLine = this.peek().line;
      this.pos++;
      const cond = this.parseExpression();
      this.expect(':', "Diharapkan ':' setelah kondisi while.");
      const body = this.parseBlock();
      return { kind: 'while', cond, body, line: startLine };
    }

    parseReturn() {
      const startLine = this.peek().line;
      this.pos++;
      let value = null;
      if (!this.is('NEWLINE') && !this.is('EOF')) value = this.parseExpression();
      this.endStatement();
      return { kind: 'return', value, line: startLine };
    }

    parseSimpleStatement() {
      const startLine = this.peek().line;
      const expr = this.parseExpression();
      const targetTypes = ['=', '+=', '-=', '*=', '/='];
      if (targetTypes.includes(this.peek().type)) {
        const op = this.tokens[this.pos++].type;
        const value = this.parseExpression();
        this.endStatement();
        if (!['identifier', 'index', 'member'].includes(expr.kind)) {
          this.error('Nilai di sebelah kiri harus berupa variabel, item array, atau kunci dictionary.');
        }
        return { kind: 'assign', target: expr, op, value, line: startLine };
      }
      this.endStatement();
      return { kind: 'expr', expr, line: startLine };
    }

    /* -------------------------- Expressions ------------------------- */

    parseExpression() {
      return this.parseOr();
    }

    parseOr() {
      let left = this.parseAnd();
      while (this.is('or')) {
        const t = this.tokens[this.pos++];
        const right = this.parseAnd();
        left = { kind: 'binary', op: 'or', left, right, line: t.line };
      }
      return left;
    }

    parseAnd() {
      let left = this.parseNot();
      while (this.is('and')) {
        const t = this.tokens[this.pos++];
        const right = this.parseNot();
        left = { kind: 'binary', op: 'and', left, right, line: t.line };
      }
      return left;
    }

    parseNot() {
      if (this.is('not')) {
        const t = this.tokens[this.pos++];
        return { kind: 'unary', op: 'not', operand: this.parseNot(), line: t.line };
      }
      return this.parseComparison();
    }

    parseComparison() {
      let left = this.parseAdditive();
      while (true) {
        const t = this.peek();
        const isComparison = ['==', '!=', '<', '<=', '>', '>='].includes(t.type);
        const isIn = t.type === 'IDENT' && t.value === 'in';
        if (!isComparison && !isIn) break;
        this.pos++;
        const op = isIn ? 'in' : t.type;
        const right = this.parseAdditive();
        left = { kind: 'binary', op, left, right, line: t.line };
      }
      return left;
    }

    parseAdditive() {
      let left = this.parseMultiplicative();
      while (this.is('+') || this.is('-')) {
        const op = this.tokens[this.pos++].type;
        const right = this.parseMultiplicative();
        left = { kind: 'binary', op, left, right, line: left.line };
      }
      return left;
    }

    parseMultiplicative() {
      let left = this.parseUnary();
      while (this.is('*') || this.is('/') || this.is('%')) {
        const op = this.tokens[this.pos++].type;
        const right = this.parseUnary();
        left = { kind: 'binary', op, left, right, line: left.line };
      }
      return left;
    }

    parseUnary() {
      const t = this.peek();
      if (t.type === '-' || t.type === '+') {
        this.pos++;
        return { kind: 'unary', op: t.type, operand: this.parseUnary(), line: t.line };
      }
      return this.parsePostfix();
    }

    parsePostfix() {
      let expr = this.parsePrimary();
      while (true) {
        if (this.is('(')) {
          const line = this.peek().line;
          this.pos++;
          const args = [];
          if (!this.is(')')) {
            while (true) {
              args.push(this.parseExpression());
              if (!this.match(',')) break;
            }
          }
          this.expect(')', "Diharapkan ')' untuk menutup pemanggilan fungsi.");
          expr = { kind: 'call', callee: expr, args, line };
        } else if (this.is('[')) {
          const line = this.peek().line;
          this.pos++;
          const index = this.parseExpression();
          this.expect(']', "Diharapkan ']' untuk menutup indeks.");
          expr = { kind: 'index', object: expr, index, line };
        } else if (this.is('.')) {
          this.pos++;
          const prop = this.expect('IDENT', "Diharapkan nama properti setelah '.'.");
          expr = { kind: 'member', object: expr, property: prop.value, line: prop.line };
        } else {
          break;
        }
      }
      return expr;
    }

    parsePrimary() {
      const t = this.peek();
      if (t.type === 'NUMBER' || t.type === 'STRING') {
        this.pos++;
        return { kind: 'literal', value: t.value, line: t.line };
      }
      if (t.type === 'IDENT') {
        if (t.value === 'true') {
          this.pos++;
          return { kind: 'literal', value: true, line: t.line };
        }
        if (t.value === 'false') {
          this.pos++;
          return { kind: 'literal', value: false, line: t.line };
        }
        if (t.value === 'null') {
          this.pos++;
          return { kind: 'literal', value: null, line: t.line };
        }
        if (KEYWORDS.has(t.value) && !['preload', 'load'].includes(t.value)) {
          this.error(`Kata kunci '${t.value}' tidak bisa dipakai di sini.`);
        }
        this.pos++;
        return { kind: 'identifier', name: t.value, line: t.line };
      }
      if (t.type === '(') {
        this.pos++;
        const expr = this.parseExpression();
        this.expect(')', "Diharapkan ')' untuk menutup ekspresi.");
        return expr;
      }
      if (t.type === '[') {
        this.pos++;
        const elements = [];
        if (!this.is(']')) {
          while (true) {
            elements.push(this.parseExpression());
            if (!this.match(',')) break;
            if (this.is(']')) break;
          }
        }
        this.expect(']', "Diharapkan ']' untuk menutup array.");
        return { kind: 'array', elements, line: t.line };
      }
      if (t.type === '{') {
        this.pos++;
        const pairs = [];
        if (!this.is('}')) {
          while (true) {
            const key = this.parseExpression();
            this.expect(':', "Diharapkan ':' antara kunci dan nilai dictionary.");
            const value = this.parseExpression();
            pairs.push({ key, value });
            if (!this.match(',')) break;
            if (this.is('}')) break;
          }
        }
        this.expect('}', "Diharapkan '}' untuk menutup dictionary.");
        return { kind: 'dict', pairs, line: t.line };
      }
      this.error(`Ekspresi tidak lengkap. Ditemukan ${describeToken(t)}.`);
      return null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Runtime helpers                                                    */
  /* ------------------------------------------------------------------ */

  const isNumeric = (v) => typeof v === 'bigint' || typeof v === 'number';

  function toNumber(v) {
    return typeof v === 'bigint' ? Number(v) : v;
  }

  function formatNumber(n) {
    if (Number.isNaN(n)) return 'nan';
    if (!Number.isFinite(n)) return n > 0 ? 'inf' : '-inf';
    const trimmed = Number(n.toPrecision(12));
    let s = String(trimmed);
    return s;
  }

  function repr(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'bigint') return v.toString();
    if (typeof v === 'number') return formatNumber(v);
    if (typeof v === 'string') {
      return '"' + v.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
    }
    if (Array.isArray(v)) return '[' + v.map(repr).join(', ') + ']';
    if (v instanceof Map) {
      return '{ ' + Array.from(v.entries()).map(([k, val]) => repr(k) + ': ' + repr(val)).join(', ') + ' }';
    }
    if (v instanceof UserFunction || v instanceof Builtin) return '<function>';
    return String(v);
  }

  function toStr(v) {
    if (typeof v === 'string') return v;
    return repr(v);
  }

  function isTruthy(v) {
    if (typeof v === 'boolean') return v;
    if (v === null || v === undefined) return false;
    if (typeof v === 'bigint') return v !== 0n;
    if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
    if (typeof v === 'string') return v.length > 0;
    if (Array.isArray(v)) return v.length > 0;
    if (v instanceof Map) return v.size > 0;
    return true;
  }

  function areEqual(a, b) {
    if (isNumeric(a) && isNumeric(b)) return Number(a) === Number(b);
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every((item, i) => areEqual(item, b[i]));
    }
    if (a instanceof Map && b instanceof Map) {
      if (a.size !== b.size) return false;
      for (const [key, value] of a) {
        if (!b.has(key)) return false;
        if (!areEqual(value, b.get(key))) return false;
      }
      return true;
    }
    return a === b;
  }

  function defaultForType(type) {
    switch (type) {
      case 'int': return 0n;
      case 'float': return 0;
      case 'bool': return false;
      case 'String': return '';
      case 'Array': return [];
      case 'Dictionary': return new Map();
      default: return null;
    }
  }

  function toBigIntStrict(v, line, context) {
    if (typeof v === 'bigint') return v;
    if (typeof v === 'number' && Number.isInteger(v)) return BigInt(v);
    throw new GDScriptError(`${context || 'Operasi ini'} membutuhkan bilangan bulat.`, line);
  }

  class ReturnSignal {
    constructor(value) { this.value = value; }
  }
  class BreakSignal {}
  class ContinueSignal {}

  class Env {
    constructor(parent = null) {
      this.parent = parent;
      this.vars = new Map();
    }

    get(name, line) {
      let env = this;
      while (env) {
        if (env.vars.has(name)) return env.vars.get(name);
        env = env.parent;
      }
      throw new GDScriptError(`Variabel '${name}' belum didefinisikan.`, line);
    }

    set(name, value, line) {
      let env = this;
      while (env) {
        if (env.vars.has(name)) {
          env.vars.set(name, value);
          return;
        }
        env = env.parent;
      }
      throw new GDScriptError(`Variabel '${name}' belum didefinisikan.`, line);
    }

    define(name, value) {
      this.vars.set(name, value);
    }
  }

  class UserFunction {
    constructor(name, params, body, closure) {
      this.name = name;
      this.params = params;
      this.body = body;
      this.closure = closure;
    }
  }

  class Builtin {
    constructor(name, fn) {
      this.name = name;
      this.fn = fn;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Interpreter                                                        */
  /* ------------------------------------------------------------------ */

  class Interpreter {
    constructor(logs, maxSteps) {
      this.logs = logs;
      this.maxSteps = maxSteps;
      this.steps = 0;
      this.callDepth = 0;
      this.global = new Env(null);
      this.installBuiltins();
    }

    installBuiltins() {
      const def = (name, fn) => this.global.define(name, new Builtin(name, fn));

      def('print', (args) => {
        if (this.logs.length >= 2000) {
          throw new GDScriptError('Output terlalu banyak. Kurangi jumlah print di dalam perulangan.', null);
        }
        this.logs.push(args.map(toStr).join(''));
        return null;
      });

      def('str', (args) => {
        if (args.length !== 1) throw new GDScriptError('str() membutuhkan tepat 1 argumen.', null);
        return toStr(args[0]);
      });

      def('int', (args) => {
        if (args.length !== 1) throw new GDScriptError('int() membutuhkan tepat 1 argumen.', null);
        const v = args[0];
        if (typeof v === 'bigint') return v;
        if (typeof v === 'number') return BigInt(Math.trunc(v));
        if (typeof v === 'boolean') return v ? 1n : 0n;
        if (typeof v === 'string') {
          const parsed = parseFloat(v);
          return Number.isFinite(parsed) ? BigInt(Math.trunc(parsed)) : 0n;
        }
        return 0n;
      });

      def('float', (args) => {
        if (args.length !== 1) throw new GDScriptError('float() membutuhkan tepat 1 argumen.', null);
        const v = args[0];
        if (typeof v === 'bigint') return Number(v);
        if (typeof v === 'number') return v;
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v === 'string') {
          const parsed = parseFloat(v);
          return Number.isFinite(parsed) ? parsed : 0;
        }
        return 0;
      });

      def('len', (args) => {
        if (args.length !== 1) throw new GDScriptError('len() membutuhkan tepat 1 argumen.', null);
        const v = args[0];
        if (typeof v === 'string') return BigInt(v.length);
        if (Array.isArray(v)) return BigInt(v.length);
        if (v instanceof Map) return BigInt(v.size);
        throw new GDScriptError('len() hanya menerima String, Array, atau Dictionary.', null);
      });

      def('range', (args, line) => {
        if (args.length < 1 || args.length > 3) {
          throw new GDScriptError('range() membutuhkan 1 sampai 3 argumen.', line);
        }
        const nums = args.map((v) => toBigIntStrict(v, line, 'range()'));
        let start = 0n;
        let stop;
        let step = 1n;
        if (nums.length === 1) {
          stop = nums[0];
        } else {
          start = nums[0];
          stop = nums[1];
          if (nums.length === 3) step = nums[2];
        }
        if (step === 0n) throw new GDScriptError('Langkah range() tidak boleh 0.', line);
        const out = [];
        if (step > 0n) {
          for (let x = start; x < stop; x += step) {
            out.push(x);
            if (out.length > 100000) throw new GDScriptError('range() menghasilkan terlalu banyak item.', line);
          }
        } else {
          for (let x = start; x > stop; x += step) {
            out.push(x);
            if (out.length > 100000) throw new GDScriptError('range() menghasilkan terlalu banyak item.', line);
          }
        }
        return out;
      });

      def('abs', (args, line) => {
        if (args.length !== 1 || !isNumeric(args[0])) {
          throw new GDScriptError('abs() membutuhkan 1 argumen angka.', line);
        }
        const v = args[0];
        if (typeof v === 'bigint') return v < 0n ? -v : v;
        return Math.abs(v);
      });

      def('min', (args, line) => {
        if (args.length < 1) throw new GDScriptError('min() membutuhkan minimal 1 argumen.', line);
        let best = args[0];
        for (const v of args.slice(1)) {
          if (!isNumeric(v) || !isNumeric(best)) throw new GDScriptError('min() hanya menerima angka.', line);
          if (Number(v) < Number(best)) best = v;
        }
        return best;
      });

      def('max', (args, line) => {
        if (args.length < 1) throw new GDScriptError('max() membutuhkan minimal 1 argumen.', line);
        let best = args[0];
        for (const v of args.slice(1)) {
          if (!isNumeric(v) || !isNumeric(best)) throw new GDScriptError('max() hanya menerima angka.', line);
          if (Number(v) > Number(best)) best = v;
        }
        return best;
      });

      def('clamp', (args, line) => {
        if (args.length !== 3 || !args.every(isNumeric)) {
          throw new GDScriptError('clamp() membutuhkan 3 argumen angka.', line);
        }
        const [v, lo, hi] = args;
        if (Number(v) < Number(lo)) return lo;
        if (Number(v) > Number(hi)) return hi;
        return v;
      });

      def('floor', (args, line) => {
        if (args.length !== 1 || !isNumeric(args[0])) {
          throw new GDScriptError('floor() membutuhkan 1 argumen angka.', line);
        }
        return BigInt(Math.floor(Number(args[0])));
      });

      def('ceil', (args, line) => {
        if (args.length !== 1 || !isNumeric(args[0])) {
          throw new GDScriptError('ceil() membutuhkan 1 argumen angka.', line);
        }
        return BigInt(Math.ceil(Number(args[0])));
      });

      def('round', (args, line) => {
        if (args.length !== 1 || !isNumeric(args[0])) {
          throw new GDScriptError('round() membutuhkan 1 argumen angka.', line);
        }
        return BigInt(Math.round(Number(args[0])));
      });
    }

    tick(line) {
      this.steps++;
      if (this.steps > this.maxSteps) {
        throw new GDScriptError(
          'Kode berjalan terlalu lama. Periksa apakah ada perulangan yang tidak pernah berhenti.',
          line
        );
      }
    }

    run(ast) {
      for (const stmt of ast) {
        if (stmt.kind === 'func') this.execStatement(stmt, this.global);
      }
      for (const stmt of ast) {
        if (stmt.kind !== 'func') this.execStatement(stmt, this.global);
      }
    }

    execBlock(statements, parentEnv) {
      const env = new Env(parentEnv);
      for (const stmt of statements) this.execStatement(stmt, env);
    }

    execStatement(stmt, env) {
      this.tick(stmt.line);
      switch (stmt.kind) {
        case 'var': {
          const value = stmt.init ? this.evalExpr(stmt.init, env) : defaultForType(stmt.type);
          env.define(stmt.name, value);
          return;
        }
        case 'func':
          env.define(stmt.name, new UserFunction(stmt.name, stmt.params, stmt.body, env));
          return;
        case 'expr':
          this.evalExpr(stmt.expr, env);
          return;
        case 'assign': {
          let value = this.evalExpr(stmt.value, env);
          const target = stmt.target;
          if (target.kind === 'identifier') {
            if (stmt.op !== '=') {
              const old = env.get(target.name, stmt.line);
              value = this.binary(stmt.op.charAt(0), old, value, stmt.line);
            }
            env.set(target.name, value, stmt.line);
            return;
          }
          if (target.kind === 'index') {
            const obj = this.evalExpr(target.object, env);
            const idx = this.evalExpr(target.index, env);
            if (stmt.op !== '=') {
              const old = this.getIndex(obj, idx, stmt.line);
              value = this.binary(stmt.op.charAt(0), old, value, stmt.line);
            }
            this.setIndex(obj, idx, value, stmt.line);
            return;
          }
          throw new GDScriptError('Target assignment tidak didukung.', stmt.line);
        }
        case 'if': {
          for (const branch of stmt.branches) {
            if (isTruthy(this.evalExpr(branch.cond, env))) {
              this.execBlock(branch.body, env);
              return;
            }
          }
          if (stmt.elseBody) this.execBlock(stmt.elseBody, env);
          return;
        }
        case 'for': {
          const iterable = this.evalExpr(stmt.iterable, env);
          let items;
          if (Array.isArray(iterable)) items = iterable;
          else if (iterable instanceof Map) items = Array.from(iterable.keys());
          else if (typeof iterable === 'string') items = Array.from(iterable);
          else {
            throw new GDScriptError(
              'Nilai setelah "in" harus berupa Array, Dictionary, atau String.',
              stmt.line
            );
          }
          const loopEnv = new Env(env);
          for (const item of items) {
            this.tick(stmt.line);
            loopEnv.define(stmt.variable, item);
            try {
              this.execBlock(stmt.body, loopEnv);
            } catch (signal) {
              if (signal instanceof BreakSignal) break;
              if (signal instanceof ContinueSignal) continue;
              throw signal;
            }
          }
          return;
        }
        case 'while': {
          while (isTruthy(this.evalExpr(stmt.cond, env))) {
            this.tick(stmt.line);
            try {
              this.execBlock(stmt.body, env);
            } catch (signal) {
              if (signal instanceof BreakSignal) break;
              if (signal instanceof ContinueSignal) continue;
              throw signal;
            }
          }
          return;
        }
        case 'return': {
          const value = stmt.value ? this.evalExpr(stmt.value, env) : null;
          throw new ReturnSignal(value);
        }
        case 'break':
          throw new BreakSignal();
        case 'continue':
          throw new ContinueSignal();
        case 'pass':
          return;
        default:
          throw new GDScriptError('Pernyataan tidak dikenal.', stmt.line);
      }
    }

    evalExpr(expr, env) {
      switch (expr.kind) {
        case 'literal':
          return expr.value;
        case 'identifier':
          return env.get(expr.name, expr.line);
        case 'array':
          return expr.elements.map((el) => this.evalExpr(el, env));
        case 'dict': {
          const map = new Map();
          for (const pair of expr.pairs) {
            const key = this.evalExpr(pair.key, env);
            const value = this.evalExpr(pair.value, env);
            map.set(key, value);
          }
          return map;
        }
        case 'unary': {
          if (expr.op === 'not') return !isTruthy(this.evalExpr(expr.operand, env));
          const value = this.evalExpr(expr.operand, env);
          if (!isNumeric(value)) {
            throw new GDScriptError(`Operator '${expr.op}' hanya bisa dipakai untuk angka.`, expr.line);
          }
          if (expr.op === '-') return typeof value === 'bigint' ? -value : -value;
          return value;
        }
        case 'binary': {
          if (expr.op === 'and') {
            const left = this.evalExpr(expr.left, env);
            if (!isTruthy(left)) return false;
            return isTruthy(this.evalExpr(expr.right, env));
          }
          if (expr.op === 'or') {
            const left = this.evalExpr(expr.left, env);
            if (isTruthy(left)) return true;
            return isTruthy(this.evalExpr(expr.right, env));
          }
          const left = this.evalExpr(expr.left, env);
          const right = this.evalExpr(expr.right, env);
          return this.binary(expr.op, left, right, expr.line);
        }
        case 'member': {
          const recv = this.evalExpr(expr.object, env);
          if (recv instanceof Map && recv.has(expr.property)) return recv.get(expr.property);
          throw new GDScriptError(
            `Properti '${expr.property}' tidak tersedia. Gunakan pemanggilan method seperti .size().`,
            expr.line
          );
        }
        case 'index': {
          const obj = this.evalExpr(expr.object, env);
          const idx = this.evalExpr(expr.index, env);
          return this.getIndex(obj, idx, expr.line);
        }
        case 'call': {
          const line = expr.line;
          if (expr.callee.kind === 'member') {
            const recv = this.evalExpr(expr.callee.object, env);
            const args = expr.args.map((a) => this.evalExpr(a, env));
            return this.callMethod(recv, expr.callee.property, args, line);
          }
          const fn = this.evalExpr(expr.callee, env);
          const args = expr.args.map((a) => this.evalExpr(a, env));
          return this.callValue(fn, args, line);
        }
        default:
          throw new GDScriptError('Ekspresi tidak dikenal.', expr.line);
      }
    }

    callValue(fn, args, line) {
      if (fn instanceof Builtin) return fn.fn(args, line);
      if (fn instanceof UserFunction) return this.callUser(fn, args, line);
      throw new GDScriptError('Nilai ini bukan fungsi, jadi tidak bisa dipanggil.', line);
    }

    callUser(fn, args, line) {
      if (args.length > fn.params.length) {
        throw new GDScriptError(
          `Fungsi '${fn.name}()' hanya menerima ${fn.params.length} argumen, tetapi diberi ${args.length}.`,
          line
        );
      }
      const required = fn.params.filter((p) => !p.default).length;
      if (args.length < required) {
        throw new GDScriptError(
          `Fungsi '${fn.name}()' membutuhkan ${required} argumen, tetapi hanya diberi ${args.length}.`,
          line
        );
      }
      this.callDepth++;
      if (this.callDepth > 150) {
        this.callDepth--;
        throw new GDScriptError('Rekursi terlalu dalam. Pastikan fungsi punya kondisi berhenti.', line);
      }
      try {
        const fnEnv = new Env(fn.closure || this.global);
        for (let i = 0; i < fn.params.length; i++) {
          const param = fn.params[i];
          let value;
          if (i < args.length) value = args[i];
          else if (param.default) value = this.evalExpr(param.default, fnEnv);
          else value = null;
          fnEnv.define(param.name, value);
        }
        try {
          this.execBlock(fn.body, fnEnv);
        } catch (signal) {
          if (signal instanceof ReturnSignal) return signal.value;
          throw signal;
        }
        return null;
      } finally {
        this.callDepth--;
      }
    }

    callMethod(recv, name, args, line) {
      if (Array.isArray(recv)) {
        switch (name) {
          case 'size': return BigInt(recv.length);
          case 'is_empty': return recv.length === 0;
          case 'append':
            if (args.length !== 1) throw new GDScriptError('append() membutuhkan 1 argumen.', line);
            recv.push(args[0]);
            return null;
          case 'has':
            if (args.length !== 1) throw new GDScriptError('has() membutuhkan 1 argumen.', line);
            return recv.some((item) => areEqual(item, args[0]));
          case 'pop_back':
            return recv.length ? recv.pop() : null;
          case 'clear':
            recv.length = 0;
            return null;
          default:
            throw new GDScriptError(`Method '${name}()' tidak tersedia untuk Array.`, line);
        }
      }
      if (typeof recv === 'string') {
        switch (name) {
          case 'length': return BigInt(recv.length);
          case 'to_upper': return recv.toUpperCase();
          case 'to_lower': return recv.toLowerCase();
          case 'contains': return recv.includes(toStr(args[0]));
          case 'begins_with': return recv.startsWith(toStr(args[0]));
          case 'ends_with': return recv.endsWith(toStr(args[0]));
          case 'is_empty': return recv.length === 0;
          default:
            throw new GDScriptError(`Method '${name}()' tidak tersedia untuk String.`, line);
        }
      }
      if (recv instanceof Map) {
        switch (name) {
          case 'size': return BigInt(recv.size);
          case 'is_empty': return recv.size === 0;
          case 'has': return recv.has(args[0]);
          case 'keys': return Array.from(recv.keys());
          case 'values': return Array.from(recv.values());
          case 'erase': return recv.delete(args[0]);
          default:
            throw new GDScriptError(`Method '${name}()' tidak tersedia untuk Dictionary.`, line);
        }
      }
      throw new GDScriptError(`Method '${name}()' tidak tersedia untuk nilai ini.`, line);
    }

    getIndex(obj, idx, line) {
      if (Array.isArray(obj)) {
        let i = Number(toBigIntStrict(idx, line, 'Indeks array'));
        if (i < 0) i += obj.length;
        if (i < 0 || i >= obj.length) {
          throw new GDScriptError(`Indeks ${toStr(idx)} di luar jangkauan array (ukuran ${obj.length}).`, line);
        }
        return obj[i];
      }
      if (typeof obj === 'string') {
        let i = Number(toBigIntStrict(idx, line, 'Indeks string'));
        if (i < 0) i += obj.length;
        if (i < 0 || i >= obj.length) {
          throw new GDScriptError(`Indeks ${toStr(idx)} di luar jangkauan string.`, line);
        }
        return obj[i];
      }
      if (obj instanceof Map) {
        if (!obj.has(idx)) {
          throw new GDScriptError(`Kunci ${repr(idx)} tidak ditemukan di dictionary.`, line);
        }
        return obj.get(idx);
      }
      throw new GDScriptError('Nilai ini tidak bisa diakses dengan tanda [ ].', line);
    }

    setIndex(obj, idx, value, line) {
      if (Array.isArray(obj)) {
        let i = Number(toBigIntStrict(idx, line, 'Indeks array'));
        if (i < 0) i += obj.length;
        if (i < 0 || i >= obj.length) {
          throw new GDScriptError(`Indeks ${toStr(idx)} di luar jangkauan array (ukuran ${obj.length}).`, line);
        }
        obj[i] = value;
        return;
      }
      if (obj instanceof Map) {
        obj.set(idx, value);
        return;
      }
      throw new GDScriptError('Nilai ini tidak bisa diubah dengan tanda [ ].', line);
    }

    binary(op, left, right, line) {
      if (op === '==') return areEqual(left, right);
      if (op === '!=') return !areEqual(left, right);

      if (['<', '<=', '>', '>='].includes(op)) {
        if (isNumeric(left) && isNumeric(right)) {
          const a = Number(left);
          const b = Number(right);
          switch (op) {
            case '<': return a < b;
            case '<=': return a <= b;
            case '>': return a > b;
            case '>=': return a >= b;
          }
        }
        if (typeof left === 'string' && typeof right === 'string') {
          switch (op) {
            case '<': return left < right;
            case '<=': return left <= right;
            case '>': return left > right;
            case '>=': return left >= right;
          }
        }
        throw new GDScriptError(`Nilai tidak bisa dibandingkan dengan operator '${op}'.`, line);
      }

      if (op === 'in') {
        if (Array.isArray(right)) return right.some((item) => areEqual(item, left));
        if (typeof right === 'string') return right.includes(toStr(left));
        if (right instanceof Map) return right.has(left);
        throw new GDScriptError("Operator 'in' membutuhkan Array, String, atau Dictionary di sisi kanan.", line);
      }

      if (op === '+') {
        if (typeof left === 'string' || typeof right === 'string') {
          return toStr(left) + toStr(right);
        }
        if (Array.isArray(left) && Array.isArray(right)) return left.concat(right);
      }

      if (op === '%' && typeof left === 'string') {
        return this.formatString(left, right, line);
      }

      if (!isNumeric(left) || !isNumeric(right)) {
        throw new GDScriptError(`Operator '${op}' tidak bisa dipakai untuk tipe nilai ini.`, line);
      }

      if (typeof left === 'bigint' && typeof right === 'bigint') {
        switch (op) {
          case '+': return left + right;
          case '-': return left - right;
          case '*': return left * right;
          case '/':
            if (right === 0n) throw new GDScriptError('Pembagian dengan nol tidak diperbolehkan.', line);
            return left / right;
          case '%':
            if (right === 0n) throw new GDScriptError('Modulo dengan nol tidak diperbolehkan.', line);
            return left % right;
          default:
            throw new GDScriptError(`Operator '${op}' tidak dikenal.`, line);
        }
      }

      const a = Number(left);
      const b = Number(right);
      switch (op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/':
          if (b === 0) throw new GDScriptError('Pembagian dengan nol tidak diperbolehkan.', line);
          return a / b;
        case '%':
          if (b === 0) throw new GDScriptError('Modulo dengan nol tidak diperbolehkan.', line);
          return a % b;
        default:
          throw new GDScriptError(`Operator '${op}' tidak dikenal.`, line);
      }
    }

    formatString(fmt, arg, line) {
      const args = Array.isArray(arg) ? arg : [arg];
      let index = 0;
      return fmt.replace(/%([sdif%])/g, (match, type) => {
        if (type === '%') return '%';
        if (index >= args.length) {
          throw new GDScriptError('Jumlah argumen kurang untuk format string.', line);
        }
        const value = args[index++];
        if (type === 'd' || type === 'i') {
          return String(Math.trunc(Number(value)));
        }
        if (type === 'f') {
          return Number(value).toFixed(6);
        }
        return toStr(value);
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                         */
  /* ------------------------------------------------------------------ */

  function run(source, options = {}) {
    const logs = [];
    const maxSteps = options.maxSteps || 200000;
    try {
      const tokens = tokenize(source);
      const ast = new Parser(tokens).parseProgram();
      const interpreter = new Interpreter(logs, maxSteps);
      interpreter.run(ast);
      return { ok: true, output: logs, error: null, line: null };
    } catch (err) {
      if (err instanceof GDScriptError) {
        return { ok: false, output: logs, error: err.message, line: err.line };
      }
      if (err instanceof ReturnSignal) {
        return { ok: false, output: logs, error: "'return' hanya bisa dipakai di dalam fungsi.", line: null };
      }
      if (err instanceof BreakSignal) {
        return { ok: false, output: logs, error: "'break' hanya bisa dipakai di dalam perulangan.", line: null };
      }
      if (err instanceof ContinueSignal) {
        return { ok: false, output: logs, error: "'continue' hanya bisa dipakai di dalam perulangan.", line: null };
      }
      if (err instanceof RangeError) {
        return { ok: false, output: logs, error: 'Kode terlalu dalam (rekursi tanpa henti?).', line: null };
      }
      return {
        ok: false,
        output: logs,
        error: 'Kesalahan internal: ' + (err && err.message ? err.message : String(err)),
        line: null
      };
    }
  }

  return { run, repr, formatNumber };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GDScriptEngine;
}
