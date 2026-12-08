import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  token: [
    { q: 'BPE memilih pasangan mana untuk digabung di setiap langkah?', o: ['Pasangan paling panjang', 'Pasangan bersebelahan yang paling sering muncul', 'Pasangan acak', 'Pasangan yang membentuk kata baku'], a: 1, w: 'Itulah satu-satunya aturan BPE. “makan” muncul sebagai token karena sering muncul, bukan karena aturan tata bahasa.' },
    { q: 'Kenapa LLM sering salah menghitung huruf dalam sebuah kata?', o: ['Model tidak bisa berhitung', 'Model melihat token, bukan huruf satu per satu', 'Karena temperature terlalu tinggi', 'Karena vocabulary terlalu kecil'], a: 1, w: '“strawberry” mungkin dipecah menjadi “str” dan “awberry”, jadi jumlah huruf r tidak terlihat langsung.' },
  ],
  embed: [
    { q: 'nn.Embedding(vocab, d) pada dasarnya adalah…', o: ['Fungsi aktivasi', 'Tabel lookup, setara one-hot dikali matriks', 'Layer konvolusi', 'Tokenizer'], a: 1, w: 'Token dengan ID 3 mengambil baris ke-3 dari matriks vocab × d.' },
    { q: 'Vocabulary 32.000 dan d = 4.096. Berapa parameter tabel embedding?', o: ['36.096', '131.072.000', '4.096', '32.000'], a: 1, w: '32.000 × 4.096 = 131.072.000.' },
  ],
  attn: [
    { q: 'Dalam analogi perpustakaan, value adalah…', o: ['Pertanyaanmu', 'Label di punggung buku', 'Isi buku', 'Nomor rak'], a: 2, w: 'Query = pertanyaan, key = label, value = isi yang diambil sesuai tingkat kecocokan.' },
    { q: 'Kenapa skor dibagi √d_k?', o: ['Supaya lebih cepat', 'Supaya softmax tidak jenuh karena dot product membesar seiring dimensi', 'Supaya skor selalu positif', 'Supaya causal mask bekerja'], a: 1, w: 'Std dot product ≈ √d. Tanpa pembagian, satu token mengambil hampir semua bobot dan gradiennya hampir nol.' },
    { q: 'Causal mask mengisi skor ke token masa depan dengan…', o: ['0', '1', '−∞', 'rata-rata skor'], a: 2, w: 'e^(−∞) = 0, sehingga setelah softmax bobotnya tepat nol.' },
  ],
  mha: [
    { q: 'd = 1.024 dan 16 head. Dimensi per head?', o: ['16', '32', '64', '1.024'], a: 2, w: '1.024 / 16 = 64.' },
    { q: 'Tanpa positional encoding, attention…', o: ['Tidak bisa dihitung', 'Tidak bisa membedakan urutan token', 'Menjadi causal', 'Lebih akurat'], a: 1, w: 'Mengacak input hanya mengacak output dengan cara yang sama: “anjing menggigit orang” dan “orang menggigit anjing” tidak terbedakan.' },
  ],
  block: [
    { q: 'Parameter per blok Transformer kira-kira…', o: ['4d²', '12d²', 'd³', '100d'], a: 1, w: 'QKV 3d², proyeksi d², FFN 8d²: total 12d² (+ 13d untuk bias dan LayerNorm).' },
    { q: 'Urutan dalam satu blok gaya GPT (pre-LN):', o: ['FFN, lalu attention, tanpa residual', 'x + Attn(LN(x)), lalu x + FFN(LN(x))', 'LN(x + Attn(x)) saja', 'Attn(FFN(x))'], a: 1, w: 'Attention untuk bertukar informasi antar token, FFN untuk mengolah per token; masing-masing dengan LayerNorm dan residual.' },
  ],
  pretrain: [
    { q: 'Loss validasi 2,0. Perplexity-nya?', o: ['2,0', 'sekitar 7,4', '0,5', '20'], a: 1, w: 'e² ≈ 7,4: model rata-rata ragu di antara sekitar 7 pilihan.' },
    { q: 'Untuk klasifikasi sentimen dengan data berlabel terbatas, titik awal terbaik?', o: ['Decoder-only dari nol', 'Encoder-only seperti BERT', 'RNN', 'Model encoder-decoder tanpa pretraining'], a: 1, w: 'Representasi dua arah cocok untuk memahami keseluruhan teks, cukup ditambah satu layer klasifikasi lalu di-fine-tune.' },
    { q: 'KV cache menyimpan…', o: ['Bobot model', 'Key dan value token-token sebelumnya', 'Probabilitas output', 'Gradien'], a: 1, w: 'Saat generate, key dan value lama tidak berubah, jadi tidak perlu dihitung ulang. Harganya memori.' },
  ],
  decode: [
    { q: 'Top-k = 2 pada teh 0,47 dan kopi 0,29 (sisanya dipangkas). Probabilitas akhir teh?', o: ['0,47', 'sekitar 0,62', '0,5', '1'], a: 1, w: '0,47 / (0,47 + 0,285) ≈ 0,62.' },
    { q: 'Pengaturan untuk mengekstrak nomor faktur ke JSON:', o: ['Temperature 1,5', 'Temperature 0', 'Top-p 0,99 dan temperature 1', 'Top-k 50'], a: 1, w: 'Satu jawaban benar dan format harus konsisten, jadi greedy.' },
  ],
  akhir: [
    { q: 'Gejala lupa causal mask saat melatih model generatif?', o: ['Loss tidak turun', 'Loss turun sangat cepat, tapi model gagal saat generate', 'Model menjadi encoder', 'Parameter bertambah'], a: 1, w: 'Model “mencontek” token berikutnya saat training, padahal saat generate token itu belum ada.' },
    { q: 'Kenapa Transformer menggantikan RNN?', o: ['Lebih sedikit parameter', 'Bisa diparalelkan dan menghubungkan token jauh secara langsung', 'Tidak butuh data', 'Tidak butuh GPU'], a: 1, w: 'RNN memproses token berurutan dan ingatan jarak jauhnya memudar.' },
    { q: 'Output LLM terdengar sangat lancar. Artinya…', o: ['Pasti benar', 'Probabilitasnya tinggi, belum tentu benar secara fakta', 'Model sudah memverifikasi fakta', 'Temperature-nya 0'], a: 1, w: 'Kelancaran berasal dari probabilitas. Lihat mini-GPT yang menulis “Budi makan sore.”' },
  ],
}
