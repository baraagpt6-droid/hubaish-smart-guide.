'use strict';

(() => {
  const TERMS_VERSION = '2026-12-09';
  const APP_VERSION = document.querySelector('meta[name="application-release"]')?.content || '1.0.427';
  const APP_BUILD = document.querySelector('meta[name="application-version-code"]')?.content || '445';
  let pendingConsent = null;

  function message(key) {
    const english = /^en(?:-|$)/i.test(document.documentElement.lang || '');
    const copy = {
      title: english ? 'Community terms and safety rules' : 'شروط المجتمع وضوابط النشر',
      intro: english
        ? 'Before your first contribution, review and accept these rules. Your account ID, accepted terms version and acceptance time will be stored securely.'
        : 'قبل أول مساهمة، راجع هذه الضوابط ووافق عليها. سيُحفظ معرّف حسابك ورقم نسخة الشروط ووقت الموافقة في الخادم.',
      rules: english
        ? ['Publish only lawful, accurate content that you have the right to share.', 'Do not post threats, harassment, hate, personal data, identity documents, scams or misleading offers.', 'Do not impersonate others, spam, manipulate reviews or publish another person’s content without permission.', 'Respect intellectual property and keep private contact information out of public posts.', 'Moderators may hide, reject or remove content that breaks these rules.']
        : ['انشر محتوى نظامياً ودقيقاً وتملك حق مشاركته.', 'يُمنع التهديد أو المضايقة أو التحريض أو نشر البيانات الشخصية أو الوثائق أو الاحتيال أو العروض المضللة.', 'يُمنع انتحال الشخصيات أو الإزعاج المتكرر أو التلاعب بالتقييمات أو نشر محتوى الآخرين دون إذن.', 'احترم حقوق الملكية ولا تضع بيانات التواصل الخاصة داخل المنشورات العامة.', 'يجوز للمشرفين إخفاء أو رفض أو حذف المحتوى المخالف لهذه الضوابط.'],
      link: english ? 'Read the full community guidelines' : 'قراءة سياسة المجتمع كاملة',
      checkbox: english ? 'I have read and agree to the community terms.' : 'قرأت شروط المجتمع وأوافق عليها.',
      accept: english ? 'Accept and continue' : 'أوافق وأتابع',
      later: english ? 'Not now' : 'ليس الآن',
      login: english ? 'Sign in to your account before contributing.' : 'سجّل الدخول إلى حسابك قبل المساهمة.',
      required: english ? 'You must accept the community terms before sending a contribution.' : 'يجب قبول شروط المجتمع قبل إرسال المساهمة.',
      saved: english ? 'Community terms accepted.' : 'تم حفظ موافقتك على شروط المجتمع.',
      saving: english ? 'Saving…' : 'جارٍ حفظ الموافقة…',
      retry: english ? 'Retry acceptance' : 'إعادة المحاولة',
      serverUnavailable: english
        ? 'Unable to connect to the server. Check your connection, then retry acceptance.'
        : 'تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت ثم أعد المحاولة.'
    };
    return copy[key];
  }

  function createDialog() {
    let dialog = document.getElementById('hubaishUgcConsentDialog');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'hubaishUgcConsentDialog';
    dialog.className = 'hubaish-ugc-consent';
    dialog.dir = /^en(?:-|$)/i.test(document.documentElement.lang || '') ? 'ltr' : 'rtl';
    const panel = document.createElement('form');
    panel.method = 'dialog';
    panel.className = 'hubaish-ugc-consent-panel';
    const title = document.createElement('h2');
    title.textContent = message('title');
    const intro = document.createElement('p');
    intro.textContent = message('intro');
    const status = document.createElement('p');
    status.className = 'hubaish-ugc-consent-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const list = document.createElement('ol');
    for (const rule of message('rules')) {
      const item = document.createElement('li');
      item.textContent = rule;
      list.append(item);
    }
    const link = document.createElement('a');
    link.href = './community-guidelines.html';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = message('link');
    const label = document.createElement('label');
    label.className = 'hubaish-ugc-consent-check';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.required = true;
    const labelText = document.createElement('span');
    labelText.textContent = message('checkbox');
    label.append(checkbox, labelText);
    const actions = document.createElement('div');
    actions.className = 'hubaish-ugc-consent-actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn-secondary';
    cancel.textContent = message('later');
    const accept = document.createElement('button');
    accept.type = 'submit';
    accept.className = 'btn-primary';
    accept.disabled = true;
    accept.textContent = message('accept');
    checkbox.addEventListener('change', () => { accept.disabled = !checkbox.checked; });
    actions.append(cancel, accept);
    panel.append(title, intro, status, list, link, label, actions);
    dialog.append(panel);
    document.body.append(dialog);
    cancel.addEventListener('click', () => dialog.close('cancel'));
    dialog.addEventListener('cancel', event => { event.preventDefault(); dialog.close('cancel'); });
    return dialog;
  }

  async function requestAcceptance() {
    const account = window.HubaishAccount;
    if (!account?.getCurrentUser?.()) {
      account?.requireLogin?.();
      throw new Error(message('login'));
    }
    const base = account.getWorkerBase?.();
    if (!base || !account.fetchWithSession) throw new Error(message('login'));
    let state = null;
    let stateError = null;
    try {
      state = await account.fetchWithSession(base + '/identity/ugc-consent', { method: 'GET' });
    } catch (error) {
      stateError = error;
    }
    if (!stateError && state?.accepted === true && state.termsVersion === TERMS_VERSION) return state;

    const dialog = createDialog();
    return new Promise((resolve, reject) => {
      const panel = dialog.querySelector('form');
      const checkbox = panel.querySelector('input[type="checkbox"]');
      const accept = panel.querySelector('button[type="submit"]');
      const cancel = panel.querySelector('button[type="button"]');
      const status = panel.querySelector('.hubaish-ugc-consent-status');
      if (stateError) status.textContent = message('serverUnavailable');
      let submitting = false;
      const cleanup = () => {
        panel.removeEventListener('submit', submit);
        dialog.removeEventListener('close', closed);
        checkbox.checked = false;
        checkbox.disabled = false;
        accept.classList.remove('is-loading');
        accept.removeAttribute('aria-busy');
        accept.textContent = message('accept');
        accept.disabled = true;
        cancel.disabled = false;
        status.textContent = '';
        submitting = false;
      };
      const closed = () => {
        const result = dialog.returnValue;
        cleanup();
        if (result !== 'accepted') reject(new Error(message('required')));
      };
      const submit = async event => {
        event.preventDefault();
        if (submitting || !checkbox.checked || accept.disabled) return;
        submitting = true;
        accept.disabled = true;
        accept.classList.add('is-loading');
        accept.setAttribute('aria-busy', 'true');
        accept.textContent = message('saving');
        status.textContent = message('saving');
        checkbox.disabled = true;
        cancel.disabled = true;
        try {
          const result = await account.fetchWithSession(base + '/identity/ugc-consent', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Hubaish-App-Version': APP_VERSION,
              'X-Hubaish-App-Code': APP_BUILD
            },
            body: JSON.stringify({ accept: true, termsVersion: TERMS_VERSION })
          });
          if (!result?.accepted || result.termsVersion !== TERMS_VERSION) throw new Error(message('required'));
          cleanup();
          dialog.removeEventListener('close', closed);
          dialog.close('accepted');
          resolve(result);
        } catch (error) {
          submitting = false;
          checkbox.disabled = false;
          accept.classList.remove('is-loading');
          accept.removeAttribute('aria-busy');
          accept.textContent = message('retry');
          accept.disabled = !checkbox.checked;
          cancel.disabled = false;
          const networkFailure = error instanceof TypeError || error?.name === 'AbortError' || /network|fetch|timeout|تعذر الاتصال/i.test(String(error?.message || ''));
          status.textContent = networkFailure ? message('serverUnavailable') : (error.message || message('required'));
        }
      };
      panel.addEventListener('submit', submit);
      dialog.addEventListener('close', closed, { once: true });
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      checkbox.focus();
    });
  }

  async function ensureAccepted() {
    if (!pendingConsent) {
      pendingConsent = requestAcceptance().finally(() => { pendingConsent = null; });
    }
    return pendingConsent;
  }

  const accountContributionPaths = new Set([
    '/identity/seller/shop',
    '/identity/seller/products',
    '/identity/seller/discounts',
    '/identity/media',
    '/identity/media-directory'
  ]);
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    let pathname = '';
    try {
      const rawUrl = typeof input === 'string' ? input : String(input?.url || input);
      pathname = new URL(rawUrl, window.location.href).pathname;
    } catch {}
    const method = String(init.method || input?.method || 'GET').toUpperCase();
    if (method === 'POST' && accountContributionPaths.has(pathname)) {
      await ensureAccepted();
      const headers = new Headers(input?.headers || {});
      new Headers(init.headers || {}).forEach((value, key) => headers.set(key, value));
      headers.set('X-Hubaish-App-Version', APP_VERSION);
      headers.set('X-Hubaish-App-Code', APP_BUILD);
      init = { ...init, headers };
    }
    return nativeFetch(input, init);
  };

  window.HubaishUgcConsent = Object.freeze({ ensureAccepted, termsVersion: TERMS_VERSION });
})();