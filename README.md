# Algebra 1 Labs (live site)

Students open the labs here, no download: **https://brianmturski-cpu.github.io/Algebra1/**

This `gh-pages` branch is the live site. GitHub Pages publishes whatever is on it.

- `index.html` is the landing page that links each lab.
- `rise-and-run/`, `steady-or-not/`, `layer-up/` are the labs, built from the lab source files by `tools/build.py` (it wraps each one as a web page and adds the "Turn it in" box to the report screen).
- `turnin.js` is the Turn it in box. `config.js` holds the Google Sheet web app URL it sends to.
- `apps-script/Code.gs` is the Google Sheet script that receives turn-ins (setup steps are at the top of the file).

Adding a lab: add an entry to `LABS` in `tools/build.py`, run it, and add a card to `index.html`.
