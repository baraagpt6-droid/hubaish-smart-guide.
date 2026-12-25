(function () {
  'use strict';

  const DRAFT_DB = 'hubaish-community-drafts-v1';
  const DRAFT_STORE = 'drafts';
  const DRAFT_KEY = 'photo-contribution';
  let activeDraftKey = DRAFT_KEY;
  const localDraftKey = key => key === DRAFT_KEY ? 'hubaish_photo_contribution_draft_v1' : 'hubaish_'+String(key).replace(/[^a-z0-9_-]/gi,'_')+'_v1';
  const TEXT_FIELDS = ['name', 'mediaType', 'title', 'landmarkName', 'location', 'body', 'photographer', 'source', 'videoUrl'];
  const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
  const MAX_IMAGE_SOURCE_BYTES = 16 * 1024 * 1024;
  let databasePromise = null;
  let saveTimer = 0;
  let restoring = false;
  let pendingFile = null;

  const openDraftDatabase = () => {
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB is unavailable'));
        return;
      }
      const request = window.indexedDB.open(DRAFT_DB, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(DRAFT_STORE)) database.createObjectStore(DRAFT_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Draft storage could not be opened'));
      request.onblocked = () => reject(new Error('Draft storage is blocked'));
    });
    return databasePromise;
  };

  async function readDraft(key = activeDraftKey) {
    try {
      const db = await openDraftDatabase();
      return await new Promise((resolve, reject) => {
        const request = db.transaction(DRAFT_STORE, 'readonly').objectStore(DRAFT_STORE).get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('Draft could not be read'));
      });
    } catch {
      try { return JSON.parse(localStorage.getItem(localDraftKey(key)) || 'null'); } catch { return null; }
    }
  }

  async function writeDraft(value, key = activeDraftKey) {
    try {
      const db = await openDraftDatabase();
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(DRAFT_STORE, 'readwrite');
        transaction.objectStore(DRAFT_STORE).put(value, key);
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error || new Error('Draft could not be saved'));
        transaction.onabort = () => reject(transaction.error || new Error('Draft save was interrupted'));
      });
    } catch {
      const fallback = { version: 1, savedAt: value.savedAt, values: value.values, attachmentPreserved: false };
      localStorage.setItem(localDraftKey(key), JSON.stringify(fallback));
      return true;
    }
  }

  async function removeDraft(key = activeDraftKey) {
    try {
      const db = await openDraftDatabase();
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(DRAFT_STORE, 'readwrite');
        transaction.objectStore(DRAFT_STORE).delete(key);
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error || new Error('Draft could not be removed'));
      });
    } catch {
      // Keep the legacy localStorage fallback usable when IndexedDB is unavailable.
    }
    try { localStorage.removeItem(localDraftKey(key)); } catch {}
  }

  function setFieldLabel(form, selector, text) {
    const field = form.querySelector(selector);
    const label = field?.closest('label');
    const caption = label?.querySelector('.field-label');
    if (caption) {
      const star = caption.querySelector('.req-star');
      caption.textContent = text + ' ';
      if (star) {
        star.textContent = '*';
        caption.append(star);
      }
    }
  }

  function updateMode(form) {
    const mediaType = form.querySelector('[name="mediaType"]');
    const fileInput = form.querySelector('[name="attachment"]');
    const isVideo = mediaType?.value === 'video';
    const fileLabel = form.querySelector('.file-pick-label');
    const filePicker = form.querySelector('.file-pick');
    const button = filePicker?.querySelector('.hubaish-file-button, .file-pick-btn');
    const hint = filePicker?.querySelector('.file-pick-name');
    const videoField = form.querySelector('.video-url-field');
    const preview = form.querySelector('.heritage-frame-preview');
    const heading = form.querySelector('h4.item-title');
    const intro = heading?.nextElementSibling;
    const rights = form.querySelector('[name="publishConsent"]')?.closest('label');
    const rightsText = rights?.querySelector('span');
    const sourceLabel = form.querySelector('[name="source"]')?.closest('label')?.querySelector('.field-label');

    form.classList.toggle('is-video', isVideo);
    if (fileInput) fileInput.accept = isVideo ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp';
    if (videoField) videoField.hidden = !isVideo;

    if (heading) heading.textContent = isVideo ? 'أضف فيديو من حبيش' : 'أضف صورتك من حبيش';
    if (intro) intro.textContent = isVideo
      ? 'ارفع فيديو MP4 أو WebM تملك حق نشره. يظل الملف مخفياً عن الزوار حتى تعتمده الإدارة. الحد الحالي 20 ميغابايت.'
      : 'ارفع صورة تملك حق نشرها. يجهز التطبيق نسخة مضغوطة داخل البرواز التراثي قبل إرسالها للمراجعة.';
    setFieldLabel(form, '[name="title"]', isVideo ? 'عنوان الفيديو' : 'عنوان الصورة');
    setFieldLabel(form, '[name="body"]', isVideo ? 'وصف الفيديو ووقت تصويره' : 'وصف الصورة ووقت التقاطها');
    setFieldLabel(form, '[name="attachment"]', isVideo ? 'ملف الفيديو' : 'ملف الصورة');
    setFieldLabel(form, '[name="source"]', isVideo ? 'مصدر الفيديو أو توضيح الإذن (اختياري)' : 'مصدر الصورة أو توضيح الإذن (اختياري)');
    if (button) button.textContent = isVideo ? 'اختر فيديو من جهازك' : 'اختر صورة من الاستوديو';
    if (hint && !fileInput?.files?.length) hint.textContent = isVideo ? 'لم يتم اختيار فيديو بعد' : 'لم يتم اختيار صورة بعد';
    if (sourceLabel) sourceLabel.textContent = isVideo ? 'مصدر الفيديو أو توضيح الإذن (اختياري)' : 'مصدر الصورة أو توضيح الإذن (اختياري)';
    const title = form.querySelector('[name="title"]');
    if (title) title.placeholder = isVideo
      ? 'مثال: فيديو توثيقي عن موسم الأمطار في حبيش'
      : 'مثال: غروب الشمس فوق جبل عميقة';
    const body = form.querySelector('[name="body"]');
    if (body) {
      body.placeholder = isVideo
        ? 'ماذا يعرض الفيديو؟ ومتى صُوّر تقريباً؟ مثال: موسم الأمطار، ديسمبر 2026'
        : 'ماذا تُظهر الصورة؟ ومتى التقطتها تقريباً؟ مثال: موسم الأمطار، ديسمبر 2026';
      body.rows = 3;
      body.style.resize = 'vertical';
    }
    const videoNote = form.querySelector('[data-video-size-note]');
    if (videoNote) videoNote.hidden = !isVideo;
    if (preview) {
      const previewTitle = preview.querySelector('h5');
      const previewCopy = preview.querySelector('p');
      const hasFile = !!fileInput?.files?.length;
      preview.classList.toggle('is-empty', !hasFile);
      if (previewTitle && !hasFile) previewTitle.textContent = isVideo ? 'معاينة الفيديو قبل الإرسال' : 'معاينة الصورة داخل البرواز التراثي';
      if (previewCopy) {
        previewCopy.hidden = !hasFile;
        if (hasFile) previewCopy.textContent = isVideo
          ? 'يمكنك تشغيل الفيديو والتحقق منه هنا. سيظهر للزوار بعد اعتماد الإدارة.'
          : '';
      }
    }
    const photographerLabel = form.querySelector('[name="photographer"]')?.closest('label')?.querySelector('.field-label');
    if (photographerLabel) photographerLabel.textContent = isVideo ? 'من صوّر الفيديو؟ *' : 'من صوّر الصورة؟ *';
    if (rightsText) {
      rightsText.textContent = isVideo
        ? 'أملك الفيديو أو إذن نشره. أوافق على مراجعته ونشره مع ذكر المصوّر وفق رخصة CC BY 4.0.'
        : 'أملك الصورة أو إذن نشرها. أوافق على مراجعتها ونشرها مع ذكر المصوّر وفق رخصة CC BY 4.0.';
    }
  }

  function showDraftStatus(form, message) {
    const note = form.querySelector('[data-draft-status]');
    if (note) note.textContent = message;
  }

  async function saveDraftNow(form, key = activeDraftKey) {
    if (restoring) return false;
    const values = {};
    TEXT_FIELDS.forEach(name => {
      const control = form.elements.namedItem(name);
      values[name] = control?.value || '';
    });
    const selectedFile = form.elements.namedItem('attachment')?.files?.[0] || pendingFile || null;
    const draft = {
      version: 1,
      savedAt: new Date().toISOString(),
      values,
      attachment: selectedFile || null
    };
    try {
      await writeDraft(draft, key);
      showDraftStatus(form, 'حُفظت المسودة على هذا الجهاز. ستبقى حتى إرسالها بنجاح أو مسحها.');
      return true;
    } catch {
      showDraftStatus(form, 'تعذر حفظ المسودة محلياً على هذا الجهاز. أبقِ الصفحة مفتوحة حتى إرسال الطلب.');
      return false;
    }
  }

  function queueDraftSave(form) {
    if (restoring) return;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => { void saveDraftNow(form); }, 420);
  }

  async function restoreDraft(form, key = activeDraftKey) {
    try {
      const draft = await readDraft(key);
      if (!draft || draft.version !== 1 || !draft.values) return;
      restoring = true;
      TEXT_FIELDS.forEach(name => {
        const control = form.elements.namedItem(name);
        if (control && typeof draft.values[name] === 'string') control.value = draft.values[name];
      });
      const fileInput = form.elements.namedItem('attachment');
      if (fileInput && draft.attachment instanceof Blob) {
        try {
          const file = draft.attachment instanceof File
            ? draft.attachment
            : new File([draft.attachment], 'hubaish-draft-media', { type: draft.attachment.type || 'application/octet-stream' });
          const transfer = new DataTransfer();
          transfer.items.add(file);
          fileInput.files = transfer.files;
          pendingFile = file;
          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
        } catch {
          showDraftStatus(form, 'تمت استعادة النصوص، لكن تعذرت استعادة الملف. اختره مرة أخرى.');
        }
      }
      const publishConsent = form.elements.namedItem('publishConsent');
      if (publishConsent) publishConsent.checked = false;
      updateMode(form);
      if (draft.attachmentPreserved === false) showDraftStatus(form, 'استُعيدت النصوص. اختر الملف مرة أخرى؛ لا يدعم هذا الجهاز حفظ الملف محلياً.');
      else showDraftStatus(form, 'استُعيدت مسودتك السابقة من هذا الجهاز. راجعها وأكد حق النشر قبل الإرسال.');
    } catch {
      // Older devices may not expose IndexedDB or DataTransfer file restoration.
    } finally {
      restoring = false;
    }
  }

  function initPhotoContributionFix() {
    const form = document.getElementById('photoContributionForm');
    if (!form || form.dataset.fixReady === '1') return;
    form.dataset.fixReady = '1';
    const mediaType = form.querySelector('[name="mediaType"]');
    const fileInput = form.querySelector('[name="attachment"]');
    const fileLabel = form.querySelector('.file-pick');
    const fileHint = fileLabel?.querySelector('.file-pick-name');
    const submit = form.querySelector('button[type="submit"]');
    const draftNote = form.querySelector('[data-draft-status]');
    if (draftNote) draftNote.textContent = '';

    updateMode(form);
    window.HubaishPhotoContributionDraft = Object.freeze({
      saveNow: candidate => candidate === form ? saveDraftNow(form) : Promise.resolve(false),
      beginMemoryHandoff: async candidate => {
        if (candidate !== form) return null;
        window.clearTimeout(saveTimer);
        const previousKey = activeDraftKey;
        const stagingKey = 'photo-contribution-memory-staging';
        activeDraftKey = stagingKey;
        await removeDraft(stagingKey);
        return Object.freeze({
          cancel: async () => {
            if (activeDraftKey !== stagingKey) return false;
            window.clearTimeout(saveTimer);
            await removeDraft(stagingKey);
            form.reset();
            activeDraftKey = previousKey;
            form.dataset.memoryFrameTransferred = 'false';
            await restoreDraft(form, previousKey);
            return true;
          },
          finish: async () => {
            if (activeDraftKey === stagingKey) activeDraftKey = previousKey;
            await removeDraft(stagingKey);
            return true;
          }
        });
      }
    });
    mediaType?.addEventListener('change', () => {
      if (fileInput?.files?.length) {
        try { fileInput.value = ''; } catch {}
        pendingFile = null;
        fileLabel?.classList.remove('has-file');
        if (fileHint) fileHint.textContent = mediaType.value === 'video' ? 'لم يتم اختيار فيديو بعد' : 'لم يتم اختيار صورة بعد';
      }
      fileInput?.parentElement?.querySelector(':scope > .image-compression-preview')?.remove();
      updateMode(form);
      queueDraftSave(form);
    });

    form.addEventListener('input', () => queueDraftSave(form));
    form.addEventListener('change', event => {
      if (event.target === fileInput) {
        const selected = fileInput.files?.[0] || null;
        if (!selected) {
          pendingFile = null;
          fileLabel?.classList.remove('has-file');
          queueDraftSave(form);
          return;
        }
        const isVideo = mediaType?.value === 'video';
        const allowed = isVideo
          ? ['video/mp4', 'video/webm'].includes(selected.type)
          : ['image/jpeg', 'image/png', 'image/webp'].includes(selected.type);
        const maximum = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_SOURCE_BYTES;
        if (!allowed) {
          fileInput.value = '';
          showDraftStatus(form, isVideo ? 'اختر فيديو MP4 أو WebM.' : 'اختر صورة JPEG أو PNG أو WebP.');
          return;
        }
        if (selected.size > maximum) {
          fileInput.value = '';
          showDraftStatus(form, isVideo ? 'يتجاوز الفيديو 20 ميغابايت.' : 'حجم الصورة الأصلية أكبر من 16 ميغابايت. اختر صورة أصغر.');
          return;
        }
        pendingFile = selected;
        fileLabel?.classList.add('has-file');
        if (fileHint) fileHint.textContent = selected.name;
        showDraftStatus(form, 'تم التحقق من الملف. يجري تجهيز المعاينة.');
        queueDraftSave(form);
      } else {
        queueDraftSave(form);
      }
    });

    form.addEventListener('reset', () => {
      const resetDraftKey = activeDraftKey;
      pendingFile = null;
      window.setTimeout(() => {
        updateMode(form);
        if (form.dataset.submissionSucceeded === 'true') {
          form.dataset.submissionSucceeded = 'false';
          const completedKey = form.dataset.completedDraftKey || resetDraftKey;
          delete form.dataset.completedDraftKey;
          removeDraft(completedKey).catch(() => {});
          return;
        }
        const preview = form.querySelector('.heritage-frame-preview');
        const status = preview?.querySelector('[data-heritage-frame-status]');
        if (status) status.textContent = mediaType?.value === 'video' ? 'اختر فيديو لعرض معاينته.' : 'اختر صورة لعرض البرواز التراثي.';
        removeDraft(resetDraftKey).catch(() => {});
        showDraftStatus(form, '');
      }, 0);
    });

    form.addEventListener('hubaish:submission-complete', () => {
      window.clearTimeout(saveTimer);
      form.dataset.submissionSucceeded = 'true';
      form.dataset.completedDraftKey = activeDraftKey;
      removeDraft(activeDraftKey).catch(() => {});
      if (activeDraftKey === 'photo-contribution-memory-staging') activeDraftKey = DRAFT_KEY;
      showDraftStatus(form, 'تم إرسال المساهمة للمراجعة ومسح المسودة المحلية.');
      pendingFile = null;
      fileLabel?.classList.remove('has-file');
    });

    void restoreDraft(form);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPhotoContributionFix, { once: true });
  } else {
    initPhotoContributionFix();
  }
})();