import { Ideas } from '../../components/mdx/Blocks'
import { useT } from '../../lib/i18n'

/** Kartu empat ide matematika di pengantar Modul 1. */
export function FourIdeas() {
  const t = useT()
  return (
    <Ideas items={[
      { t: t('Vektor', 'Vectors'), d: t('Cara komputer “melihat” data. Satu pelanggan, satu kata, satu gambar adalah satu daftar angka.', 'How computers “see” data. One customer, one word, one image is one list of numbers.'),
        icon: <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M6 34 L30 10" stroke="#7aa2ff" strokeWidth="3" strokeLinecap="round" /><path d="M30 10 l-9 1 M30 10 l-1 9" stroke="#7aa2ff" strokeWidth="3" strokeLinecap="round" /></svg> },
      { t: t('Matriks', 'Matrices'), d: t('Mengolah banyak data sekaligus. Satu layer neural network adalah satu perkalian matriks.', 'Processing lots of data at once. One neural network layer is one matrix multiplication.'),
        icon: <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><g fill="#47d7c3">{[0, 1, 2].flatMap(i => [0, 1, 2].map(j => <rect key={`${i}${j}`} x={5 + j * 11} y={5 + i * 11} width="8" height="8" rx="2" opacity={i === j ? 1 : Math.abs(i - j) === 1 ? 0.6 : 0.35} />))}</g></svg> },
      { t: t('Turunan & gradien', 'Derivatives & gradients'), d: t('Memberi tahu model ke mana harus memperbaiki diri. Inilah backpropagation.', 'Tell the model which way to improve. This is backpropagation.'),
        icon: <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M4 34 Q20 -6 36 34" fill="none" stroke="#ffcf6b" strokeWidth="3" /><path d="M8 8 L32 20" stroke="#ff7b7b" strokeWidth="2.4" strokeDasharray="3 3" /><circle cx="20" cy="14" r="3.5" fill="#ff7b7b" /></svg> },
      { t: t('Probabilitas', 'Probability'), d: t('Mengukur ketidakpastian dan menjadi dasar loss function seperti softmax dan cross-entropy.', 'Measures uncertainty and underlies loss functions such as softmax and cross-entropy.'),
        icon: <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M3 34 C12 34 14 8 20 8 S28 34 37 34" fill="rgba(180,156,255,.25)" stroke="#b49cff" strokeWidth="3" /></svg> },
    ]} />
  )
}

export function Plan() {
  const t = useT()
  const steps: [string, string?][] = t<[string, string?][]>([
    ['Buat data rumah sintetis dengan “aturan asli” yang kita tentukan sendiri'], ['Standardisasi fitur', 'Bagian 1 dan 5'],
    ['Prediksi dengan perkalian matriks', 'Bagian 2'], ['Hitung MSE dan gradiennya', 'Bagian 3 dan 5'],
    ['Update bobot dengan gradient descent', 'Bagian 4'], ['Cek apakah model menemukan kembali aturan aslinya'],
  ], [
    ['Create synthetic house data with a “true rule” we choose ourselves'], ['Standardize the features', 'Parts 1 and 5'],
    ['Predict with matrix multiplication', 'Part 2'], ['Compute the MSE and its gradient', 'Parts 3 and 5'],
    ['Update the weights with gradient descent', 'Part 4'], ['Check whether the model recovers the true rule'],
  ])
  return (
    <ol className="not-prose my-5 grid list-none gap-2.5 p-0 md:grid-cols-3">
      {steps.map(([t, s], i) => (
        <li key={t} className="relative m-0 rounded-xl border border-line bg-panel py-3 pl-12 pr-3.5 text-[15px] leading-snug">
          <span className="absolute left-3 top-3 grid h-6 w-6 place-items-center rounded-md bg-[#16284a] text-[12.5px] font-semibold text-blue">{i + 1}</span>
          {t}{s && <small className="block text-[12.5px] text-mute">{s}</small>}
        </li>
      ))}
    </ol>
  )
}
