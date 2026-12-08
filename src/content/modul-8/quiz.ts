import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  pilih: [
    { q: 'Daftar harga produk yang berubah setiap minggu paling tepat diberikan ke model lewat…', o: ['Fine-tuning setiap minggu', 'RAG', 'Menaikkan temperature', 'Quantization'], a: 1, w: 'Pengetahuan yang sering berubah cukup diperbarui di dokumen. RAG juga memberi sumber yang bisa dicek.' },
    { q: 'Fine-tuning paling masuk akal untuk…', o: ['Fakta terbaru', 'Perilaku atau gaya yang harus konsisten di ribuan panggilan', 'Dokumen pribadi yang sangat banyak', 'Jawaban yang perlu sitasi'], a: 1, w: 'Fine-tuning mengubah perilaku secara permanen. Pengetahuan yang berubah atau perlu sumber lebih cocok untuk RAG.' },
  ],
  transfer: [
    { q: 'Setelah full fine-tuning, loss kalimat lama naik dari 0,269 menjadi 1,738. Fenomena ini disebut…', o: ['Overfitting', 'Catastrophic forgetting', 'Vanishing gradient', 'Data leakage'], a: 1, w: 'Bobot bergeser untuk tugas baru sehingga kemampuan lama rusak.' },
    { q: 'Cara paling efektif di eksperimen ini untuk mencegah lupa tanpa mengorbankan akurasi full fine-tuning?', o: ['Learning rate jauh lebih kecil', 'Mencampur 25% data lama di setiap batch', 'Training dari nol', 'Menambah rank LoRA'], a: 1, w: 'Replay: akurasi tetap 100%, loss lama 0,300, hampir sama dengan sebelum fine-tuning.' },
    { q: 'Kenapa model yang dilatih dari nol dengan 300 kalimat punya loss lama 5,556?', o: ['Learning rate-nya terlalu kecil', '300 kalimat terlalu sedikit untuk belajar bahasa dari awal', 'Model-nya terlalu besar', 'Bug di evaluasi'], a: 1, w: 'Tanpa pretraining, model hanya menghafal pola warung dan tidak bisa berbahasa di luar itu.' },
  ],
  lora: [
    { q: 'Kenapa matriks B di LoRA diinisialisasi nol?', o: ['Supaya training lebih cepat', 'Supaya BA = 0 dan model awalnya identik dengan model pretrained', 'Supaya hemat memori', 'Supaya rank-nya kecil'], a: 1, w: 'Training dimulai dari model pretrained yang sudah bagus, bukan dari model yang terganggu oleh perubahan acak.' },
    { q: 'Layer 4.096 × 4.096 dengan LoRA r = 8. Berapa parameter yang dilatih?', o: ['32.768', '65.536', '16.777.216', '8'], a: 1, w: 'A: 8 × 4.096 dan B: 4.096 × 8, total 65.536, sekitar 0,39% dari layer aslinya.' },
    { q: 'Apa yang ditunjukkan SVD dari ΔW hasil full fine-tuning?', o: ['Perubahannya tersebar rata di semua arah', 'Sebagian besar perubahan terkumpul di sedikit arah', 'ΔW selalu nol', 'ΔW sama dengan matriks acak'], a: 1, w: '4 dari 96 arah menangkap 22–40% perubahan, jauh di atas matriks acak (9–15%). Itulah dasar ide LoRA.' },
  ],
  instruksi: [
    { q: 'Dalam loss masking, label untuk token instruksi diberi nilai…', o: ['0', '−100, yang diabaikan oleh cross_entropy', '1', 'Sama dengan token jawaban'], a: 1, w: 'Dengan ignore_index=-100, hanya token jawaban yang menyumbang loss.' },
    { q: 'Perbedaan data SFT dan DPO adalah…', o: ['SFT butuh reward model', 'SFT memakai satu jawaban yang benar; DPO memakai pasangan jawaban yang lebih dan kurang disukai', 'DPO tidak butuh data', 'Tidak ada bedanya'], a: 1, w: 'DPO belajar membedakan jawaban yang lebih baik tanpa reward model terpisah.' },
  ],
  quant: [
    { q: 'Pada mini-GPT, presisi mana yang membuat model rusak total?', o: ['8-bit', '4-bit', '2-bit', 'Tidak ada'], a: 2, w: 'Loss 2-bit 4,095, lebih buruk daripada menebak acak. 4-bit hanya naik dari 0,269 ke 0,276.' },
    { q: 'Kenapa skala quantization dihitung per baris?', o: ['Supaya lebih cepat', 'Supaya satu nilai ekstrem tidak membuat bobot kecil di baris lain dibulatkan menjadi 0', 'Supaya ukuran file lebih besar', 'Karena diwajibkan PyTorch'], a: 1, w: 'Rentang nilai tiap baris bisa sangat berbeda. Skala per baris menjaga presisi setiap baris.' },
  ],
  memori: [
    { q: 'Perkiraan memori full fine-tuning dengan Adam dan mixed precision per parameter?', o: ['2 byte', '4 byte', 'Sekitar 16 byte', '64 byte'], a: 2, w: 'Bobot 2 + gradien 2 + salinan 32-bit 4 + state Adam 8 = sekitar 16 byte, belum termasuk aktivasi.' },
    { q: 'Kenapa QLoRA bisa memuat fine-tuning model besar di satu GPU?', o: ['Tidak memakai optimizer', 'Bobot dasar disimpan 4-bit dan beku; gradien serta Adam hanya untuk adapter kecil', 'Melatih semua parameter dalam 2-bit', 'Tidak butuh data'], a: 1, w: 'Bobot dasar mengecil sekitar 4 kali dibanding 16-bit, dan state training hanya untuk parameter adapter.' },
  ],
  eval: [
    { q: 'Evaluasi fine-tuning yang lengkap selalu mencakup…', o: ['Tugas baru saja', 'Tugas baru dan uji regresi kemampuan umum', 'Loss training saja', 'Kecepatan training saja'], a: 1, w: 'Seperti akurasi harga dan loss lama di eksperimen ini: keduanya harus dilihat bersamaan.' },
    { q: 'Baseline yang paling jujur untuk menilai apakah fine-tuning sepadan?', o: ['Model acak', 'Model dasar dengan prompt yang baik, dan sistem RAG', 'Model yang sama sebelum di-quantize', 'Tidak perlu baseline'], a: 1, w: 'Kalau fine-tuning tidak jelas mengungguli keduanya, biaya dan kerumitannya tidak sebanding.' },
  ],
  akhir: [
    { q: 'Di mini-project, kenapa LoRA tidak mempercepat training secara berarti?', o: ['Ada bug', 'Forward dan backward tetap melewati seluruh model; penghematannya ada di memori dan penyimpanan', 'Rank terlalu besar', 'Learning rate terlalu tinggi'], a: 1, w: 'LoRA mengurangi parameter yang dilatih, gradien, dan state optimizer, tapi komputasinya tetap melewati seluruh jaringan.' },
    { q: 'Urutan pertimbangan yang paling masuk akal saat mengadaptasi model?', o: ['Fine-tuning dulu, lalu prompt', 'Prompting, lalu RAG atau fine-tuning kalau terbukti perlu', 'Selalu ketiganya sekaligus dari awal', 'Quantization dulu'], a: 1, w: 'Mulai dari yang paling murah dan cepat diubah, lalu naik hanya kalau terbukti perlu.' },
  ],
}
