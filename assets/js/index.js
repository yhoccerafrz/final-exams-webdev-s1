/**
 * Initializes the audio consent modal shown on page load.
 * "Yes, play it": plays BGM and dismisses.
 * "Nah, I'd win (muted)": dismisses without playing.
 */
function initAudioConsent() {
  const overlay = document.getElementById('audio-consent');
  const bgm = document.getElementById('bgm');
  if (!overlay || !bgm) return;

  const btnYes = document.getElementById('consent-yes');
  const btnNo = document.getElementById('consent-no');

  btnYes?.addEventListener('click', () => {
    bgmConsented = true;
    bgm.play().catch(() => {});
    dismissModal(overlay);
  });

  btnNo?.addEventListener('click', () => {
    dismissModal(overlay);
  });

  /**
   * Fades out and removes the modal overlay.
   * @param {HTMLElement} el — the overlay element
   */
  function dismissModal(el) {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    el.addEventListener('transitionend', () => el.remove(), { once: true });
  }
}

/** @type {?HTMLAudioElement} */
let audioEl = null;

/** Progress ring circumference (2π × 24) */
const RING_CIRCUMFERENCE = 150.8;

/** Whether the user consented to background music */
let bgmConsented = false;

/** Whether the video is currently responsible for pausing the BGM */
let bgmAutoPausedByVideo = false;

/**
 * Initializes the custom audio player.
 * Manages play/pause, ring progress, seek, volume, time display.
 */
function initAudioPlayer() {
  audioEl = document.getElementById('bgm');
  if (!audioEl) return;

  const ring = document.getElementById('progress-ring');
  const seekSlider = document.getElementById('seek-slider');
  const volumeSlider = document.getElementById('volume-slider');
  const timeCur = document.getElementById('time-current');
  const timeDur = document.getElementById('time-duration');
  const btnPlay = document.getElementById('audio-play');
  const playIcon = document.getElementById('audio-play-icon');
  const btnClose = document.getElementById('audio-close');

  if (ring) ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

  if (volumeSlider)
    volumeSlider.value = String(Math.round(audioEl.volume * 100));

  // play / pause toggle
  btnPlay?.addEventListener('click', () => {
    if (audioEl?.paused) {
      audioEl.play().catch(() => {});
    } else {
      audioEl?.pause();
    }
  });

  // update play icon
  audioEl.addEventListener('play', () => {
    if (playIcon)
      playIcon.innerHTML =
        '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
  });

  audioEl.addEventListener('pause', () => {
    if (playIcon)
      playIcon.innerHTML =
        '<polygon points="6 4 19 12 6 20 6 4" fill="currentColor"/>';
  });

  // timeupdate: ring progress + seek slider + time display
  audioEl.addEventListener('timeupdate', () => {
    if (!audioEl) return;
    const /** @type {number} */ pct = audioEl.duration
        ? audioEl.currentTime / audioEl.duration
        : 0;
    const offset = RING_CIRCUMFERENCE - pct * RING_CIRCUMFERENCE;
    if (ring) ring.style.strokeDashoffset = String(offset);
    if (seekSlider) seekSlider.value = String(pct * 100);

    if (timeCur) timeCur.textContent = formatTime(audioEl.currentTime);
  });

  // loadedmetadata: duration display
  audioEl.addEventListener('loadedmetadata', () => {
    if (timeDur && audioEl) timeDur.textContent = formatTime(audioEl.duration);
    if (timeCur) timeCur.textContent = '0:00';
  });

  // seek slider
  seekSlider?.addEventListener('input', () => {
    if (!audioEl) return;
    const /** @type {number} */ pct = Number(seekSlider.value) / 100;
    audioEl.currentTime = pct * (audioEl.duration || 0);
  });

  // volume slider
  volumeSlider?.addEventListener('input', () => {
    if (audioEl) audioEl.volume = Number(volumeSlider.value) / 100;
  });

  // close button: pause audio
  btnClose?.addEventListener('click', () => {
    audioEl?.pause();
  });

  // hover: mini fades out, expanded shows via CSS group-hover
}

/**
 * Formats seconds to `M:SS` string.
 * @param {number} sec — time in seconds
 * @returns {string}
 */
function formatTime(sec) {
  if (!isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Sets up an IntersectionObserver to highlight the current ToC entry.
 */
function initScrollSpy() {
  const links = document.querySelectorAll('#toc a');
  const sections = document.querySelectorAll('section[id]');

  if (links.length === 0 || sections.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = entry.target.id;
        for (const link of links) {
          const span = link.querySelector('span');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
            if (span) span.style.background = 'var(--color-primary)';
          } else {
            link.classList.remove('active');
            if (span) span.style.background = 'transparent';
          }
        }
      }
    },
    { rootMargin: '-80px 0px -60% 0px', threshold: 0 },
  );

  for (const section of sections) {
    observer.observe(section);
  }
}

/**
 * Enables smooth scrolling when clicking ToC links.
 */
function initSmoothScroll() {
  const links = document.querySelectorAll('#toc a');
  for (const link of links) {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href');
      if (!href) return;
      const target = document.querySelector(href);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}
/**

 * Pauses BGM when the tutorial video plays, resumes when video pauses.
 * Only takes effect when the user opted into BGM at the consent modal.
 */
function initVideoAudioSync() {
  const video = document.querySelector('article video');
  const bgm = document.getElementById('bgm');
  if (!video || !bgm) return;

  video.addEventListener('play', () => {
    if (!bgmConsented) return;
    if (bgm.paused) return;
    if (bgmAutoPausedByVideo) return;

    bgm.pause();
    bgmAutoPausedByVideo = true;
  });

  video.addEventListener('pause', () => {
    if (!bgmAutoPausedByVideo) return;

    bgm.play().catch(() => {});
    bgmAutoPausedByVideo = false;
  });
}

/**
 * Handles the comment form: validates, prepends a new comment card,
 * shows a toast, and resets the form.
 */
function initCommentForm() {
  const form = document.getElementById('comment-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nameInput = document.getElementById('comment-name');
    const bodyInput = document.getElementById('comment-body');
    const emailInput = document.getElementById('comment-email');

    const name = nameInput?.value.trim() || '';
    const body = bodyInput?.value.trim() || '';
    const initials = name
      ? name
          .split(' ')
          .map((s) => s.charAt(0).toUpperCase())
          .slice(0, 2)
          .join('')
      : 'AN';

    if (!name || !body) return;

    const list = document.getElementById('comment-list');
    if (!list) return;

    const card = document.createElement('div');

    card.className =
      'flex gap-3 bg-surface-container-lowest rounded-lg px-6 py-3 shadow-[0_4px_24px_rgba(133,83,0,0.04)] animate-slide-up';

    card.innerHTML = `
      <div class="w-9 h-9 rounded-full bg-primary-container flex items-center justify-center text-xs font-bold text-on-primary-container shrink-0">${escapeHTML(initials)}</div>
      <div class="flex flex-col gap-1 flex-1">
        <div class="flex items-center gap-2">
          <span class="text-base font-semibold">${escapeHTML(name)}</span>
          <span class="text-xs text-outline">Just now</span>
        </div>
        <p class="text-base leading-6 text-on-surface-variant m-0">${escapeHTML(body)}</p>
      </div>
    `;

    list.prepend(card);
    updateCommentCount();
    showToast('Comment posted!');

    form.reset();
  });
}

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/**
 * Updates the comment count badge in the section heading.
 */
function updateCommentCount() {
  const list = document.getElementById('comment-list');
  if (!list) return;
  const count = list.querySelectorAll(':scope > div').length;
  const badge = document.querySelector(
    '#comments .flex.items-center.gap-3 span.rounded-full',
  );
  if (badge) badge.textContent = String(count);
}

/**
 * Displays a temporary toast notification.
 * @param {string} msg — message to show
 */
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.opacity = '1';
  el.style.pointerEvents = 'auto';
  el.style.animation = 'toast-in 0.4s ease-out';

  setTimeout(() => {
    el.style.animation = 'toast-out 0.3s ease-in forwards';
    el.addEventListener(
      'animationend',
      () => {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        el.style.animation = '';
      },
      { once: true },
    );
  }, 2200);
}

document.addEventListener('DOMContentLoaded', () => {
  initAudioConsent();
  initAudioPlayer();
  initVideoAudioSync();
  initScrollSpy();
  initSmoothScroll();
  initCommentForm();
});
