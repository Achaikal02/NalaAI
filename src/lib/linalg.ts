/** Aljabar linear kecil untuk lab: least squares via QR Householder dan solver Gauss. */
export function lstsq(A: number[][], b: number[]): number[] {
  const m = A.length, n = A[0].length
  const R = A.map(r => [...r]), y = [...b]
  for (let k = 0; k < n; k++) {
    let norm = 0
    for (let i = k; i < m; i++) norm += R[i][k] ** 2
    norm = Math.sqrt(norm)
    if (norm === 0) continue
    const alpha = R[k][k] > 0 ? -norm : norm
    const v = Array(m).fill(0)
    for (let i = k; i < m; i++) v[i] = R[i][k]
    v[k] -= alpha
    const vv = v.reduce((s, x) => s + x * x, 0)
    if (vv === 0) continue
    for (let j = k; j < n; j++) {
      let d = 0; for (let i = k; i < m; i++) d += v[i] * R[i][j]
      const f = (2 * d) / vv; for (let i = k; i < m; i++) R[i][j] -= f * v[i]
    }
    let d = 0; for (let i = k; i < m; i++) d += v[i] * y[i]
    const f = (2 * d) / vv; for (let i = k; i < m; i++) y[i] -= f * v[i]
  }
  const x = Array(n).fill(0)
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i]; for (let j = i + 1; j < n; j++) s -= R[i][j] * x[j]
    x[i] = Math.abs(R[i][i]) < 1e-12 ? 0 : s / R[i][i]
  }
  return x
}

export function solve(A: number[][], b: number[]): number[] {
  const n = A.length, M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k] }
  }
  return M.map((r, i) => r[n] / r[i])
}

export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
export const mse = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length
