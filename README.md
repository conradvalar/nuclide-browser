# Isotope of the Day: browser homepage

A static, offline page. Each load shows a random nuclide from 2,154: all 244 stable ones, plus every radioactive nuclide with t½ ≥ 1 s.

```
index.html                 the page (scrolls on smaller screens)
homepage-fullscreen.html   same page scaled to fill the window, never scrolls
wallpaper.html             full-screen desktop background for Wallpaper Engine
assets/style.css           dark neon theme (orange / purple / teal)
assets/app.js              rendering: tile, N–Z chart, daughter grid, decay table, fission partner
assets/fit.css, fit.js     full-screen layout and scaling (+ wallpaper rotation)
data/nuclides.js    all nuclear data (~800 KB), loaded with a <script> tag so file:// works
tools/build_data.py regenerates data/nuclides.js from the IAEA API (needs internet once)
```

## Use as your homepage
Set the browser's homepage / new-tab page to
`file:///C:/Users/ConradBuck/Documents/valar-git-projects/browser_homepage/index.html`
(Edge: Settings → Start, home, and new tabs. Chrome: Settings → On startup / Appearance → Show home button.
Chrome and Edge can't point the *new-tab* page at a local file without an extension, but the homepage and startup page work.)

- Refresh, click **↻ Another**, or press **R** for a new nuclide.
- Click any square (stable nuclide, daughter, fission partner, isotope tile) to jump to it.
- `index.html#Cs-137` (or `#137Cs`, `#55-82`) opens a specific nuclide once.

For a page that always fits the screen with no scrolling, use `homepage-fullscreen.html` instead of `index.html`.
It lays everything out on a canvas matching the window's shape and scales it as a whole, so text and charts
grow on big monitors and shrink on small ones.

## Use as a Wallpaper Engine background
`wallpaper.html` is the full-screen layout without the search box (a wallpaper gets no keyboard input).
It shows a new nuclide every 15 minutes.

1. In Wallpaper Engine open the **Wallpaper Editor** → **Create Wallpaper** and pick `wallpaper.html`.
   Keep `assets/` and `data/` next to it: the page loads them by relative path.
2. Optional: change the interval. Add a user property with the key `rotationminutes` (a slider or text field, in minutes; 0 = never rotate),
   or open the page as `wallpaper.html?rotate=5`.
3. Clicking squares and the magnifier work if Wallpaper Engine passes mouse input to the wallpaper.

## Data
IAEA Nuclear Data Section LiveChart API: ENSDF decay data, AME masses, U-235 thermal fission yields.
To refresh it, run `python tools/build_data.py`. Downloads are cached in `tools/cache/`; delete that folder to fetch everything again.
`--min-hl SECONDS` changes which radioactive nuclides go into the rotation.

Notes on what is shown:
- **Decay table**: for each decay mode (up to 3), the branching ratio, half-life, Jπ (parent → daughter ground state), the most intense α line or β branch (energy and absolute intensity per 100 decays), and the Q-value. Where ENSDF has no line data, the Q-value comes from the AME masses.
- **γ spectrum** (Properties card): a simulated spectrum from a strong point source in front of a ~40 % coaxial HPGe detector, on a log scale. It is built from the nuclide's own ENSDF lines: up to 12 gammas ≥ 0.01 %, the 511 keV annihilation line of β⁺ emitters, and K/L X-rays above 10 keV. The model gives each line a Gaussian photopeak (FWHM ≈ 1.8 keV at 1332 keV), a Klein–Nishina Compton continuum with a rounded Compton edge, multiple-scatter fill, a backscatter bump and escape peaks above 1022 keV, then adds counting noise. Daughters in equilibrium (for example the Bi-214 lines over Ra-226) are not added. Pure β⁻ emitters show only bremsstrahlung up to the endpoint.
- **Fission partner**: the complementary fragment, where Z₁+Z₂ = 92 and A₁+A₂ = 236 − ν. The most likely ν is chosen by independent yield × P(ν). It only appears for binary-fission products (Z 24–68). Lighter products such as ³H come from ternary fission and get no partner.
