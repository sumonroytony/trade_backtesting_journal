/**
 * Safely evaluates arithmetic formulas referencing numeric column keys.
 * Example: "{col_net_pnl} / {col_risk}" or "({col_exit} - {col_entry}) * 10"
 * Uses a recursive-descent parser (no eval / Function).
 */
export function evaluateFormula(
  formula: string | null | undefined,
  rowData: Record<string, unknown>
): number | null {
  if (!formula || !formula.trim()) return null;

  let missingRef = false;
  const resolved = formula.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => {
    const raw = rowData[key];
    if (raw === null || raw === undefined || raw === "") {
      missingRef = true;
      return "0";
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) {
      missingRef = true;
      return "0";
    }
    return String(num);
  });

  if (missingRef) return null;

  const tokens = tokenize(resolved);
  if (!tokens) return null;

  let pos = 0;

  function peek(): string | undefined {
    return tokens?.[pos];
  }

  function consume(): string {
    return tokens![pos++];
  }

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;

    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parseFactor();
    if (left === null) return null;

    while (peek() === "*" || peek() === "/") {
      const op = consume();
      const right = parseFactor();
      if (right === null) return null;
      if (op === "/") {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseFactor(): number | null {
    const token = peek();
    if (!token) return null;

    if (token === "-") {
      consume();
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (token === "+") {
      consume();
      return parseFactor();
    }
    if (token === "(") {
      consume();
      const val = parseExpression();
      if (val === null || peek() !== ")") return null;
      consume();
      return val;
    }
    const num = Number(token);
    if (!Number.isFinite(num)) return null;
    consume();
    return num;
  }

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
    return null;
  }
  return Math.round(result * 1000) / 1000;
}

function tokenize(expr: string): string[] | null {
  const tokens: string[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ("+-*/()".includes(ch)) {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === ".") dotCount++;
        if (dotCount > 1) return null;
        numStr += expr[i++];
      }
      if (numStr === ".") return null;
      tokens.push(numStr);
      continue;
    }
    return null;
  }
  return tokens;
}
