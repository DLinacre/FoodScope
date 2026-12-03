# Privacy, Security & Safety Disclosures

## Privacy-First Architecture

- **No accounts, no paywalls, no ads, no third-party analytics**.
- **On-device barcode & OCR scanning**: Camera frames and label photographs are processed strictly locally via ZXing/Tesseract.js (Web) and CameraX + bundled ML Kit (Android). No images are uploaded to FoodScope servers.
- **Local persistence**: Your Personal Food Profile, scan history (capped at 50 items), favourites, and offline product cache live in browser `localStorage` (Web) or Room + DataStore (Android).
- **Backup & Restore**: Export or import a portable `foodscope-backup.json` (`schemaVersion: "1.0.0"`) at any time, or delete all local data with one click.

## Medical & Allergen Safety Notice

FoodScope is an informational transparency tool, not medical or clinical dietary advice. Absence of a listed allergen in a crowd-sourced product record does **not** guarantee a product is allergen-free or free from cross-contamination. Individuals with severe allergies or coeliac disease must always inspect the physical product label directly.
