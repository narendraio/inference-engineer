# The Inference Engineer

**[Read it online →](https://narendraio.github.io/inference-engineer/)**

![The Inference Engineer](assets/og.jpg)

An illustrated, interactive book about how large language models actually run in production, and how to make them fast, cheap and reliable.

It reads like a real book: two-page spreads, page turns, a cloth-bound cover, and a magnifying glass. Every core idea comes with a live figure you can play with.

## What's inside

| Part | Chapters |
|---|---|
| **I · Foundations** | 1. What Is Inference? · 2. The Transformer, From the Serving Seat · 3. Tokens, Logits & Sampling |
| **II · The Physics of Inference** | 4. Prefill vs. Decode · 5. The KV Cache · 6. GPUs for Inference Engineers |
| **III · Engine Techniques** | 7. Batching: Static to Continuous · 8. PagedAttention & Memory · 9. Quantization · 10. Making Attention Fast · 11. Speculative Decoding |
| **IV · Scale & Production** | 12. Parallelism & Mixture of Experts · 13. Measuring Performance · 14. Serving Systems & Architecture · 15. Cost & Capacity Planning · 16 *forthcoming* (production playbook) |

Each chapter has animated figures, calculators (roofline, KV-cache size, quantization error, a latency-vs-load simulator, a request-routing simulator, a cost-per-token calculator and a fleet sizer), worked examples, a summary and a short quiz.

### Reading features

- **Real book layout:** two-page spreads, running heads, page numbers and 3D page turns.
- **Glossary:** key terms are underlined; hover or tap for a definition. The full glossary is at the back.
- **Bookmarks:** press `B` to bookmark a page; bookmarks are listed in the contents drawer.
- **Pick up where you left off:** each chapter reopens at your last page, and the cover offers "Continue".
- **Reading progress:** the contents show how much of each chapter you've read.
- **Magnifying glass:** press `M` for a lens that follows the mouse.

Bookmarks and progress are stored only in your browser.

## Read it

No install and no build step. It's plain HTML, CSS and JavaScript.

- **Locally:** open `index.html` in a browser.
- **Online:** [narendraio.github.io/inference-engineer](https://narendraio.github.io/inference-engineer/), or serve the folder with any static host.

### Controls

| Action | Keys |
|---|---|
| Turn pages | `←` `→`, click a page or its corner, swipe, or scroll |
| First / last page | `Home` / `End` |
| Bookmark page | `B` |
| Magnifying glass | `M` (zoom with `+` / `−`) |
| Contents | ☰ button in the toolbar |
| Day / night | ☾ button in the toolbar |

On small screens the book switches to a single scrolling page.

## Project layout

```
index.html            cover, front matter and table of contents
chapters/*.html       one file per chapter (text, figures and their scripts)
assets/book.css       the book design: pages, typography, cover, dark mode
assets/book.js        page layout and turning, glossary, bookmarks, magnifier,
                      quizzes, code highlighting, and a small canvas
                      animation framework
```

## Contributing

Corrections, clearer explanations, new figures, glossary entries and the final chapter (16) are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

Hardware figures are approximate vendor specs and change quickly. Always measure on your own stack.

## License

[MIT](LICENSE)
