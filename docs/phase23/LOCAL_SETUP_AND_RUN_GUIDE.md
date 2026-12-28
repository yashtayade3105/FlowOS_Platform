# FlowOS Platform — Local Setup & Run Guide

## 1. Prerequisites
- Python `.venv` configured inside `Company_Project_V2` with Phase 22 dependencies.
- Node.js (`>= 20`) and `npm install` completed in `FlowOS_Platform`.
- Populated Phase 21 SQLite registry at `Company_Project_V2\data\v4\phase21_registry\flowos_v4_registry.sqlite3`.

## 2. Configure Server-Only Secrets (Never Commit `.env.local`)
Copy `.env.example` to `.env.local` in `FlowOS_Platform` and set server-side tokens (`>= 32` characters matching the backend):

```ini
FLOWOS_V4_URL=http://127.0.0.1:8044
FLOWOS_V4_API_READ_TOKEN=<32+-char-read-token>
FLOWOS_V4_API_INFER_TOKEN=<32+-char-infer-token>
FLOWOS_V4_API_OPS_TOKEN=<32+-char-ops-token>
# Required only when running production `next start`:
FLOWOS_OPERATOR_KEY=<24+-char-operator-key>
```

> **Important:** Never prefix V4 backend tokens with `NEXT_PUBLIC_`. All secrets remain strictly inside Node.js server routes (`pages/api/v4.ts`).

## 3. Start Local Phase 22 Backend (`Company_Project_V2`)
Run from `Company_Project_V2\flowos_v4` pointing `--project` at `Company_Project_V2`:

```powershell
$env:FLOWOS_V4_API_READ_TOKEN = "<same-32+-char-read-token>"
$env:FLOWOS_V4_API_INFER_TOKEN = "<same-32+-char-infer-token>"
$env:FLOWOS_V4_API_OPS_TOKEN = "<same-32+-char-ops-token>"
..\.venv\Scripts\python.exe -m src.flowos_v4.phase22 serve `
  --project "E:\COMPANY_MAIN_FOLDER_ONESMARTER\COMPANY_PROJECT_1\Company_Project_V2" `
  --host 127.0.0.1 `
  --port 8044
```

## 4. Start FlowOS Frontend (`FlowOS_Platform`)
### Development Mode
```powershell
npm run dev -- --hostname 127.0.0.1 --port 3000
```
In development mode, the UI automatically connects to V4 Connected Mode when `FLOWOS_V4_URL` and server tokens are configured.

### Production Mode
```powershell
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```
Open `http://127.0.0.1:3000`, navigate to **Settings**, enter `FLOWOS_OPERATOR_KEY`, and click **Apply connection**.

## 5. Run Frontend Checks
```powershell
npm run typecheck
npm test
npm run build
```
