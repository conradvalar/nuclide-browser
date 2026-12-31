# Isotope of the Day: browser homepage

A static, offline page. Each load shows a random nuclide from 2,154: all 244 stable ones, plus every radioactive nuclide with t½ ≥ 1 s.

```
index.html          the page
assets/style.css    dark neon theme (orange / purple / teal)
assets/app.js       rendering: tile, N–Z chart, daughter grid, decay table, fission partner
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

## Data
IAEA Nuclear Data Section LiveChart API: ENSDF decay data, AME masses, U-235 thermal fission yields.
To refresh it, run `python tools/build_data.py`. Downloads are cached in `tools/cache/`; delete that folder to fetch everything again.
`--min-hl SECONDS` changes which radioactive nuclides go into the rotation.

Notes on what is shown:
- **Decay table**: for each decay mode (up to 3), the branching ratio, half-life, Jπ (parent → daughter ground state), the most intense α line or β branch (energy and absolute intensity per 100 decays), and the Q-value. Where ENSDF has no line data, the Q-value comes from the AME masses.
- **Fission partner**: the complementary fragment, where Z₁+Z₂ = 92 and A₁+A₂ = 236 − ν. The most likely ν is chosen by independent yield × P(ν). It only appears for binary-fission products (Z 24–68). Lighter products such as ³H come from ternary fission and get no partner.
