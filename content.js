(() => {
  const RATE_KEY = 'spool-rate';
  const MIN_WIDTH = 200; // ignore thumbnails and small previews
  const TIME_WIDTH = 88; // same as .spool-time in content.css

  let rate = localStorage.getItem(RATE_KEY) === '2' ? 2 : 1;
  let video = null;
  let dragging = false;
  let shown = false; // the bar is faded out until the mouse is on it
  let frame = 0;

  // One bar for the whole page. It moves to whichever video is playing.
  const bar = document.createElement('div');
  const track = document.createElement('div');
  const line = document.createElement('div');
  const fill = document.createElement('div');
  const time = document.createElement('div');
  const button = document.createElement('button');
  const label = document.createElement('span'); // moves on hover, see content.css
  bar.className = 'spool-bar';
  track.className = 'spool-track';
  line.className = 'spool-line';
  fill.className = 'spool-fill';
  time.className = 'spool-time';
  button.className = 'spool-button spool-rate';
  button.type = 'button';
  button.append(label);
  line.append(fill);
  track.append(line);
  bar.append(track, button, time);

  function paint(progress) {
    const p = Number.isFinite(progress) ? progress : 0;
    fill.style.transform = `scaleX(${p})`;
  }

  function tick() {
    frame = 0;
    if (!shown || !bar.isConnected) return;
    if (!dragging) paint(video.currentTime / video.duration);
    if (!video.paused) frame = requestAnimationFrame(tick);
  }

  function wake() {
    shown = true;
    if (!frame) tick();
  }

  function otherRate() {
    return rate === 1 ? 2 : 1;
  }

  // On hover the button previews the speed a click would switch to.
  function showRate(value) {
    label.textContent = `${value}x`;
    button.classList.toggle('spool-fast', value === 2);
    button.setAttribute('aria-label', `Playback speed ${rate}x`);
  }

  // Instagram stacks click layers on top of the video, so the bar has to sit
  // above them: use the outermost element that is still the same box as the
  // video, without reaching a scroller or an element holding other videos.
  function findHost(v) {
    const box = v.getBoundingClientRect();
    let host = v.parentElement;
    for (let el = host; el && el !== document.body; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      const sameBox =
        Math.abs(r.width - box.width) < 2 && Math.abs(r.height - box.height) < 2;
      if (!sameBox || el.querySelectorAll('video').length > 1) break;
      if (/auto|scroll/.test(getComputedStyle(el).overflowY)) break;
      host = el;
    }
    return host;
  }

  function onPlay({ target }) {
    if (!(target instanceof HTMLVideoElement)) return;
    if (target.offsetWidth < MIN_WIDTH) return;
    if (location.pathname.startsWith('/stories/')) return; // has its own bar

    target.playbackRate = rate;
    if (target !== video || !bar.isConnected) {
      const host = findHost(target);
      if (!host) return;
      if (getComputedStyle(host).position === 'static') {
        host.style.position = 'relative';
      }
      video = target;
      dragging = false;
      shown = false;
      hideTime();
      showRate(rate);
      // Instagram's sound icon looks different outside the Reels page.
      bar.classList.toggle('spool-feed', !location.pathname.startsWith('/reels/'));
      host.append(bar);
    }
    if (!frame) tick();
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function progressAt(event) {
    const r = line.getBoundingClientRect();
    return clamp((event.clientX - r.left) / r.width, 0, 1);
  }

  function formatTime(seconds) {
    const s = Math.floor(seconds);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // Shows the time under the cursor, which is where a click would land.
  function showTime(event) {
    if (!Number.isFinite(video.duration)) return;
    const r = track.getBoundingClientRect();
    const x = clamp(event.clientX - r.left - TIME_WIDTH / 2, 0, r.width - TIME_WIDTH);
    const at = progressAt(event) * video.duration;
    time.textContent = `${formatTime(at)} / ${formatTime(video.duration)}`;
    time.style.transform = `translateX(${x}px)`;
    time.classList.add('spool-show');
  }

  function hideTime() {
    time.classList.remove('spool-show');
  }

  function seek(event, force) {
    const p = progressAt(event);
    paint(p);
    // While dragging, wait for the previous seek so requests don't pile up.
    if (Number.isFinite(video.duration) && (force || !video.seeking)) {
      video.currentTime = p * video.duration;
    }
  }

  // Only animate the progress while the bar can be seen.
  bar.addEventListener('pointerover', wake);
  bar.addEventListener('pointermove', wake);
  track.addEventListener('transitionend', (e) => {
    if (e.target !== track || e.propertyName !== 'opacity') return;
    if (getComputedStyle(track).opacity === '0') shown = false;
  });

  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    track.setPointerCapture(e.pointerId);
    seek(e, true);
  });
  track.addEventListener('pointermove', (e) => {
    showTime(e);
    if (dragging) seek(e, false);
  });
  // While dragging, this only fires once the mouse button is released.
  track.addEventListener('pointerleave', hideTime);
  track.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    seek(e, true);
    dragging = false;
  });
  track.addEventListener('pointercancel', () => {
    dragging = false;
  });

  button.addEventListener('pointerenter', () => showRate(otherRate()));
  button.addEventListener('pointerleave', () => showRate(rate));
  button.addEventListener('click', () => {
    rate = otherRate();
    localStorage.setItem(RATE_KEY, rate);
    video.playbackRate = rate;
    showRate(rate);
  });

  // Keep clicks on the bar from also pausing the reel or opening the post.
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick']) {
    bar.addEventListener(type, (e) => {
      e.stopPropagation();
      // On mousedown this also leaves keyboard focus with Instagram.
      if (type === 'mousedown' || type === 'click') e.preventDefault();
    });
  }

  showRate(rate);

  // Media events don't bubble, but they can be captured from the document.
  document.addEventListener('play', onPlay, true);
  document.addEventListener('playing', onPlay, true);
})();
