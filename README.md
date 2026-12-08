# Fondasi AI Engineer

Web belajar interaktif untuk kurikulum fundamental AI engineer (10 modul, 12 minggu).
Dibangun dengan **Vite + React + TypeScript + MDX + Tailwind CSS**.

## Menjalankan di PC

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev        # http://localhost:5173
```

Build produksi:

```bash
npm run build      # hasil di folder dist/
npm run preview    # cek hasil build di http://localhost:4173
```

## Struktur proyek

```
src/
  data/modules.ts          daftar 10 modul (judul, minggu, topik, status)
  content/modul-1/
    index.mdx              materi Modul 1 (Markdown + komponen lab)
    quiz.ts                soal kuis per bagian
    parts.tsx              komponen kecil khusus modul ini
  components/
    labs/                  semua lab interaktif (canvas + React)
    mdx/                   Section, Intinya, Latihan, Jawaban, Cek, Quiz, CodeRunner
    ui/Lab.tsx             kerangka lab: Slider, Readout, Btn, Stage, dll.
    layout/                TopBar, SearchDialog, Footer
  lib/
    canvas.ts              hook useCanvas, useDrag, useVisible, useRaf
    draw.ts                palet warna + helper menggambar
    pyodide.ts             menjalankan Python di browser
    search.ts              indeks pencarian (MiniSearch) dari semua MDX
  pages/                   Home (dashboard), ModulePage, NotFound
```

## Menambah modul baru

1. Buat `src/content/modul-2/index.mdx`. Bungkus setiap bagian dengan
   `<Section id="..." kicker="Bagian 1" title="..." short="...">`.
   Daftar isi, navigasi, dan pencarian dibuat otomatis dari komponen ini.
2. Di `src/data/modules.ts`, tambahkan pada modul tersebut:
   ```ts
   labs: 8,
   load: () => import('../content/modul-2/index.mdx'),
   ```
3. Taruh lab baru di `src/components/labs/` dan ekspor dari `labs/index.ts`.

Rumus ditulis dengan `$...$` dan `$$...$$` (KaTeX). Kode Python yang bisa dijalankan:

```mdx
<CodeRunner title="contoh.py" code={String.raw`
import numpy as np
print(np.arange(3))
`} />
```

Pakai `String.raw` supaya `\n` di dalam string Python tidak berubah.

## Hosting

| Layanan | Cara |
| --- | --- |
| Netlify | Build command `npm run build`, publish directory `dist`. File `public/_redirects` sudah menangani routing. |
| Vercel | Import repo, framework Vite. `vercel.json` sudah menangani routing. |
| Cloudflare Pages | Build command `npm run build`, output `dist`. |
| GitHub Pages | `VITE_BASE=/nama-repo/ npm run build`, lalu unggah isi `dist/`. `404.html` dibuat otomatis untuk routing. |

## Catatan

- Font, KaTeX, dan editor kode ikut ter-bundle, jadi tidak bergantung pada CDN.
- Python (Pyodide + NumPy, ±10–20 MB) dimuat dari `cdn.jsdelivr.net` saat tombol **Jalankan** pertama kali ditekan.
- Pencarian: tekan `Ctrl K` atau `/`.
