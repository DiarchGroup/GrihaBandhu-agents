# Floor Plan Generator — Phase 1

Generates a single conceptual 2D floor plan image from a short form and lets the
customer download it as a PNG. Lead capture is handled upstream at login, so this
feature does not collect contact details itself.

## Running it locally

You need Node 20+ and an OpenAI API key from the [OpenAI dashboard](https://platform.openai.com/api-keys).

**1. Backend** (port 3001):

```bash
cd floor-plan-feature/backend
npm install
cp .env.example .env     # then paste your OPENAI_API_KEY and set COMPANY_NAME
npm run dev
```

**2. Frontend** (port 5173), in a second terminal:

```bash
cd floor-plan-feature/frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api/*` to the backend, so both must be running.

`GET /api/health` reports whether the key was picked up.

## Environment

| Variable         | Required | Notes                                             |
| ---------------- | -------- | ------------------------------------------------- |
| `OPENAI_API_KEY` | yes      | From the OpenAI dashboard. Never commit it.       |
| `COMPANY_NAME`   | no       | Company display name, reported by `/api/health`.  |
| `OPENAI_MODEL`   | no       | Defaults to `gpt-image-1-mini`.                   |
| `PORT`           | no       | Backend port, defaults to `3001`.                 |

## Generated images

The plan is returned straight from the image model with no burned-in watermark. The
in-image title block ("Conceptual Plan — For visualization only"), which comes from
the prompt, is the only disclaimer on the download.

Generated PNGs are also written to the OS temp directory as `floor-plan-<id>.png` so
you can eyeball them on the server. They are not served from there.

## Endpoints

- `POST /api/floor-plan/generate` → `{ imageBase64, generationId, prompt }`

## Known Phase 1 caveats

- `prompt` is returned in the generate response for debugging. **Remove it before prod.**
- No rate limiting, CAPTCHA, or abuse controls — deliberately out of scope for Phase 1.
