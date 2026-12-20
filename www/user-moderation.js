'use strict';

(() => {
  async function blockUser(userId, displayName = '') {
    const id = String(userId || '').trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      throw new Error('معرّف المستخدم غير صالح.');
    }
    const account = window.HubaishAccount;
    if (!account?.requireLogin?.()) return false;
    const name = String(displayName || 'هذا المستخدم').replace(/[<>\u0000-\u001f]/g, '').slice(0, 80);
    if (!window.confirm('حظر ' + name + '؟ ستُخفى منشوراته وإعلاناته وخدماته عن حسابك فقط.')) return false;
    const base = account.getWorkerBase?.();
    if (!base || !account.fetchWithSession) throw new Error('تعذر الاتصال بخدمة الحساب.');
    await account.fetchWithSession(base + '/identity/account/user-blocks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockedUserId: id })
    });
    window.dispatchEvent(new CustomEvent('hubaish:user-blocked', { detail: { userId: id } }));
    return true;
  }

  function reportUser(userId) {
    const id = String(userId || '').trim();
    if (!id) throw new Error('معرّف المستخدم غير متاح لهذا المحتوى.');
    const report = window.HubaishLifeTools?.reportRecord;
    if (typeof report !== 'function') throw new Error('نموذج البلاغ غير متاح.');
    report('user', id);
    return true;
  }

  async function getBlockedUsers() {
    const account = window.HubaishAccount;
    if (!account?.requireLogin?.()) return [];
    const base = account.getWorkerBase?.();
    if (!base || !account.fetchWithSession) return [];
    const result = await account.fetchWithSession(base + '/identity/account/user-blocks', { method: 'GET' });
    return Array.isArray(result.blocks) ? result.blocks : [];
  }

  window.addEventListener('hubaish:user-blocked', event => {
    const id = String(event.detail?.userId || '');
    if (!id) return;
    document.querySelectorAll('[data-owner-user-id]').forEach(card => {
      if (card.dataset.ownerUserId === id) card.remove();
    });
  });

  window.HubaishUserModeration = Object.freeze({ blockUser, reportUser, getBlockedUsers });
})();