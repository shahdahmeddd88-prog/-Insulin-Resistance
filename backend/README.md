# Backend

FastAPI backend for the KNN insulin resistance model.

## Local Development

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

The API will run at `http://127.0.0.1:8000`.

## Endpoints

- `GET /health`
- `POST /predict`

## Vercel

Deploy this folder as a Vercel project and keep the model file at `backend/model/knn_model.pkl`.

Set `ALLOWED_ORIGINS` to the deployed frontend domain for production.
