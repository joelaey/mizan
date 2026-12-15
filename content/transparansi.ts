export interface TransparansiSection {
  title: string;
  content: string;
}

export const TRANSPARANSI_CONTENT: TransparansiSection[] = [
  {
    title: "Tujuan Sistem",
    content:
      "Mizan adalah platform audit dan mitigasi bias algoritma pada pembiayaan mikro syariah. " +
      "Sistem ini dirancang sebagai alat bantu analisis keadilan (fairness) model penilaian kredit, " +
      "dengan menyediakan metrik kuantitatif, visualisasi perbandingan antar-kelompok, " +
      "dan panduan etis berbasis Maqashid Syariah.",
  },
  {
    title: "Batasan Sistem",
    content:
      "Mizan BUKAN merupakan sistem pembuat keputusan kredit dan BUKAN merupakan fatwa. " +
      "Hasil audit yang ditampilkan bersifat informatif untuk membantu evaluasi model, " +
      "bukan rekomendasi final persetujuan atau penolakan pembiayaan. " +
      "Keputusan akhir tetap berada pada pihak yang berwenang dengan mempertimbangkan " +
      "konteks bisnis, regulasi, dan aspek syariah yang lebih luas.",
  },
  {
    title: "Sumber Dataset",
    content:
      "Dataset bawaan dalam platform ini bersifat proxy (simulasi terkalibrasi, seed=42), " +
      "bukan data bank syariah asli. Terdapat dua dataset simulasi dari backend: " +
      "(1) pembiayaan_mikro_syariah.csv (1.500 baris pengajuan pembiayaan mikro syariah dengan akad Murabahah, Mudharabah, Musyarakah, dan Qardhul Hasan) dan " +
      "(2) koperasi_syariah_umkm.csv (1.000 baris pengajuan UMKM BMT). " +
      "Keduanya dirancang untuk pengujian audit dan mitigasi bias algoritma.",
  },
  {
    title: "Metrik Keadilan yang Digunakan",
    content:
      "Sistem ini mengukur tiga metrik keadilan utama: " +
      "(1) Demographic Parity Difference — selisih tingkat persetujuan antar kelompok, " +
      "(2) Equalized Odds Difference — selisih TPR dan FPR antar kelompok, dan " +
      "(3) Disparate Impact Ratio — rasio tingkat persetujuan kelompok minoritas terhadap mayoritas. " +
      "Ambang batas yang digunakan dapat dilihat dan disesuaikan pada konfigurasi sistem.",
  },
  {
    title: "Tanggung Jawab Pengguna",
    content:
      "Pengguna sistem bertanggung jawab untuk memastikan bahwa interpretasi hasil audit " +
      "dilakukan secara kontekstual, mempertimbangkan keterbatasan data dan model, " +
      "serta tidak menggunakan hasil sistem sebagai satu-satunya dasar pengambilan keputusan.",
  },
];
