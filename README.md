# Merit Arşiv

Mail ekleri belge arşivi için Next.js 16 PWA: tam metin arama, belge önizleme, yıl/grup/tür filtreleri, mail içeriği görüntüleme ve şifre koruması.

- Belgeler diskte kalır; SQLite (FTS5) yalnızca indeks tutar.
- Coolify / Docker deploy için: [DEPLOY.md](./DEPLOY.md)
- `_Gereksiz` ve `_Tekrarlar` klasörleri arşive dahil edilmez.

## Hızlı başlangıç

```bash
npm install
cp .env.example .env.local   # değerleri düzenle
npm run dev
```
