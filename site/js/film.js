// Interactive chapter markers & accessible playback controls for the 35-second Ronin intro film.
(function () {
  const video = document.getElementById('ronin-film');
  if (!video) return;

  const overlay = document.getElementById('film-play-overlay');
  const replayBtn = document.getElementById('film-replay');
  const muteBtn = document.getElementById('film-mute');
  const chapters = Array.from(document.querySelectorAll('.film-chap[data-time]'));

  function syncOverlay() {
    if (!overlay) return;
    const playing = !video.paused && !video.ended;
    overlay.classList.toggle('is-hidden', playing);
    overlay.setAttribute('aria-hidden', playing ? 'true' : 'false');
    overlay.tabIndex = playing ? -1 : 0;
  }

  function syncActiveChapter() {
    const t = video.currentTime || 0;
    let active = chapters[0];
    for (const btn of chapters) {
      if (t + 0.08 >= parseFloat(btn.dataset.time)) active = btn;
    }
    for (const btn of chapters) {
      const isAct = btn === active;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    }
  }

  function syncMute() {
    if (!muteBtn) return;
    muteBtn.textContent = video.muted ? 'Unmute' : 'Mute';
    muteBtn.setAttribute('aria-pressed', video.muted ? 'true' : 'false');
  }

  if (overlay) {
    overlay.addEventListener('click', () => {
      video.play().catch(() => {});
    });
  }

  for (const btn of chapters) {
    btn.addEventListener('click', () => {
      const target = parseFloat(btn.dataset.time) || 0;
      video.currentTime = target;
      syncActiveChapter();
      video.play().catch(() => {});
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      video.currentTime = 0;
      syncActiveChapter();
      video.play().catch(() => {});
    });
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      video.muted = !video.muted;
      syncMute();
    });
  }

  video.addEventListener('play', syncOverlay);
  video.addEventListener('pause', syncOverlay);
  video.addEventListener('ended', syncOverlay);
  video.addEventListener('timeupdate', syncActiveChapter);
  video.addEventListener('volumechange', syncMute);

  syncOverlay();
  syncActiveChapter();
  syncMute();
})();
