export type CodeLang = 'python' | 'javascript' | 'typescript' | 'html' | 'css' | 'sql' | 'pseudo';
export type TokenKind = 'plain' | 'keyword' | 'string' | 'number' | 'comment' | 'fn';
export type Token = { text: string; kind: TokenKind };

const KEYWORDS: Record<CodeLang, Set<string>> = {
  python: new Set([
    'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'and', 'or', 'not', 'True', 'False',
    'None', 'import', 'from', 'as', 'class', 'break', 'continue', 'pass', 'range', 'print', 'len',
  ]),
  javascript: new Set([
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'of', 'in', 'true',
    'false', 'null', 'undefined', 'new', 'class', 'import', 'from', 'export', 'async', 'await',
  ]),
  typescript: new Set([
    'const', 'let', 'function', 'return', 'if', 'else', 'for', 'of', 'true', 'false', 'null',
    'new', 'class', 'import', 'from', 'export', 'type', 'interface', 'number', 'string', 'boolean',
  ]),
  html: new Set(['html', 'head', 'body', 'title', 'h1', 'h2', 'p', 'a', 'img', 'ul', 'li', 'div', 'button', 'href', 'src', 'alt']),
  css: new Set(['color', 'background', 'font', 'size', 'margin', 'padding', 'display', 'flex', 'border', 'width', 'height']),
  sql: new Set([
    'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER', 'BY', 'GROUP', 'INSERT', 'INTO', 'VALUES',
    'UPDATE', 'SET', 'DELETE', 'JOIN', 'ON', 'AS', 'LIMIT', 'NOT', 'NULL',
  ]),
  pseudo: new Set(['SE', 'SENÃO', 'ENTÃO', 'ENQUANTO', 'REPITA', 'VEZES', 'FIM', 'E', 'OU']),
};

const COMMENT: Record<CodeLang, string> = {
  python: '#',
  javascript: '//',
  typescript: '//',
  html: '<!--',
  css: '/*',
  sql: '--',
  pseudo: '//',
};

const TOKEN = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-zÀ-ÿ_][\wÀ-ÿ]*)|(\s+)|([^\sA-Za-zÀ-ÿ_\d"'`]+)/g;

/** Realce de sintaxe simples, por linha. Suficiente para trechos didáticos. */
export function tokenize(line: string, lang: CodeLang): Token[] {
  const marker = COMMENT[lang];
  const commentAt = findCommentStart(line, marker);
  const codePart = commentAt >= 0 ? line.slice(0, commentAt) : line;
  const tokens: Token[] = [];
  const keywords = KEYWORDS[lang];

  for (const m of codePart.matchAll(TOKEN)) {
    const [text, str, num, word] = m;
    if (str) tokens.push({ text, kind: 'string' });
    else if (num) tokens.push({ text, kind: 'number' });
    else if (word) {
      const rest = codePart.slice((m.index ?? 0) + text.length);
      const kw = lang === 'sql' ? keywords.has(word.toUpperCase()) : keywords.has(word);
      tokens.push({ text, kind: kw ? 'keyword' : rest.startsWith('(') ? 'fn' : 'plain' });
    } else tokens.push({ text, kind: 'plain' });
  }
  if (commentAt >= 0) tokens.push({ text: line.slice(commentAt), kind: 'comment' });
  return merge(tokens);
}

function findCommentStart(line: string, marker: string): number {
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (line.startsWith(marker, i)) return i;
  }
  return -1;
}

function merge(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (const t of tokens) {
    const last = out[out.length - 1];
    if (last && last.kind === t.kind) last.text += t.text;
    else out.push({ ...t });
  }
  return out;
}
