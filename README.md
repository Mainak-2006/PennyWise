# PennyWise (Mobile)

PennyWise is a local-first personal finance app built with Expo + React Native. It tracks accounts, transactions, budgets, goals, recurring rules, and reports on-device (no backend).

## Features

- **Accounts**: cash/bank/card/savings/investment/other accounts with balances; account details show recent activity and money in/out; deletion is blocked when transactions or recurring rules reference the account.
- **Transactions**: expense, income, and transfer entries; balances update automatically; Activity supports search and filters (type/account/category/month) with shareable deep-link params.
- **Budgets**: monthly category limits with progress.
- **Goals**: savings targets with manual/auto-save contributions.
- **Recurring**: scheduled daily/weekly/monthly transactions (capped catch-up, idempotent) that post when the app opens/returns to foreground.
- **Reports/Insights**: monthly summary, category breakdown, trend, and CSV report export (shared as a `.csv` file).
- **Backup & restore**: export/import a versioned JSON backup (includes accounts, transactions, budgets, goals, recurring rules); legacy v1 backups restore (recurring defaults empty).
- **Security**: optional 4-digit PIN (SecureStore) with lock/setup flow; “Erase all data” wipes local data + PIN and returns to onboarding.

## Tech stack

- Expo (SDK 58) / React Native / TypeScript
- Expo Router (file-based routing in `app/`)
- NativeWind (Tailwind) styling
- AsyncStorage for app data, SecureStore for PIN
- `node:test` for pure service tests

## Getting started

```bash
npm install
npm run start
```

Then run on a device/emulator:

```bash
npm run android
# or
npm run ios
# or
npm run web
```

## Scripts

- `npm run start` – start Expo dev server
- `npm run android` / `ios` / `web` – platform targets
- `npm run lint` – ESLint + Prettier check
- `npm run format` – auto-fix lint/format
- `npm test` – run unit tests (`node --test tests/*.test.mjs`)

## Project structure

- `app/` – routes/screens (tabs, accounts, transactions, budgets, goals, recurring, settings, auth)
- `src/modules/dashboard/components/` – shared UI/providers
- `src/modules/dashboard/services/` – pure domain/storage helpers (transactions, analytics, backup, recurring, etc.)
- `src/security/` – PIN storage/verification
- `tests/` – node tests for pure services

## Data & privacy

All financial data is stored locally on the device. Backups are user-exported JSON files you control.

**Security posture (MVP, accepted):** the optional 4-digit PIN is stored/verified in SecureStore and acts as an in-app access gate; the PIN is never included in backups. Accounts/transactions/budgets/goals/recurring data are stored locally in AsyncStorage as plain JSON (not encrypted at rest). This is suitable for a personal/local beta, but it is **not** hardened against device/file-level access (e.g. rooted/jailbroken device, forensic/malware access). For a public/high-risk release, add at-rest encryption and consider encrypted/password-protected backups.
