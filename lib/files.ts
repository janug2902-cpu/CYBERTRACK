export function detect(b: Uint8Array) {
  if (!b.length || b.length > 3145728) return null;
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => b[i] === n))
    return ["png", "image/png"];
  if (b[0] === 255 && b[1] === 216 && b[2] === 255)
    return ["jpg", "image/jpeg"];
  if (new TextDecoder().decode(b.slice(0, 5)) === "%PDF-")
    return ["pdf", "application/pdf"];
  try {
    const s = new TextDecoder("utf-8", { fatal: true }).decode(b);
    if (!s.includes("\0") && !/<[a-z!]/i.test(s)) return ["txt", "text/plain"];
  } catch {}
  return null;
}
