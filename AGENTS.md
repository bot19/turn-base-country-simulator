# Working on this repo

**Start with [docs/roadmap.md](docs/roadmap.md):** what is still to be done, in order, and what the owner has agreed.
Update it in the same commit whenever something is agreed, built or added.

- Every commit bumps `version` in package.json and package-lock.json (`npm version <patch|minor> --no-git-tag-version`)
  and adds a CHANGELOG.md entry. Tiny change: patch. Bigger change: minor. Stay below 1.0.0 until the simulator is functional.
- Learn rules only from years before the ones being predicted. Do not tweak rules to pass a backtest already seen.
- Report failed backtests in the README as they are.
- Before committing: `npm run typecheck && npm test`.
- Label every new link tested, researched or assumed in docs/links.md.
- Record every key decision on its page in `docs/decisions/`, in the same commit, and keep the overview in [docs/decisions.md](docs/decisions.md) in step: each aspect there shows every tag used in it. Tag it **Claude** (orange) if you decided it.
  Only the owner can turn a tag to **Owner** (green). Use **Unknown** (grey) if nobody has decided yet.

## How to add a system

The goal is a believable country with sensible consequences, not a match to every real number.

1. Pick a logical number for the link, with a low-high range in src/versions.ts.
2. Find one or two pieces of isolated evidence for it.
3. Link it, run `npm run australia` and `npm run sandbox`, and look for anything wildly off.
4. Add a common-sense test for it: cut it or raise it for 20 years and check that the right things move, at a believable speed and size.
   Real history is an alarm for anything wildly off, not a score to chase.
5. If something is, find the likely cause and adjust that. Never bend one link to hide something the model leaves out.
