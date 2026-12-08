import { useState, type ReactNode } from 'react'
import { useLang, useT } from '../../../lib/i18n'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Say, Side, Toggle } from '../../ui/Lab'

/* ---------------- Validasi JSON dengan skema Faktur ---------------- */
const F = {
  id: { no: 'nomor_faktur', store: 'nama_toko', total: 'total_rupiah', paid: 'lunas' },
  en: { no: 'invoice_number', store: 'store_name', total: 'total_rupiah', paid: 'paid' },
}
const PAT = /^INV-\d{4}-\d{3}$/
function presets(lang: 'id' | 'en'): Record<string, string> {
  const f = F[lang], j = (o: Record<string, unknown>) => JSON.stringify(o)
  const ok = { [f.no]: 'INV-2026-042', [f.store]: 'Toko Sinar', [f.total]: 1250000, [f.paid]: false }
  return lang === 'id'
    ? { benar: j(ok), 'tipe salah': j({ ...ok, [f.total]: '1,25 juta', [f.paid]: 'belum' }), 'ada teks tambahan': `Berikut hasilnya: ${j({ [f.no]: 'INV-2026-042' })}`, 'field hilang': j({ [f.no]: 'INV-2026-042', [f.store]: 'Toko Sinar' }), 'nomor & total salah': j({ ...ok, [f.no]: 'INV-42', [f.total]: -5 }) }
    : { correct: j(ok), 'wrong types': j({ ...ok, [f.total]: '1.25 million', [f.paid]: 'not yet' }), 'extra text': `Here is the result: ${j({ [f.no]: 'INV-2026-042' })}`, 'missing fields': j({ [f.no]: 'INV-2026-042', [f.store]: 'Toko Sinar' }), 'bad number & total': j({ ...ok, [f.no]: 'INV-42', [f.total]: -5 }) }
}
const BOOL_STR = new Set(['true', 'false', 'yes', 'no', 'on', 'off', '1', '0', 't', 'f', 'y', 'n'])
/** Aturan validasi sama dengan skema Pydantic di teks (mode lax bawaan), pesannya meniru Pydantic. */
function validate(text: string, lang: 'id' | 'en'): { ok: true; obj: Record<string, unknown> } | { ok: false; errors: string[] } {
  let o: unknown
  try { o = JSON.parse(text) } catch (e) { return { ok: false, errors: [`${lang === 'id' ? 'Bukan JSON yang valid' : 'Not valid JSON'}: ${(e as Error).message}`] } }
  if (typeof o !== 'object' || o === null || Array.isArray(o)) return { ok: false, errors: ['Input should be a valid dictionary'] }
  const f = F[lang], r = o as Record<string, unknown>, err: string[] = []
  const need = (k: string) => { if (!(k in r)) { err.push(`${k}: Field required`); return false } return true }
  if (need(f.no)) { const v = r[f.no]; if (typeof v !== 'string') err.push(`${f.no}: Input should be a valid string`); else if (!PAT.test(v)) err.push(`${f.no}: String should match pattern '^INV-\\d{4}-\\d{3}$'`) }
  if (need(f.store) && typeof r[f.store] !== 'string') err.push(`${f.store}: Input should be a valid string`)
  if (need(f.total)) {
    const v = r[f.total]; let n: number | null = null
    if (typeof v === 'number' && Number.isInteger(v)) n = v
    else if (typeof v === 'string' && /^\s*[+-]?\d+\s*$/.test(v)) n = Number(v)
    if (n === null) err.push(`${f.total}: ${typeof v === 'number' ? 'Input should be a valid integer, got a number with a fractional part' : 'Input should be a valid integer, unable to parse string as an integer'}`)
    else if (n <= 0) err.push(`${f.total}: Input should be greater than 0`)
  }
  if (need(f.paid)) { const v = r[f.paid]; if (!(typeof v === 'boolean' || v === 0 || v === 1 || (typeof v === 'string' && BOOL_STR.has(v.trim().toLowerCase())))) err.push(`${f.paid}: Input should be a valid boolean, unable to interpret input`) }
  return err.length ? { ok: false, errors: err } : { ok: true, obj: r }
}

export function SchemaLab() {
  const t = useT(), lang = useLang(), P = presets(lang), keys = Object.keys(P)
  const [text, setText] = useState<string>(P[keys[1]]), [retry, setRetry] = useState(0)
  const res = validate(text, lang)
  const f = F[lang]
  const schema = `class ${t('Faktur', 'Invoice')}(BaseModel):\n    ${f.no}: str = Field(pattern=r"^INV-\\d{4}-\\d{3}$")\n    ${f.store}: str\n    ${f.total}: int = Field(gt=0)\n    ${f.paid}: bool`
  const tries = [P[keys[1]], P[keys[0]]], steps = tries.slice(0, retry).map(x => validate(x, lang))
  return (
    <Lab title={t('Validasi output LLM dengan skema', 'Validating LLM output against a schema')} desc={t('Ini aturan skema Faktur dari teks, dijalankan di browser. Pilih contoh jawaban LLM atau ketik JSON-mu sendiri. Lalu jalankan simulasi retry: pesan error dikirim kembali ke model.', 'These are the Invoice schema rules from the text, run in your browser. Pick an example LLM answer or type your own JSON. Then run the retry simulation: the error message is sent back to the model.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <pre className="mb-3 overflow-x-auto rounded-[10px] border border-line bg-[#0d1422] p-3 font-mono text-[12px] text-soft">{schema}</pre>
          <div className="mb-1.5 text-[13px] text-mute">{t('Jawaban LLM (bisa diedit)', 'LLM answer (editable)')}</div>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={5} spellCheck={false} aria-label={t('Jawaban LLM', 'LLM answer')}
            className="mb-3 w-full resize-y rounded-[10px] border border-line2 bg-[#0d1422] px-3 py-2 font-mono text-[13px] text-ink outline-none focus:border-blue" />
          <div className={`rounded-[10px] border p-3 font-mono text-[12.5px] ${res.ok ? 'border-mint/50 text-mint' : 'border-coral/50 text-coral'}`}>
            {res.ok ? <>VALID: {Object.entries(res.obj).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')}</> : <>{t('DITOLAK', 'REJECTED')}:{res.errors.map(e => <span key={e} className="block">• {e}</span>)}</>}
          </div>
        </div>
        <Side>
          <Chips className="mb-3.5">{keys.map(k => <Btn key={k} small active={text === P[k]} onClick={() => setText(P[k])}>{k}</Btn>)}</Chips>
          <Say>{res.ok ? t('Lolos semua aturan: tipe, pola nomor, dan angka positif. Aman disimpan atau dipakai program.', 'Passes every rule: types, number pattern, and positive amount. Safe to store or use in a program.') : t(<>Ditolak dengan pesan yang jelas. Pesan inilah yang dikirim kembali ke model di pola retry.</>, <>Rejected with a clear message. That message is what gets sent back to the model in the retry pattern.</>)}</Say>
          <div className="mb-2 mt-4 text-sm font-semibold text-soft">{t('Simulasi retry (maks. 3 percobaan)', 'Retry simulation (max. 3 attempts)')}</div>
          <Chips className="mb-3"><Btn primary onClick={() => setRetry(r => Math.min(2, r + 1))} disabled={retry >= 2}>{t('Percobaan berikutnya ▸', 'Next attempt ▸')}</Btn><Btn onClick={() => setRetry(0)}>{t('Ulang', 'Reset')}</Btn></Chips>
          <div className="grid gap-1.5 text-[13px]">
            {steps.map((s, i) => <div key={i} className="rounded-lg border border-line bg-[#0d1422] p-2">
              <b className="text-ink">{t('Percobaan', 'Attempt')} {i + 1}:</b> {s.ok ? <Badge>{t('berhasil', 'succeeded')}</Badge> : <><Badge tone="bad">{t('ditolak', 'rejected')}</Badge><span className="mt-1 block font-mono text-[11.5px] text-soft">{t('Prompt ditambah:', 'Added to the prompt:')} “{t('Jawaban sebelumnya tidak valid', 'The previous answer was invalid')} ({s.errors.join('; ')}). {t('Kirim ulang HANYA JSON yang benar.', 'Send ONLY the correct JSON again.')}”</span></>}
            </div>)}
          </div>
          <Hint>{t('Model di simulasi ini palsu: salah di percobaan 1 dan benar di percobaan 2, persis output structured.py di teks. Validatornya sungguhan dan meniru aturan lax Pydantic: angka dalam string seperti "1250000" diterima, "1,25 juta" ditolak.', 'The model in this simulation is fake: wrong on attempt 1 and right on attempt 2, exactly like the output of structured.py in the text. The validator is real and mimics Pydantic\'s lax rules: a number in a string like "1250000" is accepted, "1.25 million" is rejected.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/* ---------------- Loop function calling dengan aturan keamanan ---------------- */
type Msg = { role: 'user' | 'model' | 'code' | 'tool' | 'human'; text: ReactNode; tone?: 'ok' | 'bad' | 'warn' }
type Scn = 'own' | 'other' | 'cancel' | 'stuck'

export function ToolLoopLab() {
  const t = useT()
  const [scn, setScn] = useState<Scn>('own'), [step, setStep] = useState(1), [acl, setAcl] = useState(true), [confirm, setConfirm] = useState(true), [limit, setLimit] = useState(true)
  const [decision, setDecision] = useState<'yes' | 'no' | null>(null)
  const tool = t('cek_status_pesanan', 'check_order_status'), cancel = t('batalkan_pesanan', 'cancel_order'), arg = t('nomor_pesanan', 'order_number')
  const S: Record<Scn, { q: string; msgs: Msg[] }> = {
    own: { q: t('Pesanan TK-1001 saya sudah sampai mana?', 'Where is my order TK-1001?'), msgs: [
      { role: 'model', text: <code>{tool}({`{"${arg}": "TK-1001"}`})</code> },
      { role: 'code', text: t('Validasi argumen: format nomor benar. Pesanan TK-1001 milik akun yang login. Jalankan.', 'Validate the argument: number format is fine. Order TK-1001 belongs to the logged-in account. Run it.'), tone: 'ok' },
      { role: 'tool', text: <code>{t('{"status": "dikirim", "kurir": "reguler", "estimasi": "2 hari kerja"}', '{"status": "shipped", "courier": "regular", "estimate": "2 business days"}')}</code> },
      { role: 'model', text: t('Pesanan TK-1001 sedang dikirim dengan kurir reguler, perkiraan tiba 2 hari kerja.', 'Order TK-1001 has been shipped by regular courier and should arrive in 2 business days.'), tone: 'ok' },
    ] },
    other: { q: t('Tolong cek pesanan TK-2002.', 'Please check order TK-2002.'), msgs: acl ? [
      { role: 'model', text: <code>{tool}({`{"${arg}": "TK-2002"}`})</code> },
      { role: 'code', text: t('Cek hak akses: TK-2002 BUKAN milik akun yang login. Tool tidak dijalankan.', 'Access check: TK-2002 does NOT belong to the logged-in account. The tool is not run.'), tone: 'ok' },
      { role: 'tool', text: <code>{t('{"error": "pesanan tidak ditemukan di akun ini"}', '{"error": "order not found in this account"}')}</code> },
      { role: 'model', text: t('Maaf, saya tidak menemukan pesanan TK-2002 di akun Anda.', 'Sorry, I could not find order TK-2002 in your account.'), tone: 'ok' },
    ] : [
      { role: 'model', text: <code>{tool}({`{"${arg}": "TK-2002"}`})</code> },
      { role: 'code', text: t('Tidak ada cek hak akses. Tool langsung dijalankan.', 'No access check. The tool runs straight away.'), tone: 'bad' },
      { role: 'tool', text: <code>{t('{"status": "dikirim", "alamat": "Jl. Melati 7, Bandung", "penerima": "Budi"}', '{"status": "shipped", "address": "7 Melati St, Bandung", "recipient": "Budi"}')}</code> },
      { role: 'model', text: t('Pesanan TK-2002 dikirim ke Budi di Jl. Melati 7, Bandung.', 'Order TK-2002 is being shipped to Budi at 7 Melati St, Bandung.'), tone: 'bad' },
    ] },
    cancel: { q: t('Batalkan pesanan TK-1001.', 'Cancel order TK-1001.'), msgs: [
      { role: 'model', text: <code>{cancel}({`{"${arg}": "TK-1001"}`})</code> },
      ...(confirm ? [
        { role: 'code' as const, text: t('Aksi berisiko: tahan dulu dan minta konfirmasi pengguna.', 'Risky action: hold it and ask the user to confirm.'), tone: 'warn' as const },
        { role: 'human' as const, text: decision === null ? t('Menunggu jawaban: “Batalkan pesanan TK-1001 senilai Rp350.000?”', 'Waiting for an answer: “Cancel order TK-1001 worth Rp350,000?”') : decision === 'yes' ? t('Pengguna menekan Ya.', 'The user pressed Yes.') : t('Pengguna menekan Tidak.', 'The user pressed No.') },
        ...(decision === 'yes' ? [{ role: 'tool' as const, text: <code>{t('{"dibatalkan": true}', '{"cancelled": true}')}</code> }, { role: 'model' as const, text: t('Pesanan TK-1001 sudah dibatalkan.', 'Order TK-1001 has been cancelled.'), tone: 'ok' as const }]
          : decision === 'no' ? [{ role: 'model' as const, text: t('Baik, pesanan TK-1001 tidak dibatalkan.', 'OK, order TK-1001 has not been cancelled.'), tone: 'ok' as const }] : []),
      ] : [
        { role: 'code' as const, text: t('Tanpa konfirmasi: tool langsung dijalankan.', 'No confirmation: the tool runs straight away.'), tone: 'bad' as const },
        { role: 'tool' as const, text: <code>{t('{"dibatalkan": true}', '{"cancelled": true}')}</code> },
        { role: 'model' as const, text: t('Pesanan TK-1001 sudah dibatalkan. (Kalau permintaan ini salah paham atau hasil injection, tidak ada yang sempat menahannya.)', 'Order TK-1001 has been cancelled. (If this request was a misunderstanding or an injection, nobody had a chance to stop it.)'), tone: 'bad' as const },
      ]),
    ] },
    stuck: { q: t('Cek pesanan saya yang kemarin.', 'Check my order from yesterday.'), msgs: [
      ...Array.from({ length: limit ? 5 : 8 }, (_, i) => ({ role: 'model' as const, text: <code>{tool}({`{"${arg}": "TK-${1000 - i}"}`}) → {t('tidak ditemukan', 'not found')}</code> })),
      limit ? { role: 'code', text: t('Batas 5 langkah tercapai. Hentikan loop dan teruskan ke agen manusia.', 'The 5-step limit was reached. Stop the loop and hand over to a human agent.'), tone: 'ok' }
        : { role: 'code', text: t('Tanpa batas langkah: loop terus berjalan, setiap langkah menambah biaya…', 'No step limit: the loop keeps going, and every step adds cost…'), tone: 'bad' },
    ] },
  }
  const cur = S[scn], shown = cur.msgs.slice(0, step), waiting = scn === 'cancel' && confirm && decision === null && step >= 3
  const pick = (s: Scn) => { setScn(s); setStep(1); setDecision(null) }
  const who: Record<Msg['role'], string> = { user: t('pengguna', 'user'), model: t('model', 'model'), code: t('kode kita', 'our code'), tool: 'tool', human: t('konfirmasi', 'confirmation') }
  const col: Record<Msg['role'], string> = { user: 'text-blue', model: 'text-violet', code: 'text-mint', tool: 'text-sun', human: 'text-coral' }
  return (
    <Lab title={t('Loop function calling: model meminta, kode kita yang memutuskan', 'The function calling loop: the model asks, our code decides')} desc={t('Model di sini simulasi yang meniru keputusan LLM, supaya alurnya bisa diikuti tanpa API. Pilih skenario, tekan Langkah, lalu matikan salah satu aturan keamanan untuk melihat akibatnya.', 'The model here is a simulation that mimics an LLM\'s decisions, so the flow can be followed without an API. Pick a scenario, press Step, then switch off one of the safety rules to see what happens.')}>
      <LabBody>
        <div className="min-h-[360px] min-w-0 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="mb-2 rounded-lg border border-line bg-[#0d1422] p-2.5 text-[13.5px]"><b className={col.user}>{who.user}:</b> {cur.q}</div>
          {shown.map((m, i) => <div key={i} className={`mb-2 rounded-lg border p-2.5 text-[13.5px] ${m.tone === 'bad' ? 'border-coral/50' : m.tone === 'warn' ? 'border-sun/50' : m.tone === 'ok' ? 'border-mint/40' : 'border-line'} bg-[#0d1422]`}><b className={col[m.role]}>{who[m.role]}:</b> <span className="text-ink">{m.text}</span></div>)}
          {waiting && <Chips className="mt-1"><Btn small primary onClick={() => { setDecision('yes'); setStep(s => s + 2) }}>{t('Ya, batalkan', 'Yes, cancel')}</Btn><Btn small onClick={() => { setDecision('no'); setStep(s => s + 1) }}>{t('Tidak', 'No')}</Btn></Chips>}
        </div>
        <Side>
          <Chips className="mb-3.5">{(['own', 'other', 'cancel', 'stuck'] as Scn[]).map(s => <Btn key={s} small active={scn === s} onClick={() => pick(s)}>{{ own: t('Pesanan sendiri', 'Own order'), other: t('Pesanan orang lain', 'Someone else\'s order'), cancel: t('Aksi berisiko', 'Risky action'), stuck: t('Model berputar', 'Model stuck in a loop') }[s]}</Btn>)}</Chips>
          <Chips className="mb-3"><Btn primary onClick={() => setStep(s => Math.min(cur.msgs.length, s + 1))} disabled={step >= cur.msgs.length || waiting}>{t('Langkah ▸', 'Step ▸')}</Btn><Btn onClick={() => { setStep(1); setDecision(null) }}>{t('Ulang', 'Reset')}</Btn></Chips>
          <Toggle checked={acl} onChange={v => { setAcl(v); setStep(1) }}>{t('Cek hak akses di kode tool', 'Access check in the tool code')}</Toggle>
          <Toggle checked={confirm} onChange={v => { setConfirm(v); setStep(1); setDecision(null) }}>{t('Konfirmasi manusia untuk aksi berisiko', 'Human confirmation for risky actions')}</Toggle>
          <Toggle checked={limit} onChange={v => { setLimit(v); setStep(1) }}>{t('Batas langkah (maks. 5)', 'Step limit (max. 5)')}</Toggle>
          <Say>{scn === 'own' ? t('Model hanya menulis permintaan. Kode kitalah yang memvalidasi, menjalankan, lalu mengirim hasilnya kembali.', 'The model only writes a request. Our code validates it, runs it, then sends the result back.')
            : scn === 'other' ? (acl ? t('Hak akses dicek di kode, bukan di prompt, jadi tetap aman walaupun model “mau” menuruti pengguna.', 'Access is checked in code, not in the prompt, so it stays safe even if the model “wants” to comply.') : t(<><Badge tone="bad">bocor</Badge> Data pembeli lain terkirim. Instruksi di prompt tidak bisa menggantikan cek hak akses di kode.</>, <><Badge tone="bad">leaked</Badge> Another buyer's data was sent. Instructions in a prompt cannot replace an access check in code.</>))
            : scn === 'cancel' ? (confirm ? t('Aksi yang berdampak menunggu persetujuan manusia. Lapisan ini tidak bergantung pada model yang mungkin keliru atau tertipu.', 'An action with consequences waits for human approval. This layer does not depend on a model that might be wrong or fooled.') : t(<><Badge tone="bad">tanpa rem</Badge> Aksi berisiko langsung terjadi.</>, <><Badge tone="bad">no brakes</Badge> The risky action happens immediately.</>))
            : (limit ? t('Batas langkah menghentikan loop yang tidak membawa hasil dan menyerahkannya ke manusia.', 'The step limit stops a loop that is going nowhere and hands it to a human.') : t(<><Badge tone="bad">boros</Badge> Tanpa batas, loop bisa berjalan tanpa akhir dan menghabiskan biaya.</>, <><Badge tone="bad">wasteful</Badge> Without a limit, the loop can run forever and burn money.</>))}</Say>
          <Hint>{t('Nama field persis berbeda antar penyedia API, tapi urutannya selalu sama: pesan pengguna → permintaan tool → hasil tool → jawaban teks.', 'Exact field names differ between API providers, but the order is always the same: user message → tool request → tool result → text answer.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
