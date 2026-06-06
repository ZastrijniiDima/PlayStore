# PlayStore

Digital game store with social profiles, wallet, promo codes, wishlist, reviews, support chat, and Telegram support bridge.

## Production Deploy

1. Point your domain A record to the server IP.
2. Install Docker and Docker Compose on the server.
3. Copy `.env.example` to `.env` and fill production values.
4. Copy `backend/.env.example` to `backend/.env` and fill backend secrets.
5. Run:

```bash
docker compose up -d --build
```

Caddy serves the React app, proxies `/api/*` and `/uploads/*` to the backend, and obtains HTTPS certificates for `DOMAIN`.

## Useful Commands

```bash
docker compose ps
docker compose logs -f backend
docker compose logs -f caddy
docker compose exec backend npx prisma migrate status
```
