import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  prompt: [
    { q: 'Fungsi utama tag pembatas seperti <dokumen> di prompt adalah…', o: ['Membuat prompt lebih pendek', 'Memisahkan instruksi dari data yang diolah', 'Mempercepat model', 'Mengganti system prompt'], a: 1, w: 'Model jadi lebih mudah membedakan perintah developer dan bahan yang diolah. Ini juga pertahanan pertama terhadap prompt injection.' },
    { q: 'Kapan meminta model menuliskan langkah berpikir sebelum menjawab tidak sepadan?', o: ['Soal hitungan bertahap', 'Analisis yang rumit', 'Klasifikasi sederhana', 'Perencanaan multi-langkah'], a: 2, w: 'Untuk tugas sederhana, langkah tambahan hanya menambah biaya dan latency.' },
  ],
  structured: [
    { q: 'LLM mengembalikan "total_rupiah": "1,25 juta". Validator Pydantic akan…', o: ['Mengubahnya menjadi 1250000', 'Menolak dengan pesan error tipe', 'Menyimpannya sebagai teks', 'Mengabaikan field itu'], a: 1, w: 'String itu tidak bisa diurai menjadi integer, jadi ditolak. Pesan error-nya kemudian dikirim kembali ke model.' },
    { q: 'Validasi tetap gagal setelah 3 kali retry. Langkah yang tepat?', o: ['Retry tanpa batas', 'Simpan data setengah jadi', 'Catat ke log dan teruskan ke manusia', 'Naikkan temperature'], a: 2, w: 'Fallback yang jujur lebih baik daripada membakar biaya atau menyimpan data yang salah diam-diam.' },
  ],
  tools: [
    { q: 'Dalam function calling, siapa yang menjalankan fungsi?', o: ['Model LLM', 'Kode aplikasi kita', 'Penyedia API', 'Pengguna'], a: 1, w: 'Model hanya menulis permintaan. Kode kita yang memvalidasi, menjalankan, dan mengirim hasilnya kembali.' },
    { q: 'Di mana pengecekan hak akses pesanan sebaiknya dilakukan?', o: ['Di system prompt', 'Di dalam kode tool', 'Di deskripsi tool', 'Diserahkan ke model'], a: 1, w: 'Instruksi di prompt bisa diakali. Cek di kode tidak bergantung pada model.' },
  ],
  retrieval: [
    { q: 'Untuk mencari kode promo persis seperti "HEMAT2026", metode yang paling andal…', o: ['Dense retrieval', 'Sparse retrieval seperti BM25', 'Menebak acak', 'Reranker saja'], a: 1, w: 'Kecocokan string persis adalah kekuatan utama sparse retrieval.' },
    { q: 'Dokumen benar di peringkat 1, 2, dan 4 untuk tiga pertanyaan. MRR-nya?', o: ['0,583', '0,333', '0,75', '1'], a: 0, w: '(1 + 0,5 + 0,25) / 3 ≈ 0,583.' },
    { q: 'Di eksperimen FAQ TokoKita (bahasa Indonesia), hybrid BM25 + n-gram dibanding n-gram saja…', o: ['Selalu lebih baik', 'Recall@1-nya lebih rendah', 'Sama persis', 'Tidak bisa diukur'], a: 1, w: '52% lawan 64%. Teknik yang biasanya bagus tetap harus dibuktikan dengan evaluasi pada datamu sendiri.' },
  ],
  rag: [
    { q: 'Kenapa chunk diberi overlap?', o: ['Supaya jumlah chunk berkurang', 'Supaya kalimat di batas chunk tetap utuh di salah satu chunk', 'Supaya lebih cepat', 'Supaya embedding lebih pendek'], a: 1, w: 'Tanpa overlap, kalimat seperti “menu Pesanan Saya” bisa terbelah dua.' },
    { q: 'RRF menggabungkan beberapa retriever berdasarkan…', o: ['Skor mentahnya', 'Peringkat dokumen di tiap retriever', 'Panjang dokumen', 'Jumlah kata'], a: 1, w: 'Skor BM25 dan cosine punya skala berbeda, jadi RRF hanya memakai peringkat: 1/(k + peringkat).' },
  ],
  eval: [
    { q: 'Dokumen benar tidak ada di top-k. Jenis kesalahannya?', o: ['Kesalahan generation', 'Kesalahan retrieval', 'Kesalahan tokenisasi', 'Bukan kesalahan'], a: 1, w: 'LLM tidak bisa menjawab benar dari dokumen yang tidak pernah ia lihat. Perbaiki retriever, chunking, atau query.' },
    { q: 'Jawaban menambahkan janji voucher yang tidak ada di dokumen. Metrik yang gagal?', o: ['Recall@3', 'Faithfulness', 'Latency', 'MRR'], a: 1, w: 'Setiap klaim di jawaban harus didukung dokumen. Klaim tambahan adalah halusinasi.' },
  ],
  prod: [
    { q: 'Instruksi sistem 3.000 token identik di setiap panggilan. Cara paling efektif menekan biayanya?', o: ['Naikkan top-k', 'Prompt caching', 'Naikkan temperature', 'Pakai model lebih besar'], a: 1, w: 'Bagian prompt yang sama diproses sekali lalu dipakai ulang dengan harga jauh lebih murah.' },
    { q: 'Prompt injection tidak langsung berasal dari…', o: ['Pengguna yang mengetik langsung', 'Data yang dibaca model, seperti dokumen atau email', 'Bug di model', 'Temperature tinggi'], a: 1, w: 'Karena itu pengguna sah pun bisa menjadi korban, dan pertahanannya harus di kode dan tool.' },
  ],
  akhir: [
    { q: 'Chatbot RAG sering salah. Langkah pertama yang paling berguna?', o: ['Ganti ke model terbesar', 'Ukur recall@k di golden set untuk memisahkan retrieval dan generation', 'Tambah dokumen sebanyak-banyaknya', 'Naikkan temperature'], a: 1, w: 'Kalau dokumen benar tidak terambil, model sepintar apa pun tidak akan menolong.' },
    { q: 'Cara paling andal mencegah model membocorkan dokumen rahasia?', o: ['Instruksi “jangan bocorkan” di prompt', 'Filter hak akses di retriever sehingga dokumen itu tidak pernah diambil', 'Temperature 0', 'Few-shot examples'], a: 1, w: 'Dokumen yang tidak pernah masuk konteks tidak mungkin dibocorkan, apa pun yang ditulis pengguna.' },
  ],
}
