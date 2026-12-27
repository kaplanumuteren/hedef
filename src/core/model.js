// Ay verisi modeli ve yeni ay devralma kuralı (mevcut fresh() + Aşama 5 barem devralma)
import { inheritBarem } from '../barems/barem.js';

export const defaults = () => ({targets: [], products: [], off: {wd: [], dates: []}});

export const fresh = prev => {
  if (!prev) return defaults();
  const out = {
    targets: prev.targets || [],
    products: (prev.products || []).map(p => ({...p, sold: 0})),
    off: {wd: prev.off?.wd || [], dates: []}
  };
  const barem = inheritBarem(prev);
  if (barem) out.barem = barem;
  return out;
};
