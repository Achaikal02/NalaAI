/** Evaluator pohon XGBoost (binary:logistic) dari model.json mini-project Modul 9, diekspor ringkas. */
type Tree = [number[], number[], number[], number[]]   // left, right, fitur, ambang (atau nilai daun)
export type FraudModel = { predict: (x: number[]) => number; base: number }
let cache: Promise<FraudModel> | null = null
export function loadFraudModel(): Promise<FraudModel> {
  if (!cache) {
    cache = fetch(`${import.meta.env.BASE_URL}models/fraud/trees.json`).then(r => r.json()).then((m: { base_score: number; trees: Tree[] }) => {
      const b0 = Math.log(m.base_score / (1 - m.base_score))
      const predict = (x: number[]) => {
        const xf = x.map(Math.fround)
        let s = b0
        for (const [l, r, f, c] of m.trees) {
          let i = 0
          while (l[i] !== -1) i = xf[f[i]] < Math.fround(c[i]) ? l[i] : r[i]
          s += c[i]
        }
        return 1 / (1 + Math.exp(-s))
      }
      return { predict, base: m.base_score }
    })
    cache.catch(() => { cache = null })
  }
  return cache
}
export async function loadJson<T>(name: string): Promise<T> {
  return fetch(`${import.meta.env.BASE_URL}models/fraud/${name}`).then(r => r.json())
}
