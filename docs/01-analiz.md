# Aşama 1 — Mevcut Sistem ve Veri Modeli Analizi

Branch: `refactor` · Tarih: 2026-12-27 · Kaynak: `index.html`, `style.css`

> Bu belge, dinamik barem/prim sistemine geçilmeden önce mevcut iş kurallarını ve veri yapısını sabitlemek için hazırlanmıştır. Referans hesaplama vektörleri, yeni motor devreye alınmadan önce karşılaştırma testlerinde kullanılacaktır.

---

## 1. Mevcut dosya yapısı ve sorumluluklar

| Dosya | İçerik | Sorumluluk sayısı |
| --- | --- | --- |
| `index.html` (~750 satır) | Firebase config, tüm state, depolama, hesaplamalar, tüm ekranlar, olay dinleyicileri, PIN, yedek | Tek dosyada 10+ sorumluluk |
| `style.css` | Tema değişkenleri, bileşen stilleri, mobil düzen | Tek sorumluluk (korunacak) |

`index.html` içindeki bölümler (sırayla): Firebase config → yardımcılar → `load/save` → hesaplama çekirdeği → satış işlemleri → satış ekranı → analiz ekranı → profil/kazanç/istatistik → ayarlar → PIN → yedek → olaylar → auth başlatma.

## 2. Veri modeli

### 2.1 Yerel depolama (deneme modu / cihaz tercihleri)

| Anahtar | Değer | Açıklama |
| --- | --- | --- |
| `ht-YYYY-MM` | Ay verisi JSON | Aylık ana kayıt (ör. `ht-2026-12`) |
| `htset-ui` | `{ptab: 'money'}` | Cihaza özel UI tercihi, Firestore'a yazılmaz |
| `htpin-local` | `{salt, hash, len: 4}` | Deneme modu profil PIN'i |
| `htpin-<uid>` | `{salt, hash, len: 4}` | Bulut kullanıcısına özel profil PIN'i (cihaz bazında) |

### 2.2 Firestore

```
users/{uid}/months/{YYYY-MM}
```

Ay dokümanı şeması (mevcut, sürümsüz):

```js
{
  targets: [{ id, name, goal, optional?, hidden? }],
  products: [{ id, name, rates: [r70, r85, r100], gate, extra, sold }],
  off: { wd: [0..6], dates: ['YYYY-MM-DD'] },
  daily: { '1': 12, '2': 0, ... },     // gün => toplam adet (string anahtar)
  log: [{ p: productId, n: adet, t: epochMs }]  // son 500 kayıt
}
```

- `cloud = !!firebaseConfig.apiKey` → **proje sabit olarak bulut modunda**; `!cloud` dalı yalnızca config boşaltılırsa aktif olur.
- Firebase JS SDK: `https://www.gstatic.com/firebasejs/13.4.0/` (`app`, `auth`, `firestore`).
- Giriş: e-posta/şifre, Google popup, kayıt olma, şifre sıfırlama.
- `load()` → `onSnapshot(doc(..., m), {includeMetadataChanges:true})`; doküman yoksa `getDocs(collection)` ile önceki ay bulunup `fresh(prev)` üretilir.
- `fresh(prev)` → hedefler ve ürünler korunur, `sold: 0`, `off.dates: []`, `off.wd` taşınır, `daily`/`log` sıfırlanır.
- Yedek: `{app:'hedef-takip', exported, months: {'YYYY-MM': ayDokümanı}}`.
- **Firebase Security Rules**: repo içinde rules dosyası yok; mevcut kurallar Firebase konsolundan incelenmeli (Aşama 7/9).

## 3. Mevcut iş kuralları (değiştirilmeden belgelendi)

### 3.1 Sabitler

```js
BAR   = [0.70, 0.85, 1.00]   // kademe eşikleri (hedef gerçekleşme oranı)
NAMES = ['%70', '%85', '%100']
```

### 3.2 Temel hesaplama fonksiyonları

| Fonksiyon | Tanım |
| --- | --- |
| `soldFor(d, id)` | `p.gate === id \|\| p.extra === id` olan ürünlerin `sold` toplamı. Bir ürün iki hedefe katkı verebilir. |
| `ratio(d, t)` | `t.goal > 0 ? soldFor(d, t.id) / t.goal : 0` |
| `tier(r)` | `r >= 1 ? 2 : r >= 0.85 ? 1 : r >= 0.70 ? 0 : -1` (eşikler **dahil**, `>=`) |
| `gateOf(d, p)` | `d.targets.find(t => t.id === p.gate)` — prim **yalnızca `gate` hedefinden** okunur, `extra` prim vermez. |
| `earn(d, p)` | `i = tier(ratio(d, gateOf(d,p))); i < 0 ? 0 : p.sold * p.rates[i]` |
| `earnTotal(d)` | `Σ earn(d, p)` |
| `unitsTotal(d)` | `Σ p.sold` |
| `needFor(t, i)` | `Math.ceil(BAR[i] * t.goal - 1e-9)` — kademeye ulaşmak için gereken **hedef toplam satışı** (`extra` katkısı dahil) |
| `pace()` | Çalışma günleri (`off.wd`, `off.dates`) üzerinden `days, passed, wp, wl, dl, cur` |
| `forecast(P)` | `f = 1 + P.wl/P.wp`; `i = tier(ratio(d, gate) * f)`; `Σ p.sold * f * p.rates[i]` |
| `tPrim(t, i, units)` | Hedef `t` için `i` kademesindeki tahmini prim: `p.gate === t.id` ürünlerin `p.sold * (units / soldFor(t)) * p.rates[i]` toplamı |

### 3.3 Kritik bulgu: barem ile primin mevcut ilişkisi

Mevcut sistemde **barem kademesi ile ürün primi aynı indeks üzerinden bağlıdır**:

```
hedef gerçekleşme oranı  →  tier()  →  indeks i (0,1,2)  →  p.rates[i] (TL / adet)
```

- Barem "yüzdesi" bir **tutar değil**, yalnızca hangi `rates` sütununun uygulanacağını seçen eşiktir.
- Prim, **ürün bazlı adet birimi fiatıdır** (`p.sold × p.rates[i]`); hedef başına sabit prim veya yüzdelik prim kavramı **yoktur**.
- `extra` ile başka hedefe sayılan satış, o hedefin `ratio`'sunu yükseltir ama o hedefin prim hesabına girmez.
- `tPrim` ve `moneyView` yalnızca `p.gate === t.id` ürünlerini kullanır; `p.extra` ürünleri tahmini primde yer almaz.
- `forecast`, oranı `f` ile ölçekleyip **aynı ürün `rates` dizisinden** okur; yani barem atlaması varsa prim birimi de atlar.

> **Mühendislik kararı (spec madde 4):** "Sabit tutar / Yüzdelik prim / Katsayı" prim türlerinin mevcut `rates: [TL/adet, TL/adet, TL/adet]` modeliyle nasıl birleştirileceği **varsayılmayacaktır**. Bu konuda proje sahibinden net tanım alınmadan yeni prim formülü yazılmayacaktır (bkz. §6).

### 3.4 Referans hesaplama vektörü (eski motor)

Kaynak: kullanıcının paylaştığı `2026-12` yedek dosyası (`earnTotal = 19.850 TL`, `unitsTotal = 348`).

| Hedef | `soldFor` | `goal` | `ratio` | `tier` | `needFor [70/85/100]` |
| --- | ---: | ---: | ---: | --- | --- |
| `flag` | 88 | 122 | 0.7213 | `%70` (0) | 86 / 104 / 122 |
| `high` | 53 | 38 | 1.3947 | `%100` (2) | 27 / 33 / 38 |
| `ff8` | 9 | 14 | 0.6429 | alt (−1) | 10 / 12 / 14 |
| `a` | 66 | 113 | 0.5841 | alt (−1) | 80 / 97 / 113 |
| `tab` | 34 | 69 | 0.4928 | alt (−1) | 49 / 59 / 69 |
| `wear` | 22 | 15 | 1.4667 | `%100` (2) | 11 / 13 / 15 |
| `acc` | 138 | 230 | 0.6000 | alt (−1) | 161 / 196 / 230 |

Ürün bazlı `earn`: Foldable 2250, Flagship High 10600, Flagship Low 2600, Galaxy Watch 2400, Galaxy Buds 2000, diğerleri 0 → **19850 TL**.

`tPrim(t, i, max(needFor, sold))` (i = 0/1/2):
`flag: 15450 / 25563 / 42839`, `a: 1939 / 3322 / 5479`, `tab: 1556 / 2551 / 4485`, `wear: 2200 / 3080 / 4400`, `acc: 1499 / 2947 / 5600`.

Bu değerler Aşama 2 sonrası `tests/calc.test.mjs` içinde regresyon testi olarak sabitlenecektir.

## 4. PIN güvenliği (mevcut durum)

- `hashPin(pin, salt) = SHA-256(salt + pin)`, hex; `salt = uidNew()` (zaman + random, kriptografik değil).
- `htpin-*` anahtarı `localStorage`'da, yani **bu cihazla sınırlı** ve JS'ten okunabilir.
- 5 yanlış denemede 30 sn bekleme (yalnızca istemci tarafında; sunucu tarafı kilidi yok).
- "Şifremi unuttum" PIN'i siler; profil yeniden açılınca yeni PIN belirlenir.
- **Aşama 1 düzeltmesi (refactor branch):** LAN/HTTP üzerinde `crypto.subtle` bulunmadığı için PIN kaydedilemiyor ve "Şifreyi tekrar gir" döngüsü oluşuyordu. Aynı SHA-256 sonucunu üreten JS fallback eklendi ve Node `crypto` ile byte-for-byte doğrulandı.
- İyileştirme önerisi (Aşama 7/9): PBKDF2 + kriptografik salt, deneme sayısının sunucu tarafında tutulması veya PIN'in yalnızca yerel kilít olarak belgelenmesi.

## 5. Refactor branch'inde Aşama 1 öncesi yapılan local düzeltmeler

| Değişiklik | Dosya | Sebep |
| --- | --- | --- |
| Yedekten geri yükleme (JSON → ay verisi) | `index.html` | İstenen özellik; hem localStorage hem Firestore |
| Dosya input'u `#app` dışına taşındı, `restorePending`, `#toast` | `index.html`, `style.css` | Dosya seçici açılınca `visibilitychange` arayüzü yeniden çizip `change` olayını yutuyordu |
| `crypto.subtle` SHA-256 fallback | `index.html` | LAN IP/HTTP'de PIN kaydı çalışmıyordu |
| `pickMonthsPayload` ( `{months:...}` ve doğrudan ay anahtarlı JSON ) | `index.html` | Yedek formatı esnekliği |

> Bunlar davranış değişikliği değil, mevcut özelliklerin çalışmasını sağlayan düzeltmelerdir; Aşama 2'de ilgili modüllere taşınacaktır.

## 6. Proje sahibi tasarım kararları (Aşama 5 öncesi netleşti)

**Proje sahibi örneği:** *"Kasımda baremler %80 %90 %100 idi adet başları 300 400 500 dü; bu ay %70 %85 %100 yaptılar adet başları 450 550 650 oldu."*

1. **Prim modeli — KARAR (kademe varsayılanı + ürün override):**
   - Barem yüzdeleri ve "adet başı TL" tutarları **aya özel** değişir; kademe sayısı/yüzdeleri hardcode değildir.
   - Mevcut ürünlerin kendi `p.rates` dizileri **override** olarak korunur (geçmiş veri ve 19.850 TL referansı bozulmaz).
   - `p.rates = null` olan (yeni veya kullanıcının "Kademe varsayılanı"na geçirdiği) ürünler o ayın kademe adet başı tutarını kullanır.
   - Kademede `primType` = `unit` (varsayılan, mevcut formül) | `fixed` (hedef başına sabit TL) | `percent` (hedef `soldFor × adet başı` tutarının yüzdesi) | `multiplier` (aynı taban × katsayı). `unit` dışındakiler hedef bazında **ek prim** olarak ürün primlerine eklenir.
2. **Barem kapsamı — KARAR:** Şablonlar ve denetim kaydı `users/{uid}/config/barems` (yerel: `htbarems`); aylık bağımsız snapshot `users/{uid}/months/{YYYY-MM}` içinde `barem` alanı olarak tutulur. Ayda tek snapshot vardır (yinelenen kayıt yok).
3. **Ay kapanışı ve kilit — KARAR:** **Kullanıcı onayıyla** kilitlenir ("Bu ayın baremini kilitle"). Kilit sonrası o ayın kademeleri/şablonu değiştirilemez; yeni ay kilitsiz açılır ve önceki ayın snapshot'ını devralır.
4. **Sürümleme/denetim kaydı — KARAR:** `schemaVersion: 2`; ay snapshot'ı içinde son 10 revizyon (`revisions[]`), kullanıcı config dokümanında son 200 denetim kaydı (`audit[]`).
5. **Firebase Security Rules:** **HÂLÂ BEKLİYOR** — repo'da rules dosyası yok; `users/{uid}/config/barems` yolu için mevcut kuralların paylaşılması ve gerekli güncelleme onayı gerekiyor.
6. **İlk kullanım baremi — KARAR:** Şablon `[0.70, 0.85, 1.00]` ile otomatik oluşturulur; adet başı varsayılanları yerel modda mevcut ürün `rates` ortalamasından, bulut modunda `[300, 400, 500]`'dan türetilir. Mevcut ay dokümanlarına `barem` eklenmez (eski motorla birebir devam eder); kullanıcı Ayarlar → Baremler'den şablonu aya uygular.

## 7. Aşama 1 test ve doğrulama sonuçları

| Kontrol | Sonuç |
| --- | --- |
| `index.html` module script sözdizimi (`node --check`) | PASS |
| SHA-256 fallback vs Node `crypto` (rastgele salt + PIN) | PASS (eşit) |
| `pickMonthsPayload` ile paylaşılan yedek JSON | PASS (`2026-12` bulundu) |
| Eski motor referans vektörü (7 hedef, 11 ürün) | Kaydedildi (§3.4) |
| Sunucu `http://192.168.1.13:8000/index.html` güncel dosyayı servis ediyor | PASS |

**Bilinen sorunlar:** Firestore Security Rules henüz incelenemedi; §6 kararları alınmadan Aşama 5 (dinamik barem) başlatılmayacak.

## 8. Sıradaki adım

**Aşama 2 — Core ve hesaplama katmanının ayrıştırılması:** `src/core/` altına saf (pure) hesaplama ve sabitler çıkarılacak; mevcut `index.html` bu fonksiyonları import ederek **aynı sonuçları** verecek; referans vektör ile regresyon testi yazılacak. Aşama 2, §6 kararlarını beklemeden güvenle yapılabilir.
