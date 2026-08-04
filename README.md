# Insulin Resistance Predictor

Full-stack replacement for the Gradio interface using:

- FastAPI backend in `backend`
- Next.js frontend in `frontend`
- Existing KNN model file at `backend/model/knn_model.pkl`

## Local Development

Run the backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Run the frontend:

```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

The frontend uses `NEXT_PUBLIC_API_URL` to call the FastAPI backend.

## Vercel Deployment

Deploy as two Vercel projects from the same GitHub repository:

1. Backend project root: `backend`
2. Frontend project root: `frontend`

For the frontend Vercel project, add:

```text
NEXT_PUBLIC_API_URL=https://your-backend-domain.vercel.app
```

For the backend Vercel project, add:

```text
ALLOWED_ORIGINS=https://your-frontend-domain.vercel.app
```

Docker is not required.
