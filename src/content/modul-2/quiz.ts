import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  numpy: [
    { q: 'Kenapa (arr * arr).sum() jauh lebih cepat daripada loop for di Python?', o: ['NumPy memakai GPU', 'Angka disimpan berdampingan dan diproses loop C yang sudah dikompilasi', 'Python membatasi loop maksimal 1.000 elemen', 'NumPy melewati sebagian elemen'], a: 1, w: 'Array NumPy bertipe sama dan tersusun rapat di memori, jadi diproses kode C tanpa cek tipe per elemen, kadang beberapa angka sekaligus (SIMD). NumPy tidak memakai GPU.' },
    { q: 'Apa hasil shape dari (5, 1) + (3,)?', o: ['(5, 3)', '(5, 1)', '(3,)', 'Error'], a: 0, w: 'Sejajarkan dari kanan: 1 dengan 3 → 3; 5 dengan (tidak ada = 1) → 5. Hasilnya (5, 3).' },
    { q: 'y_pred berbentuk (100, 1) dan y berbentuk (100,). Apa yang terjadi pada ((y_pred - y) ** 2).mean()?', o: ['Error shape mismatch', 'Hasil benar', 'Diam-diam menghitung dari matriks 100 × 100, sehingga MSE salah', 'NumPy otomatis meratakan y_pred'], a: 2, w: 'Broadcasting membuat matriks (100, 100) tanpa error. Pakai .ravel() dan assert shape.' },
  ],
  struktur: [
    { q: 'Kamu perlu mengecek 50.000 ID terhadap blacklist berisi 1 juta ID. Struktur data apa untuk blacklist?', o: ['list', 'set', 'tuple', 'list yang diurutkan lalu dicari dari depan'], a: 1, w: 'set memakai hashing: setiap pengecekan rata-rata O(1). Dengan list, setiap pengecekan O(n).' },
    { q: 'Struktur mana yang paling cocok untuk menyimpan 10 pesan terakhir di riwayat chat (buang yang paling lama)?', o: ['dict', 'heapq', 'collections.deque(maxlen=10)', 'set'], a: 2, w: 'deque menambah dan membuang di kedua ujung dalam O(1), dan maxlen otomatis membuang elemen paling lama.' },
    { q: 'Panjang konteks naik dari 2.000 ke 8.000 token. Kira-kira berapa kali lipat komputasi attention?', o: ['4×', '8×', '16×', '2×'], a: 2, w: 'Attention O(n²): konteks 4× lebih panjang → 4² = 16× komputasi.' },
  ],
  kode: [
    { q: 'Menurut konvensi scikit-learn, apa yang dikembalikan fit()?', o: ['Prediksi', 'None', 'self (objek model itu sendiri)', 'Loss akhir'], a: 2, w: 'Mengembalikan self memungkinkan model.fit(X, y).predict(X_baru) dalam satu baris.' },
    { q: 'Apa gunanya @dataclass(frozen=True) untuk config training?', o: ['Membuat training lebih cepat', 'Config tidak bisa diubah setelah dibuat, sehingga eksperimen konsisten', 'Menyimpan config ke database', 'Mengecek tipe saat runtime'], a: 1, w: 'frozen mencegah hyperparameter berubah di tengah jalan, dan config mudah dicatat ke log.' },
    { q: 'Di mana API key LLM sebaiknya disimpan?', o: ['Di config.py', 'Di README', 'Di environment variable atau file .env yang masuk .gitignore', 'Di notebook'], a: 2, w: 'Key di dalam kode akan ikut ter-commit. Bot bisa menemukannya di GitHub publik dalam hitungan menit.' },
  ],
  testing: [
    { q: 'Kenapa test lebih penting di kode ML dibanding banyak kode biasa?', o: ['Kode ML lebih panjang', 'Bug di ML sering diam: model tetap menghasilkan angka, hanya angkanya salah', 'pytest hanya bisa dipakai untuk ML', 'Model ML tidak bisa di-debug'], a: 1, w: 'Model yang salah jarang crash. Ia tetap berjalan dan memberi angka yang keliru, jadi butuh test yang memeriksa perilakunya.' },
    { q: 'Alat pytest apa untuk membandingkan 0.1 + 0.2 dengan 0.3?', o: ['assert ==', 'pytest.approx', 'pytest.raises', 'pytest.fixture'], a: 1, w: '0.1 + 0.2 = 0.30000000000000004 di komputer. pytest.approx membandingkan dengan toleransi.' },
    { q: 'Test bobot kamar gagal: 36,6, padahal aturan aslinya 40. Langkah pertama yang tepat?', o: ['Longgarkan toleransi menjadi 20%', 'Hapus test-nya', 'Cari tahu penyebabnya, misalnya bandingkan dengan least squares dan cek ukuran data', 'Ganti seed sampai lulus'], a: 2, w: 'Di modul ini penyebabnya data terlalu kecil (200 rumah), dan least squares memberi angka yang sama. Solusinya data test 2.000 rumah, bukan melonggarkan toleransi.' },
  ],
  async: [
    { q: '20 panggilan API, masing-masing 1 detik, dijalankan dengan asyncio.gather tanpa batas. Kira-kira total waktunya?', o: ['20 detik', 'Sekitar 1 detik', '10 detik', '0,05 detik'], a: 1, w: 'Semua menunggu bersamaan, jadi total ≈ request yang paling lama, sekitar 1 detik.' },
    { q: 'Kenapa time.sleep(1) di dalam async def merusak keuntungan async?', o: ['time.sleep tidak akurat', 'time.sleep memblokir seluruh event loop, jadi tugas lain tidak bisa berjalan', 'time.sleep hanya untuk thread', 'Tidak ada masalah'], a: 1, w: 'Pakai await asyncio.sleep(), yang menyerahkan kendali ke event loop selama menunggu.' },
    { q: 'Feature engineering berat pada 10 juta baris, CPU 100%. Pilihan yang tepat?', o: ['asyncio', 'Vektorisasi NumPy, atau multiprocessing kalau tidak bisa divektorisasi', 'Menambah await', 'threading'], a: 1, w: 'Pekerjaannya CPU-bound. Async hanya membantu saat ada yang ditunggu; thread dibatasi GIL.' },
  ],
  git: [
    { q: 'Pesan commit mana yang paling berguna?', o: ['update', 'fix bug', 'fix: ratakan y_pred agar MSE tidak broadcast ke (n, n)', 'final_v2'], a: 2, w: 'Format jenis: ringkasan (Conventional Commits) langsung menjelaskan apa yang berubah dan kenapa.' },
    { q: 'File .env berisi API key terlanjur di-push ke GitHub. Langkah pertama?', o: ['Hapus file lalu commit lagi', 'Revoke key di dashboard penyedia API dan buat key baru', 'Ubah repository menjadi private', 'Tambahkan .env ke .gitignore'], a: 1, w: 'Key masih ada di riwayat Git dan mungkin sudah tersalin bot. Anggap bocor: revoke dulu, baru bereskan repo.' },
  ],
  akhir: [
    { q: 'Mana urutan yang paling tepat saat kode preprocessing kamu lambat?', o: ['Langsung pakai multiprocessing', 'Ukur dulu, lalu vektorisasi loop dan pilih struktur data yang tepat', 'Ganti ke asyncio', 'Tambah RAM'], a: 1, w: 'Ukur dengan timeit atau profiler. Kebanyakan kasus selesai dengan vektorisasi dan struktur data yang tepat.' },
    { q: 'Apa yang membuat repository portofolio langsung terlihat berbeda di mata recruiter?', o: ['Banyak notebook', 'Test otomatis, README yang jelas, dan CI', 'Nama file yang panjang', 'Jumlah commit yang banyak'], a: 1, w: 'Test dan CI menunjukkan kamu menulis kode yang bisa dipercaya dan dipakai tim.' },
  ],
}
