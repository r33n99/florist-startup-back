# florist-studio-api

Express + TypeScript API для MVP флористического back-office.

## Запуск

```bash
npm install
cp .env.example .env
npm run start:dev
```

API стартует на `http://localhost:3101`.

## Эндпоинты MVP

- `GET /healthz`
- `GET /flowers`
- `POST /bouquets/calculate`
- `GET /bouquets`
- `POST /bouquets`
