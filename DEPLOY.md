# Merit Arşiv — Kurulum ve Coolify Deploy Rehberi

Mail ekleri arşivinde **tam metin arama**, **belge önizleme**, **yıl/grup/tür filtreleri** ve **mail içeriği görüntüleme** sunan Next.js PWA uygulaması.

## Mimari

- **Next.js 16 (App Router) + TypeScript + Tailwind 4**
- **SQLite (better-sqlite3) + FTS5** → arama indeksi
- Belgeler diskte durur; veritabanı yalnızca metadata + çıkarılmış metin tutar
- Şifre koruması (bcrypt + JWT oturum çerezi)
- Docker (standalone çıktı) → Coolify

## 1. Veri hazırlığı

Sunucuya yüklenecek içerik:

```
belgeler/                              <- DATA_DIR
├── Menu_Tasarim/
│   ├── PDF/
│   ├── Excel/
│   └── ...
├── Etkinlik_Organizasyon/
├── ...
├── gruplama_indeksi.csv               <- (opsiyonel) tarih/gönderen/konu metadata'sı
└── mailler.jsonl                      <- (opsiyonel) mail gövdeleri
```

- `Gruplanmis` klasörünün **içeriğini** `belgeler` olarak yükle.
- `_Rapor` klasörünü yüklemeye gerek yok (uygulama onu indekslemez).
- `gruplama_indeksi.csv` ve `mailler.jsonl` **hazır olarak** `D:\MailEkleri_Tasnif\Gruplanmis` köküne kondu; olduğu gibi yükle.
- `mailler.jsonl` EML'lerden üretildi: `node scripts/extract-emails.mjs <eml-dizini> mailler.jsonl` (8.167 mail, ~34 MB).

> Dosya adlarından `tarih + konu + ek adı` zaten çıkarılır. CSV ve JSONL ise gönderen bilgisini, tam konuyu ve mail gövdesini ekler.

## 2. Projeyi GitHub'a gönder

```bash
cd mail-arsiv
git init
git add .
git commit -m "Merit Arsiv uygulamasi"
git remote add origin https://github.com/<kullanici>/<repo>.git
git push -u origin main
```

> `data/`, veritabanı ve belgeler `.gitignore` ile hariç tutulur; onlar sunucuya ayrıca yüklenir.

## 3. Coolify'da yeni kaynak

1. Coolify panelinde **New Resource → Public/Private Repository** seç, GitHub reponu bağla.
2. **Build Pack: Dockerfile** seç (repo kökündeki `Dockerfile` otomatik bulunur).
3. **Ports**: `3000` (Exposes).
4. **Domains**: kendi alan adını gir (ör. `arsiv.ornek.com`). HTTPS'i Coolify otomatik verir.
5. **Environment Variables** ekle:

| Değişken | Değer | Açıklama |
|---|---|---|
| `APP_PASSWORD` | `123456Aa` | İlk giriş şifresi (sonra Ayarlar'dan değiştirilir) |
| `AUTH_SECRET` | rastgele uzun anahtar | `openssl rand -hex 32` çıktısı |
| `DATA_DIR` | `/data/belgeler` | Belgelerin kök klasörü |
| `DB_PATH` | `/data/app.db` | SQLite dosyası |

6. **Persistent Storage**: volume ekle → mount path `/data`.

## 4. Belgeleri sunucuya kopyala (volume)

Uygulama belgeleri ve veritabanını `/data` altında tutar. İki seçenek var:

### Seçenek A — Bind mount (önerilen: 7,6 GB yüklemek en kolay böyle)

`docker-compose.yml` içindeki volume satırını değiştir:

```yaml
    volumes:
      - /srv/arsiv:/data
```

Sonra sunucuda klasörü oluşturup dosyaları SFTP/scp ile doğrudan yükle:

```bash
mkdir -p /srv/arsiv/belgeler
# yerel makineden:
scp -r D:\MailEkleri_Tasnif\Gruplanmis\* root@sunucu:/srv/arsiv/belgeler/
```

Yapı şöyle olmalı: `/srv/arsiv/belgeler/<grup>/<tür>/<dosya>` ve
`/srv/arsiv/belgeler/mailler.jsonl` + `gruplama_indeksi.csv`.
Veritabanı `/srv/arsiv/app.db` olarak uygulama tarafından oluşturulur.

İzinler: konteyner `node` kullanıcısıyla (uid 1000) çalışır:

```bash
chown -R 1000:1000 /srv/arsiv
```

### Seçenek B — Named volume (compose'un yönettiği `arsiv-data`)

1. Uygulamayı bir kez başlat (volume otomatik oluşur).
2. Host'taki gerçek yolu bul:
   ```bash
   docker volume inspect <proje>_arsiv-data
   # "Mountpoint": "/var/lib/docker/volumes/<proje>_arsiv-data/_data"
   ```
3. Dosyaları SFTP/scp ile o yola kopyala (veya `docker cp`):
   ```bash
   docker cp ./belgeler/. merit-arsiv:/data/belgeler/
   chown -R 1000:1000 /var/lib/docker/volumes/<proje>_arsiv-data/_data
   ```

Yükleme sonrası Coolify'dan **Redeploy** yap; ilk açılışta indeksleme otomatik başlar (Ana sayfada ilerleme görünür). Yeni dosya ekledikçe Ayarlar → Yeniden indeksle.

## 5. Deploy ve ilk açılış

- **Deploy** dedikten sonra uygulama açılır.
- İlk açılışta belgeler otomatik indekslenmeye başlar (Ana sayfadaki ilerleme çubuğundan izlenir).
- Giriş şifresi: `APP_PASSWORD` (varsayılan `123456Aa`).
- **Ayarlar → Şifre değiştir** ile hemen yeni şifre belirle.
- Yeni belge yüklediğinde **Ayarlar → Yeniden indeksle** çalıştır.

## 6. Güncelleme

- Kod değişikliği: `git push` → Coolify'da yeniden deploy.
- Belgeler: yeni dosyaları volume'a kopyala → Ayarlar'dan yeniden indeksle.

## Yerel geliştirme

```bash
npm install
npm run dev
```

`.env.local`:
```
APP_PASSWORD=123456Aa
AUTH_SECRET=yerel-test-anahtari
DATA_DIR=D:\MailEkleri_Tasnif\Gruplanmis
DB_PATH=./data/app.db
```

> Not: İlk `npm install` sonrası better-sqlite3 native modülü için `npm rebuild better-sqlite3` gerekebilir.

## Sorun giderme

- **Giriş yapılamıyor**: `APP_PASSWORD` değiştirildiyse ama DB daha önce oluştuysa, eski şifre hash'i geçerlidir. Ayarlar'dan değiştir ya da `/data/app.db` dosyasını sil (indeks yeniden oluşur).
- **Arama boş**: Ayarlar → yeniden indeksle. `DATA_DIR` yolunu kontrol et.
- **İndeksleme "takıldı" gibi görünüyor**: durum metni artık işlenen dosyanın adını gösterir (`calisiyor: 1050/9727 - dosya.xlsx`). Konteyner yeniden başladıysa eski durum görünür kalır; kilit 5 dakikada kendiliğinden düşer. Hemen temizlemek için:
  ```bash
  docker exec merit-arsiv node -e "const D=require('better-sqlite3');const d=new D('/data/app.db');d.prepare('DELETE FROM settings WHERE key IN (?,?)').run('index_lock','index_status');console.log('kilit temizlendi')"
  ```
  Sonra Ayarlar → Yeniden indeksle.
- **PDF önizleme açılmıyor**: tarayıcının PDF görüntüleyicisi kapalı olabilir; indirme butonu her zaman çalışır.
