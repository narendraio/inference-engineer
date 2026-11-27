# The Inference Engineer

An illustrated, interactive book about how large language models actually run in production, and how to make them fast, cheap and reliable.

It reads like a real book: two-page spreads, page turns, a cloth-bound cover, and a magnifying glass. Every core idea comes with a live figure you can play with.

## What's inside

| Part | Chapters |
|---|---|
| **I · Foundations** | 1. What Is Inference? · 2. The Transformer, From the Serving Seat · 3. Tokens, Logits & Sampling |
| **II · The Physics of Inference** | 4. Prefill vs. Decode · 5. The KV Cache · 6. GPUs for Inference Engineers |
| **III · Engine Techniques** | 7. Batching: Static to Continuous · 8. PagedAttention & Memory · 9. Quantization · 10. Making Attention Fast · 11. Speculative Decoding |
| **IV · Scale & Production** | 12. Parallelism & Mixture of Experts · 13–16 *forthcoming* (metrics, serving systems, cost & capacity, production playbook) |

Each chapter has animated figures, calculators (roofline, KV-cache size, quantization error, cost per million tokens), worked examples, a summary and a short quiz.

## Read it

No install and no build step. It's plain HTML, CSS and JavaScript.

- **Locally:** open `index.html` in a browser.
- **Online:** serve the folder with any static host, for example GitHub Pages.

### Controls

| Action | Keys |
|---|---|
| Turn pages | `←` `→`, click a page or its corner, swipe, or scroll |
| First / last page | `Home` / `End` |
| Magnifying glass | `M` (zoom with `+` / `−`) |
| Contents | ☰ button in the toolbar |
| Day / night | ☾ button in the toolbar |

On small screens the book switches to a single scrolling page.

## Project layout

```
index.html            cover, front matter and table of contents
chapters/*.html       one file per chapter (text, figures and their scripts)
assets/book.css       the book design: pages, typography, cover, dark mode
assets/book.js        page layout and turning, magnifier, quizzes, code
                      highlighting, and a small canvas animation framework
```

## Contributing

Corrections, clearer explanations, new figures and the forthcoming chapters are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

Hardware figures are approximate vendor specs and change quickly. Always measure on your own stack.

## License

[MIT](LICENSE)
