# RepeatLess.co

The repeatless.co marketing site, running as a fused-render app. Repeatless offers workflow automation for small
businesses. The page has a hero with a "by hand / with Repeatless" demo, who it's for, offers and pricing, how it
works, a FAQ and a contact form.

## Where it comes from

The files are a copy of the finished static site in `~/Documents/repeatless/site/` (Dec 1, 2026). That copy is newer
than the Astro build in `~/Documents/repeatless/dist/`. The `repeatless-website` app is a console that previews that
folder and does not hold the site itself.

| File | Notes |
|---|---|
| `index.html` | The site's page with fused app markers added. Stylesheet, icons and script load through `fused.rawUrl`, because fused-render serves the page at `/render?path=…` and bare relative URLs would 404 there. Outside fused-render the plain relative paths are used, so the folder still works as a static site. |
| `styles.css` | Unchanged from the source. |
| `script.js` | The site's behaviour, plus URL state (below). In fused-render the contact form is never sent. |
| `assets/` | Favicons, apple-touch icon, logo, OG image, vibrant logo. |
| `icon.svg` | The favicon, used as the app's sidebar icon. |
| `robots.txt`, `sitemap.xml` | Kept for deploys. |

## URL state

Everything you change lives in the URL, so the shell's Copy state button reopens the page as you see it:
`section` (section in view), `demo` (`hand` / `auto`), `faq` (open questions, for example `0,3`), `menu` (`1` while
the mobile menu is open) and `name` / `email` / `task` (contact-form drafts).

The site keeps its own brand colours in both shell themes. There is no Python and no network use at runtime. The
social-card URLs in `<head>` point at the live domain and are never fetched here.

## Updating

Edit the site in `~/Documents/repeatless/site/`, then copy `index.html` body changes, `styles.css` and `assets/` here
again. Keep the `<head>` loader, the app markers and the URL-state code in `script.js`.
