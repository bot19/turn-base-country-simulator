# Working on this repo

- Every commit bumps `version` in package.json and package-lock.json (`npm version <patch|minor> --no-git-tag-version`)
  and adds a CHANGELOG.md entry. Tiny change: patch. Bigger change: minor. Stay below 1.0.0 until the simulator is functional.
- Learn rules only from years before the ones being predicted. Do not tweak rules to pass a backtest already seen.
- Report failed backtests in the README as they are.
- Before committing: `npm run typecheck && npm test`.
- Label every new link tested, researched or assumed in docs/links.md.
