import crypto from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32(input: string) {
  let bits = "";
  for (const c of input.replace(/[\s=-]/g, "").toUpperCase()) {
    const v = ALPHABET.indexOf(c);
    if (v < 0) throw new Error("bad base32");
    bits += v.toString(2).padStart(5, "0");
  }
  const out: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}

function code(secret: Buffer, counter: number) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", secret).update(msg).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}

/** RFC 6238 authenticator code check (30 s steps, one step of clock drift either way). */
export function verifyTotp(secretBase32: string, given: string) {
  const g = given.replace(/\s/g, "");
  if (!/^\d{6}$/.test(g)) return false;
  const secret = base32(secretBase32);
  const step = Math.floor(Date.now() / 30_000);
  let ok = false;
  for (const d of [-1, 0, 1]) {
    const want = code(secret, step + d);
    if (crypto.timingSafeEqual(Buffer.from(want), Buffer.from(g))) ok = true; // no early exit
  }
  return ok;
}
