# GitHub CI, Branch Protection & Automated Releases

## Workflows

1. **FoodScope CI (`.github/workflows/ci.yml`)**
   - Runs on pushes to `main` and `arena/**` plus all pull requests to `main`.
   - Job 1 (`Web, Core Parity & Playwright Verification`): `npm ci`, verifies `packages/core` synced to `android/`, `eslint`, `tsc --noEmit`, `vitest`, `next build`, Playwright headless Chromium checks across 16 routes + `/api/v1/health`, uploads screenshots.
   - Job 2 (`Android Parity Tests, Lint & APK/AAB Build`): JDK 17, Android SDK Platform 36, Gradle 8.11.1, `testDebugUnitTest` (Kotlin parity & update-policy tests), `lintDebug`, Debug/Release APKs + AAB.
2. **Arena Branch Auto-PR & Auto-Merge (`.github/workflows/arena-automerge.yml`)**
   - Triggers when `FoodScope CI` succeeds on an `arena/**` branch.
   - Creates or reuses a PR to `main` and enables squash auto-merge (`gh pr merge --auto --squash`) without bypassing branch protection.
3. **Dependabot & Safe Auto-Merge (`.github/dependabot.yml` + `.github/workflows/dependabot-automerge.yml`)**
   - Weekly updates on Mondays for `npm`, `gradle`, and `github-actions`.
   - Enables squash auto-merge after CI passes for `patch`/`minor` updates only; `major` updates are flagged for manual review.
4. **Release FoodScope (`.github/workflows/release.yml`)**
   - Triggers on `v*` tag push or manual `workflow_dispatch`.
   - Re-runs full web + Android tests, builds signed (when secrets exist) APK & AAB, runs `apksigner verify` and `aapt2`, generates `SHA256SUMS.txt`, and publishes the GitHub Release.

## Required GitHub Repository Settings (Owner Checklist)

1. **Settings → General → Pull Requests**: Enable **Allow auto-merge** and **Allow squash merging** (optionally enable **Automatically delete head branches**).
2. **Settings → Rules → Rulesets (or Branches → Branch protection rules for `main`)**:
   - Require a pull request before merging (0 required approvals for single-owner auto-merge, or 1 if manually approving).
   - Require status checks to pass before merging & require branches to be up to date:
     - `Web, Core Parity & Playwright Verification`
     - `Android Parity Tests, Lint & APK/AAB Build`
   - Disallow force pushes and branch deletions.
