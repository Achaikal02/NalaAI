import { useState } from 'react'
import { useT } from '../../../lib/i18n'
import { fx, nf } from '../../../lib/format'
import { SVD } from '../../../content/modul-8/svd'
import { Badge, Btn, Chips, Hint, Lab, LabBody, Legend, Readout, Readouts, Say, Side, Slider } from '../../ui/Lab'

const pct = (x: number, d = 0) => `${fx(x * 100, d)}%`

/** Tujuh varian dari eksperimen sungguhan: akurasi pengetahuan baru lawan loss kemampuan lama. */
export function TradeoffLab() {
  const t = useT()
  const P = [
    { n: t('Tanpa fine-tuning', 'No fine-tuning'), kind: 'base', lr: '-', rep: false, acc: 0, old: 0.269 },
    { n: 'Full FT, lr 1e-3', kind: 'full', lr: '1e-3', rep: false, acc: 1, old: 1.738 },
    { n: 'Full FT, lr 3e-4', kind: 'full', lr: '3e-4', rep: false, acc: 0.62, old: 1.004 },
    { n: 'LoRA r=4, lr 5e-3', kind: 'lora', lr: '5e-3', rep: false, acc: 1, old: 2.449 },
    { n: 'LoRA r=4, lr 2e-3', kind: 'lora', lr: '2e-3', rep: false, acc: 0.62, old: 1.946 },
    { n: 'LoRA r=4, lr 1e-3', kind: 'lora', lr: '1e-3', rep: false, acc: 0, old: 1.48 },
    { n: t('Full FT, lr 1e-3 + 25% data lama', 'Full FT, lr 1e-3 + 25% old data'), kind: 'full', lr: '1e-3', rep: true, acc: 1, old: 0.3 },
    { n: t('LoRA r=4, lr 5e-3 + 25% data lama', 'LoRA r=4, lr 5e-3 + 25% old data'), kind: 'lora', lr: '5e-3', rep: true, acc: 0.38, old: 0.335 },
  ]
  const [sel, setSel] = useState(6)
  const W = 560, H = 300, L = 52, B = 40, X = (v: number) => L + (v / 2.6) * (W - L - 16), Y = (a: number) => H - B - a * (H - B - 18)
  const col = (k: string) => (k === 'full' ? '#7aa2ff' : k === 'lora' ? '#ffcf6b' : '#9aa8c2')
  const p = P[sel]
  return (
    <Lab title={t('Belajar lawan lupa', 'Learning versus forgetting')} desc={t('Delapan hasil nyata dari eksperimen modul ini, masing-masing 300 langkah training. Pojok kiri atas adalah tujuan: harga dihafal semua, kemampuan lama tetap utuh. Klik sebuah titik.', 'Eight real results from this module’s experiment, each trained for 300 steps. The top-left corner is the goal: every price learned, the old ability intact. Click a point.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Grafik akurasi harga terhadap loss lama', 'Chart of price accuracy against old loss')}>
            <rect x={L} y={Y(1) - 10} width={X(0.5) - L} height={30} fill="#47d7c3" opacity={0.08} />
            {[0, 0.25, 0.5, 0.75, 1].map(v => <g key={v}><line x1={L} x2={W - 16} y1={Y(v)} y2={Y(v)} stroke="#22304a" /><text x={L - 6} y={Y(v) + 4} fill="#6f7f9c" fontSize="10" textAnchor="end">{v * 100}%</text></g>)}
            {[0, 0.5, 1, 1.5, 2, 2.5].map(v => <text key={v} x={X(v)} y={H - B + 15} fill="#6f7f9c" fontSize="10" textAnchor="middle">{fx(v, 1)}</text>)}
            <text x={(W + L) / 2} y={H - 6} fill="#9aa8c2" fontSize="11" textAnchor="middle">{t('loss kalimat lama (makin kecil makin baik)', 'loss on old sentences (lower is better)')}</text>
            <text x={14} y={H / 2} fill="#9aa8c2" fontSize="11" textAnchor="middle" transform={`rotate(-90 14 ${H / 2})`}>{t('akurasi harga', 'price accuracy')}</text>
            {P.map((q, i) => <g key={i} onClick={() => setSel(i)} style={{ cursor: 'pointer' }}>
              <circle cx={X(q.old)} cy={Y(q.acc)} r={i === sel ? 9 : 7} fill={col(q.kind)} stroke={q.rep ? '#47d7c3' : '#0d1422'} strokeWidth={q.rep ? 3 : 1.5} opacity={i === sel ? 1 : 0.8} />
            </g>)}
          </svg>
          <Legend items={[['#7aa2ff', 'Full fine-tuning'], ['#ffcf6b', 'LoRA r = 4'], ['#47d7c3', t('cincin = dengan replay 25%', 'ring = with 25% replay')]]} />
        </div>
        <Side>
          <Chips className="mb-3">{P.map((q, i) => <Btn key={i} small active={i === sel} onClick={() => setSel(i)}>{q.n}</Btn>)}</Chips>
          <Readouts>
            <Readout label={t('akurasi harga', 'price accuracy')} value={pct(p.acc)} />
            <Readout label={t('loss lama', 'old loss')} value={fx(p.old, 3)} big sub={t('sebelum fine-tuning: 0,269', 'before fine-tuning: 0.269')} />
          </Readouts>
          <Say>{p.kind === 'base' ? t('Titik awal: kemampuan lama utuh, tapi belum tahu harga sama sekali.', 'The starting point: the old ability is intact, but it knows no prices at all.')
            : p.rep && p.kind === 'full' ? t(<><Badge>terbaik</Badge> Replay membuat model terus mengulang pelajaran lama sambil belajar yang baru: 100% akurat, loss lama hampir kembali ke awal.</>, <><Badge>best</Badge> Replay keeps the model rehearsing old lessons while it learns new ones: 100% accurate, with the old loss almost back where it started.</>)
              : p.rep ? t('Replay menjaga kemampuan lama, tapi LoRA r = 4 butuh lebih banyak langkah untuk menyerap harga karena hanya 75% isi batch yang berupa data warung.', 'Replay protects the old ability, but LoRA r = 4 needs more steps to absorb the prices because only 75% of each batch is stall data.')
                : p.acc < 0.5 ? t('Learning rate kecil: lupanya sedikit, tapi pengetahuan barunya juga belum terserap dalam 300 langkah.', 'A small learning rate: little forgetting, but the new knowledge has not been absorbed in 300 steps either.')
                  : t('Tanpa replay, semakin agresif training-nya, semakin banyak kemampuan lama yang rusak.', 'Without replay, the more aggressive the training, the more of the old ability breaks.')}</Say>
          <Hint>{t('LoRA bukan jaminan anti-lupa. Di eksperimen kecil ini, hasilnya sangat bergantung pada learning rate.', 'LoRA is not a guarantee against forgetting. In this small experiment, the result depends heavily on the learning rate.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Energi kumulatif nilai singular ΔW sungguhan lawan matriks acak. */
export function SvdLab() {
  const t = useT()
  const layers = Object.keys(SVD)
  const [ly, setLy] = useState('blocks.2.attn.proj.weight'), [k, setK] = useState(4)
  const d = SVD[ly], n = d.real.length, [dout, din] = d.shape
  const W = 560, H = 270, L = 44, B = 32, X = (i: number) => L + (i / (n - 1)) * (W - L - 12), Y = (v: number) => H - B - v * (H - B - 12)
  const path = (a: number[]) => a.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')
  const short = (s: string) => s.replace('blocks.', 'blok ').replace('.weight', '').replace('attn.qkv', 'Q/K/V').replace('attn.proj', 'proj').replace('ffn.0', 'FFN 1').replace('ffn.2', 'FFN 2')
  const loraP = k * (din + dout), fullP = din * dout
  return (
    <Lab title={t('Seberapa “low-rank” perubahan bobot?', 'How “low-rank” is the weight change?')} desc={t('ΔW = bobot sesudah full fine-tuning − bobot sebelumnya, dipecah dengan SVD (Modul 1). Kurva menunjukkan porsi perubahan (energi, Σσ²) yang tertangkap oleh k arah teratas. Garis abu-abu: matriks acak berukuran sama.', 'ΔW = weights after full fine-tuning − weights before, decomposed with SVD (Module 1). The curve shows the share of the change (energy, Σσ²) captured by the top k directions. Grey line: a random matrix of the same size.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t('Energi kumulatif nilai singular', 'Cumulative singular value energy')}>
            {[0, 0.25, 0.5, 0.75, 1].map(v => <g key={v}><line x1={L} x2={W - 12} y1={Y(v)} y2={Y(v)} stroke="#22304a" /><text x={L - 6} y={Y(v) + 4} fill="#6f7f9c" fontSize="10" textAnchor="end">{v * 100}%</text></g>)}
            {[1, 24, 48, 72, 96].map(i => <text key={i} x={X(i - 1)} y={H - B + 15} fill="#6f7f9c" fontSize="10" textAnchor="middle">{i}</text>)}
            <text x={(W + L) / 2} y={H - 3} fill="#9aa8c2" fontSize="11" textAnchor="middle">{t('jumlah arah teratas (k)', 'number of top directions (k)')}</text>
            <path d={path(d.rand)} fill="none" stroke="#6f7f9c" strokeWidth={2} strokeDasharray="5 4" />
            <path d={path(d.real)} fill="none" stroke="#47d7c3" strokeWidth={2.4} />
            <line x1={X(k - 1)} x2={X(k - 1)} y1={12} y2={H - B} stroke="#7aa2ff" strokeDasharray="4 3" />
            <circle cx={X(k - 1)} cy={Y(d.real[k - 1])} r={4.5} fill="#47d7c3" /><circle cx={X(k - 1)} cy={Y(d.rand[k - 1])} r={4} fill="#6f7f9c" />
          </svg>
          <Legend items={[['#47d7c3', t('ΔW hasil fine-tuning', 'ΔW from fine-tuning')], ['#6f7f9c', t('matriks acak', 'random matrix')]]} />
        </div>
        <Side>
          <select value={ly} onChange={e => setLy(e.target.value)} aria-label={t('Layer', 'Layer')} className="mb-3 min-h-[42px] w-full rounded-[10px] border border-line2 bg-[#0d1422] px-2 text-[13px] text-ink">
            {layers.map(l => <option key={l} value={l}>{t(short(l), short(l).replace('blok', 'block'))} ({SVD[l].shape.join(' × ')})</option>)}
          </select>
          <Slider label={t('Arah teratas (k), setara rank LoRA', 'Top directions (k), like a LoRA rank')} value={k} min={1} max={n} step={1} onChange={setK} />
          <Readouts>
            <Readout label="ΔW" value={pct(d.real[k - 1])} big sub={t('perubahan tertangkap', 'of the change captured')} />
            <Readout label={t('acak', 'random')} value={pct(d.rand[k - 1])} />
          </Readouts>
          <Readouts><Readout label={t('parameter rank-k', 'rank-k parameters')} value={`${nf(loraP)} / ${nf(fullP)}`} sub={pct(loraP / fullP, 1)} /></Readouts>
          <Say>{k <= 8 ? t(<>Dengan {k} dari {n} arah ({pct(k / n, 0)}), perubahan hasil fine-tuning sudah tertangkap {pct(d.real[k - 1])}, jauh di atas matriks acak ({pct(d.rand[k - 1])}). Perubahannya terkumpul di sedikit arah, dan itulah yang dimanfaatkan LoRA.</>, <>With {k} of {n} directions ({pct(k / n, 0)}), {pct(d.real[k - 1])} of the fine-tuning change is already captured, far above a random matrix ({pct(d.rand[k - 1])}). The change is concentrated in a few directions, and that is what LoRA exploits.</>)
            : t('Semakin banyak arah, semakin lengkap perubahannya tertangkap, tapi jumlah parameternya ikut naik. Rank kecil sudah cukup untuk sebagian besar tugas.', 'More directions capture the change more completely, but the number of parameters grows too. A small rank is enough for most tasks.')}</Say>
          <Hint>{t('Dihitung di Python dengan torch.linalg.svdvals dari checkpoint full fine-tuning (exp_svd.py). Di semua 12 layer, 4 arah menangkap 22–40% perubahan, sedangkan matriks acak hanya 9–15%.', 'Computed in Python with torch.linalg.svdvals from the full fine-tuning checkpoint (exp_svd.py). Across all 12 layers, 4 directions capture 22–40% of the change, while a random matrix captures only 9–15%.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}

/** Kalkulator parameter LoRA dan hasil nyata variasi rank. */
export function LoraLab() {
  const t = useT()
  const presets = [
    { n: 'mini-GPT', din: 96, dout: 288, sum: 3 * (384 + 192 + 480 + 480), layers: 12, base: 348611 },
    { n: t('LLM 7B (Q, K, V, O)', 'A 7B LLM (Q, K, V, O)'), din: 4096, dout: 4096, sum: 128 * 8192, layers: 128, base: 6.7e9 },
  ]
  const [pi, setPi] = useState(0), [r, setR] = useState(4)
  const p = presets[pi], one = r * (p.din + p.dout), full = p.din * p.dout
  const total = r * p.sum
  const RANK = [{ r: 1, n: 4608, loss: 0.242, acc: 0 }, { r: 4, n: 18432, loss: 0.135, acc: 1 }, { r: 16, n: 73728, loss: 0.13, acc: 0.88 }]
  const box = (w: number, h: number, x: number, y: number, fill: string, label: string) => <g><rect x={x} y={y} width={w} height={h} rx={3} fill={fill} opacity={0.85} /><text x={x + w / 2} y={y + h + 14} fill="#9aa8c2" fontSize="11" textAnchor="middle">{label}</text></g>
  const S = 150 / Math.max(p.din, p.dout), rw = Math.max(6, Math.min(40, r * S * (pi ? 8 : 2)))
  return (
    <Lab title={t('LoRA: W + (α/r)·BA', 'LoRA: W + (α/r)·BA')} desc={t('Bobot asli W dibekukan. Yang dilatih hanya B (d_out × r) dan A (r × d_in). B dimulai dari nol, jadi di awal training model persis sama dengan aslinya.', 'The original weights W are frozen. Only B (d_out × r) and A (r × d_in) are trained. B starts at zero, so at the start of training the model is exactly the original.')}>
      <LabBody>
        <div className="min-w-0 border-b border-line p-3 lg:border-b-0 lg:border-r">
          <svg viewBox="0 0 560 190" className="w-full" role="img" aria-label={t('Bentuk matriks W, B, dan A', 'Shapes of matrices W, B, and A')}>
            {box(p.din * S, p.dout * S, 20, 20, '#2a3a5c', t('W (beku)', 'W (frozen)'))}
            <text x={20 + p.din * S + 22} y={20 + p.dout * S / 2 + 6} fill="#9aa8c2" fontSize="20" textAnchor="middle">+</text>
            {box(rw, p.dout * S, 20 + p.din * S + 44, 20, '#47d7c3', 'B')}
            <text x={20 + p.din * S + 44 + rw + 14} y={20 + p.dout * S / 2 + 6} fill="#9aa8c2" fontSize="16" textAnchor="middle">·</text>
            {box(p.din * S, rw, 20 + p.din * S + 44 + rw + 28, 20, '#ffcf6b', 'A')}
          </svg>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[380px] text-[12.5px]">
            <thead><tr className="text-left text-soft"><th className="py-1 pr-2">{t('Rank (mini-GPT, 12 layer)', 'Rank (mini-GPT, 12 layers)')}</th><th className="pr-2">{t('dilatih', 'trained')}</th><th className="pr-2">{t('loss baru', 'new loss')}</th><th>{t('akurasi harga', 'price accuracy')}</th></tr></thead>
            <tbody className="font-mono">{RANK.map(x => <tr key={x.r} className={`border-t border-line ${x.r === 4 ? 'text-mint' : 'text-ink'}`}><td className="py-1">r = {x.r}</td><td>{nf(x.n)} ({pct(x.n / 348611, 1)})</td><td>{fx(x.loss, 3)}</td><td>{pct(x.acc)}</td></tr>)}</tbody>
          </table></div>
        </div>
        <Side>
          <Chips className="mb-3">{presets.map((q, i) => <Btn key={i} small active={pi === i} onClick={() => setPi(i)}>{q.n}</Btn>)}</Chips>
          <Slider label="r (rank)" value={r} min={1} max={64} step={1} onChange={setR} />
          <Readouts>
            <Readout label={t(pi ? 'satu proyeksi: A + B' : 'layer Q/K/V: A + B', pi ? 'one projection: A + B' : 'Q/K/V layer: A + B')} value={nf(one)} sub={`${pct(one / full, 2)} ${t('dari', 'of')} ${nf(full)}`} />
            <Readout label={t(`total ${p.layers} layer`, `total, ${p.layers} layers`)} value={nf(total)} big sub={`${pct(total / p.base, 2)} ${t('dari model', 'of the model')}`} />
          </Readouts>
          <Say>{pi === 0 ? t(<>Di mini-GPT, r = {r} di 12 layer berarti {nf(total)} parameter. Disimpan dalam 16-bit, adapter-nya hanya <b>{fx(total * 2 / 1000, 0)} KB</b>, dibanding 697 KB untuk seluruh model. Adapter r = 4 di lab “Empat model” berukuran 37 KB.</>, <>In the mini-GPT, r = {r} across 12 layers means {nf(total)} parameters. Stored in 16-bit, the adapter is just <b>{fx(total * 2 / 1000, 0)} KB</b>, compared with 697 KB for the whole model. The r = 4 adapter in the “Four models” lab is 37 KB.</>)
            : t(<>Adapter untuk model 7B dengan r = {r} di 128 proyeksi berukuran sekitar <b>{fx(total * 2 / 1e6, 0)} MB</b> dalam 16-bit, dibanding sekitar 13 GB untuk modelnya. Satu model dasar bisa dipakai bersama banyak adapter.</>, <>An adapter for a 7B model with r = {r} across 128 projections is about <b>{fx(total * 2 / 1e6, 0)} MB</b> in 16-bit, compared with about 13 GB for the model. One base model can be shared by many adapters.</>)}</Say>
          <Hint>{t('Setelah training, BA bisa digabung ke W (merge), sehingga inferensi sama cepatnya dengan model asli. Lab “Empat model” di Bagian 2 melakukan merge ini di browser.', 'After training, BA can be merged into W, so inference is as fast as the original model. The “Four models” lab in Part 2 does this merge in your browser.')}</Hint>
        </Side>
      </LabBody>
    </Lab>
  )
}
