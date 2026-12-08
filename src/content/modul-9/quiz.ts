import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  siklus: [
    { q: 'Kenapa kegagalan model ML di produksi sering disebut “diam-diam”?', o: ['Karena server mati tanpa log', 'Karena model tetap mengeluarkan angka yang terlihat wajar walaupun kualitasnya turun', 'Karena tidak ada pengguna', 'Karena error-nya dicatat di file terpisah'], a: 1, w: 'Tidak ada exception. Penurunan baru terlihat kalau distribusi input, output, dan performa diukur secara aktif.' },
    { q: 'Fitur dihitung dengan cara berbeda saat training dan di API. Ini disebut…', o: ['Concept drift', 'Training-serving skew', 'Overfitting', 'Label delay'], a: 1, w: 'Cegah dengan satu kode fitur untuk keduanya, daftar fitur di metadata, dan test yang membandingkan hasil.' },
  ],
  tracking: [
    { q: 'Metrik dua model berbeda, tapi hash datanya sama. Penyebab perbedaannya ada di…', o: ['Data', 'Kode atau parameter', 'Hash-nya salah', 'Tidak bisa diketahui'], a: 1, w: 'Hash yang sama membuktikan datanya persis sama, jadi perbedaan datang dari kode, parameter, atau lingkungan.' },
    { q: 'Di eksperimen mini-project, kenapa model depth 8 paling buruk?', o: ['Learning rate-nya terlalu kecil', 'Overfit pada data latih', 'Datanya berbeda', 'Bug di MLflow'], a: 1, w: 'Model yang terlalu dalam menghafal data latih. Model paling dangkal (depth 3) justru terbaik.' },
  ],
  registry: [
    { q: 'Kenapa threshold sebaiknya disimpan di metadata model, bukan di kode API?', o: ['Supaya file lebih kecil', 'Karena threshold optimal bergantung pada distribusi skor model tertentu', 'Karena FastAPI mewajibkannya', 'Supaya lebih cepat'], a: 1, w: 'Kalau model diganti tapi threshold lama tetap di kode, keputusan review atau lolos bisa kacau.' },
    { q: 'Format mana yang berbahaya kalau dimuat dari sumber tidak dipercaya?', o: ['XGBoost JSON', 'ONNX', 'pickle', 'safetensors'], a: 2, w: 'Pickle bisa menjalankan kode Python apa pun saat dimuat.' },
  ],
  serving: [
    { q: 'Request berisi "jam": 27. Apa yang terjadi di API mini-project?', o: ['Model mengeluarkan skor', 'Pydantic menolaknya dengan status 422 sebelum model dipanggil', 'Server error 500', 'Jam dibulatkan ke 23'], a: 1, w: 'Validasi di pintu masuk mencegah input mustahil menjadi prediksi yang terlihat wajar.' },
    { q: 'Kenapa batch 100 transaksi sekitar 70 kali lebih efisien per transaksi?', o: ['Modelnya berbeda', 'Biaya tetap per request dibagi ke 100 transaksi', 'Batch melewati validasi', 'Batch memakai GPU'], a: 1, w: 'Parsing HTTP, validasi, DataFrame, dan pemanggilan model punya biaya tetap yang dibagi bersama.' },
    { q: 'Di mana model sebaiknya dimuat?', o: ['Di setiap request', 'Sekali saat aplikasi mulai', 'Di browser pengguna', 'Setiap jam'], a: 1, w: 'Memuat di setiap request membuat latency naik drastis dan CPU terbuang.' },
  ],
  docker: [
    { q: 'Strategi rilis mana yang tidak membuat satu pun keputusan pengguna bergantung pada model baru?', o: ['Canary', 'Blue-green', 'Shadow', 'Langsung ganti'], a: 2, w: 'Model baru menerima salinan trafik, tapi keputusannya tidak dipakai.' },
    { q: 'Kenapa image Docker mini-project memakai USER appuser?', o: ['Supaya lebih cepat', 'Supaya aplikasi tidak berjalan sebagai root dan dampak serangan lebih kecil', 'Karena Python mewajibkannya', 'Supaya image lebih kecil'], a: 1, w: 'Menjalankan aplikasi tanpa hak root membatasi apa yang bisa dilakukan penyerang kalau aplikasinya dibobol.' },
  ],
  monitoring: [
    { q: 'PSI sebuah fitur 0,35. Artinya…', o: ['Stabil', 'Perlu diwaspadai', 'Drift signifikan', 'Model pasti rusak'], a: 2, w: 'Di atas 0,2 berarti drift signifikan. Selidiki dulu apakah perubahan nyata atau bug data.' },
    { q: 'PR-AUC minggu 1 dan minggu 8 sama-sama 0,171. Kesimpulan yang tepat?', o: ['Model baik-baik saja', 'Belum bisa dibandingkan langsung karena porsi fraud berubah', 'Model membaik', 'PSI pasti 0'], a: 1, w: 'PR-AUC dipengaruhi porsi kelas positif, yang naik dari sekitar 1,5% menjadi 3,2%.' },
    { q: 'Sinyal drift mana yang bisa dihitung tanpa menunggu label?', o: ['Recall', 'PR-AUC', 'Porsi transaksi yang dikirim ke review', 'Precision'], a: 2, w: 'Porsi review dihitung langsung dari output model; label fraud bisa butuh berminggu-minggu.' },
  ],
  cicd: [
    { q: 'Apa yang menghentikan pipeline CI saat gerbang kualitas gagal?', o: ['Pesan di log', 'Exit code bukan 0', 'Email ke tim', 'Model dihapus'], a: 1, w: 'sys.exit(1) membuat langkah gagal, sehingga langkah build dan deploy tidak dijalankan.' },
    { q: 'Urutan kolom fitur di API tertukar. Test mana yang paling mungkin menangkapnya?', o: ['Test health', 'Test perilaku: transaksi mencurigakan harus lebih berisiko', 'Test field hilang', 'Test beban'], a: 1, w: 'Metrik agregat bisa tetap wajar, tapi arah prediksi untuk contoh yang jelas akan salah.' },
  ],
  akhir: [
    { q: 'Model retrain menurunkan biaya, tapi porsi review naik ke 35%. Siapa yang sebaiknya memutuskan rilisnya?', o: ['Engineer sendiri', 'Tim bisnis, dengan angka yang disajikan jelas oleh engineer', 'Model itu sendiri', 'Tidak perlu diputuskan'], a: 1, w: 'Kapasitas tim review adalah batasan bisnis yang harus masuk ke keputusan threshold dan rilis.' },
    { q: 'Gerbang kualitas yang kuat membandingkan model baru dengan…', o: ['Batas tetap saja', 'Batas tetap dan model produksi pada data uji yang sama', 'Model acak', 'Model kompetitor'], a: 1, w: 'Model bisa lolos batas tetap tapi tetap lebih buruk daripada model yang sedang dipakai.' },
  ],
}
