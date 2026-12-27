# Aşama 2 — Core ve hesaplama katmanının ayrıştırılması

Branch: `refactor` · Tarih: 2026-12-27

## Değiştirilen / eklenen dosyalar

| Dosya | İşlem |
| --- | --- |
| `src/core/constants.js` | EKLENDİ — `BAR`, `NAMES`, `WD` |
| `src/core/utils.js` | EKLENDİ — `esc`, `tl`, `n1`, `num`, `uidNew`, `curMonth`, `money`, `isMonthKey` |
| `src/core/calc.js` | EKLENDİ — `soldFor`, `ratio`, `tier`, `gateOf`, `earn`, `earnTotal`, `unitsTotal`, `needFor`, `pace`, `forecast`, `tPrim` |
| `index.html` | DEĞİŞTİ — modüller import edildi, kopya tanımlar kaldırıldı, `pace/forecast/tPrim` çağrıları açık parametreli hale getirildi |
| `package.json` | EKLENDİ — `"type": "module"`, `npm test` |
| `tests/fixtures/2026-12.json` | EKLENDİ — referans ay verisi (kullanıcı yedeğinden) |
| `tests/calc.test.mjs` | EKLENDİ — 8 regresyon testi |

## Yapılan işler

- Saf (pure) hesaplama fonksiyonları DOM, `localStorage` ve Firebase'den bağımsız hale getirildi.
- `pace(d, m, now)` ve `tPrim(d, t, i, units)` artık global `data`/`month` yerine açık parametre alıyor; davranış birebir aynı.
- `src/core/calc.js` içindeki tüm fonksiyonlar `docs/01-analiz.md §3` kurallarıyla örtüşüyor.
- HTML/CSS tasarımına ve Firebase yapılandırmasına dokunulmadı.

## Test sonuçları

`npm test` → **8/8 PASS**:
1. Sabitler korunur
2. `tier` sınır değerleri (`0.699999 → -1`, `0.7 → 0`, `0.85 → 1`, `1 → 2`)
3. `needFor` tavan yuvarlama ve epsilon
4. `soldFor` gate + extra katkısı
5. 7 hedefin oran/kademe vektörü
6. 11 ürünün `earn` değeri, `earnTotal = 19850`, `unitsTotal = 348`
7. `tPrim` referans primleri (5 hedef)
8. `pace` + `forecast = 22439.130434782608` (2026-12-27 için deterministik)

Ek kontroller:
- `node --check` (index.html modül scripti): PASS
- HTTP servisinden modüller: `constants.js`, `utils.js`, `calc.js` → 200 OK

## Bilinen sorunlar

- `index.html` hâlâ monolitik (services, views ve event handling Aşama 3–6'ya taşınacak).
- `docs/01-analiz.md §6` tasarım kararları alınmadan dinamik barem modülüne (Aşama 5) geçilmeyecek.

## Sıradaki adım

**Aşama 3 — Firebase ve servis katmanının ayrıştırılması:** `src/services/` altına `storage.js` (localStorage + PIN), `firebase.js` (config, SDK yükleme, auth/firestore örnekleri), `auth.js` (giriş ekranı ve akışları), `firestore.js` (ay okuma/yazma, `onSnapshot`, `fresh`) çıkarılacak; `index.html` yalnızca bu servisleri kullanacak.
