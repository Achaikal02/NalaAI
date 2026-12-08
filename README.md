# Nala

**Learn AI engineering from zero to production.**

Nala is a free, interactive curriculum for aspiring AI engineers: 10 modules over 12 weeks, from the math behind models to deploying and monitoring them in production. Every module mixes intuition, worked calculations, interactive labs you can play with, and Python code that runs right in the browser.

The site is bilingual. Indonesian is served at `/` and English at `/en`, and the default language follows the visitor's browser.

## Curriculum

| Layer | Module | You build |
| --- | --- | --- |
| Foundations | 1. Mathematics for AI | Linear regression from scratch |
| | 2. Python & CS for AI Engineers | A tested Python package |
| Models | 3. Classical Machine Learning in Depth | Gradient boosting from scratch |
| | 4. Deep Learning Fundamentals | An autograd that matches PyTorch |
| | 5. NLP & Transformers | An Indonesian-language mini-GPT |
| Applications | 6. LLM Engineering & RAG | A measurable RAG pipeline |
| | 7. AI Agents | A working agent framework |
| | 8. Fine-tuning & Model Adaptation | LoRA on the mini-GPT |
| Production | 9. MLOps & Deployment | An end-to-end fraud service |
| | 10. Capstone & AI System Design | A portfolio capstone project |

## Features

- **97 interactive labs** built with canvas and React: drag, slide, and break things to see how models behave.
- **Python in the browser** via Pyodide + NumPy. No installation needed.
- **Real models running client-side**: a mini-GPT (Module 5), its fine-tuned and LoRA variants (Module 8), and an XGBoost fraud model (Modules 9–10).
- **Quizzes and exercises** with worked answers in every section.
- **Full-text search** across all modules (`Ctrl K` or `/`).
- **Responsive**, works on phones from 360 px wide, and respects `prefers-reduced-motion`.

## Tech stack

Vite · React · TypeScript · MDX · Tailwind CSS · KaTeX · CodeMirror · Pyodide · MiniSearch

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build      # output in dist/
npm run preview    # preview the build at http://localhost:4173
```

## Project structure

```
src/
  data/modules.ts          module registry: titles, weeks, topics, loaders (ID + EN)
  content/modul-N/
    index.mdx              lesson content in Indonesian (Markdown + lab components)
    index.en.mdx           English translation
    quiz.ts, quiz.en.ts    quiz questions per section
  components/
    labs/                  interactive labs: Module 1 at the top level, modulN/ for the rest
    mdx/                   Section, Quiz, CodeRunner, and other lesson blocks
    ui/Lab.tsx             lab building blocks: Slider, Toggle, Readout, Btn, ...
    home/                  homepage hero (module journey map)
    brand/                 Nala logo
    layout/                TopBar, SearchDialog, Footer
  lib/
    i18n.tsx               language routing, useT(), useLang()
    pyodide.ts             runs Python in the browser
    minigpt.ts, xgb.ts     in-browser model inference
    search.ts              search index built from all MDX files
  pages/                   Home, ModulePage, NotFound
public/models/             model weights and data used by the labs
```

## Adding or editing a module

1. Write the lesson in `src/content/modul-N/index.mdx` and its translation in `index.en.mdx`. Wrap each section in `<Section id="..." kicker="..." title="..." short="...">`; the table of contents, navigation, and search index are generated from these.
2. Register the loaders in `src/data/modules.ts`:
   ```ts
   labs: 8,
   load: () => import('../content/modul-N/index.mdx'),
   loadEn: () => import('../content/modul-N/index.en.mdx'),
   ```
3. Put new labs in `src/components/labs/modulN/` and use `useT()` for every user-facing string so both languages are covered.

Math uses `$...$` and `$$...$$` (KaTeX). Escape a literal dollar sign before a digit as `\$`, otherwise it is parsed as math. Runnable Python looks like this:

```mdx
<CodeRunner title="example.py" code={String.raw`
import numpy as np
print(np.arange(3))
`} />
```

Use `String.raw` so escapes such as `\n` inside the Python code stay intact.

## Deployment

The site is a single-page app, so every route must fall back to `index.html`.

| Platform | Setup |
| --- | --- |
| Vercel (recommended) | Import the repo with the Vite preset. `vercel.json` handles routing. |
| Netlify | Build command `npm run build`, publish directory `dist`. `public/_redirects` handles routing. |
| Cloudflare Pages | Build command `npm run build`, output directory `dist`. |
| GitHub Pages | `VITE_BASE=/repo-name/ npm run build`, then upload `dist/`. A `404.html` fallback is generated automatically. |

Set the environment variable `VITE_SITE_URL` to the deployed address (for example `https://nala.vercel.app`, without a trailing slash) so link previews on social media show the correct Open Graph image. Redeploy after changing it.

## Notes

- Fonts, KaTeX, and the code editor are bundled, so the site does not depend on a CDN for them.
- Pyodide and NumPy (about 10–20 MB) load from `cdn.jsdelivr.net` the first time a visitor presses **Run**.
- Model files load lazily, only when the lab that needs them scrolls into view.
