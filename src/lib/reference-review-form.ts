export const referenceReviewRows = [
  { number: "0", id: "Uji Turnitin" },
  { number: "1", id: "Kesesuaian Template" },
  {
    number: "2.",
    id: "Judul tepat, singkat, dan jelas",
    en: "The title is precise, short, and clear",
  },
  {
    number: "3.",
    id: "Abstrak menggambarkan isi artikel",
    en: "Abstract describes the contents of the article",
  },
  {
    number: "4.",
    section: "Bagian Pendahuluan / Introduction Section",
    sub: "a.",
    id: "Dibandingkan dengan hasil penelitian sebelumnya yang relevan sebagai perbedaan dengan penelitian ini (Kebaruan)",
    en: "Compared to the results of previous research that are relevant as differences with this study (Novelty)",
  },
  {
    number: "4.",
    sub: "b.",
    id: "Konteks dan tujuan penelitian jelas",
    en: "The context and research objectives are clear",
  },
  {
    number: "5.",
    id: "Rancangan penelitian sesuai dengan tujuan",
    en: "The research structure is in accordance with the objectives",
  },
  {
    number: "6.",
    id: "Prosedur penelitian diuraikan secara jelas",
    en: "The research procedure is clearly described",
  },
  {
    number: "7.",
    id: "Hasil penelitian dibandingkan dengan teori dan temuan penelitian yang relevan",
    en: "The research results are compared with relevant research theories and findings",
  },
  {
    number: "8.",
    id: "Hasil analisis data dimaknai dengan benar",
    en: "The results of data analysis are interpreted correctly",
  },
  {
    number: "9.",
    id: "Simpulan didasarkan atas hasil analisis data dan pembahasan",
    en: "Conclusions are based on the results of data analysis and discussion",
  },
  {
    number: "10.",
    section: "Referensi / Reference",
    id: "Menggunakan aplikasi pengutipan standar Mendeley, EndNote, Zotero",
    en: "Using the standard citation applications Mendeley, EndNote, Zotero.",
  },
  {
    number: "10.",
    id: "Minimal 80% Referensi utama (artikel jurnal, dll), 20% buku), dan merupakan terbitan 5 tahun terakhir (tidak termasuk peraturan perundang-undangan dan sumber lainnya)",
    en: "At least 80% of the main references (journal articles, etc.), 20% of books), and are published in the last 5 years (excluding laws and regulations and other sources)",
  },
  {
    number: "11.",
    id: "Hasil penelitian memberi kontribusi terhadap aplikasi dan/atau pengembangan ilmu",
    en: "Research results contribute to the application and/or development of knowledge",
  },
] satisfies { number: string; id: string; en?: string; section?: string; sub?: string }[];

export const referenceReviewQuestions = referenceReviewRows.map(({ id, en, section, sub }) =>
  [section, `${sub ? sub + " " : ""}${id}${en ? " / " + en : ""}`].filter(Boolean).join("\n"),
);
