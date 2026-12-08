import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  neuron: [
    { q: 'Jaringan 30 layer tanpa fungsi aktivasi setara dengan…', o: ['Jaringan yang sangat pintar', 'Satu layer linear', 'Pohon keputusan', 'Regresi polinomial'], a: 1, w: 'W₃₀ ⋯ W₂W₁ tetap satu matriks. Di lab batas keputusan, lebar hidden layer 0 hanya bisa menggambar garis lurus.' },
    { q: 'Turunan sigmoid paling besar bernilai…', o: ['1', '0,5', '0,25', '0'], a: 2, w: 'σ′(z) = σ(z)(1 − σ(z)), maksimum 0,5 × 0,5 = 0,25 di z = 0. Dikalikan berulang di banyak layer, gradien menyusut.' },
    { q: 'Layer dengan 100 input dan 50 neuron punya berapa parameter?', o: ['150', '5.000', '5.050', '5.100'], a: 2, w: 'Bobot 100 × 50 = 5.000, ditambah 50 bias.' },
  ],
  backprop: [
    { q: 'Gradien bobot sebuah layer dihitung dari…', o: ['Gradien dari atas × input layer itu', 'Bobot × output', 'Loss × learning rate', 'Input × output'], a: 0, w: 'dL/dW = (gradien dari atas) × (input)ᵀ. Di lab 2–2–1: dL/dW₂ = dL/dŷ × h.' },
    { q: 'Neuron ReLU dengan z = −0,5 meneruskan gradien sebesar…', o: ['Sama dengan gradien dari atas', 'Setengahnya', 'Nol', 'Negatifnya'], a: 2, w: 'Turunan ReLU untuk z negatif adalah 0, jadi semua gradien yang lewat neuron itu terputus.' },
    { q: 'Probabilitas [0,2; 0,5; 0,3], kelas benar nomor 2. Gradien terhadap logits?', o: ['[0,2; −0,5; 0,3]', '[−0,8; 0,5; −0,7]', '[0,2; 0,5; 0,3]', '[0; −1; 0]'], a: 0, w: 'p − y = [0,2 − 0; 0,5 − 1; 0,3 − 0] = [0,2; −0,5; 0,3].' },
  ],
  autograd: [
    { q: 'Kenapa autograd memakai grad += dan bukan grad =?', o: ['Supaya lebih cepat', 'Satu nilai bisa dipakai di beberapa jalur, dan gradien dari semua jalur dijumlahkan', 'Supaya gradien selalu positif', 'Aturan Python'], a: 1, w: 'Di lab graph, a dipakai di a*b, a**2, dan + a, jadi menerima tiga sumbangan gradien.' },
    { q: 'Urutan backward yang benar didapat dari…', o: ['Urutan alfabet node', 'Topological sort, lalu dibalik', 'Urutan acak', 'Node dengan nilai terbesar dulu'], a: 1, w: 'Sebuah node baru boleh meneruskan gradien setelah semua node yang memakainya selesai.' },
    { q: 'Apa akibatnya kalau backward() dipanggil dua kali tanpa mengosongkan grad?', o: ['Error', 'Gradien menjadi dua kali lipat', 'Gradien menjadi nol', 'Tidak ada efek'], a: 1, w: 'Gradien dijumlahkan. Inilah alasan optimizer.zero_grad() wajib di setiap langkah.' },
  ],
  optim: [
    { q: 'f = ½(x² + 100y²). Learning rate SGD maksimum agar stabil?', o: ['0,2', '0,02', '0,002', '2'], a: 1, w: 'Di arah y faktornya 1 − 100η, dan harus |1 − 100η| < 1, jadi η < 0,02. Coba lewati 0,02 di lab.' },
    { q: 'Apa yang membuat Adam berbeda dari Momentum?', o: ['Adam tidak memakai gradien', 'Adam membagi langkah setiap parameter dengan akar rata-rata kuadrat gradiennya', 'Adam hanya untuk CNN', 'Adam tidak punya learning rate'], a: 1, w: 'Setiap parameter mendapat learning rate efektif sendiri, ditambah koreksi bias di awal.' },
    { q: 'Resep standar untuk melatih LLM adalah…', o: ['SGD konstan', 'AdamW + warmup + cosine decay', 'Adam tanpa learning rate', 'Momentum dengan lr 1'], a: 1, w: 'Warmup menahan langkah awal saat statistik Adam belum stabil, cosine decay menghaluskan akhir training.' },
  ],
  init: [
    { q: 'Inisialisasi yang cocok untuk jaringan ReLU adalah…', o: ['Normal(0; 0,01)', 'Xavier', 'He (Kaiming)', 'Semua nol'], a: 2, w: 'He memakai std √(2/n_in), mengompensasi ReLU yang membuang separuh nilai.' },
    { q: 'Kenapa Transformer memakai LayerNorm?', o: ['Lebih banyak parameter', 'Tidak bergantung ukuran batch dan sama saat training maupun inferensi', 'Lebih lambat', 'Hanya untuk gambar'], a: 1, w: 'Di lab normalisasi, BatchNorm dengan batch 1 membuat semua nilai menjadi 0.' },
    { q: 'Residual connection h + F(h) membantu karena…', o: ['Mengurangi parameter', 'Turunan bagian + h selalu 1, jadi gradien punya jalan tol', 'Menggantikan aktivasi', 'Mempercepat inferensi saja'], a: 1, w: 'Gradien bisa mengalir langsung ke layer awal tanpa mengecil.' },
  ],
  cnn: [
    { q: 'Berapa parameter nn.Conv2d(3, 8, kernel_size=3)?', o: ['72', '216', '224', '80'], a: 2, w: '3 × 3 × 3 × 8 = 216 bobot, ditambah 8 bias = 224.' },
    { q: 'Kenapa CNN butuh jauh lebih sedikit parameter daripada MLP untuk gambar?', o: ['Karena gambarnya diperkecil', 'Filter yang sama dipakai di semua posisi dan hanya melihat area lokal', 'Karena tidak memakai bias', 'Karena memakai sigmoid'], a: 1, w: 'Parameter sharing dan local connectivity.' },
  ],
  loop: [
    { q: 'Loss awal klasifikasi 10 kelas yang wajar sekitar…', o: ['0', '1', '2,3', '10'], a: 2, w: 'ln(10) ≈ 2,303. Di lab training loop dengan 3 kelas: ln 3 ≈ 1,10.' },
    { q: 'Urutan empat langkah inti training PyTorch:', o: ['backward, zero_grad, forward, step', 'zero_grad, forward + loss, backward, step', 'forward, step, backward, zero_grad', 'step, forward, zero_grad, backward'], a: 1, w: 'Hapus gradien lama, hitung loss, isi .grad, lalu update bobot.' },
    { q: 'Akurasi validasi berubah-ubah pada data yang sama. Yang terlupa?', o: ['zero_grad()', 'model.eval()', 'loss.backward()', 'torch.save()'], a: 1, w: 'Dropout masih aktif. Nyalakan bug “Lupa model.eval()” di lab untuk melihat gejalanya.' },
  ],
  akhir: [
    { q: 'Gejala paling khas vanishing gradient adalah…', o: ['Loss menjadi NaN', 'Layer-layer awal hampir tidak berubah', 'Akurasi 100% di data latih', 'Training terlalu cepat'], a: 1, w: 'Gradien mengecil secara eksponensial saat mundur, jadi layer awal hampir tidak belajar.' },
    { q: 'Mana yang SALAH tentang nn.CrossEntropyLoss?', o: ['Menerima logits mentah', 'Sudah menghitung softmax di dalamnya', 'Sebaiknya didahului softmax di model', 'Gradiennya terhadap logits adalah p − y'], a: 2, w: 'Softmax ganda membuat loss tidak bisa turun dengan baik. Lihat bug di lab training loop.' },
    { q: 'Training loss turun, validation loss naik sejak epoch 5. Langkah pertama?', o: ['Naikkan learning rate', 'Early stopping dan regularisasi', 'Hapus data validasi', 'Tambah layer'], a: 1, w: 'Itu overfit. Simpan bobot terbaik, tambah dropout atau weight decay, atau tambah data.' },
  ],
}
