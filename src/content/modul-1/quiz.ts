import type { QuizItem } from '../../components/mdx/Blocks'

export const QUIZ: Record<string, QuizItem[]> = {
 vektor:[
  {q:'Vektor a = [3, 4]. Berapa panjangnya (norma L2)?',o:['7','5','25','12'],a:1,w:'√(3² + 4²) = √25 = 5. Angka 7 adalah norma L1 (|3| + |4|).'},
  {q:'Dua dokumen punya cosine similarity 0,02. Artinya?',o:['Sangat mirip','Hampir tidak berhubungan','Berlawanan makna','Dokumen pertama lebih panjang'],a:1,w:'Nilai dekat 0 berarti kedua vektor hampir tegak lurus: topiknya hampir tidak berhubungan.'},
  {q:'Vektor b dikalikan 3. Apa yang terjadi pada cos(a, b)?',o:['Naik 3 kali','Tetap sama','Turun','Menjadi 3'],a:1,w:'Perkalian skalar positif tidak mengubah arah. Dot product naik 3 kali, ‖b‖ juga naik 3 kali, jadi rasionya tetap. Kamu bisa membuktikannya dengan tombol “b × 2” di lab.'},
  {q:'Model mana yang tidak butuh feature scaling?',o:['KNN','SVM','XGBoost','Neural network'],a:2,w:'Pohon keputusan hanya membandingkan nilai dengan ambang batas, jadi skala fitur tidak berpengaruh.'}],
 matriks:[
  {q:'(64 × 128) · (128 × 10) menghasilkan matriks berukuran?',o:['64 × 10','128 × 128','64 × 128','Tidak bisa dikalikan'],a:0,w:'Angka tengah 128 sama, hasilnya mengambil angka pinggir: 64 × 10.'},
  {q:'nn.Linear(300, 100) punya berapa parameter?',o:['30.000','30.100','400','30.300'],a:1,w:'300 × 100 = 30.000 bobot, ditambah 100 bias.'},
  {q:'Muncul error “mat1 and mat2 shapes cannot be multiplied (8x5 and 8x5)”. Perbaikan yang paling masuk akal?',o:['Transpose matriks kedua menjadi 5 × 8','Tambah satu baris','Ganti tipe data ke float64','Kecilkan learning rate'],a:0,w:'(8 × 5)(5 × 8) = 8 × 8 menjadi valid. Error ukuran hampir selalu soal transpose atau reshape.'},
  {q:'Matriks [[0, −1], [1, 0]] melakukan apa pada bidang?',o:['Memutar 90° berlawanan arah jarum jam','Mencerminkan terhadap sumbu-y','Meregangkan sumbu-x','Memipihkan menjadi garis'],a:0,w:'Kolom pertama (0, 1) adalah tempat î mendarat: (1, 0) berputar ke (0, 1). Coba preset “Putar 90°” di lab.'}],
 turunan:[
  {q:'f(x) = x³. Berapa f′(2)?',o:['8','12','6','4'],a:1,w:'f′(x) = 3x², jadi f′(2) = 12.'},
  {q:'Gradien loss terhadap w bernilai +5. Agar loss turun, w harus…',o:['Dinaikkan','Diturunkan','Dibiarkan','Dikalikan 5'],a:1,w:'Gradien positif berarti menaikkan w menaikkan loss. Jadi bergerak ke arah sebaliknya: turunkan w.'},
  {q:'z = 3u dan u = 2w. Berapa dz/dw?',o:['5','6','1,5','3'],a:1,w:'Chain rule: dz/dw = dz/du × du/dw = 3 × 2 = 6. Pengaruh berantai dikalikan, bukan dijumlahkan.'},
  {q:'Untuk apa numerical gradient dipakai di dunia kerja?',o:['Menggantikan backprop saat training','Mengecek gradien yang ditulis sendiri','Mempercepat training','Memilih learning rate'],a:1,w:'Numerical gradient lambat (butuh dua forward per bobot), jadi hanya dipakai untuk memeriksa bahwa gradien analitis sudah benar.'}],
 gd:[
  {q:'Loss naik terus dan menjadi NaN di epoch awal. Tersangka pertama?',o:['Learning rate terlalu kecil','Learning rate terlalu besar','Data terlalu banyak','Batch size 32'],a:1,w:'Langkah yang terlalu panjang melompati lembah dan memantul makin jauh sampai angkanya meledak.'},
  {q:'L(w) = (2w − 10)², η = 0,05, w sekarang 4. Berapa w berikutnya?',o:['4,4','4,8','3,6','5'],a:0,w:'Gradien = 8 × 4 − 40 = −8. w baru = 4 − 0,05 × (−8) = 4,4.'},
  {q:'Kenapa langkah gradient descent mengecil saat mendekati minimum, padahal η tetap?',o:['Karena gradiennya mengecil','Karena η dikurangi otomatis','Karena loss menjadi negatif','Karena batch makin kecil'],a:0,w:'Langkah = η × gradien. Di dekat dasar lembah kemiringannya landai, jadi gradien dan langkahnya kecil.'},
  {q:'Menulis batch_size=32 berarti kamu memakai…',o:['Mini-batch gradient descent','SGD murni (1 sampel)','Batch gradient descent penuh','32 epoch'],a:0,w:'Setiap update memakai 32 sampel: kompromi antara akurasi gradien dan kecepatan.'}],
 prob:[
  {q:'Data [2, 4, 6]. Berapa variance-nya (pembagi n)?',o:['4','≈ 2,67','2','≈ 1,63'],a:1,w:'Mean = 4. Selisih kuadrat: 4, 0, 4. Rata-ratanya 8/3 ≈ 2,67. Angka 1,63 adalah standar deviasinya.'},
  {q:'Penyakit langka 0,1%, tes menangkap 99% kasus dan salah positif 1%. Hasil tes positif. Peluang benar-benar sakit kira-kira?',o:['99%','50%','9%','1%'],a:2,w:'Dari 100.000 orang: 99 sakit terdeteksi, 999 sehat salah positif. 99 / 1.098 ≈ 9%. Coba atur lab Bayes ke 0,1%, 99%, 1%.'},
  {q:'Loss untuk next-token prediction di LLM adalah…',o:['MSE','Cross-entropy','MAE','Hinge loss'],a:1,w:'Memilih token berikutnya adalah klasifikasi kategorikal, dan MLE untuk distribusi kategorikal adalah cross-entropy.'},
  {q:'Model memberi p = 0,5 untuk jawaban yang benar. Cross-entropy-nya?',o:['0,5','0,69','0,11','1'],a:1,w:'−ln(0,5) ≈ 0,69.'}],
 akhir:[
  {q:'Prediksi untuk 1.000 rumah dengan 2 fitur paling efisien dihitung dengan…',o:['X @ w + b','Loop for untuk setiap rumah','X.T','np.linalg.norm(X)'],a:0,w:'Satu perkalian matriks (1.000 × 2)(2,) menghasilkan 1.000 prediksi sekaligus, dan NumPy atau GPU mengerjakannya secara paralel.'},
  {q:'MSE training berhenti di sekitar 895, padahal noise data punya σ = 30. Artinya?',o:['Model gagal belajar','Ada bug di gradien','Model sudah mendekati batas noise (irreducible error)','Learning rate terlalu kecil'],a:2,w:'σ² = 900. Model tidak bisa menebak noise acak, jadi MSE sekitar 900 adalah batas terbaik.'},
  {q:'Tanpa standardisasi, kenapa η = 0,1 membuat training linear regression meledak?',o:['Nilai luas yang ratusan membuat gradien sangat besar','Standardisasi menambah jumlah data','Bias menjadi hilang','MSE menjadi negatif'],a:0,w:'Gradien sebanding dengan nilai fitur. Dengan luas sekitar 30–150, langkah η × gradien jauh terlalu besar dan bobot memantul makin jauh. Coba di lab mini-project.'}]
}
