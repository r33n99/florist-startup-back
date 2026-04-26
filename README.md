# florist-studio-api

Express + TypeScript API для MVP флористического back-office.

## Запуск

```bash
cp .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run start:dev
```

API стартует на `http://localhost:3101`.

## PostgreSQL

API использует PostgreSQL через Prisma. В `.env` должен быть `DATABASE_URL`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/florist_studio?schema=public"
```

Локально:

```bash
npm run db:migrate
npm run db:seed
```

На деплое:

```bash
npm run db:deploy
npm run db:seed
```

Для Render build command можно использовать:

```bash
npm install && npm run db:deploy && npm run build
```

## Эндпоинты MVP

- `GET /healthz`
- `GET /flowers`
- `GET /misc-products`
- `POST /calculate/mixed`
- `GET /history/bouquets`
- `POST /history/bouquets`
- `GET /history/misc`
- `POST /history/misc`
