# KOMEDOIN

KOMEDOIN adalah simulasi perawatan komedo 3D berbasis browser. Game ini dibuat untuk desktop dan ponsel dengan tampilan brutalist, identitas visual KOMEDOIN, pilihan Bahasa Indonesia dan English, serta beberapa alat dan tahap perawatan interaktif.

**Mainkan:** [komedoin.zapplink.cv](https://komedoin.zapplink.cv/)
**Panduan embed:** [Dokumentasi Embed](docs/embed.html)
**Privasi:** [Kebijakan Privasi](privacy.html)

> Antarmuka game dan branding KOMEDOIN dibuat untuk proyek ini. Simulasi 3D dan mekanik perawatannya mengambil inspirasi dari [game Nose Blackhead Removal](https://oichikonnyaku.com/hanakakusen/).

## Isi

- [Fitur](#fitur)
- [Persyaratan](#persyaratan)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Kontrol permainan](#kontrol-permainan)
- [Bahasa](#bahasa)
- [Struktur proyek](#struktur-proyek)
- [Deploy ke hosting](#deploy-ke-hosting)
- [Kotak masukan Discord](#kotak-masukan-discord)
- [Embed game](#embed-game)
- [Privasi dan data](#privasi-dan-data)
- [Catatan untuk GitHub](#catatan-untuk-github)

## Fitur

- Simulasi wajah dan pori 3D yang dimainkan langsung di browser.
- Pilihan antarmuka Bahasa Indonesia dan English.
- Kontrol pointer, sentuhan, geser, dan zoom untuk desktop serta ponsel.
- Beberapa alat untuk melakukan tahap perawatan dan melihat hasilnya.
- Kartu hasil yang bisa disimpan sebagai gambar PNG bernama `KOMEDOIN.png`.
- Tata letak responsif untuk layar lebar dan layar kecil.
- Dokumentasi embed gratis dalam Bahasa Indonesia, English, dan 日本語.
- Kotak masukan yang dapat mengirim pesan ke Discord lewat Cloudflare Worker.
- Kebijakan privasi multibahasa di [`privacy.html`](privacy.html).

## Persyaratan

- Browser modern dengan dukungan WebGL dan JavaScript ES Modules.
- Server HTTP lokal atau hosting web statis. Jangan buka `index.html` lewat alamat `file://`; browser perlu memuat modul dan aset model melalui HTTP atau HTTPS.
- Koneksi internet untuk membuka versi yang di-host di domain publik.
- Cloudflare Workers diperlukan jika ingin memakai endpoint kotak masukan Discord yang disertakan.

Proyek ini belum memakai bundler atau package manager. Berkas JavaScript, model, ikon, dan data 3D yang ada di folder proyek merupakan bagian dari aplikasi dan perlu ikut diunggah.

## Menjalankan secara lokal

### Dengan VS Code Live Server

1. Buka folder proyek ini di VS Code.
2. Jalankan **Open with Live Server** dari `index.html`.
3. Pastikan alamat dimulai dengan `http://`, bukan `file://`.

### Dengan Python

Jalankan perintah berikut dari folder proyek:

```powershell
py -m http.server 8000
```

Buka `http://localhost:8000/` di browser. Jika perintah `py` tidak tersedia, gunakan instalasi Python lokal atau server HTTP statis lain.

Server statis sederhana hanya menjalankan game. Endpoint feedback Discord adalah Cloudflare Worker, jadi pengiriman feedback tidak aktif melalui `python -m http.server` atau Live Server.

## Kontrol permainan

### Desktop

- Klik dan geser pada area wajah untuk berinteraksi atau mengubah sudut pandang.
- Gunakan roda mouse untuk memperbesar dan memperkecil tampilan.
- Gunakan panel alat serta pengaturan untuk memilih tindakan dan mengatur tampilan.

### Ponsel dan tablet

- Sentuh dan geser untuk menggerakkan alat atau mengubah sudut pandang.
- Cubit layar dengan dua jari untuk zoom jika area tersebut mendukungnya.
- Tombol memiliki area sentuh yang disesuaikan untuk layar kecil.

## Bahasa

Bahasa Indonesia menjadi bahasa awal. Gunakan tombol bahasa di dalam game untuk beralih ke English. URL juga dapat menentukan bahasa awal:

| Bahasa | URL |
| --- | --- |
| Bahasa Indonesia | `?lang=id` |
| English | `?lang=en` |

Contoh: `https://komedoin.zapplink.cv/?lang=en` membuka game dengan English sebagai bahasa awal.

## Struktur proyek

```text
.
|-- index.html                  # Halaman utama, layout, dan footer
|-- worker.js                   # Endpoint Discord dan penerus aset statis
|-- wrangler.jsonc              # Konfigurasi Worker dan static assets
|-- .assetsignore               # File deployment yang tidak dipublikasikan
|-- komedoin-icon.svg           # Ikon branding
|-- favicon.png                 # Ikon tab browser
|-- thumb.webp                  # Gambar thumbnail
|-- common/
|   |-- three.module.min.js     # Renderer 3D yang digunakan aplikasi
|   `-- head/                   # Geometri wajah dan data model
|-- hanakakusen/
|   |-- main.js                 # Alur permainan dan kartu hasil
|   |-- i18n.js                 # Teks bahasa dan terjemahan
|   `-- *.js                    # Alat, interaksi, dan tahap perawatan
|-- facemake/                   # Data dan bagian model wajah
|-- docs/embed.html             # Panduan embed dengan URL host otomatis
|-- koe/koe.js                  # UI kotak masukan di dalam game
|-- privacy.html                # Kebijakan privasi ID, EN, dan JA
|-- popular.json                # Data konten tambahan
|-- ads/                        # Modul iklan yang dapat dipakai host
`-- shirase/                    # Modul pengumuman
```

Model `.bin`, gambar, dan berkas aset lainnya merupakan bagian dari game. Jangan menghapus atau mengabaikannya saat menyiapkan commit.

## Deploy ke hosting

### Cloudflare Workers Static Assets

Repository ini dikonfigurasi sebagai Cloudflare Worker dengan static assets. File `wrangler.jsonc` menunjuk ke `worker.js`, sedangkan aset di root dilayani melalui binding `ASSETS`. Endpoint feedback dijalankan lebih dulu untuk path `/api/*`.

Untuk Cloudflare Workers Builds yang tersambung ke GitHub:

1. Pastikan build command kosong karena proyek ini tidak perlu proses build.
2. Gunakan deploy command `npx wrangler deploy`.
3. Atur secret `DISCORD_WEBHOOK_URL` pada konfigurasi Worker setelah proyek dibuat.
4. Tambahkan custom domain yang kamu gunakan, misalnya `komedoin.zapplink.cv`, di pengaturan domain Worker.

Wrangler memakai `wrangler.jsonc` secara otomatis saat deploy. Aset game tetap berada di root sehingga URL dan struktur relatif yang sudah digunakan aplikasi tidak perlu dipindah.

### Hosting statis lain

File game dan dokumentasi dapat disajikan dari hosting statis lain. Endpoint `/api/koe/post` memerlukan runtime serverless yang menjalankan kode `worker.js` atau adaptasi endpoint untuk penyedia tersebut. Jangan mengganti endpoint dengan URL Discord webhook di JavaScript frontend.

## Kotak masukan Discord

Kotak masukan mengirim kategori, teks pesan, kode game, serta penanda halaman seperti `title` atau `result`. Formulir tidak meminta nama atau alamat email. Endpoint menyimpan URL webhook di environment server dan meneruskan pesan ke channel Discord.

### Menyiapkan webhook

1. Di Discord, buka pengaturan channel tujuan dan buat webhook baru.
2. Salin URL webhook.
3. Tambahkan variable rahasia bernama `DISCORD_WEBHOOK_URL` pada konfigurasi Worker di Cloudflare, atau jalankan `npx wrangler secret put DISCORD_WEBHOOK_URL` dari terminal yang sudah terhubung ke akun Cloudflare.
4. Masukkan URL webhook saat diminta, simpan sebagai secret, lalu deploy ulang.
5. Kirim masukan dari game dan pastikan pesan masuk ke channel yang dipilih.

Jangan menaruh URL webhook di `index.html`, `koe.js`, README, issue GitHub, atau file konfigurasi publik. Jika secret belum diatur, endpoint akan mengembalikan kegagalan dan kotak masukan akan meminta pengguna mencoba lagi.

Untuk pengembangan lokal dengan Wrangler, gunakan file `.dev.vars` di root proyek:

```dotenv
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/ID/TOKEN
```

File `.dev.vars` diabaikan oleh Git. Jalankan Worker lokal dengan Wrangler dari root proyek:

```powershell
npx wrangler dev
```

Ganti `ID/TOKEN` dengan URL webhook milikmu dan jangan commit file tersebut.

## Embed game

KOMEDOIN bisa disematkan memakai iframe tanpa API key atau SDK. Panduan lengkap ada di [`docs/embed.html`](docs/embed.html). Kode yang disalin dari halaman dokumentasi akan membuat URL berdasarkan domain tempat dokumentasi dibuka.

Contoh embed Bahasa Indonesia:

```html
<div style="width:100%;height:min(82vh,860px);min-height:540px">
  <iframe
    src="https://komedoin.zapplink.cv/?lang=id"
    title="KOMEDOIN — simulasi perawatan komedo 3D"
    loading="lazy"
    allow="fullscreen"
    allowfullscreen
    referrerpolicy="strict-origin-when-cross-origin"
    style="display:block;width:100%;height:100%;border:0;background:#f4f0df">
  </iframe>
</div>
```

Ubah `lang=id` menjadi `lang=en` untuk membuka game dalam English. Tinggi iframe dapat disesuaikan dengan layout situs yang memuatnya.

## Privasi dan data

- Game menyimpan sebagian pilihan tampilan dan kontrol di penyimpanan lokal browser pada perangkat yang sedang digunakan.
- Kotak masukan meneruskan kategori dan pesan yang ditulis ke channel Discord yang dipilih pengelola. Jangan mengirim data pribadi atau rahasia lewat formulir.
- Server hosting dapat memproses metadata koneksi standar saat menyajikan halaman.
- Detail selengkapnya tersedia dalam [Kebijakan Privasi](privacy.html).

## Catatan untuk GitHub

- Commit semua file aplikasi, termasuk aset model di `common/head/data/`, gambar, ikon, dan file `.bin` yang dibutuhkan renderer.
- `.gitignore` hanya mengabaikan rahasia lokal, cache, log, hasil build, dan file editor/OS. Aset game tidak dikecualikan.
- Jangan commit `.dev.vars` atau file `.env` yang berisi credential.
- Membuat repository GitHub tidak otomatis menjalankan endpoint feedback. Pilih Cloudflare Workers atau siapkan backend serverless yang sesuai.
- Pastikan remote repository yang aktif adalah repository KOMEDOIN sebelum menjalankan push.

## Kredit

**KOMEDOIN** — simulasi perawatan komedo 3D.
Dikembangkan oleh [DIAWW.DEV](https://diaww.my.id/).

Proyek ini mengambil inspirasi simulasi dari [Nose Blackhead Removal oleh oichikonnyaku](https://oichikonnyaku.com/hanakakusen/). Identitas visual, nama KOMEDOIN, halaman dokumentasi, dan materi branding pada proyek ini menggunakan branding KOMEDOIN.
