# Frontend

Next.js interface for the insulin resistance prediction API.

## Local Development

```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_API_URL` in `.env.local` to the FastAPI backend URL.

## Vercel

Deploy this folder as the frontend Vercel project. Add the production backend URL as:

```text
NEXT_PUBLIC_API_URL=https://your-backend-domain.vercel.app
```
