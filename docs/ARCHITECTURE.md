# FoodScope Architecture

```text
FoodScope/
├── packages/core/             # Canonical scoring JSON, GB/EFSA datasets, TypeScript engine & parity fixtures
├── src/
│   ├── app/                   # Next.js 16 App Router (16 public pages + /api/v1/* REST endpoints + sitemap/robots)
│   ├── components/            # Shared React UI (Scanner, Report View, Directories, Theme, Score Ring)
│   └── lib/                   # Server product service & browser localStorage persistence
├── android/                   # Native Kotlin / Jetpack Compose Android app (site.lin4cre.foodscope)
│   ├── app/src/main/java/.../core/   # Identical Kotlin port of @foodscope/core engine
│   ├── app/src/main/java/.../data/   # Room DB, DataStore, OkHttp OFF v3 client, WorkManager sync
│   ├── app/src/main/java/.../ui/     # Material 3 Compose screens (CameraX+ML Kit, Detail, Saved, Explore, Profile)
│   └── app/src/test/                 # CoreParityTest verifying parity-fixtures.json
├── scripts/                   # Cross-platform asset sync, PowerShell/Bash helpers, Playwright verifier
├── docs/                      # Methodology, Android build, Data sources, Privacy, SVG banner
└── .github/workflows/         # CI (Web + Playwright + Android APK/AAB) & v0.1.0 tag release
```
