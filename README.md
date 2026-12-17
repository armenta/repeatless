# RepeatLess.co

The repeatless.co marketing site, running as a fused-render app. Repeatless offers workflow automation for small
businesses. The page has a hero with a "by hand / with Repeatless" demo, who it's for, offers and pricing, how it
works, a FAQ and a contact form.

## Where it comes from

**This folder is the canonical source of the site.** It started as a copy of the static site in
`~/Documents/repeatless/site/` (Dec 1, 2026), but it has since diverged: the accessibility pass (ARIA, keyboard and
focus handling, the demo pause control, the `--line-ui` contrast token, the pause freeze) and later content edits were
made here and exist nowhere else. The `~/Documents/repeatless/` folders (`site/` and the older Astro build in `dist/`)
are now stale. The `repeatless-website` app is a console that previews that folder and does not hold the site itself.

| File | Notes |
|---|---|
| `index.html` | The page, with fused app markers added. Stylesheet, icons and script load through `fused.rawUrl`, because fused-render serves the page at `/render?path=…` and bare relative URLs would 404 there. Outside fused-render the plain relative paths are used, so the folder still works as a static site. |
| `styles.css` | The site's styles, **changed from the original**: focus, contrast (`--line-ui`), reduced-motion, forced-colors and target-size work. |
| `script.js` | The site's behaviour, plus URL state (below), the accessibility behaviour (focus return, `aria-current`, form validation messages) and the pause control. In fused-render the contact form is never sent. |
| `assets/` | Favicons, apple-touch icon, logo, OG image, vibrant logo. |
| `icon.svg` | The favicon, used as the app's sidebar icon. |
| `robots.txt`, `sitemap.xml` | Kept for deploys. |

## URL state

Everything you change lives in the URL, so the shell's Copy state button reopens the page as you see it:
`section` (section in view), `demo` (`hand` / `auto`), `faq` (open questions, for example `0,3`), `menu` (`1` while
the mobile menu is open), `legal` (open policies) and `name` / `email` / `task` (contact-form drafts).

The site keeps its own brand colours in both shell themes. There is no Python and no network use at runtime. The
social-card URLs in `<head>` point at the live domain and are never fetched here.

## Updating

Edit the site **here**. Do not copy `index.html`, `styles.css`, `script.js` or `assets/` from
`~/Documents/repeatless/site/` into this folder: that folder predates the accessibility work, so copying from it would
revert it (lost ARIA attributes, focus handling, contrast fixes and the pause freeze). If something must come from
there, copy it by hand and diff it first.

Keep the `<head>` loader (it uses `fused.rawUrl`), the three `fused-*` app markers within the first 4 KiB of `<head>`,
and the URL-state code in `script.js`. To deploy, publish from this folder.
