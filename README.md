# Tukang Ngukur — SurvAI

Aplikasi survei, pemetaan, kalkulator lapangan, dan AI assistant untuk surveyor profesional Indonesia.

---

## ⚡ Cara Deploy ke GitHub + Vercel

### LANGKAH 1 — Buat GitHub Repository Baru

1. Buka **github.com** → klik tombol **"+"** → **"New repository"**
2. Isi:
   - Repository name: `tukang-ngukur`
   - Visibility: **Public**
   - ❌ **JANGAN** centang "Add README", "Add .gitignore", atau "Choose a license"
3. Klik **"Create repository"**

---

### LANGKAH 2 — Upload Files ke GitHub

#### Cara A — Via Terminal/Git (DIREKOMENDASIKAN)
```bash
# Extract ZIP ini → dapat folder tukang-ngukur/
# Masuk ke folder tersebut:
cd tukang-ngukur

# Inisialisasi git:
git init
git add .
git commit -m "Initial commit: SurvAI app"

# Hubungkan ke GitHub (ganti USERNAME):
git branch -M main
git remote add origin https://github.com/USERNAME/tukang-ngukur.git
git push -u origin main
```

#### Cara B — Via GitHub Web UI
1. Extract ZIP ini → dapat folder `tukang-ngukur/`
2. Buka repo GitHub yang baru dibuat
3. Klik **"uploading an existing file"**
4. Drag & drop **SEMUA FILE dan FOLDER** dari dalam `tukang-ngukur/`
   - `public/` (folder)
   - `api/` (folder)
   - `package.json`
   - `vercel.json`
   - `.gitignore`
5. Klik **"Commit changes"**

> ⚠️ **PENTING**: Upload isi dari folder `tukang-ngukur/`, BUKAN foldernya sendiri.
> Struktur repo di GitHub harus seperti ini:
> ```
> /
> ├── public/
> │   ├── index.html
> │   ├── manifest.json
> │   ├── service-worker.js
> │   └── icons/
> ├── api/
> │   └── chat.js
> ├── package.json
> ├── vercel.json
> └── .gitignore
> ```

---

### LANGKAH 3 — Deploy ke Vercel

1. Buka **vercel.com** → Login dengan akun GitHub
2. Klik **"Add New Project"**
3. Import repository `tukang-ngukur` dari GitHub
4. Di halaman konfigurasi:
   - **Framework Preset**: Other
   - **Root Directory**: `.` (biarkan default)
   - **Build Command**: *(kosongkan)*
   - **Output Directory**: `public`
5. Klik **"Deploy"**

---

### LANGKAH 4 — Tambahkan API Key AI (Opsional)

Setelah deploy berhasil, untuk mengaktifkan AI Assistant:

1. Buka Vercel Dashboard → Project `tukang-ngukur`
2. Klik **Settings** → **Environment Variables**
3. Tambahkan salah satu atau keduanya:

| Name | Value | Sumber |
|------|-------|--------|
| `GEMINI_API_KEY` | `AIza...` | https://aistudio.google.com (gratis) |
| `GROQ_API_KEY` | `gsk_...` | https://console.groq.com (gratis, cepat) |

4. Klik **"Save"**
5. Klik **"Deployments"** → **"Redeploy"** (agar env var aktif)

> Tanpa API key, AI Assistant tetap berjalan dalam **mode offline** dengan template jawaban survei.

---

## 📁 Struktur Project

```
tukang-ngukur/
├── public/                    ← Static files (served oleh Vercel)
│   ├── index.html             ← Aplikasi utama (2.6MB, berisi semua data kalkulator)
│   ├── manifest.json          ← PWA manifest
│   ├── service-worker.js      ← Offline support
│   └── icons/
│       ├── icon-192.png       ← App icon
│       └── icon-512.png       ← App icon (Play Store)
├── api/
│   └── chat.js                ← Serverless function: Gemini → Groq → offline
├── package.json
├── vercel.json
└── .gitignore
```

---

## 🔧 Fitur Aplikasi

| Fitur | Status |
|-------|--------|
| Home / Dashboard | ✅ Offline |
| Maps / Peta Survei | ✅ Offline |
| Calculator (30+ tools) | ✅ Offline |
| Tools Produktivitas | ✅ Offline |
| GNSS / GPS Live | ✅ Offline |
| AI Assistant (SurvAI) | ✅ Online (API key) / Offline (template) |
| PWA / Install | ✅ |
| Service Worker | ✅ |

---

## 🛠️ Troubleshooting

**Submenu kosong saat klik Calculator / Tools?**
→ Pastikan `public/index.html` yang diupload adalah file dari ZIP ini (2.6MB).
  Jangan replace dengan file lain — data kalkulator tersimpan di dalam file tersebut.

**AI menampilkan "Mode Offline"?**
→ Belum ada API key. Tambahkan `GEMINI_API_KEY` atau `GROQ_API_KEY` di Vercel.

**404 NOT FOUND di Vercel?**
→ Pastikan struktur repo benar: `public/index.html` ada di root repo (bukan nested folder).
→ Pastikan `vercel.json` ada di root repo dengan `"outputDirectory": "public"`.

**Deploy error di Vercel?**
→ Hapus `node_modules/` dan `.vercel/` jika ada, lalu push ulang.
