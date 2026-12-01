/* Humanism site music player.
   Browsers block sound until a visitor interacts with the page, so on the home page the song starts on the
   visitor's first click, tap or key press. A small control stays on every page to pause, play or mute.
   The choice is remembered, so the song carries on from the same spot as people move between pages. */
(function () {
  "use strict";
  var SRC = "downloads/Humanism-Grand-Vintage-Version.mp3";
  var KEY = "humanism_music_v1";
  var isHome = /(^|\/)(index\.html)?$/.test(location.pathname);
  var st = { state: null, t: 0, muted: false };
  try { var raw = localStorage.getItem(KEY); if (raw) st = Object.assign(st, JSON.parse(raw)); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  var audio = new Audio();
  audio.preload = "none"; audio.src = SRC; audio.muted = !!st.muted;
  var restored = false;

  var box = document.createElement("div");
  box.className = "music"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Background song");
  box.innerHTML =
    '<span class="music-title">Humanism, the song</span>' +
    '<button type="button" id="mPlay" aria-label="Play the song">Play</button>' +
    '<button type="button" id="mMute" aria-label="Mute the song" aria-pressed="false">Mute</button>';
  var slot = document.getElementById("heroPlayer");
  if (slot) { slot.appendChild(box); box.classList.add("inline"); } else document.body.appendChild(box);
  var bPlay = box.querySelector("#mPlay"), bMute = box.querySelector("#mMute");

  function paint() {
    var playing = !audio.paused;
    bPlay.textContent = playing ? "Pause" : "Play";
    bPlay.setAttribute("aria-label", playing ? "Pause the song" : "Play the song");
    bMute.textContent = audio.muted ? "Unmute" : "Mute";
    bMute.setAttribute("aria-pressed", String(audio.muted));
    bMute.setAttribute("aria-label", audio.muted ? "Unmute the song" : "Mute the song");
    box.classList.toggle("on", playing);
  }

  function seekThenPlay() {
    function go() {
      if (!restored && st.t > 0 && st.t < (audio.duration || 1e9) - 2) { try { audio.currentTime = st.t; } catch (e) {} }
      restored = true;
      var p = audio.play();
      if (p && p.then) return p;
      return Promise.resolve();
    }
    if (audio.readyState >= 1) return go();
    return new Promise(function (res, rej) {
      audio.addEventListener("loadedmetadata", function () { go().then(res, rej); }, { once: true });
      audio.load();
    });
  }

  function play() { st.state = "playing"; save(); return seekThenPlay().then(paint, function () { paint(); }); }
  function pause() { audio.pause(); st.state = "paused"; save(); paint(); }

  bPlay.addEventListener("click", function () { if (audio.paused) play(); else pause(); });
  bMute.addEventListener("click", function () { audio.muted = !audio.muted; st.muted = audio.muted; save(); paint(); });
  audio.addEventListener("play", paint); audio.addEventListener("pause", paint);
  audio.addEventListener("ended", function () { st.state = "paused"; st.t = 0; restored = false; save(); paint(); });
  setInterval(function () { if (!audio.paused) { st.t = audio.currentTime; save(); } }, 1000);
  window.addEventListener("pagehide", function () { if (!audio.paused) { st.t = audio.currentTime; save(); } });

  document.addEventListener("play", function (e) { if (e.target !== audio && e.target.tagName === "AUDIO" && !audio.paused) pause(); }, true);

  // Start on the first interaction anywhere on the page (ignoring clicks on the player itself).
  function armFirstGesture() {
    function onFirst(e) {
      if (box.contains(e.target)) return;
      ["pointerdown", "keydown"].forEach(function (n) { document.removeEventListener(n, onFirst, true); });
      if (audio.paused) play();
    }
    ["pointerdown", "keydown"].forEach(function (n) { document.addEventListener(n, onFirst, true); });
  }

  if (st.state === "playing") {
    // Visitor was already listening on a previous page: resume, or wait for a gesture if the browser refuses.
    seekThenPlay().then(paint, function () { paint(); armFirstGesture(); });
  } else if (isHome && st.state === null) {
    armFirstGesture();
  }
  paint();
})();
