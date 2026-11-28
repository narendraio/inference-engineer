# Contributing

Thanks for helping improve *The Inference Engineer*.

## Good first contributions

- **Corrections:** a wrong number, an outdated hardware spec, a typo, or a confusing sentence.
- **Clarity:** a better analogy, a worked example, or a quiz question.
- **Figures:** a new animation or calculator for an idea that's hard to picture.
- **Chapters 14–16:** serving systems, cost & capacity, and the production playbook are still to be written. Open an issue first so we can agree on an outline.

## Working on it

There's no build step. Edit the files and open `index.html` (or a chapter) in a browser.

- Chapters live in `chapters/NN-slug.html`. The chapter list (titles, blurbs, parts) is in `assets/book.js` (`PARTS` and `CHAPTERS`).
- Use the existing building blocks: `.figure` (with `.fig-head`, `.stage`, `.controls`, `.caption`), `.callout` (`insight`, `example`, `warn`, `analogy`), `.formula`, `.table-wrap`, `.takeaways` and `.quiz`.
- Glossary entries live in `GLOSSARY` in `assets/book.js`. The first use of each term in a chapter is linked automatically.
- Animated figures use `Book.canvas(el, { height, draw, ... })`. Read colours from `Book.colors()` so figures work in both day and night mode.
- Check your change in both themes, as a two-page spread on a desktop-sized window, and as a single scrolling page on a narrow window.

## Pull requests

Keep each PR focused on one change. Describe what changed and why, and include a screenshot for anything visual. For factual claims, link a source (paper, vendor spec or benchmark).

By contributing you agree that your work is released under the project's [MIT License](LICENSE).
