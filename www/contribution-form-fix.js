(function () {
  'use strict';
  function initPhotoContributionFix() {
    const form = document.getElementById('photoContributionForm');
    if (!form || form.dataset.fixReady === '1') return;
    form.dataset.fixReady = '1';
    const mediaType = form.querySelector('[name="mediaType"]');
    const fileInput = form.querySelector('[name="attachment"]');
    const videoUrl = form.querySelector('[name="videoUrl"]');
    const fileLabel = form.querySelector('.file-pick');
    const videoField = form.querySelector('.video-url-field');
    function updateMode() {
      const isVideo = mediaType?.value === 'video';
      form.classList.toggle('is-video', isVideo);
      if (fileInput) fileInput.accept = isVideo ? 'video/mp4,video/webm' : 'image/*';
      if (videoField) videoField.hidden = !isVideo;
      const studioButton = form.querySelector('.hubaish-file-button');
      if (studioButton) studioButton.textContent = isVideo ? 'اختر فيديو من الجهاز' : 'اختر صورة من الجهاز';
      if (fileLabel) {
        const button = fileLabel.querySelector('.file-pick-btn');
        const hint = fileLabel.querySelector('.file-pick-name');
        if (button) button.textContent = isVideo ? 'اختر فيديو من جهازك' : 'اختر صورة من جهازك';
        if (hint && !fileInput?.files?.length) hint.textContent = 'لم يتم اختيار ملف بعد';
      }
      if (videoUrl && !isVideo) videoUrl.value = '';
    }
    if (mediaType) mediaType.addEventListener('change', updateMode);
    if (fileInput) fileInput.addEventListener('change', () => {
      const hint = fileLabel?.querySelector('.file-pick-name');
      if (hint) hint.textContent = fileInput.files?.[0]?.name || 'لم يتم اختيار ملف بعد';
    });
    updateMode();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPhotoContributionFix);
  } else {
    initPhotoContributionFix();
  }
})();