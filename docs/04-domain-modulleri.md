# Aşama 4 — Satış, hedef, ürün ve kazanç modülleri

Branch: `refactor` · Tarih: 2026-12-27

## Değiştirilen / eklenen dosyalar

| Dosya | İşlem | Sorumluluk |
| --- | --- | --- |
| `src/sales/sales.js` | EKLENDİ | `bump`, `addLog`, `takeLog`, `setSold`, `removeSale`, `salesList`, `unitsTotal`, `pid` |
| `src/targets/targets.js` | EKLENDİ | `optional`, `hidden`, `addTarget`, `updateTarget`, `removeTarget`, `targetHasProducts`, `targetGroups`, `mainTargets`, `optionalTargets` |
| `src/products/products.js` | EKLENDİ | `addProduct`, `updateProduct`, `removeProduct`, `productsByGate`, `orphanProducts` |
| `src/earnings/earnings.js` | EKLENDİ | `earn`, `earnTotal`, `tPrim`, `forecast` (`src/core/calc.js`'ten taşındı) |
| `src/core/calc.js` | DEĞİŞTİ | Yalnızca temel oran/kademe/tempo kuralları kaldı |
| `index.html` | DEĞİŞTİ | İş mantığı çağrıları modüllere yönlendirildi; yalnızca ekran, olay ve state kalması sağlandı |
| `tests/calc.test.mjs` | DEĞİŞTİ | Yeni modül yollarına güncellendi |
| `tests/domain.test.mjs` | EKLENDİ | 7 modül testi |

## Yapılan işler

- Satış log'u ve günlük adet güncellemesi (`setSold`/`removeSale`/`bump`) saf fonksiyonlara taşındı: ay (`m`) artık açık parametre, global `data`/`month` yok.
- Hedef ekleme/güncelleme/silme ve "ürün bağlıysa hedef silinemez" koruması `src/targets/targets.js` içinde; silme öncesi kontrol artık mutasyonsuz `targetHasProducts` ile yapılıyor (çift silme riski giderildi).
- Ürün `rates` güncellemesi `data-r="0"` için daha sağlam (`d.r !== undefined`) hale getirildi; davranış değişmedi.
- Kazanç motoru `src/earnings/earnings.js` olarak ayrıldı; mevcut `p.rates[i]` formülü birebir korundu.
- `index.html` içinde artık iş kuralı tanımı yok; yalnızca `state`, ekran şablonları, olay bağlama ve arayüz yardımcıları (`ICONS`, `COLORS`, `iconFor`, `colorOf`, `section`, `when`) kaldı (Aşama 6'da taşınacak).

## Test sonuçları

`npm test` → **18/18 PASS** (11 önceki + 7 yeni):
- `setSold` artırma/azaltma, log ve `daily` tutarlılığı, değişiklik yoksa `false`
- `removeSale` adet/günlük/log geri alma
- `salesList` sıralama ve ürün çözümleme
- `bump` yalnızca cari ay
- hedef CRUD, `optional`/`hidden`, bağlı ürün koruması, `extra` temizliği
- ürün CRUD, `rates`, `gate`/`extra` grupları
- kazanç motoru referans vektör (`19850 TL`, `extra` prim üretmez)

Ek kontroller:
- `node --check` (index.html modül scripti): PASS
- 14 modülün HTTP servisi: 200 OK

## Bilinen sorunlar

- `index.html` hâlâ ~600 satır; view/navigasyon ayrıştırması Aşama 6'da yapılacak.
- Aşama 5 (dinamik barem) için `docs/01-analiz.md §6` kararları bekleniyor.

## Sıradaki adım

**Aşama 5 — Dinamik barem ve prim modülü:** Proje sahibi prim modelini netleştirdikten sonra `src/barems/` altında şablon, kademe, aylık snapshot, otomatik devralma, sürümleme/denetim kaydı ve ay kapanışı kilidi uygulanacak; eski motorla karşılaştırma testleri yazılacak.
