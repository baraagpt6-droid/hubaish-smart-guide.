(() => {
  'use strict';

  const STORAGE_KEY = 'hubaish.smart-favorites.v1';
  const MAX_ITEMS = 500;

  const clean = (value, max = 180) => String(value == null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);

  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      const seen = new Set();
      return raw.slice(-MAX_ITEMS).filter(item => {
        if (!item || typeof item !== 'object') return false;
        const id = clean(item.id, 180);
        const title = clean(item.title, 180);
        if (!id || !title || seen.has(id)) return false;
        seen.add(id);
        return true;
      }).map(item => ({
        id: clean(item.id, 180),
        title: clean(item.title, 180),
        kind: clean(item.kind || 'heritage', 40),
        savedAt: Number.isFinite(Number(item.savedAt)) ? Number(item.savedAt) : 0
      }));
    } catch {
      return [];
    }
  }

  function write(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(-MAX_ITEMS)));
      return true;
    } catch {
      return false;
    }
  }

  function isSaved(id) {
    const key = clean(id, 180);
    return !!key && read().some(item => item.id === key);
  }

  function label(saved) {
    const lang = window.HubaishGetAppState?.()?.lang || 'AR';
    const labels = {
      AR: saved ? 'محفوظ' : 'حفظ',
      EN: saved ? 'Saved' : 'Save',
      TR: saved ? 'Kaydedildi' : 'Kaydet',
      FR: saved ? 'Enregistré' : 'Enregistrer'
    };
    return labels[lang] || labels.AR;
  }

  function refreshButtons() {
    document.querySelectorAll('[data-smart-fav-id]').forEach(button => {
      const saved = isSaved(button.dataset.smartFavId);
      const caption=button.querySelector('[data-fav-caption]');
      if(caption)caption.textContent=label(saved);
      else button.textContent=label(saved);
      button.classList.toggle('is-saved', saved);
      button.setAttribute('aria-pressed', String(saved));
    });
  }

  function animateSaveBurst(id) {
    document.querySelectorAll('[data-smart-fav-id]').forEach(button => {
      if (button.dataset.smartFavId !== id) return;
      button.classList.remove('is-saving-burst');
      void button.getBoundingClientRect();
      button.classList.add('is-saving-burst');
      window.setTimeout(() => button.classList.remove('is-saving-burst'), 420);
    });
  }

  function createButton(id, title, kind = 'heritage') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fav-btn';
    button.dataset.smartFavId = clean(id, 180);
    button.dataset.smartFavTitle = clean(title, 180);
    button.dataset.smartFavKind = clean(kind, 40);
    button.setAttribute('aria-label', 'حفظ ' + clean(title, 120) + ' في المفضلة');
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d','M6 3.5h12v17l-6-4-6 4z');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linejoin','round');icon.append(path);
    const caption=document.createElement('span');caption.dataset.favCaption='true';
    const saved = isSaved(button.dataset.smartFavId);caption.textContent=label(saved);button.append(icon,caption);
    button.classList.toggle('is-saved', saved);
    button.setAttribute('aria-pressed', String(saved));
    return button;
  }

  function toggle(id, title, kind = 'heritage') {
    const key = clean(id, 180);
    const name = clean(title, 180);
    if (!key || !name) return { ok: false, saved: false };
    const items = read();
    const index = items.findIndex(item => item.id === key);
    let saved = false;
    let next;
    if (index >= 0) {
      next = items.filter(item => item.id !== key);
    } else {
      saved = true;
      next = [...items, { id: key, title: name, kind: clean(kind, 40), savedAt: Date.now() }]
        .slice(-MAX_ITEMS);
    }
    if (!write(next)) return { ok: false, saved: index >= 0 };
    if (saved) animateSaveBurst(key);
    refreshButtons();
    document.dispatchEvent(new CustomEvent('hubaish:smart-favorites-change', {
      detail: { id: key, title: name, kind: clean(kind, 40), saved, count: next.length }
    }));
    return { ok: true, saved, count: next.length };
  }

  document.addEventListener('click', event => {
    const button = event.target?.closest?.('[data-smart-fav-id]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const result = toggle(
      button.dataset.smartFavId,
      button.dataset.smartFavTitle,
      button.dataset.smartFavKind
    );
    if (!result.ok) {
      window.showToast?.('تعذر حفظ العنصر محلياً. تحقق من مساحة التخزين في المتصفح.');
      return;
    }
    const lang = window.HubaishGetAppState?.()?.lang || 'AR';
    const messages = {
      AR: result.saved ? 'تمت الإضافة إلى المفضلة على هذا الجهاز' : 'تمت الإزالة من المفضلة',
      EN: result.saved ? 'Saved on this device' : 'Removed from favorites',
      TR: result.saved ? 'Bu cihaza kaydedildi' : 'Favorilerden kaldırıldı',
      FR: result.saved ? 'Enregistré sur cet appareil' : 'Retiré des favoris'
    };
    const undoLabels = { AR: 'تراجع', EN: 'Undo', TR: 'Geri al', FR: 'Annuler' };
    const undoMessages = {
      AR: 'أُعيد العنصر إلى المفضلة.', EN: 'Item restored to favorites.',
      TR: 'Öğe favorilere geri yüklendi.', FR: 'Élément rétabli dans les favoris.'
    };
    const toastOptions = result.saved ? { success: true } : {
      success: true,
      actionLabel: undoLabels[lang] || undoLabels.AR,
      onAction: () => {
        if (!isSaved(button.dataset.smartFavId)) {
          const restored = toggle(button.dataset.smartFavId, button.dataset.smartFavTitle, button.dataset.smartFavKind);
          if (!restored.ok) {
            window.showToast?.('تعذر استعادة العنصر محلياً. تحقق من مساحة التخزين.', { success: false });
            return;
          }
        }
        window.showToast?.(undoMessages[lang] || undoMessages.AR, { success: true });
      }
    };
    window.showToast?.(messages[lang] || messages.AR, toastOptions);
  }, true);

  document.addEventListener('hubaish:languagechange', refreshButtons);
  document.addEventListener('hubaish:smart-favorites-change', () => {
    refreshButtons();
  });

  window.HubaishSmartFavorites = Object.freeze({
    key: STORAGE_KEY,
    list: () => read().map(item => ({ ...item })),
    count: () => read().length,
    isSaved,
    createButton,
    toggle,
    refreshButtons
  });
})();
