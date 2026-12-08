import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  kerangka: [
    { q: 'Langkah pertama yang tepat saat merancang sistem AI adalah…', o: ['Memilih model terbesar', 'Merumuskan masalah, metrik keberhasilan, dan batasannya', 'Membuat vector database', 'Menulis API'], a: 1, w: 'Mulai dari masalah mencegah kesalahan paling mahal: membangun sistem canggih untuk masalah yang salah.' },
    { q: 'Mana yang termasuk metrik operasional?', o: ['Kerugian fraud tercegah', 'PR-AUC', 'Latency p95 dan biaya per permintaan', 'Retensi pelanggan'], a: 2, w: 'Metrik operasional menjaga sistem tetap sehat setiap hari; metrik bisnis menentukan keberhasilan proyek.' },
  ],
  estimasi: [
    { q: '600.000 permintaan per hari, faktor jam sibuk 5. QPS puncak kira-kira…', o: ['7', '35', '600', '3.000'], a: 1, w: '600.000 / 86.400 ≈ 6,9 rata-rata, dikali 5 ≈ 35.' },
    { q: 'Di kasus asisten RAG, komponen biaya terbesar per permintaan adalah…', o: ['Token output', 'Token input (instruksi + chunk)', 'Memori indeks vektor', 'Biaya API gateway'], a: 1, w: '$0,006 dari $0,00975 berasal dari 2.000 token input.' },
  ],
  tradeoff: [
    { q: 'Median latency 1,7 detik dan target 3 detik. Kenapa target tetap bisa gagal?', o: ['Median selalu salah', 'Ekor distribusi: 7,1% permintaan tetap melewati 3 detik', 'Karena p50 lebih besar dari p95', 'Karena cache'], a: 1, w: 'Pengguna merasakan setiap permintaan, jadi target ditulis dalam persentil seperti p95.' },
    { q: 'Risiko utama model routing ke model kecil adalah…', o: ['Biaya naik', 'Pertanyaan sulit salah dikirim ke model kecil', 'Latency selalu naik', 'Cache tidak bisa dipakai'], a: 1, w: 'Karena itu kualitas diukur per rute di golden set, bukan hanya rata-ratanya.' },
  ],
  rag: [
    { q: 'Di mana izin akses data pesanan sebaiknya ditegakkan?', o: ['Di system prompt', 'Di kode tool, dengan ID pengguna dari sesi login', 'Di deskripsi tool', 'Di cache'], a: 1, w: 'LLM tidak bisa meminta data pengguna lain kalau tool memang tidak menerima ID dari teks.' },
    { q: 'Kenapa “pengguna kembali bertanya dalam 24 jam” dipantau?', o: ['Untuk menghitung biaya', 'Karena “selesai tanpa agen” bisa berarti pengguna menyerah, bukan puas', 'Untuk melatih ulang embedding', 'Karena diwajibkan hukum'], a: 1, w: 'Metrik ini membedakan masalah yang selesai dari pengguna yang berhenti mencoba.' },
  ],
  fraud: [
    { q: 'Kenapa fitur riwayat dihitung di jalur asinkron dan disimpan di feature store?', o: ['Supaya lebih akurat', 'Karena menghitungnya di jalur pembayaran akan menghabiskan anggaran latency', 'Karena model tidak bisa membaca data mentah', 'Supaya tidak perlu monitoring'], a: 1, w: 'Online store bisa dibaca dalam milidetik, sedangkan menghitung ulang riwayat butuh membaca ribuan baris.' },
    { q: 'Apa yang terjadi kalau model fraud timeout?', o: ['Semua pembayaran ditolak', 'Sistem jatuh ke aturan sederhana (fallback) dan mencatatnya', 'Pembayaran menunggu sampai model pulih', 'Transaksi dihapus'], a: 1, w: 'Keputusan sedikit kurang akurat lebih baik daripada semua pembayaran gagal.' },
    { q: 'Kenapa transaksi yang ditolak menyulitkan retrain?', o: ['Datanya terlalu besar', 'Transaksi yang ditolak tidak pernah mendapat label, sehingga data latih bias', 'Karena PSI-nya tinggi', 'Karena melanggar privasi'], a: 1, w: 'Banyak tim meloloskan porsi kecil transaksi berisiko rendah–sedang secara acak untuk mendapat label yang tidak bias.' },
  ],
  responsible: [
    { q: 'Precision sama di semua segmen, tapi FPR akun baru hampir 2 kali akun lama. Penyebabnya?', o: ['Bug di model', 'Tingkat fraud dasar yang berbeda antar segmen', 'Threshold terlalu tinggi', 'Data terlalu sedikit'], a: 1, w: 'Dengan tingkat dasar berbeda, precision, FPR, dan recall tidak bisa disamakan sekaligus kecuali model sempurna.' },
    { q: 'Data pribadi mana yang tidak tertangkap regex di pii.py?', o: ['Email', 'NIK', 'Nama orang', 'Nomor telepon'], a: 2, w: 'Nama dan alamat butuh model NER atau layanan deteksi data pribadi.' },
  ],
  interview: [
    { q: 'Hal pertama yang sebaiknya kamu lakukan di sesi desain sistem adalah…', o: ['Menyebut model dan vector database', 'Mengklarifikasi tujuan, skala, dan batasan', 'Menulis kode', 'Menggambar diagram lengkap'], a: 1, w: 'Kesalahan paling sering adalah langsung menyebut model tanpa bertanya tujuan dan skala.' },
    { q: 'Yang paling membuat cerita STAR meyakinkan adalah…', o: ['Daftar teknologi yang panjang', 'Angka, keputusanmu sendiri beserta alasannya, dan apa yang akan kamu ubah', 'Cerita yang sangat panjang', 'Menghindari menyebut kegagalan'], a: 1, w: 'Refleksi seperti “kalau mengulang, saya akan…” menunjukkan kedewasaan teknis.' },
  ],
  akhir: [
    { q: 'Aspek dengan bobot terbesar di rubrik capstone adalah…', o: ['Kecanggihan model', 'Evaluasi yang jujur', 'Desain UI', 'Jumlah fitur'], a: 1, w: 'Evaluasi yang jujur berbobot 25%: baseline, set evaluasi sebelum tuning, tanpa leakage, hasil buruk juga dilaporkan.' },
    { q: 'Model kredit punya precision sama di semua kelompok umur, tapi tingkat penolakan pemohon layak berbeda jauh. Apa yang kamu laporkan?', o: ['Model sudah adil', 'Metrik lengkap per kelompok, trade-off-nya, dan opsi mitigasi untuk diputuskan bersama bisnis, legal, dan risiko', 'Hapus fitur umur saja', 'Tidak perlu dilaporkan'], a: 1, w: 'Tugas engineer adalah mengukur, menjelaskan trade-off dengan angka, dan menyediakan opsi.' },
  ],
}
