/** Python di browser lewat Pyodide (dimuat dari CDN saat pertama kali dibutuhkan). */
const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js'

type PyProxy = { destroy: () => void }
type Pyodide = {
  setStdout: (o: { batched: (s: string) => void }) => void
  setStderr: (o: { batched: (s: string) => void }) => void
  globals: { get: (k: string) => () => PyProxy }
  loadPackage: (p: string | string[]) => Promise<void>
  loadPackagesFromImports: (code: string) => Promise<void>
  runPythonAsync: (code: string, opts?: { globals?: PyProxy }) => Promise<unknown>
}
declare global { interface Window { loadPyodide?: () => Promise<Pyodide> } }

let pending: Promise<Pyodide> | null = null

export function loadPython(status: (msg: string) => void): Promise<Pyodide> {
  if (pending) return pending
  pending = new Promise<Pyodide>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = PYODIDE_URL
    s.onload = async () => {
      try {
        status('Menyiapkan Python di browser… (sekali saja, ±10–20 detik)')
        const py = await window.loadPyodide!()
        status('Memuat NumPy…')
        await py.loadPackage('numpy')
        resolve(py)
      } catch (e) { reject(e) }
    }
    s.onerror = () => reject(new Error('Pyodide tidak bisa dimuat. Periksa koneksi internet, lalu coba lagi.'))
    document.head.appendChild(s)
  })
  pending.catch(() => { pending = null })
  return pending
}

export async function runPython(code: string, status: (m: string) => void) {
  const py = await loadPython(status)
  const out: string[] = []
  py.setStdout({ batched: s => out.push(s) })
  py.setStderr({ batched: s => out.push(s) })
  const ns = py.globals.get('dict')()
  const t0 = performance.now()
  try {
    await py.loadPackagesFromImports(code)
    await py.runPythonAsync(code, { globals: ns })
    return { ok: true as const, out: out.join('\n'), ms: performance.now() - t0 }
  } catch (e) {
    const msg = String((e as Error).message ?? e).trim().split('\n').slice(-4).join('\n')
    return { ok: false as const, out: out.join('\n'), err: msg, ms: performance.now() - t0 }
  } finally {
    ns.destroy()
  }
}
