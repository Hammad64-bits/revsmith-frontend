export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export interface ParsedCurl {
  url?: string;
  method: HttpMethod;
  headers: Array<{ key: string; value: string }>; // simple KV, structurally compatible with KeyValuePair
  body?: string;
}

// Split a shell-like string into args, respecting quotes and escapes
function splitShellArgs(input: string): string[] {
  const args: string[] = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let escapeNext = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (escapeNext) {
      current += ch;
      escapeNext = false;
      continue;
    }
    if (ch === '\\') {
      escapeNext = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && /\s/.test(ch)) {
      if (current.length > 0) {
        args.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) args.push(current);
  return args;
}

function unquote(value: string): string {
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

export function parseCurlCommand(command: string): ParsedCurl {
  const tokens = splitShellArgs(command.trim());
  if (tokens.length === 0 || tokens[0].toLowerCase() !== 'curl') {
    return { method: 'GET', headers: [] };
  }

  let url: string | undefined;
  let method: HttpMethod | undefined;
  const headers: Array<{ key: string; value: string }> = [];
  let body: string | undefined;
  let useGetWithData = false; // -G flag

  const dataFlags = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-ascii', '--data-urlencode']);

  for (let i = 1; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t === '-X' || t === '--request') {
      const next = tokens[i + 1];
      if (next) {
        method = (unquote(next).toUpperCase() as HttpMethod);
        i += 1;
      }
      continue;
    }
    if (t === '-H' || t === '--header') {
      const next = tokens[i + 1];
      if (next) {
        const hv = unquote(next);
        const sep = hv.indexOf(':');
        if (sep !== -1) {
          const key = hv.slice(0, sep).trim();
          const value = hv.slice(sep + 1).trim();
          if (key) headers.push({ key, value });
        }
        i += 1;
      }
      continue;
    }
    if (dataFlags.has(t)) {
      const next = tokens[i + 1];
      if (next) {
        const v = unquote(next);
        // If multiple data flags are present, join with & (typical for form/urlencoded)
        body = body ? `${body}&${v}` : v;
        i += 1;
      }
      continue;
    }
    if (t === '-G' || t === '--get') {
      useGetWithData = true;
      continue;
    }
    if (t.startsWith('-')) {
      // Skip other flags
      continue;
    }
    // First non-flag token is URL
    if (!url) {
      url = unquote(t);
    }
  }

  // If no explicit method but body present and not -G, default to POST per curl behavior
  if (!method) {
    if (body && !useGetWithData) method = 'POST';
    else method = 'GET';
  }

  // If -G used with data, append body as query string
  if (useGetWithData && url && body) {
    const hasQuery = url.includes('?');
    const joiner = hasQuery ? '&' : '?';
    url = `${url}${joiner}${body}`;
    // For -G, body is not a JSON payload
    body = undefined;
    method = 'GET';
  }

  return { url, method, headers, body };
}

export function isJsonString(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return false;
  try { JSON.parse(trimmed); return true; } catch { return false; }
}


