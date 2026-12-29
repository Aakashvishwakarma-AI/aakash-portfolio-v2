# Aakash's portfolio website (v2)

Plain HTML, CSS and JavaScript. No npm, no build step. Code is in Git; `films/` is not. Started on a Windows PC, also edited on a MacBook.

## Run it
- `python3 serve.py 8770` (on Windows: `python serve.py 8770`), then open http://localhost:8770. Preview name: `portfolio-v2`.
- Use `serve.py`, not `python -m http.server`: films need it for seeking. Do not open index.html directly.
- On a Mac without python3, macOS offers to install Apple's command line tools. Ask Aakash first.

## Moving between computers
- Code, pictures and short clips sync through a private GitHub repository: https://github.com/Aakashvishwakarma-AI/aakash-portfolio-v2 Pull before starting; commit and push when finishing. Keep the repository private.
- `films/` (46 files, 829 MB) is left out of Git because GitHub blocks files over 100 MB. A copy is on the SanDisk drive "Dedomena" in `Portfolio Website Films/films`.
- On a new computer: clone the repository to that computer, not to the SanDisk, then copy that `films` folder into the project. Without it most films in About will not play.
- When films are added or changed, update the copy on the SanDisk too.
- If Git reports a conflict, show Aakash both versions and ask. Never force-push.
- After a session, add what changed to "Latest changes" below.

## Files
| File | What it does |
|---|---|
| index.html | Page structure and the colour variables (`:root`, `.night`) |
| loader.js, loader-tiles.js, tiles/ | Opening loader, about 5 s, then removes itself |
| name.js, logos.webp | Name animation made from 17 app logos, black elastic ball |
| stream.js, stream/ | Photos travelling in a perfect C on the right of the hero; zoom when the cursor is on the C |
| glass.js | Liquid glass drop that follows the cursor over the name |
| buddy.js | 3D character, hero only (`IN_ABOUT = false`) |
| theme.js | Day/night switch, top right; starts in day |
| header.js, header.css | Work / About / Contact glass header; contact links in `CONTACT` at the top |
| mac.js, kaam.js | Laptop scroll flight into the work page, typing screen on the laptop |
| work.js, work.css, work-data.js, work/ | Work page with 10 glass folders; Influencer opens first |
| about.js, about.css, films.js, about/, films/ | Dynamic Island and film player (50 films, about 830 MB) |
| tools/portable.py | Builds the offline zip: `python3 tools/portable.py tools "<output>.zip"` |

`WORK_TOP()`, `LANDED` and `RIDE()` are shared by mac.js, work.js and header.js.
Adding a film needs: its shape `r` in films.js, `about/cN.webp` in that shape, and a rebuilt `about/dock.webp` (10 per row, 240x160 each).

## What Aakash wants
- Works from references, one section at a time: ask for the next reference.
- Only the font SF Pro, taken from the device, with Inter as fallback. Never copy SF Pro files into the site and add no other typeface.
- Real Apple-style liquid glass. No thick sides, no cheap-looking 3D icons.
- Hero: no photos floating over the name, no Mac dock.
- About opens only through the Dynamic Island or the header. No face unlock, no volume or waveform bars. Buttons sit on the video and hide after 2 s. Details go under the video. Films keep their own shape.
- Reference designs belong to other people: write original code and do not copy their files.

## Still to do
- Contact links are empty: ask Aakash for them. Do not fill in an email address without asking.
- "Narmata Reel" (v10) is still a 6 s preview. The original is on the portfolio drive in `Portfolio Videos/03 Influencer Shoots/Videos`.
- Not checked: swiping the folder dock on a touch screen, and the phone dock after its last spacing change. Safari also needs a check.

## Before publishing
- The films are too large for most free hosts, so they need a video host.
- Get permission for the unlisted Techjockey films (Culture, Induction, Careers), Korba and client films.
- Do not publish without Aakash's review.

## Latest changes
- 2026-12-28: film player with 50 films, Dynamic Island preview, offline zip.
- 2026-12-29: notes, Mac preview setup and Git added.
