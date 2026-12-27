// İlk kullanım rehberi (saf HTML)
import { esc } from '../core/utils.js';

const STEPS = [
  {k:'welcome', title:'Hoş geldin', text:'Hedef Takip ile aylık satış hedeflerini, baremini ve primini tek yerden takip edebilirsin. Kısa bir turla başlayalım.'},
  {k:'profile', title:'Profil', text:'Analiz ekranında sağ üstteki profil simgesine dokunarak Profil sayfasını açarsın. Burada Kazanç, İstatistik ve Ayarlar bölümleri yer alır; profil için ek şifre gerekmez.'},
  {k:'settings', title:'Hedef ve ürün ekle', text:'Profil → Ayarlar bölümünden önce hedeflerini (adet), sonra ürünlerini ve ürünlerin bağlı olduğu hedefleri ekle. Satış girişi bu ürünler üzerinden yapılır.'},
  {k:'sales', title:'Satış gir', text:'Satış ekranında + / − ile adet girersin. Adet kutusuna dokunup sayıyı elle de düzeltebilirsin.'},
  {k:'log', title:'Kayıtlar ve filtreleme', text:'Alt menüdeki Kayıtlar sekmesinde tüm satış girişlerini görebilirsin. Ürün, tarih aralığı veya ürün adına göre filtreleyebilir, tek tek kayıt silebilirsin.'},
  {k:'barem', title:'Barem ve ay kilidi', text:'Profil → Ayarlar → Baremler’den kademe yüzdelerini ve adet başı tutarları düzenleyebilirsin. Şablonu aya uygula; ay bitince “Bu ayın baremini kilitle” ile o ayın hesaplamasını sabitle.'},
  {k:'backup', title:'Yedek al', text:'Profil → Ayarlar → Hesap bölümünden tüm aylarını ve barem şablonlarını JSON olarak yedekleyebilir, gerektiğinde geri yükleyebilirsin.'}
];

export const tutorialTotal = STEPS.length;
export const tutorialDone = ui => !!ui?.tutorialDone;
export const shouldShowTutorial = ui => !tutorialDone(ui);

export function tutorialView(step = 0) {
  const i = Math.max(0, Math.min(STEPS.length - 1, step));
  const s = STEPS[i];
  const dots = STEPS.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
  return `<div class="card tour"><small>Hızlı başlangıç ${i + 1}/${STEPS.length}</small>
    <b>${esc(s.title)}</b>
    <p>${esc(s.text)}</p>
    <div class="row" style="justify-content:space-between;align-items:center">
      <button class="alt" data-tut="skip">Geç</button>
      <span class="dots mini-dots" aria-hidden="true">${dots}</span>
      <button data-tut="${i >= STEPS.length - 1 ? 'done' : 'next'}" data-step="${i}">${i >= STEPS.length - 1 ? 'Bitir' : 'İleri'}</button>
    </div></div>`;
}
