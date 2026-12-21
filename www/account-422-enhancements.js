(() => {
  'use strict';
  const CONTACTS = [
    { key: 'customer_service', label: 'خدمة العملاء' },
    { key: 'inquiries', label: 'الاستعلامات' },
    { key: 'mobiles', label: 'الجوالات' },
    { key: 'accessories', label: 'الإكسسوارات' },
    { key: 'solar_energy', label: 'الطاقة الشمسية' }
  ];
  const SOCIAL_LINKS = [
    { platform: 'facebook', label: 'فيسبوك', placeholder: 'https://www.facebook.com/…' },
    { platform: 'instagram', label: 'إنستغرام', placeholder: 'https://www.instagram.com/…' },
    { platform: 'whatsapp', label: 'قناة واتساب', placeholder: 'https://whatsapp.com/channel/…' }
  ];
  const CATEGORY_LABELS = {
    electronics: 'الإلكترونيات',
    phones: 'الهواتف الذكية',
    solar: 'الطاقة الشمسية'
  };
  const ENHANCED_LABELS = {
    electronics: 'Electronics',
    phones: 'Smartphones',
    solar: 'Solar energy'
  };
  const selector = 'form.account-tool-form';
  const shopForms = new WeakSet();
  const formInputs = new WeakMap();
  const socialFormInputs = new WeakMap();
  const language = () => /^en(?:-|$)/i.test(document.documentElement.lang || '');
  const labels = () => language() ? ENHANCED_LABELS : CATEGORY_LABELS;
  const create = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };
  function addCategoryOptions() {
    document.querySelectorAll(selector + ' select[name="category"]').forEach(select => {
      const copy = labels();
      for (const [value, label] of Object.entries(copy)) {
        if (select.querySelector('option[value="' + value + '"]')) continue;
        const option = create('option', '', label);
        option.value = value;
        select.append(option);
      }
    });
  }
  function addShopContacts() {
    document.querySelectorAll(selector).forEach(form => {
      const name = form.querySelector('input[name="name"]');
      const category = form.querySelector('select[name="category"]');
      if (!name || !category || shopForms.has(form)) return;
      shopForms.add(form);
      form.dataset.hubaish422ShopContacts = 'ready';
      const field = create('fieldset', 'account-shop-contacts');
      const legend = create('legend', '', language() ? 'Department contact numbers' : 'أرقام أقسام المتجر');
      field.append(legend);
      const note = create('p', 'account-shop-contacts-note',
        language() ? 'Optional. Add only numbers approved for public calls.' : 'اختياري. أضف الأرقام المصرّح بنشرها للاتصال المباشر.');
      field.append(note);
      const inputs = {};
      CONTACTS.forEach(item => {
        const wrap = create('label', 'account-field account-shop-contact-field');
        const label = create('span', '', item.label);
        if (language()) {
          const translated = {
            customer_service: 'Customer service',
            inquiries: 'Inquiries',
            mobiles: 'Mobile phones',
            accessories: 'Accessories',
            solar_energy: 'Solar energy'
          };
          label.textContent = translated[item.key];
        }
        const input = create('input', 'account-input');
        input.type = 'tel';
        input.name = 'shop_contact_' + item.key;
        input.dir = 'ltr';
        input.inputMode = 'tel';
        input.autocomplete = 'tel';
        input.maxLength = 20;
        input.placeholder = '+967…';
        input.setAttribute('aria-label', label.textContent);
        wrap.append(label, input);
        field.append(wrap);
        inputs[item.key] = input;
      });
      const contact = form.querySelector('[name="contact"]');
      if (contact?.closest('.account-field')) contact.closest('.account-field').after(field);
      else form.append(field);
      formInputs.set(form, inputs);
      const socialField = create('fieldset', 'account-shop-contacts account-shop-social-links');
      socialField.append(create('legend', '', language() ? 'Official shop social links' : 'روابط المتجر الرسمية'));
      socialField.append(create('p', 'account-shop-contacts-note',
        language() ? 'Optional. Use the shop’s official public pages and WhatsApp channel.' : 'اختياري. أضف صفحات المتجر العامة وقناة واتساب الرسمية.'));
      const socialInputs = {};
      SOCIAL_LINKS.forEach(item => {
        const wrap = create('label', 'account-field account-shop-contact-field');
        const labelText = language()
          ? ({facebook:'Facebook',instagram:'Instagram',whatsapp:'WhatsApp channel'}[item.platform])
          : item.label;
        const label = create('span', '', labelText);
        const input = create('input', 'account-input');
        input.type = 'url';
        input.name = 'shop_social_' + item.platform;
        input.dir = 'ltr';
        input.inputMode = 'url';
        input.autocomplete = 'url';
        input.maxLength = 500;
        input.placeholder = item.placeholder;
        input.setAttribute('aria-label', labelText);
        wrap.append(label, input);
        socialField.append(wrap);
        socialInputs[item.platform] = input;
      });
      field.after(socialField);
      socialFormInputs.set(form, socialInputs);
    });
  }
  function collectContacts(form) {
    const inputs = formInputs.get(form);
    if (!inputs) return [];
    return CONTACTS.map(item => ({
      key: item.key,
      label: item.label,
      phone: String(inputs[item.key]?.value || '').trim()
    })).filter(item => item.phone);
  }
  function collectSocialLinks(form) {
    const inputs = socialFormInputs.get(form);
    if (!inputs) return [];
    return SOCIAL_LINKS.map(item => ({
      platform: item.platform,
      url: String(inputs[item.platform]?.value || '').trim()
    })).filter(item => item.url);
  }
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const rawUrl = typeof input === 'string' ? input : input?.url || '';
    let parsed;
    try { parsed = new URL(rawUrl, location.href); } catch {}
    const isShop = parsed?.pathname === '/identity/seller/shop';
    let nextInit = init;
    if (isShop && String(init.method || 'GET').toUpperCase() === 'POST' && typeof init.body === 'string') {
      try {
        const payload = JSON.parse(init.body);
        const form = [...document.querySelectorAll(selector)].find(node =>
          node.querySelector('input[name="name"]') && node.querySelector('select[name="category"]'));
        const contacts = form ? collectContacts(form) : [];
        const socialLinks = form ? collectSocialLinks(form) : [];
        if (contacts.length || socialLinks.length) nextInit = {
          ...init,
          body: JSON.stringify({
            ...payload,
            ...(contacts.length ? { contacts } : {}),
            ...(socialLinks.length ? { socialLinks } : {})
          })
        };
      } catch {}
    }
    const response = await nativeFetch(input, nextInit);
    if (isShop && response.ok && String(init.method || 'GET').toUpperCase() !== 'POST') {
      response.clone().json().then(payload => {
        const form = [...document.querySelectorAll(selector)].find(node =>
          node.querySelector('input[name="name"]') && node.querySelector('select[name="category"]'));
        if (!form) return;
        const inputs = formInputs.get(form);
        const socialInputs = socialFormInputs.get(form);
        if (inputs) {
          const contacts = Array.isArray(payload?.shop?.contacts) ? payload.shop.contacts : [];
          contacts.forEach(entry => {
            const input = inputs[entry.key];
            if (input && !input.value) input.value = String(entry.phone || '');
          });
        }
        if (socialInputs) {
          const links = Array.isArray(payload?.shop?.socialLinks) ? payload.shop.socialLinks : [];
          links.forEach(entry => {
            const input = socialInputs[entry.platform];
            if (input && !input.value) input.value = String(entry.url || '');
          });
        }
      }).catch(() => {});
    }
    return response;
  };
  function enhance() {
    addCategoryOptions();
    addShopContacts();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance, { once: true });
  else enhance();
  const observer = new MutationObserver(enhance);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('hubaish:languagechange', enhance);
})();
