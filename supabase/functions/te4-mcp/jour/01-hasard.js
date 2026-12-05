// TE4 2.0 — étape 3 : le hasard du serveur, identique au Python des sources.
// SHA-256 et SHA-512 synchrones, et random.Random de Python (Mersenne Twister, graine texte) :
// le même tirage donne le même résultat ici et dans le code des INSTRUCTIONS ou de SIMULATION DES MATCHS.

const J = (typeof globalThis !== "undefined" && globalThis.__TE4J) || {};
if (typeof globalThis !== "undefined") globalThis.__TE4J = J;

J.utf8 = s => new TextEncoder().encode(s);

J.sha256 = function (msg) {
  const b = typeof msg === "string" ? J.utf8(msg) : msg;
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const l = b.length, nb = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(nb);
  m.set(b); m[l] = 0x80;
  const bits = l * 8; for (let i = 0; i < 8; i++) m[nb - 1 - i] = Math.floor(bits / Math.pow(2, 8 * i)) & 255;
  const w = new Uint32Array(64);
  for (let o = 0; o < nb; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], c = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((c >>> 17) | (c << 15)) ^ ((c >>> 19) | (c << 13)) ^ (c >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b2, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const mj = (a & b2) ^ (a & c) ^ (b2 & c);
      const t2 = (S0 + mj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b2; b2 = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b2; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return Array.from(H, x => x.toString(16).padStart(8, "0")).join("");
};

// SHA-512 avec des BigInt (sert seulement à la graine texte de random.Random)
J.sha512bytes = function (b) {
  const M = (1n << 64n) - 1n;
  const K = ["428a2f98d728ae22", "7137449123ef65cd", "b5c0fbcfec4d3b2f", "e9b5dba58189dbbc", "3956c25bf348b538", "59f111f1b605d019", "923f82a4af194f9b", "ab1c5ed5da6d8118", "d807aa98a3030242", "12835b0145706fbe", "243185be4ee4b28c", "550c7dc3d5ffb4e2", "72be5d74f27b896f", "80deb1fe3b1696b1", "9bdc06a725c71235", "c19bf174cf692694", "e49b69c19ef14ad2", "efbe4786384f25e3", "0fc19dc68b8cd5b5", "240ca1cc77ac9c65", "2de92c6f592b0275", "4a7484aa6ea6e483", "5cb0a9dcbd41fbd4", "76f988da831153b5", "983e5152ee66dfab", "a831c66d2db43210", "b00327c898fb213f", "bf597fc7beef0ee4", "c6e00bf33da88fc2", "d5a79147930aa725", "06ca6351e003826f", "142929670a0e6e70", "27b70a8546d22ffc", "2e1b21385c26c926", "4d2c6dfc5ac42aed", "53380d139d95b3df", "650a73548baf63de", "766a0abb3c77b2a8", "81c2c92e47edaee6", "92722c851482353b", "a2bfe8a14cf10364", "a81a664bbc423001", "c24b8b70d0f89791", "c76c51a30654be30", "d192e819d6ef5218", "d69906245565a910", "f40e35855771202a", "106aa07032bbd1b8", "19a4c116b8d2d0c8", "1e376c085141ab53", "2748774cdf8eeb99", "34b0bcb5e19b48a8", "391c0cb3c5c95a63", "4ed8aa4ae3418acb", "5b9cca4f7763e373", "682e6ff3d6b2b8a3", "748f82ee5defb2fc", "78a5636f43172f60", "84c87814a1f0ab72", "8cc702081a6439ec", "90befffa23631e28", "a4506cebde82bde9", "bef9a3f7b2c67915", "c67178f2e372532b", "ca273eceea26619c", "d186b8c721c0c207", "eada7dd6cde0eb1e", "f57d4f7fee6ed178", "06f067aa72176fba", "0a637dc5a2c898a6", "113f9804bef90dae", "1b710b35131c471b", "28db77f523047d84", "32caab7b40c72493", "3c9ebe0a15c9bebc", "431d67c49c100d4c", "4cc5d4becb3e42b6", "597f299cfc657e2a", "5fcb6fab3ad6faec", "6c44198c4a475817"].map(x => BigInt("0x" + x));
  let H = ["6a09e667f3bcc908", "bb67ae8584caa73b", "3c6ef372fe94f82b", "a54ff53a5f1d36f1", "510e527fade682d1", "9b05688c2b3e6c1f", "1f83d9abfb41bd6b", "5be0cd19137e2179"].map(x => BigInt("0x" + x));
  const rotr = (x, n) => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M;
  const l = b.length, nb = ((l + 17 + 127) >> 7) << 7, m = new Uint8Array(nb);
  m.set(b); m[l] = 0x80;
  let bits = BigInt(l) * 8n; for (let i = 0; i < 16; i++) { m[nb - 1 - i] = Number(bits & 255n); bits >>= 8n; }
  for (let o = 0; o < nb; o += 128) {
    const w = new Array(80);
    for (let i = 0; i < 16; i++) { let v = 0n; for (let j = 0; j < 8; j++) v = (v << 8n) | BigInt(m[o + 8 * i + j]); w[i] = v; }
    for (let i = 16; i < 80; i++) {
      const s0 = rotr(w[i - 15], 1) ^ rotr(w[i - 15], 8) ^ (w[i - 15] >> 7n);
      const s1 = rotr(w[i - 2], 19) ^ rotr(w[i - 2], 61) ^ (w[i - 2] >> 6n);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & M;
    }
    let [a, b2, c, d, e, f, g, h] = H;
    for (let i = 0; i < 80; i++) {
      const S1 = rotr(e, 14) ^ rotr(e, 18) ^ rotr(e, 41);
      const ch = (e & f) ^ (~e & M & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) & M;
      const S0 = rotr(a, 28) ^ rotr(a, 34) ^ rotr(a, 39);
      const mj = (a & b2) ^ (a & c) ^ (b2 & c);
      const t2 = (S0 + mj) & M;
      h = g; g = f; f = e; e = (d + t1) & M; d = c; c = b2; b2 = a; a = (t1 + t2) & M;
    }
    H = [a, b2, c, d, e, f, g, h].map((x, i) => (H[i] + x) & M);
  }
  const out = new Uint8Array(64);
  H.forEach((x, i) => { for (let j = 0; j < 8; j++) out[8 * i + j] = Number((x >> BigInt(56 - 8 * j)) & 255n); });
  return out;
};

// random.Random(graine texte) de Python 3 : graine = int(texte + sha512(texte)), init_by_array, genrand_res53
J.PyRandom = function (seedStr) {
  const mt = new Uint32Array(624); let mti = 625;
  const init_genrand = s => { mt[0] = s >>> 0; for (mti = 1; mti < 624; mti++) { const p = mt[mti - 1] ^ (mt[mti - 1] >>> 30); mt[mti] = (Math.imul(1812433253, p) + mti) >>> 0; } };
  const init_by_array = key => {
    init_genrand(19650218); let i = 1, j = 0; const n = key.length;
    for (let k = Math.max(624, n); k; k--) {
      const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(p, 1664525)) + key[j] + j) >>> 0; i++; j++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; } if (j >= n) j = 0;
    }
    for (let k = 623; k; k--) {
      const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(p, 1566083941)) - i) >>> 0; i++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
    }
    mt[0] = 0x80000000;
  };
  const genrand = () => {
    if (mti >= 624) {
      for (let kk = 0; kk < 624; kk++) {
        const y = (mt[kk] & 0x80000000) | (mt[(kk + 1) % 624] & 0x7fffffff);
        mt[kk] = mt[(kk + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      mti = 0;
    }
    let y = mt[mti++];
    y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;
    return y >>> 0;
  };
  // la graine : les octets du texte suivis de son SHA-512, lus comme un entier big-endian, découpé en mots de 32 bits (poids faible d'abord)
  const tb = J.utf8(seedStr), hb = J.sha512bytes(tb), all = new Uint8Array(tb.length + 64);
  all.set(tb); all.set(hb, tb.length);
  const key = [];
  for (let end = all.length; end > 0; end -= 4) {
    let v = 0; for (let q = Math.max(0, end - 4); q < end; q++) v = (v * 256) + all[q];
    key.push(v >>> 0);
  }
  while (key.length > 1 && key[key.length - 1] === 0) key.pop();
  init_by_array(key);
  let gaussNext = null;
  const r = {
    random() { const a = genrand() >>> 5, b = genrand() >>> 6; return (a * 67108864 + b) / 9007199254740992; },
    getrandbits(k) { return genrand() >>> (32 - k); },
    randbelow(n) { const k = Math.floor(Math.log2(n)) + 1; let x = r.getrandbits(k); while (x >= n) x = r.getrandbits(k); return x; },
    choice(seq) { return seq[r.randbelow(seq.length)]; },
    randrange(a, b) { return a + r.randbelow(b - a); },
    gauss(mu, sigma) {
      let z = gaussNext; gaussNext = null;
      if (z === null) { const x2pi = r.random() * 2 * Math.PI, g2rad = Math.sqrt(-2 * Math.log(1 - r.random())); z = Math.cos(x2pi) * g2rad; gaussNext = Math.sin(x2pi) * g2rad; }
      return mu + z * sigma;
    }
  };
  return r;
};

// round(x, n) de Python (pas d'égalité possible avec nos nombres : toFixed suffit)
J.pyRound = (x, n) => parseFloat(x.toFixed(n));
// un nombre stable entre 0 et 1 tiré d'un texte (pour tout ce qui n'a pas besoin du Python)
J.h01 = s => parseInt(J.sha256(s).slice(0, 8), 16) / 4294967296;
J.rng = s => J.PyRandom(s);
