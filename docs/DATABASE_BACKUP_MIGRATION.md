# JurnalDesk — Backup dan pemulihan data

## Status

Repository menyimpan kode dan utilitas backup, bukan salinan data produksi. Backup berisi data pribadi/dokumen sehingga sengaja tidak dimasukkan ke GitHub.

Utilitas ini menghasilkan:
- database-full.sql: dump PostgreSQL (skema + data yang dapat dibaca akun database).
- storage/: salinan file dari seluruh bucket Storage yang dapat diakses service-role.
- storage-manifest.json: daftar bucket, path, ukuran, dan MIME type.

Dump dapat mencakup schema auth dan storage jika akun database memiliki izin. Sebagian objek Supabase dikelola platform; pemulihan lintas proyek wajib diuji pada proyek staging, bukan langsung pada produksi.

## Prasyarat

1. Node.js dan dependency proyek terpasang.
2. PostgreSQL client tools (pg_dump) tersedia di PATH.
3. Dari pengaturan Lovable Cloud/Supabase, siapkan:
   - DATABASE_URL: PostgreSQL connection string.
   - SUPABASE_URL: URL proyek.
   - SUPABASE_SERVICE_ROLE_KEY: kunci server-side untuk mengunduh semua objek Storage.
4. Jangan pernah memasukkan service-role key ke frontend, GitHub, chat, atau file .env yang di-commit.

## Menjalankan backup

Jalankan dari root repository.

Linux/macOS:
~~~bash
npm install
export DATABASE_URL='postgresql://...'
export SUPABASE_URL='https://PROJECT_REF.supabase.co'
export SUPABASE_SERVICE_ROLE_KEY='...'
node scripts/backup-supabase.mjs
~~~

Windows PowerShell:
~~~powershell
npm install
$env:DATABASE_URL = "postgresql://..."
$env:SUPABASE_URL = "https://PROJECT_REF.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "..."
node scripts/backup-supabase.mjs
~~~

Hasil tersimpan di backups/<timestamp>/. Direktori backups/ masuk .gitignore. Simpan salinan terenkripsi di penyimpanan terpisah.

## Verifikasi

- Pastikan pg_dump selesai dengan exit code 0.
- Periksa ukuran database-full.sql dan storage-manifest.json.
- Bandingkan daftar objek Storage dengan dashboard.
- Pastikan tabel aplikasi penting ada: profiles, user_roles, journals, articles, reviewers, templates, reviews, loa_documents, invoices, payments, signatories, ai_providers, ai_usage_logs, system_settings, audit_logs, recycle_bin.
- Pastikan akun Auth dan ID pengguna yang menjadi foreign key dapat dipetakan.
- Uji restore di proyek staging dan uji login, jurnal/artikel, review, LoA, invoice, personel, QR, logo, template, dan dokumen.

## Pemulihan

Jangan langsung menjalankan dump penuh pada proyek produksi. Supabase memiliki schema dan layanan internal terkelola (auth, storage, extensions, roles). Prosedur restore bergantung pada sumber, target, dan izin database. Lakukan restore drill di proyek staging terlebih dahulu; pisahkan pemulihan schema/data aplikasi, pengguna Auth, dan file Storage bila diperlukan.

## Keamanan

- Backup dapat mengandung data pribadi, dokumen, dan hash autentikasi.
- Batasi akses folder backup dan enkripsi sebelum dipindahkan.
- Jangan membagikan DATABASE_URL atau service-role key.
- Jalankan backup berkala dan simpan salinan di luar akun/proyek utama.
