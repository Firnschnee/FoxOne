---
layout: default
title: Customisation
---

# Customisation
---
> Looking for the **squared corners** look on windows 11? [This way!](https://github.com/rich-ayr/win11-toggle-rounded-corners)

> Want FoxOne with genuine Windows 11 Mica transparency? Two themes build on it for that: Wintego's fork [Firefox-transparent-theme](https://github.com/Wintego/Firefox-transparent-theme) and snkiz's [FoxMica](https://github.com/snkiz/FoxMica).


---
All configuration lives in the `:root` block at the top of `userChrome.css`. It is grouped by where a setting acts: palette, look, tab bar, nav bar and URL bar, bookmarks bar, find bar, window controls and other. Sizes, offsets and delays follow in an [Advanced](#advanced) part in the same order. This page follows the same order.

### Color Palette

| Variable | Default | Description |
|---|---|---|
| `--uc-color-base` | `#282828` | Main background (toolbar, frame, panels, context menus) |
| `--uc-color-surface` | `#3c3836` | Secondary tone (borders, separators, focused URL field) |
| `--uc-color-accent` | `#fabd2f` | Accent color (active tab, focus ring) |
| `--uc-color-text` | `#FFFFFF` | Primary text |
| `--uc-color-hover` | `#7c6f64` | Hover / highlight backgrounds |

These five drive the dark colour scheme. A light scheme (about:addons → Themes → Light, or System on a light OS) swaps in a second set with the same roles, Gruvbox Light by default. Its accent is a darker amber, because FoxOne uses the accent as a text colour and bright amber is unreadable on a light ground.

| Variable | Default | Description |
|---|---|---|
| `--uc-light-color-base` | `#fbf1c7` | Main background, light scheme |
| `--uc-light-color-surface` | `#ebdbb2` | Secondary tone, light scheme |
| `--uc-light-color-accent` | `#b57614` | Accent color, light scheme |
| `--uc-light-color-text` | `#3c3836` | Primary text, light scheme |
| `--uc-light-color-hover` | `#bdae93` | Hover / highlight backgrounds, light scheme |

The tab hover colour sits outside the two sets, one value per scheme:

| Variable | Default | Description |
|---|---|---|
| `--uc-tab-hover-text` | `#ffda85` | Inactive tab title color on hover |
| `--uc-light-tab-hover-text` | `#855d22` | Inactive tab title color on hover, light scheme |

The sidebar search boxes have a field ground of their own, a shade off base. Neither value can be worked out from base, so it is a pair too:

| Variable | Default | Description |
|---|---|---|
| `--uc-color-field` | `#1f1f1f` | Sidebar search box ground |
| `--uc-light-color-field` | `#f9f5d7` | Sidebar search box ground, light scheme |

Retheming takes more than these twelve values:

* **`userContent.css` carries its own copy of both sets** in its PALETTE block. It styles the about: pages (settings, add-ons, the new tab page and the rest), and it cannot read `userChrome.css`'s variables. Change the values there too, or those pages stay Gruvbox. The block also holds the base colour a second time as `--uc-blank-filter`, see [Blank pages](#blank-pages-usercontentcss).
* **The tab hover colour is separate:** `--uc-tab-hover-text` and `--uc-light-tab-hover-text`, in the table right above.
* **The sidebar search boxes take the field pair,** `--uc-color-field` and `--uc-light-color-field`, in the table right above. The sidebar, Library and edit-bookmark rows follow the palette on their own.

### Rounded corners

| Variable | Default | Description |
|---|---|---|
| `--uc-rounded` | `0` | Rounded corners (`0` = FoxOne's square edges, `1` = every squared surface takes `--uc-border-radius`) |

FoxOne is square by default. Set `--uc-rounded: 1` if you want FoxOne's layout with the corners the rest of Windows 11 (and stock Firefox) has:

```css
--uc-rounded: 1;
```

Every surface FoxOne squares then takes `--uc-border-radius` (`8px`), and the rows inside those surfaces take half of it (`4px`). That is the same pair Firefox ships in its own design tokens, so the result reads like stock Firefox rather than like a theme with one radius painted over everything: arrow panels, context menus and their rows, the URL field and its breakout box, tabs, find bar, status panel and split-view footer.

Change the radius itself with `--uc-border-radius` (see [Advanced](#advanced)); `--uc-rounded` only decides whether it is applied or zeroed.

The in-content pages (`about:preferences`, `about:addons`, `about:logins` and the rest of `about:`) are styled by `userContent.css`, which cannot read `userChrome.css`'s variables. Its CONFIG block carries the same two variables; set `--uc-rounded: 1` there as well and the cards, rows, buttons, fields, dropdowns, message bars and the category nav on those pages follow. The pages use one radius (`--uc-border-radius`) for everything rather than the three stock Firefox runs there, so they share one shape language with the chrome.

What it deliberately does not touch:

* **Layout.** The content area and the frames around toolbox, sidebar and browser stay square. Firefox only rounds those because it insets them by 4px first; FoxOne is edge-to-edge, and rounding them without the inset cuts notches into the page and alongside the sidebar. That is a layout change, not a corner.
* **The URL bar's internals.** Row hover, icon chips and result buttons stay square, and are invisible either way since FoxOne draws them without a background. Only the painted shell rounds.
* **How popups are drawn.** FoxOne draws its popups itself rather than using the Windows 11 Mica backdrop, which is what keeps the palette Gruvbox instead of system-tinted. That path also gives the corners proper antialiasing, so no radius here renders as a staircase.

### Tab Bar

| Variable | Default | Description |
|---|---|---|
| `--uc-show-all-tabs-button` | `0` | All-tabs button (`0` = hidden, `1` = visible) |
| `--uc-hide-extension-icons` | `1` | Hide pinned toolbar extension icons, reveal them on hamburger hover (`1` = hide + hover-reveal, `0` = always show) |
| `--uc-show-loading-progress` | `0` | Loading progress bar on the active tab while a page loads (`1` = show, `0` = hide) |

### Nav Bar and URL Bar

| Variable | Default | Description |
|---|---|---|
| `--uc-autohide-nav-buttons` | `0` | Back, Forward, Reload and the VPN button (`0` = always visible, `1` = auto-hide, revealed by hovering the nav bar, and a button reached with the keyboard reveals itself, `3` = hidden completely, for mouse-button and shortcut users). `2` from 4.0 still works and means the same as `1` |
| `--uc-hide-disabled-nav-buttons` | `0` | Back/Forward while there's nowhere to go (`0` = dimmed, `1` = hidden) |
| `--uc-hide-urlbar-buttons` | `0` | Hide URL-bar clutter icons – shield (tracking protection), reader mode, translations, bookmark star, add-to-taskbar (`1` = hide all, `0` = default reveal). By default reader mode, translations, add-to-taskbar and add-on icons appear only while you rest on the bookmark star, the permissions icon only on the shield next to it, and auto-hidden navigation buttons don't move while you rest on the star or the shield (hidden ones stay hidden, revealed ones stay revealed) |

### Bookmarks Bar

| Variable | Default | Description |
|---|---|---|
| `--uc-dynamic-bookmarks` | `1` | Bookmarks bar as an overlay that reveals on hovering the URL field (not its icons) instead of a permanent row (`1` = dynamic, `0` = static row on its own line). Needs Firefox' bookmarks toolbar set to "Always show" |
| `--uc-dynamic-bookmarks-newtab` | `1` | Keep the bar revealed on fresh tabs (new tab, home) without hovering (`1` = show on fresh tabs, `0` = hover only). No effect while `--uc-dynamic-bookmarks` is `0` |

The dynamic bookmarks bar is adapted from [LittleFox](https://github.com/biglavis/LittleFox) (MIT).

Since 3.5 it is on by default. Set Firefox' bookmarks toolbar to **Always show** (right-click the toolbar area → *Bookmarks Toolbar* → *Always Show*) and it hides itself until you reach for the URL bar, giving the line back to the page. Since 3.5.2 a fresh tab keeps the bar visible until you navigate, so a new tab lands you straight on your bookmarks. Set `--uc-dynamic-bookmarks: 0` for the previous behaviour, a permanent row below the toolbar, or `--uc-dynamic-bookmarks-newtab: 0` to keep fresh tabs hover-only.

On macOS the bar collapses when you right-click a bookmark, because the native context menu is drawn outside of what CSS can see. Set `widget.macos.native-context-menus` to `false` in `about:config` to use Firefox' own menus, and the bar stays open.

### Find Bar

| Variable | Default | Description |
|---|---|---|
| `--show-highlight-all` | `1` | Show highlight-all button (`1` / `0`) |
| `--show-match-case` | `1` | Show match-case button (`1` / `0`) |
| `--show-match-diacritics` | `1` | Show match-diacritics button (`1` / `0`) |
| `--show-whole-words` | `1` | Show whole-words button (`1` / `0`) |

### Window Controls

| Variable | Default | Description |
|---|---|---|
| `--uc-hide-window-buttons` | `0` | Hide the window controls (minimise, maximise, close) to free their space (`1` = hide, `0` = show). Windows and Linux only, macOS keeps its traffic lights. Close with `Ctrl+Shift+W` or `Alt+F4`, maximise by double-clicking the drag space. In fullscreen the exit button goes too, `F11` leaves |
| `--uc-extensions-button-right` | `1` | Pin the extensions (puzzle) button to the right edge next to the hamburger instead of the nav-bar after the URL bar (`1` = right, `0` = Firefox default). Firefox locks the button to the nav-bar in Customize Toolbar, so this is the only way to get it there |

### Other

| Variable | Default | Description |
|---|---|---|
| `--uc-show-context-splitview` | `0` | Context menu "Open Link in Split View" (`0` = hidden, `1` = visible) |

### Advanced

Sizes, offsets and delays, in the same order as the sections above. The defaults fit most setups.

| Variable | Default | Description |
|---|---|---|
| **Look** | | |
| `--uc-border-radius` | `8px` | Corner radius for the surfaces FoxOne owns, and the value the rounded-corners toggle hands to every surface it rounds |
| **Tab bar** | | |
| `--uc-active-tab-width` | `clamp(100px, 30vw, 190px)` | Active tab width in the horizontal strip (narrow-window default; widened to `…250px` once the window reaches ~1710 *physical* px, i.e. ~2/3 of WQHD; the threshold is tiered by `resolution`/dppx so it fires at the same physical pixel count under DPI scaling) |
| `--uc-inactive-tab-width` | `clamp(100px, 20vw, 120px)` | Inactive tab width in the horizontal strip (ceiling kept below the active one so the active tab stays visibly larger; widened to `…200px` at the same ~1710 physical-px threshold) |
| `--uc-tab-min-width` | `76px` | Tab minimum width in the horizontal strip (Firefox default: `76px`, lower e.g. `36px` to fit more before overflow). The hover close button is an overlay that slides in from the right and works at any tab width; below `50px` tabs go favicon-only and the audio button gives way to a small badge on the favicon |
| `--uc-drag-space` | `20px` | Grab zone after the tabs for moving the window, kept even when a new-tab button or extension icons follow the tabs (functional space, don't set to `0`) |
| **Nav bar and URL bar** | | |
| `--uc-urlbar-min-width` | `min(35vw, 630px)` | URL bar default width (px ceiling caps growth on ultrawide/4K) |
| `--uc-urlbar-max-width` | `min(50vw, 900px)` | URL bar width on focus (px ceiling caps growth on ultrawide/4K) |
| `--uc-hover-reveal-delay` | `450ms` | Delay before a hover reveals the auto-hidden navigation buttons (on the nav bar) and the dynamic bookmarks bar (on the URL field), so a quick pass doesn't shift the URL bar or drop the bookmarks over the page. Leaving and keyboard focus stay immediate. Replaces `--uc-autohide-nav-delay` and `--uc-dynamic-bookmarks-hover-delay` from 4.0 |
| **Bookmarks bar** | | |
| `--uc-dynamic-bookmarks-hide-delay` | `150ms` | Grace period before the dynamic bar collapses again, for travelling from the URL bar onto it. The reveal delay is `--uc-hover-reveal-delay` right above |
| `--uc-bookmarks-bar-height` | derived (about 33 / 39 / 45px) | How far the find bar moves down while the dynamic bookmarks bar is open, so the bar doesn't cover it. The default follows Firefox's density (about 33 / 39 / 45px at compact / normal / touch). Set a fixed value if your bar comes out taller and covers the find bar. No effect while `--uc-dynamic-bookmarks` is `0` |
| **Find bar** | | |
| `--findbar-top` | `8px` | Distance from top edge |
| `--findbar-right` | `8px` | Distance from right edge |
| `--findbar-width` | `360px` | Preferred width |
| **Window controls** | | |
| `--uc-hamburger-width` | follows density (32 / 36 / 38px) | Hamburger menu reserved width. With the puzzle pinned it acts as the puzzle's slot, the names describe the opposite buttons |
| `--uc-extensions-button-width` | follows density (34 / 38 / 40px) | Width reserved for the pinned puzzle button. Also its distance from the window controls beyond the hamburger, so it doubles as the gap between the two: lower to pull them closer, raise to space them out |
| **Other** | | |
| `--uc-status-panel-spacing` | `8px` | Statuspanel distance from window border (`0` = corner); matches the findbar's `8px` inset |

The two window-control widths follow Firefox's density by default (compact / normal / touch, as given in the table) and get narrower in small windows, the same way Firefox shrinks its own buttons there. Set a number, for example `--uc-hamburger-width: 36px;`, to fix a width.

### Adaptive Tab Bar Colour

FoxOne is compatible with the [Adaptive Tab Bar Colour](https://addons.mozilla.org/firefox/addon/adaptive-tab-bar-colour/) extension out of the box, with no configuration needed. When the extension is active it retints the frame, toolbar, URL field, popups and sidebar to match each page, and FoxOne yields those surfaces to it, collapsing the extension's separate tones onto one flat colour so the one-line bar stays seamless. FoxOne's structural layout and its accent cues (selected-tab line and title, focus ring, container glow) stay in place, so the one-line look survives the recolour.

The hand-off keys off the `lwtheme` attribute Firefox sets on the root element whenever a theme extension is active: FoxOne sets no lightweight theme of its own, so with no such extension installed it keeps painting its own Gruvbox palette exactly as before. The same mechanism applies to any dynamic-theme extension that uses Firefox's standard colour variables.

> The selected tab's title stays in the accent colour by design. On a near-white page colour that is lower contrast than the rest of the chrome; it is a deliberate identity trade-off, not a bug.

> FoxOne's hover and selection cues use accent-coloured text rather than background blocks, which reads best on dark surfaces. Under Adaptive Tab Bar Colour a light page colour can make them look off; for the best result pair FoxOne with dark mode and [Dark Reader](https://addons.mozilla.org/firefox/addon/darkreader/) instead.

### Scrollbar (`userContent.css`)

| Variable | Default | Description |
|---|---|---|
| `--uc-content-scrollbar` | `thin` | Scrollbar in web content (`thin` = slim everywhere, `none` = hidden everywhere, `auto` = hands off, pages keep control of their own scrollbars) |

### Blank pages (`userContent.css`)

| Variable | Default | Description |
|---|---|---|
| `--uc-blank-canvas` | `1` | Paint `about:blank` in the base colour instead of Firefox's own canvas colour, a violet-tinted dark grey in dark mode (`1` = on, `0` = hands off). The blank new tab is always painted, this only covers `about:blank` itself |

`about:blank` cannot take a plain background colour, because every empty iframe on a website is an `about:blank` page too. FoxOne recolours it through a filter instead, which leaves those iframes alone. The colour therefore lives in the PALETTE block as a filter chain, `--uc-blank-filter`, and does not follow `--uc-color-base` on its own. For a neutral grey, `brightness(0) invert(x)` with x = level / 255 gives that grey. If a future Firefox paints iframes on websites in the base colour, set `--uc-blank-canvas: 0`.
