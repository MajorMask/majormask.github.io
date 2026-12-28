# majormask.github.io

Manan Aggarwal's website. Plain files, served by GitHub Pages: no build on the server, no cookies, no requests to other servers.

| Want to | Do |
|---|---|
| look at it on this computer | `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000 |
| add or change a service | `data/services.js`: copy one block, change the words |
| show the case studies | `index.html`: search for "CASE STUDIES" and follow the note there |
| change other text | `index.html` |
| add a job or project | `experience.html`: copy one `<li class="job">`, change the words. `data-kind` says under which buttons it shows |
| add a tile, or a video when it is out | `more.html` (and the section "videos" in `index.html`): copy one `<li class="tile">` |
| change colours or the simple view | `assets/css/site.css`, top and bottom |
| change the small effects | `src/effects.js`, then `build.sh` |
| change the controls of the story | `src/controls.js`, then `build.sh` |
| add an object to a tile | pictures in `assets/img/things/`, made with three.js |
| change the 3D scene | `src/journey.js`, then run `build.sh` (needs esbuild and three.js 0.187.0) |
| change a 3D model on the recruiter page | `src/models.js` (one function per project), camera and scrolling in `src/table.js`, then `build.sh` |
| change text sizes everywhere | `--t1`, `--t2`, `--t3` at the top of `assets/css/site.css` |

After a change in `data/services.js`, copy the same words into the section `id="services"` in `index.html`. Visitors without JavaScript read that copy.

Licences: Host Grotesk (SIL Open Font License), three.js (MIT), all in `licenses/`.
