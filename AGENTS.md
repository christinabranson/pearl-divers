# Working on Pearl Divers

Solo project (Christina). Optimize for getting code out, not for process.

## Workflow
- Work directly on `main`. Do not create branches or PRs unless asked.
- Commit as soon as a change works; small or big, whatever is natural. Plain, short commit messages are fine (no conventional/semantic commits).
- Commit as Christina Branson <clbranson@gmail.com>. Never use a placeholder email (Vercel blocks deploys on bad author emails).
- Don't ask permission for routine steps (editing, running tests, committing). Ask only for things that are hard to undo or genuinely ambiguous.
- If the sandbox can't push (GitHub blocks it in some environments), commit locally and say so; Christina pushes.

## Checks before committing
- `npx tsc --noEmit` and `npm test` should pass. Fix failures rather than skipping tests.
- Look at UI changes in the browser (`npm run build`, `npx vite preview`) when feasible.

## Deploying
- The site is served from the committed `docs/` folder (GitHub Pages, `/docs` on `main`). Run `npm run build` so `docs/` is current before the last commit of a change that should go live. `docs/index.html` is one minified line, so don't hand-merge it: rebuild instead.

## Project notes
- Phaser 3 + TypeScript + Vite; all art is procedural pixel art (no image assets).
- Built for a toddler first; grown-up settings sit behind the math gate in the Parents menu. Keep default behavior toddler-friendly.
- See README.md for how the game, puzzle skills and saves work.
