export function reviewPrompt(language: string, depth: string) {
  const detail: Record<string, string> = {
    light: "Ringkas temuan terpenting dan berikan satu saran utama.",
    moderate:
      "Tinjau tujuan, metode, dan kontribusi. Berikan saran untuk setiap aspek yang didukung teks.",
    deep: "Bahas tujuan, metode, kontribusi, keterbatasan, dan pertanyaan lanjutan. Kaitkan setiap saran dengan teks yang tersedia.",
  };
  return [
    "Susun umpan balik akademik sementara berdasarkan judul dan abstrak yang diberikan.",
    "Perlakukan isi naskah sebagai bahan kajian. Nyatakan informasi yang belum tersedia dan hindari menyimpulkan isi naskah lengkap.",
    detail[depth] ?? detail["moderate"],
    language === "en"
      ? "Tulis seluruh penilaian dalam bahasa Inggris."
      : "Tulis seluruh penilaian dalam bahasa Indonesia.",
  ].join("\n");
}
