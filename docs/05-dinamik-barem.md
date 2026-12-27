# Aşama 5 — Dinamik barem ve prim sistemi

Branch: `refactor` · Tarih: 2026-12-27 · Kararlar: `docs/01-analiz.md §6`

## Değiştirilen / eklenen dosyalar

| Dosya | İşlem | Sorumluluk |
| --- | --- | --- |
| `src/barems/barem.js` | EKLENDİ | Barem motoru: kademe/eşik/prim hesabı, şablon→snapshot, devralma, kilit, revizyon, doğrulama |
| `src/barems/actions.js` | EKLENDİ | Şablon CRUD ve kademe sıralama/taşıma (saf mutasyonlar) |
| `src/views/barems.js` | EKLENDİ | Barem ayarları ekranı (saf HTML) |
| `src/services/baremStore.js` | EKLENDİ | `users/{uid}/config/barems` / `htbarems` erişimi, ilk kurulum, denetim kaydı |
| `src/services/firestore.js` | DEĞİŞTİ | `getBaremDoc`, `setBaremDoc` |
| `src/services/repository.js` | DEĞİŞTİ | Barem config fonksiyonlarını dışa aktarır |
| `src/core/calc.js` | DEĞİŞTİ | `tier()` N kademeye genelleştirildi (3'lü davranış aynı) |
| `src/core/model.js` | DEĞİŞTİ | `fresh(prev)` önceki ayın barem snapshot'ını kilitsiz kopyalar |
| `src/earnings/earnings.js` | DEĞİŞTİ | `barem` parametresi (varsayılan `d.barem`); eski referans korunur |
| `src/products/products.js` | DEĞİŞTİ | `p.rates = null` → kademe varsayılanı; `useBaremDefault`, `useProductRates` |
| `index.html` | DEĞİŞTİ | Barem ayarları bölümü, ürün oran kaynağı seçimi, dinamik kademe sayısı, yedek/geri yüklemeye `barems` dahil |
| `style.css` | DEĞİŞTİ | `.btier`, `.bgrid`, `.bact` (mevcut tema korundu) |
| `tests/barem.test.mjs` | EKLENDİ | 6 kapsamlı test |

## Veri modeli (sürüm 2, geriye uyumlu)

```js
// users/{uid}/config/barems  (yerel: htbarems)
{
  schemaVersion: 2,
  activeId: 'default',
  templates: [{
    id, name, updatedAt,
    tiers: [{ id, name, threshold, rate, primType, primValue }]
  }],
  audit: [{ id, at, action, month?, name? }]   // son 200
}

// users/{uid}/months/{YYYY-MM} içinde tek snapshot
barem: {
  templateId, name, locked, lockedAt,
  tiers: [{ id, name, threshold, rate, primType, primValue }],
  revisions: [{ at, action, tiers }]           // son 10
}
```

- **threshold:** 0–2 arası kesir (`0.8` → `%80`); listeye her zaman artan sırada tutulur (1–6 kademe).
- **rate:** O kademenin "adet başı varsayılan TL" tutarı (ör. 300/400/500 veya 450/550/650).
- **primType / primValue:**
  - `unit` (varsayılan): ürün bazlı `p.sold × (p.rates?.[i] ?? tier.rate)` — **mevcut formül birebir**.
  - `fixed`: hedef kademeye ulaştığında hedef başına bir kez `primValue` TL.
  - `percent`: taban `soldFor(hedef) × tier.rate` üzerinden `primValue` yüzdesi.
  - `multiplier`: aynı taban × `primValue` katsayısı.
  - `unit` dışındaki türler ürün primlerine **eklenir**; `earnTotal`, `tPrim`, `forecast`, `targetEarn` tutarlı biçimde güncellendi.
- **Ürün override:** `Array.isArray(p.rates)` ise ürünün kendi oranları geçerlidir (mevcut 11 ürünün tamamı böyle). `p.rates = null` ise ayın kademe tutarları devralınır. Yeni eklenen ürünler barem varsa otomatik `null` ile açılır.

## Davranış kuralları

- Yeni ay açıldığında (`fresh`) önceki ayın `barem` snapshot'ı **derin kopyalanır**, `locked: false` olur; geçmiş ay etkilenmez.
- Şablon düzenlemek **hiçbir ayı otomatik değiştirmez**; kullanıcı Ayarlar → Baremler → "Uygula" ile açıkça uygular.
- Ay kilitlendiğinde (onay sonrası) o ayın kademeleri, şablon uygulaması, ekleme/silme/taşıma engellenir; `lockedAt` ve revizyon kaydı yazılır.
- Tüm şablon/ay/kilit değişiklikleri `audit[]` içine yazılır; yedek dosyasına `barems` alanı eklenir ve geri yüklemede uygulanır.
- `baremsiz` eski ay dokümanları eski 3 kademeli `[0.70, 0.85, 1.00]` ve `p.rates` ile hesaplanmaya devam eder.

## Test sonuçları

`npm test` → **24/24 PASS** (18 önceki + 6 yeni). Yeni testler:
1. Baremsiz eski ay referans vektörü (`19850 TL`, `tPrim = 42839`, `forecast = 22439.13`) değişmiyor.
2. **Kasım/Aralık örneği:** Kasım `%80/%90/%100 & 300/400/500` → Aralık devralma → `%70/%85/%100 & 450/550/650` uygulama; Kasım snapshot'ının bağımsızlığı ve ay içi revizyonlar.
3. Ürün override vs kademe varsayılanı, yeni ürün devralma, `useProductRates` geri dönüş.
4. `unit` / `fixed` / `percent` / `multiplier` prim türleri ve baremsiz bonus = 0.
5. Kilit sonrası tüm mutasyonların reddi, yeni ayın kilitsiz devralması.
6. Şablon CRUD, çoğaltma, doğrulama, kademe ekleme/silme/taşıma, yüzde dönüşümleri.

Ek kontroller:
- `node --check` (index.html modül scripti): PASS
- 18 modülün Node import graph + HTTP 200 kontrolü: PASS

## Bilinen sorunlar / onay bekleyenler

- **Firebase Security Rules:** `users/{uid}/config/barems` yeni bir yoldur; mevcut kurallar paylaşıldığında `match /users/{uid}/{document=**}` kapsamında olup olmadığı doğrulanacak, gerekirse kural güncellemesi önerilecek (Aşama 7).
- Bulut modunda şablonun ilk kurulumunda adet başı varsayılanı `[300, 400, 500]`; kullanıcı mevcut aya uygulamadan önce kendi tutarlarını girebilir (mevcut ürün `rates` override'ları korunduğu için geçmiş kazanç değişmez).
- Mobil görünüm ve kilit akışı canlı tarayıcıda son kez kontrol edilecek (Aşama 7).

## Sıradaki adım

**Aşama 6 — View/navigasyon ayrıştırması:** `index.html` içinde kalan ekran şablonları (`salesView`, `analysis`, `moneyView`, `statsView`, `settings`, `profile`, `lockView`, `loginScreen`) ve olay bağlama katmanı `src/views/` + `src/app/` altına taşınacak; HTML yalnızca kabuk olacak.
