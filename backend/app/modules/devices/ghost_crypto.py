"""
HomeMesh Ghost Storage — Information-Theoretic (k, n) Threshold Secret Sharing over GF(2^8)

Uses AES finite field GF(2^8) with irreducible polynomial x^8 + x^4 + x^3 + x + 1 (0x11b)
and primitive generator 0x03.

Guarantee:
- Any >= k shards reconstruct the exact original bytes via Lagrange interpolation at x = 0.
- Any < k shards reveal zero information about the original plaintext bytes.
"""

from __future__ import annotations
import os


def _build_gf256_tables() -> tuple[list[int], list[int], list[bytes]]:
    exp = [0] * 512
    log = [0] * 256
    x = 1
    for i in range(255):
        exp[i] = x
        log[x] = i
        # Multiply x by generator 0x03 = x * 2 ^ x in GF(2^8) mod 0x11b
        x2 = (x << 1) ^ (0x11B if (x & 0x80) else 0)
        x = x2 ^ x
    for i in range(255, 512):
        exp[i] = exp[i - 255]

    mul_tables: list[bytes] = [bytes(256)]
    for a in range(1, 256):
        la = log[a]
        row = bytearray(256)
        for b in range(1, 256):
            row[b] = exp[la + log[b]]
        mul_tables.append(bytes(row))

    return exp, log, mul_tables


_EXP, _LOG, _MUL = _build_gf256_tables()


def gf_mul(a: int, b: int) -> int:
    if a == 0 or b == 0:
        return 0
    return _EXP[_LOG[a] + _LOG[b]]


def gf_div(a: int, b: int) -> int:
    if b == 0:
        raise ZeroDivisionError("Division by zero in GF(256)")
    if a == 0:
        return 0
    return _EXP[(_LOG[a] - _LOG[b]) % 255]


def split_secret_bytes(data: bytes, k: int = 2, n: int = 3) -> list[tuple[int, bytes]]:
    """
    Split `data` into `n` shares with reconstruction threshold `k`.
    Returns list of (x_index, share_bytes) with x_index in 1..n.
    """
    if not (1 <= k <= n <= 255):
        raise ValueError("Require 1 <= k <= n <= 255")

    length = len(data)
    coeffs = [os.urandom(length) for _ in range(k - 1)]
    shares: list[tuple[int, bytes]] = []

    for x in range(1, n + 1):
        out = bytearray(data)
        x_pow = 1
        for coeff in coeffs:
            x_pow = gf_mul(x_pow, x)
            mul_row = _MUL[x_pow]
            for i in range(length):
                out[i] ^= mul_row[coeff[i]]
        shares.append((x, bytes(out)))

    return shares


def reconstruct_secret_bytes(shares: list[tuple[int, bytes]], k: int) -> bytes:
    """
    Reconstruct original bytes from `k` (or more) distinct (x_index, share_bytes) pairs
    using Lagrange interpolation at x = 0 over GF(2^8).
    """
    if len(shares) < k:
        raise ValueError(f"Need at least {k} shards to reconstruct, got {len(shares)}.")

    used = shares[:k]
    length = len(used[0][1])
    xs = [s[0] for s in used]
    if len(set(xs)) != k:
        raise ValueError("Duplicate shard indices provided.")

    out = bytearray(length)
    for m in range(k):
        xm = xs[m]
        num = 1
        den = 1
        for r in range(k):
            if r == m:
                continue
            xr = xs[r]
            num = gf_mul(num, xr)
            den = gf_mul(den, xr ^ xm)
        lam = gf_div(num, den)
        mul_row = _MUL[lam]
        ym = used[m][1]
        for i in range(length):
            out[i] ^= mul_row[ym[i]]

    return bytes(out)
