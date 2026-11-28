# Screenshot Perfect (20)

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/43084792-13d6-4789-9e81-596a1def3718).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Konfigurasi AI JurnalDesk

Di Secrets server Lovable, simpan `AI_PROVIDER_ENCRYPTION_KEY` berupa 32 byte acak dalam Base64 (buat secara lokal dengan `openssl rand -base64 32`). Simpan salinan aman. Mengganti secret memerlukan pemasukan ulang API key. Server memakai konfigurasi Supabase service role yang sudah digunakan aplikasi untuk membuat bucket privat `journal-provider-secrets`. Batasi akses bucket ini ke server. Cadangan JSON aplikasi tidak mencakup API key.

Di **Pengaturan AI**, masukkan Base URL API kompatibel OpenAI dan API key, lalu pilih model chat yang terdeteksi dari `GET /models`. Pengambilan daftar model tidak menguji kuota inferensi. OpenAI, DeepSeek, OpenRouter, Groq, Gemini (endpoint kompatibel OpenAI), serta Lovable Gateway tersedia sebagai alamat bawaan. Untuk server khusus, tambahkan Base URL HTTPS tepercaya ke `AI_PROVIDER_BASE_URLS` di Secrets Lovable, lalu terapkan ulang konfigurasi server. Gunakan alamat API sebelum `/models` atau `/chat/completions`, misalnya `https://api.example.com/v1`. Pisahkan beberapa alamat dengan koma. Untuk pengembangan lokal, atur variabel yang sama di lingkungan proses server. Untuk memakai kunci proyek Lovable, klik **Gunakan Lovable AI** dan biarkan kolom API key kosong. Server menggunakan `LOVABLE_API_KEY` yang dikelola platform untuk gateway Lovable.

Aktifkan penyedia agar dapat dipilih pada Review sejawat. Saat diminta pengguna, server mengirim judul dan abstrak ke `POST /chat/completions`. Hasilnya disimpan sebagai draf untuk pemeriksaan reviewer.
