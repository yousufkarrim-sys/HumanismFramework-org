/* Humanism site music player.
   Browsers block sound until a visitor interacts with the page, so on the home page the song starts on the
   visitor's first click, tap or key press. A control stays on every page to pause, play or mute.
   Play or pause is remembered for the browsing session; mute is remembered for good. */
(function () {
  "use strict";
  var SRC = "downloads/Humanism-Grand-Vintage-Version.mp3";
  var KEY = "humanism_music_v2";
  var isHome = /(^|\/)(index\.html)?$/.test(location.pathname);
  var st = { state: null, t: 0 }, pref = { muted: false };
  try { var r1 = sessionStorage.getItem(KEY); if (r1) st = Object.assign(st, JSON.parse(r1)); } catch (e) {}
  try { var r2 = localStorage.getItem(KEY); if (r2) pref = Object.assign(pref, JSON.parse(r2)); } catch (e) {}
  function save() {
    try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) {}
  }

  var audio = new Audio();
  audio.preload = "none"; audio.src = SRC; audio.muted = !!pref.muted;
  var restored = false, failed = false;

  var box = document.createElement("div");
  box.className = "music"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Background song");
  box.innerHTML =
    '<span class="music-title">Humanism, the song</span>' +
    '<button type="button" id="mPlay" aria-label="Play the song">Play</button>' +
    '<button type="button" id="mMute" aria-label="Mute the song" aria-pressed="false">Mute</button>';
  var slot = document.getElementById("heroPlayer");
  if (slot) { slot.appendChild(box); box.classList.add("inline"); } else document.body.appendChild(box);
  var bPlay = box.querySelector("#mPlay"), bMute = box.querySelector("#mMute"), title = box.querySelector(".music-title");

  function paint() {
    var playing = !audio.paused;
    bPlay.textContent = playing ? "Pause" : "Play";
    bPlay.setAttribute("aria-label", playing ? "Pause the song" : "Play the song");
    bMute.textContent = audio.muted ? "Unmute" : "Mute";
    bMute.setAttribute("aria-pressed", String(audio.muted));
    bMute.setAttribute("aria-label", audio.muted ? "Unmute the song" : "Mute the song");
    box.classList.toggle("on", playing);
    title.textContent = failed ? "Song unavailable" : "Humanism, the song";
  }

  function seek() {
    if (!restored && st.t > 0 && audio.duration && st.t < audio.duration - 2) { try { audio.currentTime = st.t; } catch (e) {} }
    restored = true;
  }

  // audio.play() must be called straight from the click or key press (Safari and iPhones insist on this).
  function play() {
    st.state = "playing"; save();
    var p;
    try { p = audio.play(); } catch (e) { p = Promise.reject(e); }
    if (audio.readyState >= 1) seek(); else audio.addEventListener("loadedmetadata", seek, { once: true });
    paint();
    return p && p.then ? p.then(paint) : Promise.resolve();
  }
  function pause() { audio.pause(); st.state = "paused"; save(); paint(); }

  bPlay.addEventListener("click", function () { if (audio.paused) play().catch(paint); else pause(); });
  bMute.addEventListener("click", function () { audio.muted = !audio.muted; pref.muted = audio.muted; save(); paint(); });
  audio.addEventListener("play", paint); audio.addEventListener("pause", paint);
  audio.addEventListener("error", function () { failed = true; paint(); });
  audio.addEventListener("ended", function () { st.state = "paused"; st.t = 0; restored = false; save(); paint(); });
  setInterval(function () { if (!audio.paused) { st.t = audio.currentTime; save(); } }, 1000);
  window.addEventListener("pagehide", function () { if (!audio.paused) { st.t = audio.currentTime; save(); } });
  document.addEventListener("play", function (e) { if (e.target !== audio && e.target.tagName === "AUDIO" && !audio.paused) pause(); }, true);

  // Start on the first interaction anywhere on the page (clicks on the player itself are handled by its own buttons).
  function armFirstGesture() {
    function onFirst(e) {
      if (box.contains(e.target)) return;
      ["pointerdown", "keydown", "touchstart"].forEach(function (n) { document.removeEventListener(n, onFirst, true); });
      if (audio.paused) play().catch(paint);
    }
    ["pointerdown", "keydown", "touchstart"].forEach(function (n) { document.addEventListener(n, onFirst, true); });
  }

  if (st.state === "playing") {
    // Was already listening on a previous page: try to carry on; if the browser refuses, wait for a click.
    play().catch(function () { paint(); armFirstGesture(); });
  } else if (isHome && st.state === null) {
    armFirstGesture();
  }
  paint();
})();
