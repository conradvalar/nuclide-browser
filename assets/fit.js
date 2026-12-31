/* Full-screen scaling for homepage-fullscreen.html and wallpaper.html. Load after app.js.

   The page is laid out on a design canvas that matches the window's aspect ratio and is at least
   BASE_W x MIN_H canvas pixels, then the canvas is scaled to the window, so everything grows or shrinks
   together and nothing scrolls. Wider-than-16:10 screens get a wider canvas (more room per column);
   taller screens get a taller one.

   Wallpaper mode (<body class="fit wallpaper">) also shows a new nuclide every few minutes:
     - default 15 minutes, or ?rotate=MINUTES in the URL (0 turns rotation off)
     - in Wallpaper Engine, a user property named "rotationminutes" (slider or text) overrides it */
(() => {
  'use strict';
  const BASE_W = 1600, MIN_H = 1000;
  const main = document.querySelector('main');
  if (!main) return;

  function fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (!vw || !vh) return;
    const W = Math.max(BASE_W, MIN_H * vw / vh);   // canvas width
    const s = vw / W;                               // canvas -> screen scale
    main.style.width = `${W}px`;
    main.style.height = `${vh / s}px`;
    main.style.transform = `scale(${s})`;
  }
  fit();
  window.addEventListener('resize', fit);

  // footer hint names this page rather than index.html
  const footer = document.getElementById('footer');
  const page = location.pathname.split('/').pop();
  if (footer && page) footer.innerHTML = footer.innerHTML.replace('index.html#', `${page}#`);

  if (!document.body.classList.contains('wallpaper') || !window.IOTD) return;

  // ---- wallpaper: timed rotation -----------------------------------------------------------
  const pick = () => IOTD.pool[Math.floor(Math.random() * IOTD.pool.length)];
  let timer = null;
  function setRotation(minutes) {
    clearInterval(timer);
    timer = null;
    const m = Number(minutes);
    if (isFinite(m) && m > 0) timer = setInterval(() => IOTD.show(pick()), m * 60000);
  }
  const fromUrl = new URLSearchParams(location.search).get('rotate');
  setRotation(fromUrl != null ? fromUrl : 15);

  // Wallpaper Engine calls this with the wallpaper's user properties
  window.wallpaperPropertyListener = {
    applyUserProperties(props) {
      if (props.rotationminutes) setRotation(props.rotationminutes.value);
    },
  };

  // footer: no keyboard on a desktop background
  if (footer) {
    footer.textContent = footer.textContent.replace(/·\s*Press.*$/, '').trim() +
      ' · a new nuclide every few minutes · click squares to explore (if mouse input is on)';
  }
})();
