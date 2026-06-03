# Dark Theme — Design Spec

**Issue:** [#1 dark theme](https://github.com/sara-milovic/TodoApp/issues/1)  
**Date:** 2026-06-03  
**Status:** Draft

---

## Overview

Add a dark theme to the Todo App's Blazor WASM frontend. The feature includes:
- A light/dark toggle the user can switch manually
- Automatic default based on the OS/browser `prefers-color-scheme` setting
- Preference persisted in `localStorage` so it survives page reloads

---

## Current State

- Bootstrap **5.1.0** is bundled as static files under `Todo.Web/Client/wwwroot/bootstrap/`
- `app.css` contains minimal custom overrides (focus rings, form layout, error UI)
- No theming or CSS variable system exists today
- All components (`TodoList.razor`, `LogInForm.razor`, `TodoApp.razor`) use standard Bootstrap utility classes

Bootstrap 5.1 has **no built-in dark mode**. Bootstrap 5.3 introduced `data-bs-theme="dark"` which toggles a full set of CSS custom properties on the `<html>` element.

---

## Approach

**Upgrade Bootstrap to 5.3 and use its native dark mode system.**

Bootstrap 5.3 exposes a complete set of `--bs-*` CSS custom properties and activates dark variants via `data-bs-theme="dark"` on any ancestor element (typically `<html>`). This means:
- Zero custom CSS is needed for core components (buttons, forms, cards, list groups)
- `app.css` overrides use CSS variables and remain theme-aware automatically
- Toggling is a single attribute change on `<html>`

Alternatives considered:
- **Keep Bootstrap 5.1, write manual dark CSS overrides** — high maintenance cost; every component needs explicit dark rules.
- **CSS `prefers-color-scheme` only (no toggle)** — simpler, but no user control.

---

## Components

### 1. Bootstrap upgrade

Replace the static Bootstrap 5.1.0 files in `wwwroot/bootstrap/` with Bootstrap **5.3.x** (`bootstrap.min.css`, `bootstrap.bundle.min.js`).

No markup changes are required — Bootstrap 5.3 is backward-compatible for the utility classes used in this app.

### 2. Theme toggle button

A new Blazor component `ThemeToggle.razor` placed in `Todo.Web/Client/Components/`:

```
[☀ / ☾]  button  →  toggles data-bs-theme on <html>
```

Responsibilities:
- Read initial theme from `localStorage["theme"]`; fall back to `window.matchMedia('(prefers-color-scheme: dark)').matches`
- Set `document.documentElement.setAttribute('data-bs-theme', theme)` on load
- On toggle: flip theme, write back to `localStorage`, update the attribute

Because `localStorage` and DOM manipulation require JS interop, a small JS module handles the actual DOM work. The Blazor component calls it via `IJSRuntime`.

### 3. JavaScript interop module

New file: `Todo.Web/Client/wwwroot/js/theme.js`

```js
export function getPreferredTheme() {
    return localStorage.getItem('theme')
        ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

export function applyTheme(theme) {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
}
```

Loaded as a JS module via `IJSRuntime.InvokeAsync("import", "/js/theme.js")`.

### 4. `app.css` updates

Replace hard-coded color values with Bootstrap CSS variables so custom styles are automatically theme-aware:

| Current | Replacement |
|---|---|
| `box-shadow: ... white ...` | `var(--bs-body-bg)` |
| `background: lightyellow` (error UI) | keep — error UI is intentionally high-contrast |
| `outline: 1px solid #26b050` (valid) | keep as-is |
| `outline: 1px solid red` (invalid) | keep as-is |

### 5. Toggle placement

`ThemeToggle` is rendered in `App.razor` (the server-side shell), in the top-right of the `<body>` before the `<div class="container">`. This means it renders immediately on page load before Blazor WASM initialises, avoiding a flash of the wrong theme.

To avoid the flash-of-incorrect-theme (FOIT) problem, an inline `<script>` in `App.razor`'s `<head>` applies the stored theme synchronously before the page renders:

```html
<script>
  (function(){
    var t = localStorage.getItem('theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-bs-theme', t);
  })();
</script>
```

---

## Data Flow

```
Page load
  → inline <script> reads localStorage / prefers-color-scheme
  → sets data-bs-theme on <html> immediately (no flash)
  → Blazor WASM initialises
  → ThemeToggle.razor calls JS to get current theme (for button icon state)

User clicks toggle
  → ThemeToggle.razor calls theme.applyTheme(newTheme)
  → JS sets data-bs-theme + writes localStorage
  → Button icon updates in Blazor (state variable)
```

---

## Error Handling

- If `localStorage` is unavailable (private mode, quota), `getPreferredTheme` falls back gracefully to `prefers-color-scheme`; `applyTheme` skips the write silently
- If JS interop fails during Blazor init, the inline `<script>` already applied the correct theme so the page is still correctly themed

---

## Files Changed

| File | Change |
|---|---|
| `wwwroot/bootstrap/dist/css/bootstrap.min.css` | Replace with Bootstrap 5.3.x |
| `wwwroot/bootstrap/dist/js/bootstrap.bundle.min.js` | Replace with Bootstrap 5.3.x |
| `wwwroot/css/app.css` | Replace hard-coded colors with CSS variables |
| `wwwroot/js/theme.js` | New — JS interop module |
| `Components/ThemeToggle.razor` | New — toggle button component |
| `Server/App.razor` | Add inline anti-flash script + `<ThemeToggle />` |

No backend changes are required. No new NuGet packages are needed.

---

## Testing

- Toggle switches between light and dark; icon reflects current state
- Preference survives a hard reload
- When no `localStorage` entry exists, page loads matching OS theme
- All existing components (login form, todo list, buttons) render correctly in both themes
- No flash of incorrect theme on initial load
