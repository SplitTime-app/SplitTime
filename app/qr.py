"""Codice QR minimo (byte, fino a 78 caratteri), senza librerie esterne."""

# versione: (codeword dati, codeword di correzione, bit del livello)  1-3 = livello M, 4 = livello L
VERSIONS = {1: (16, 10, 0), 2: (28, 16, 0), 3: (44, 26, 0), 4: (80, 20, 1)}

EXP, LOG = [0] * 512, [0] * 256
_x = 1
for _i in range(255):
    EXP[_i] = _x
    LOG[_x] = _i
    _x <<= 1
    if _x & 256:
        _x ^= 0x11D
for _i in range(255, 512):
    EXP[_i] = EXP[_i - 255]


def _mul(a, b):
    return EXP[LOG[a] + LOG[b]] if a and b else 0


def _correction(data, n):
    gen = [1]
    for i in range(n):
        nxt = [0] * (len(gen) + 1)
        for j, g in enumerate(gen):
            nxt[j] ^= g
            nxt[j + 1] ^= _mul(g, EXP[i])
        gen = nxt
    rem = list(data) + [0] * n
    for i in range(len(data)):
        k = rem[i]
        for j, g in enumerate(gen):
            rem[i + j] ^= _mul(g, k)
    return rem[-n:]


MASKS = [
    lambda r, c: (r + c) % 2 == 0, lambda r, c: r % 2 == 0, lambda r, c: c % 3 == 0, lambda r, c: (r + c) % 3 == 0,
    lambda r, c: (r // 2 + c // 3) % 2 == 0, lambda r, c: r * c % 2 + r * c % 3 == 0,
    lambda r, c: (r * c % 2 + r * c % 3) % 2 == 0, lambda r, c: ((r + c) % 2 + r * c % 3) % 2 == 0,
]


def _penalty(m):
    n, score = len(m), 0
    for grid in (m, list(zip(*m))):
        for row in grid:
            run = 1
            for a, b in zip(row, row[1:]):
                run = run + 1 if a == b else 1
                score += 3 if run == 5 else 1 if run > 5 else 0
            s = "".join("1" if x else "0" for x in row)
            score += 40 * sum(s.startswith(("10111010000", "00001011101"), i) for i in range(n - 10))
    score += 3 * sum(m[r][c] == m[r][c + 1] == m[r + 1][c] == m[r + 1][c + 1] for r in range(n - 1) for c in range(n - 1))
    return score + 10 * int(abs(sum(map(sum, m)) * 20 / n / n - 10))


def matrix(text):
    raw = text.encode("utf-8")
    ver = next(v for v in VERSIONS if len(raw) + 2 <= VERSIONS[v][0])
    size_d, size_e, level = VERSIONS[ver]
    bits = "0100" + format(len(raw), "08b") + "".join(format(b, "08b") for b in raw)
    bits += "0" * min(4, size_d * 8 - len(bits))
    bits += "0" * (-len(bits) % 8)
    data = [int(bits[i:i + 8], 2) for i in range(0, len(bits), 8)]
    data += [(0xEC, 0x11)[i % 2] for i in range(size_d - len(data))]
    stream = "".join(format(b, "08b") for b in data + _correction(data, size_e))

    n = 17 + 4 * ver
    m = [[None] * n for _ in range(n)]
    for r0, c0 in ((0, 0), (0, n - 7), (n - 7, 0)):
        for r in range(max(0, r0 - 1), min(n, r0 + 8)):
            for c in range(max(0, c0 - 1), min(n, c0 + 8)):
                d = max(abs(r - r0 - 3), abs(c - c0 - 3))
                m[r][c] = d in (0, 1, 3)
    if ver > 1:
        k = n - 7
        for r in range(k - 2, k + 3):
            for c in range(k - 2, k + 3):
                m[r][c] = max(abs(r - k), abs(c - k)) != 1
    for i in range(8, n - 8):
        m[6][i] = m[i][6] = i % 2 == 0
    fmt = ([(8, i) for i in (0, 1, 2, 3, 4, 5, 7, 8)] + [(i, 8) for i in (7, 5, 4, 3, 2, 1, 0)],
           [(n - 1 - i, 8) for i in range(7)] + [(8, n - 8 + i) for i in range(8)])
    for places in fmt:
        for r, c in places:
            m[r][c] = False
    m[n - 8][8] = True

    free, col, up = [], n - 1, True
    while col > 0:
        if col == 6:
            col -= 1
        for r in (range(n - 1, -1, -1) if up else range(n)):
            free += [(r, c) for c in (col, col - 1) if m[r][c] is None]
        col, up = col - 2, not up

    best = None
    for k, mask in enumerate(MASKS):
        t = [row[:] for row in m]
        for i, (r, c) in enumerate(free):
            t[r][c] = (stream[i:i + 1] == "1") != mask(r, c)
        v = level << 3 | k
        rem = v << 10
        for i in range(4, -1, -1):
            if rem >> (i + 10) & 1:
                rem ^= 0x537 << i
        word = format((v << 10 | rem) ^ 0x5412, "015b")
        for places in fmt:
            for b, (r, c) in zip(word, places):
                t[r][c] = b == "1"
        p = _penalty(t)
        if best is None or p < best[0]:
            best = (p, t)
    return best[1]


def svg(text):
    m = matrix(text)
    n = len(m) + 8
    path = "".join(f"M{c + 4} {r + 4}h1v1h-1z" for r, row in enumerate(m) for c, on in enumerate(row) if on)
    return (f'<svg viewBox="0 0 {n} {n}" shape-rendering="crispEdges" role="img" aria-label="Codice QR">'
            f'<path fill="#fff" d="M0 0h{n}v{n}H0z"/><path fill="#000" d="{path}"/></svg>')
