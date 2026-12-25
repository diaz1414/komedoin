# KOMEDOIN

Simulasi perawatan komedo 3D dengan Bahasa Indonesia sebagai bahasa awal dan English melalui tombol bahasa.

## Menjalankan

Jalankan folder ini lewat VS Code Live Server atau server HTTP statis, lalu buka `index.html`. Jangan buka lewat `file://`: modul JavaScript dan berkas model 3D perlu dimuat melalui HTTP.

## Kontrol

- Desktop: klik dan geser untuk berinteraksi; gunakan roda mouse untuk zoom.
- Ponsel: sentuh dan geser; cubit layar untuk zoom.
- Pilih alat dari panel alat, atau buka pengaturan untuk mengatur kepadatan dan tampilan.

## Embed gratis

KOMEDOIN dapat disematkan di situs, blog, atau halaman kelas memakai iframe. Tidak perlu API key atau SDK. Panduan lengkap Bahasa Indonesia, English, dan 日本語 ada di [Dokumentasi Embed](docs/embed.html).

```html
<div style="width:100%;height:min(82vh,860px);min-height:540px">
  <iframe
    src="https://komedoin.zapplink.cv/?lang=id"
    title="KOMEDOIN — simulasi perawatan komedo 3D"
    loading="lazy"
    allow="fullscreen"
    allowfullscreen
    style="display:block;width:100%;height:100%;border:0">
  </iframe>
</div>
```

Panduan embed membuat URL dari domain tempat dokumentasi dibuka. Pilih `?lang=id`, `?lang=en`, atau `?lang=ja` untuk bahasa awal. Alamat publik KOMEDOIN: `https://komedoin.zapplink.cv/`. Kebijakan privasi ada di [privacy.html](privacy.html).

Tampilan dan identitas KOMEDOIN dibuat khusus untuk proyek ini. Renderer, model 3D, dan mekanik perawatan mengacu pada game publik [鼻の角栓除去](https://oichikonnyaku.com/hanakakusen/).


## Kotak masukan Discord

Endpoint feedback tersedia sebagai Cloudflare Pages Function di `functions/api/koe/post.js`. Buat webhook pada pengaturan channel Discord. Di Cloudflare Pages, buka Settings / Variables and Secrets, tambahkan `DISCORD_WEBHOOK_URL` sebagai secret berisi URL webhook, lalu deploy ulang. Jangan taruh URL webhook di file frontend. Tanpa secret itu, pengiriman feedback akan menampilkan kegagalan dan tidak mengirim apa pun.

Kebijakan privasi: [privacy.html](privacy.html).
