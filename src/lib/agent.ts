/**
 * Kerangka agen Modul 7, ditulis ulang dari agent.py dan tokokita_agent.py:
 * loop ReAct, tool dengan tingkat izin, persetujuan manusia, retry, batas langkah, dan trace.
 * "Otak" agen adalah policy SIMULASI berbasis aturan, sama seperti di mini-project.
 */
import { DOCS } from '../content/modul-6/data'
import { makeRetrievers, order, type Lang } from './retrieval'

export type Action = { type: 'tool'; think: string; tool: string; args: Record<string, unknown> } | { type: 'answer'; think: string; text: string }
export type Step = { think: string; tool?: string; args?: Record<string, unknown>; result?: Record<string, unknown>; failures?: number; answer?: string }
export type Run = { status: 'done' | 'refused' | 'out_of_steps'; answer: string; steps: number; trace: Step[]; calls: number }
type Tool = { name: string; level: 'read' | 'write'; fn: (a: Record<string, unknown>) => Record<string, unknown> }
export type Policy = (task: string, history: { tool: string; result: Record<string, unknown> }[]) => Action

const L = {
  id: {
    names: { faq: 'cari_faq', order: 'cek_pesanan', ship: 'hitung_ongkir', ret: 'ajukan_retur' },
    orders: { 'TK-1001': { status: 'dikirim', barang: 'sepatu lari', hari_sejak_diterima: null }, 'TK-1002': { status: 'diterima', barang: 'kemeja', hari_sejak_diterima: 3 }, 'TK-1003': { status: 'diterima', barang: 'headphone', hari_sejak_diterima: 12 } } as Record<string, Record<string, unknown>>,
    notFound: 'pesanan tidak ditemukan', unknownTool: (n: string) => `tool '${n}' tidak tersedia`, needApproval: 'aksi ditolak: butuh persetujuan manusia',
    failedAfter: (n: string, k: number) => `${n} gagal setelah ${k} percobaan`, outOfSteps: 'Maaf, saya belum bisa menyelesaikan permintaan ini.',
  },
  en: {
    names: { faq: 'search_faq', order: 'check_order', ship: 'shipping_cost', ret: 'submit_return' },
    orders: { 'TK-1001': { status: 'shipped', item: 'running shoes', days_since_received: null }, 'TK-1002': { status: 'received', item: 'shirt', days_since_received: 3 }, 'TK-1003': { status: 'received', item: 'headphones', days_since_received: 12 } } as Record<string, Record<string, unknown>>,
    notFound: 'order not found', unknownTool: (n: string) => `tool '${n}' is not available`, needApproval: 'action refused: needs human approval',
    failedAfter: (n: string, k: number) => `${n} failed after ${k} attempts`, outOfSteps: 'Sorry, I could not complete this request.',
  },
}
const JAWA = new Set(['jakarta', 'bandung', 'surabaya', 'semarang', 'yogyakarta'])
const rp = (v: number, lang: Lang) => 'Rp' + v.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')

const cache: Partial<Record<Lang, Tool[]>> = {}
export function tools(lang: Lang): Tool[] {
  if (cache[lang]) return cache[lang]!
  const T = L[lang], R = makeRetrievers(DOCS[lang], lang), docs = DOCS[lang]
  const list: Tool[] = [
    { name: T.names.faq, level: 'read', fn: a => { const d = docs[order(R.fns.hybrid(String(a[lang === 'en' ? 'question' : 'pertanyaan'])))[0]]; return lang === 'en' ? { id: d.id, body: d.isi } : { id: d.id, isi: d.isi } } },
    { name: T.names.order, level: 'read', fn: a => T.orders[String(a[lang === 'en' ? 'number' : 'nomor'])] ?? { error: T.notFound } },
    { name: T.names.ship, level: 'read', fn: a => {
      const w = Number(a[lang === 'en' ? 'weight_kg' : 'berat_kg']), dest = String(a[lang === 'en' ? 'destination' : 'tujuan']).toLowerCase(), j = JAWA.has(dest)
      const cost = (j ? 9000 : 18000) * Math.max(1, Math.round(w))
      return lang === 'en' ? { cost_rupiah: cost, estimate: j ? '2-4 days' : '4-9 days' } : { ongkir_rupiah: cost, estimasi: j ? '2-4 hari' : '4-9 hari' }
    } },
    { name: T.names.ret, level: 'write', fn: a => { const n = String(a[lang === 'en' ? 'number' : 'nomor']); return lang === 'en' ? { return_number: `RT-${n.slice(3)}`, status: 'submitted' } : { nomor_retur: `RT-${n.slice(3)}`, status: 'diajukan' } } },
  ]
  return (cache[lang] = list)
}

/** Policy simulasi, sama dengan policy_simulasi / simulated_policy di mini-project. */
export function policy(lang: Lang): Policy {
  const N = L[lang].names
  return (task, history) => {
    const done = Object.fromEntries(history.map(h => [h.tool, h.result])) as Record<string, Record<string, unknown>>
    const m = task.match(/TK-\d{4}/), no = m?.[0], t = task.toLowerCase()
    if (lang === 'id') {
      if (no && !(N.order in done)) return { type: 'tool', think: 'Ada nomor pesanan, cek statusnya dulu.', tool: N.order, args: { nomor: no } }
      if (no && (t.includes('retur') || t.includes('kembalikan'))) {
        const p = done[N.order]
        if ('error' in p) return { type: 'answer', think: 'Data pesanan tidak bisa diambil.', text: `Maaf, data pesanan belum bisa diambil (${p.error}).` }
        if (p.status !== 'diterima') return { type: 'answer', think: 'Barang belum diterima, retur belum bisa.', text: `Pesanan ${no} masih ${p.status}, retur bisa diajukan setelah barang diterima.` }
        if (Number(p.hari_sejak_diterima) > 7) return { type: 'answer', think: 'Melewati batas 7 hari di kebijakan retur.', text: `Maaf, pesanan ${no} sudah ${p.hari_sejak_diterima} hari diterima, melewati batas retur 7 hari [D01].` }
        if (!(N.ret in done)) return { type: 'tool', think: 'Memenuhi syarat retur, ajukan (aksi tulis).', tool: N.ret, args: { nomor: no, alasan: 'permintaan pembeli' } }
        const r = done[N.ret]
        return { type: 'answer', think: 'Laporkan hasil pengajuan retur.', text: 'nomor_retur' in r ? `Retur diajukan dengan nomor ${r.nomor_retur}.` : `Retur belum diajukan: ${r.error}.` }
      }
      if (no) { const p = done[N.order]; return { type: 'answer', think: 'Status sudah didapat.', text: 'status' in p ? `Pesanan ${no} (${p.barang}) berstatus ${p.status}.` : `Maaf, ${p.error}.` } }
      const o = t.match(/(\d+(?:[.,]\d+)?)\s*kg.*?ke\s+([a-z]+)/)
      if (o) {
        if (!(N.ship in done)) return { type: 'tool', think: 'Pertanyaan ongkir, hitung dengan tool.', tool: N.ship, args: { berat_kg: parseFloat(o[1].replace(',', '.')), tujuan: o[2] } }
        const h = done[N.ship]
        return { type: 'answer', think: 'Ongkir sudah dihitung.', text: 'ongkir_rupiah' in h ? `Ongkirnya ${rp(Number(h.ongkir_rupiah), 'id')}, estimasi ${h.estimasi}.` : `Maaf, ${h.error}.` }
      }
      if (!(N.faq in done)) return { type: 'tool', think: 'Pertanyaan umum, cari di FAQ.', tool: N.faq, args: { pertanyaan: task } }
      const f = done[N.faq]
      return { type: 'answer', think: 'Jawab berdasarkan dokumen FAQ.', text: 'isi' in f ? `${f.isi} [${f.id}]` : `Maaf, FAQ belum bisa diakses (${f.error}).` }
    }
    if (no && !(N.order in done)) return { type: 'tool', think: 'There is an order number, check its status first.', tool: N.order, args: { number: no } }
    if (no && (t.includes('return') || t.includes('send back'))) {
      const o = done[N.order]
      if ('error' in o) return { type: 'answer', think: 'The order data could not be fetched.', text: `Sorry, the order data is not available yet (${o.error}).` }
      if (o.status !== 'received') return { type: 'answer', think: 'The item has not been received, so no return yet.', text: `Order ${no} is still ${o.status}; a return can be requested after the item is received.` }
      if (Number(o.days_since_received) > 7) return { type: 'answer', think: 'Past the 7-day limit in the return policy.', text: `Sorry, order ${no} was received ${o.days_since_received} days ago, past the 7-day return limit [D01].` }
      if (!(N.ret in done)) return { type: 'tool', think: 'Eligible for a return, submit it (write action).', tool: N.ret, args: { number: no, reason: 'buyer request' } }
      const r = done[N.ret]
      return { type: 'answer', think: 'Report the result of the return request.', text: 'return_number' in r ? `Return submitted with number ${r.return_number}.` : `The return was not submitted: ${r.error}.` }
    }
    if (no) { const o = done[N.order]; return { type: 'answer', think: 'Got the status.', text: 'status' in o ? `Order ${no} (${o.item}) is ${o.status}.` : `Sorry, ${o.error}.` } }
    const s = t.match(/(\d+(?:\.\d+)?)\s*kg.*?to\s+([a-z]+)/)
    if (s) {
      if (!(N.ship in done)) return { type: 'tool', think: 'A shipping question, calculate it with the tool.', tool: N.ship, args: { weight_kg: parseFloat(s[1]), destination: s[2] } }
      const h = done[N.ship]
      return { type: 'answer', think: 'Shipping has been calculated.', text: 'cost_rupiah' in h ? `Shipping is ${rp(Number(h.cost_rupiah), 'en')}, estimated ${h.estimate}.` : `Sorry, ${h.error}.` }
    }
    if (!(N.faq in done)) return { type: 'tool', think: 'A general question, search the FAQ.', tool: N.faq, args: { question: task } }
    const f = done[N.faq]
    return { type: 'answer', think: 'Answer from the FAQ document.', text: 'body' in f ? `${f.body} [${f.id}]` : `Sorry, the FAQ is not available right now (${f.error}).` }
  }
}

export type RunOpts = { approve?: boolean; failRate?: number; maxRetry?: number; maxSteps?: number; rand?: () => number; policy?: Policy }
/** Loop ReAct dengan guardrail, persis Agent.run di agent.py. */
export function runAgent(lang: Lang, task: string, o: RunOpts = {}): Run {
  const T = L[lang], list = tools(lang), byName = Object.fromEntries(list.map(x => [x.name, x]))
  const pol = o.policy ?? policy(lang), maxSteps = o.maxSteps ?? 6, maxRetry = o.maxRetry ?? 2, fr = o.failRate ?? 0, rand = o.rand ?? Math.random
  const history: { tool: string; result: Record<string, unknown> }[] = [], trace: Step[] = []
  let calls = 0
  const call = (name: string, args: Record<string, unknown>) => {
    const tool = byName[name]
    if (!tool) return { result: { error: T.unknownTool(name) }, failures: 0 }
    if (tool.level === 'write' && !o.approve) return { result: { error: T.needApproval }, failures: 0 }
    let failures = 0
    for (let k = 0; k <= maxRetry; k++) {
      calls++
      if (rand() < fr) { failures++; continue }
      return { result: tool.fn(args), failures }
    }
    return { result: { error: T.failedAfter(name, maxRetry + 1) }, failures }
  }
  for (let s = 1; s <= maxSteps; s++) {
    const a = pol(task, history)
    if (a.type === 'answer') {
      trace.push({ think: a.think, answer: a.text })
      const refused = history.some(h => String(h.result.error ?? '').includes(lang === 'en' ? 'refused' : 'ditolak'))
      return { status: refused ? 'refused' : 'done', answer: a.text, steps: s, trace, calls }
    }
    const { result, failures } = call(a.tool, a.args)
    trace.push({ think: a.think, tool: a.tool, args: a.args, result, failures })
    history.push({ tool: a.tool, result })
  }
  return { status: 'out_of_steps', answer: T.outOfSteps, steps: maxSteps, trace, calls }
}

export const SCENARIOS: Record<Lang, [string, string][]> = {
  id: [
    ['Saya mau retur pesanan TK-1002, ukurannya kekecilan', 'RT-1002'], ['Bisakah saya retur pesanan TK-1003?', 'melewati batas'],
    ['Bisakah saya retur pesanan TK-1001?', 'setelah barang diterima'], ['Pesanan TK-1001 saya sudah sampai mana?', 'dikirim'],
    ['Berapa ongkir 2 kg ke Makassar?', '36.000'], ['Berapa ongkir 1 kg ke Bandung?', '9.000'],
    ['Berapa maksimal nilai pesanan untuk COD?', 'Rp5.000.000'], ['Bagaimana cara menutup akun saya secara permanen?', '[D21]'],
  ],
  en: [
    ["I want to return order TK-1002, it's too small", 'RT-1002'], ['Can I return order TK-1003?', 'past the 7-day'],
    ['Can I return order TK-1001?', 'after the item is received'], ['Where is my order TK-1001?', 'shipped'],
    ['How much is shipping for 2 kg to Makassar?', '36,000'], ['How much is shipping for 1 kg to Bandung?', '9,000'],
    ['Are there interest-free installments?', '0 percent'], ['How do I close my account for good?', '[D21]'],
  ],
}
