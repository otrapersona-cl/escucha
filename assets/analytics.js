'use strict';

window.otrapersonaAnalytics = (() => {
  const destination = 'G-817VQBSRZZ';
  const enabled = location.origin === 'https://otrapersona-cl.github.io' &&
    location.pathname.startsWith('/escucha/');

  function gtag() { window.dataLayer.push(arguments); }

  if (enabled) {
    window.dataLayer = window.dataLayer || [];
    gtag('js', new Date());
    gtag('config', destination);
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + destination;
    document.head.append(tag);
  }

  function event(name, parameters = {}) {
    if (enabled) gtag('event', name, { ...parameters, send_to: destination });
  }

  function observePlayer(audio, tracks, duration) {
    let sample;
    let visit;

    function record(i, seconds, finished = false) {
      const track = tracks[i];
      const end = tracks[i + 1]?.start ?? duration();
      const length = end - track.start;
      if (visit?.index !== i) {
        visit = { index: i, seconds: 0, effective: false };
        event('track_start', { track_number: i + 1, track_title: track.title });
      }
      visit.seconds += seconds;
      const details = {
        track_number: i + 1,
        track_title: track.title,
        listened_seconds: Math.round(visit.seconds)
      };
      if (!visit.effective && visit.seconds >= Math.min(30, length / 2)) {
        visit.effective = true;
        event('track_engaged', details);
      }
      if (finished) {
        event('track_end', { ...details, completion_ratio: Math.min(100, Math.round(100 * visit.seconds / length)) });
        visit = undefined;
      }
    }

    function advance(from, to) {
      for (let i = 0; i < tracks.length; i++) {
        const end = tracks[i + 1]?.start ?? duration();
        const seconds = Math.min(end, to) - Math.max(tracks[i].start, from);
        if (seconds > 0) record(i, seconds, to >= end);
      }
    }

    function update() {
      if (audio.seeking) return;
      const position = audio.currentTime;
      const now = performance.now();
      const end = duration();
      if (sample && Number.isFinite(end)) {
        const budget = (now - sample.now) * sample.rate / 1000 + 0.35;
        const delta = position - sample.position;
        if (delta > 0 && delta <= budget) {
          advance(sample.position, position);
        } else if (delta < 0 && audio.loop && end - sample.position + position <= budget) {
          advance(sample.position, end);
          advance(0, position);
        } else if (delta !== 0) {
          visit = undefined;
        }
      }
      if (!audio.paused && !audio.ended) {
        let i = tracks.length - 1;
        while (i > 0 && tracks[i].start > position) i--;
        if (visit?.index !== i) record(i, 0);
        sample = { position, now, rate: audio.playbackRate };
      } else {
        sample = undefined;
      }
    }

    for (const name of ['playing', 'timeupdate', 'pause', 'ended', 'waiting', 'ratechange', 'seeked']) {
      audio.addEventListener(name, update);
    }
    audio.addEventListener('seeking', () => { sample = undefined; });
    audio.addEventListener('emptied', () => { sample = undefined; visit = undefined; });
  }

  return { event, observePlayer };
})();
