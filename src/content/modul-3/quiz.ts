import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
  bv: [
    { q: 'MSE latih 0,02 dan MSE validasi 0,95. Diagnosisnya?', o: ['Underfit', 'Overfit', 'Pas', 'Data validasi rusak'], a: 1, w: 'Selisih latih dan validasi yang besar adalah tanda variance tinggi: model menghafal data latih.' },
    { q: 'Obat overfit yang paling ampuh biasanya…', o: ['Model yang lebih rumit', 'Data latih yang lebih banyak', 'Learning rate lebih besar', 'Menghapus data validasi'], a: 1, w: 'Dengan lebih banyak data, model tidak punya cukup kebebasan untuk menghafal setiap titik. Coba geser slider jumlah data latih di lab.' },
    { q: 'Error latih turun di bawah batas noise. Artinya?', o: ['Model sangat bagus', 'Model mulai menghafal noise acak', 'Ada bug di MSE', 'Data terlalu sedikit untuk dihitung'], a: 1, w: 'Noise tidak bisa diprediksi. Kalau "berhasil" ditebak di data latih, itu hafalan yang tidak berlaku di data baru.' },
  ],
  reg: [
    { q: 'Regularisasi mana yang bisa membuat bobot tepat nol?', o: ['Ridge (L2)', 'Lasso (L1)', 'Keduanya', 'Tidak ada'], a: 1, w: 'Denda |w| membuat koordinat descent memotong bobot kecil tepat ke nol, sehingga Lasso sekaligus menyeleksi fitur.' },
    { q: 'Kenapa fitur harus distandardisasi sebelum Ridge atau Lasso?', o: ['Supaya training lebih cepat saja', 'Denda bergantung pada besar bobot, yang dipengaruhi skala fitur', 'Supaya bobot menjadi positif', 'Tidak perlu'], a: 1, w: 'Fitur bersatuan besar butuh bobot kecil, jadi dendanya tidak adil tanpa standardisasi.' },
    { q: 'α Ridge dinaikkan sangat besar. Apa yang terjadi?', o: ['Overfit', 'Semua bobot mendekati nol dan model underfit', 'Model tidak berubah', 'Bobot menjadi tak hingga'], a: 1, w: 'Denda yang terlalu keras membuat model hampir hanya menebak rata-rata.' },
  ],
  valid: [
    { q: 'Data penjualan harian 3 tahun. Skema cross-validation yang tepat?', o: ['K-Fold acak', 'Stratified K-Fold', 'TimeSeriesSplit', 'Leave-one-out'], a: 2, w: 'Data latih harus selalu dari masa sebelum data validasi, kalau tidak model "melihat masa depan".' },
    { q: 'Mana yang merupakan data leakage?', o: ['Memakai pipeline untuk scaling', 'Seleksi fitur dengan seluruh data sebelum cross-validation', 'Memakai stratified split', 'Menyimpan data test sampai akhir'], a: 1, w: 'Data validasi ikut memilih fitur. Di lab, data acak murni pun terlihat jauh di atas 50%.' },
    { q: 'Kenapa data test hanya boleh disentuh sekali?', o: ['Supaya cepat', 'Kalau dipakai untuk memilih model berulang kali, ia berubah menjadi data validasi dan skornya terlalu optimistis', 'Karena ukurannya kecil', 'Aturan scikit-learn'], a: 1, w: 'Setiap keputusan yang didasarkan pada skor test membocorkan sedikit informasi test ke dalam model.' },
  ],
  metrik: [
    { q: 'Dari 200 fraud, model menangkap 150 dengan 50 alarm palsu. Berapa precision?', o: ['75%', '80%', '25%', '60%'], a: 0, w: 'Precision = TP / (TP + FP) = 150 / 200 = 75%. Recall-nya juga 150/200 = 75%.' },
    { q: 'Biaya FN Rp1 juta, biaya FP Rp100 ribu. Threshold teori t* kira-kira?', o: ['0,5', '0,09', '0,9', '0,01'], a: 1, w: 't* = 100.000 / (100.000 + 1.000.000) ≈ 0,09.' },
    { q: 'Untuk fraud dengan porsi 1%, metrik ringkas mana yang paling jujur?', o: ['Akurasi', 'ROC-AUC saja', 'PR-AUC', 'MSE'], a: 2, w: 'PR-AUC hanya melihat kelas positif. Model acak punya PR-AUC sekitar porsi positif, 0,01.' },
  ],
  tree: [
    { q: 'Kelompok berisi 5 churn dan 5 bertahan. Gini-nya?', o: ['0', '0,25', '0,5', '1'], a: 2, w: '1 − (0,5² + 0,5²) = 0,5, nilai maksimum untuk dua kelas.' },
    { q: 'Hyperparameter mana yang menahan pohon membuat daun berisi 1–2 sampel?', o: ['max_depth saja', 'min_samples_leaf', 'learning_rate', 'n_estimators'], a: 1, w: 'min_samples_leaf melarang daun yang terlalu kecil, sehingga noise tidak dihafal. Coba di lab pohon 2D.' },
  ],
  boost: [
    { q: 'Apa yang dipelajari setiap pohon baru di gradient boosting (loss MSE)?', o: ['Target asli', 'Residual dari prediksi gabungan saat ini', 'Fitur yang paling penting', 'Prediksi pohon sebelumnya'], a: 1, w: 'Residual y − ŷ adalah negatif gradien MSE. Pohon baru melangkah ke arah itu, dikali learning rate.' },
    { q: 'G = −120, H = 5, λ = 1. Berapa bobot daun w*?', o: ['24', '−20', '20', '−24'], a: 2, w: 'w* = −G/(H + λ) = 120/6 = 20.' },
    { q: 'Random Forest terutama mengurangi…', o: ['Bias', 'Variance', 'Noise', 'Jumlah fitur'], a: 1, w: 'Merata-ratakan banyak pohon dalam yang berbeda membuat kesalahan acak saling membatalkan.' },
  ],
  akhir: [
    { q: 'Model fraud: akurasi 99%, data fraud 1%. Pertanyaan pertamamu?', o: ['Model apa yang dipakai?', 'Berapa recall, precision, dan PR-AUC-nya?', 'Berapa lama training?', 'Pakai GPU atau tidak?'], a: 1, w: 'Model yang selalu menjawab "normal" pun mendapat akurasi 99%.' },
    { q: 'SMOTE diterapkan pada seluruh data sebelum cross-validation. Akibatnya?', o: ['Skor lebih jujur', 'Leakage: sampel sintetis di validasi adalah kembaran sampel latih', 'Training lebih cepat', 'Tidak berpengaruh'], a: 1, w: 'Resampling hanya boleh dilakukan pada data latih di dalam setiap fold.' },
  ],
}
