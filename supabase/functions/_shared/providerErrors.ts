// Pure helper for ai.ts, kept separate so Vitest can test it (providerErrors.test.ts).

/**
 * For a rejected request (400/404/422) only: the provider's own one-line reason, e.g. "max_tokens is
 * too large". Auth errors give nothing here. Anything shaped like a key or token is removed.
 */
export function requestProblem(status: number, body: string): string {
  if (status !== 400 && status !== 404 && status !== 422) return "";
  let msg = body;
  try {
    const j = JSON.parse(body);
    const m = j?.error?.message ?? j?.message ?? j?.detail ?? j?.error;
    msg = typeof m === "string" ? m : JSON.stringify(m ?? "");
  } catch { /* not JSON: use the raw text */ }
  return msg.replace(/(nvapi-|sk-|Bearer\s+)\S+/gi, "[removed]").replace(/[A-Za-z0-9_-]{32,}/g, "[removed]")
    .replace(/\s+/g, " ").trim().slice(0, 120);
}
