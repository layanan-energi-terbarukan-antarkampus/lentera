# LENTERA - Prototipe Platform Web

**LENTERA (Layanan Energi Terbarukan Antarkampus)** adalah prototipe platform web pendukung karya tulis ilmiah
"LENTERA: Model Layanan dan Pembiayaan Energi Terbarukan Antarkampus untuk Akselerasi Transisi Energi di Perguruan Tinggi".

Platform ini memperagakan alur LENTERA: asesmen sumber daya, simulasi teknis dan finansial PLTS atap,
pembiayaan berbasis kinerja (dana bergulir antarkampus dan kontrak ESCO yang saling melengkapi),
verifikasi M&V independen, pengukuran dampak, dan replikasi antarkampus. Universitas Lambung Mangkurat (ULM)
dipakai sebagai kampus pilot.

> Ini prototipe riset, bukan sistem manajemen energi operasional. Setiap angka diberi label status data
> (simulasi, sumber sekunder, atau asumsi). Angka simulasi bukan data resmi ULM.

## Halaman
Beranda - Peta 3D - Asesmen - Simulasi - Keuangan - Kemitraan - Dampak - Metodologi

## Menjalankan
Situs statis tanpa proses build. Buka `index.html` melalui server statis atau GitHub Pages.
Perlu koneksi internet untuk memuat pustaka dari CDN (Three.js, data peta).

```bash
python3 -m http.server 8000   # lalu buka http://localhost:8000
```

## Struktur
| Berkas | Isi |
|---|---|
| `index.html` | Kerangka halaman |
| `app.js` | Logika antarmuka dan perenderan halaman |
| `model.js` | Model teknis-finansial (produksi PLTS, NPV, dana bergulir, kontrak ESCO) |
| `data.js` | Data, asumsi, dan daftar sumber |
| `indomap.js` | Peta sebaran perguruan tinggi |
| `scene3d.js` | Model tiga dimensi konseptual kampus pilot |
| `style.css` | Gaya tampilan |
| `assets/` | Logo dan ikon |

## Lisensi dan sumber
Seluruh sumber data tercantum di halaman Metodologi dan di Daftar Pustaka naskah.
