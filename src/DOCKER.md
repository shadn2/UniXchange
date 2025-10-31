# Docker Setup

Local dev environment with all the services we need.

## What's running

- **PostgreSQL** (port 5432) - main database
- **Redis** (port 6379) - caching and chat presence  
- **MinIO** (ports 9000, 9001) - S3-compatible storage for images

## How to use

Start everything:
```bash
docker-compose up -d
```

Stop everything:
```bash
docker-compose down
```

See what's running:
```bash
docker-compose ps
```

Check logs:
```bash
docker-compose logs -f
```

## Access stuff

- **PostgreSQL**: localhost:5432
  - User: `unixchange`
  - Password: `dev_password`
  - Database: `unixchange_db`

- **Redis**: localhost:6379

- **MinIO Console**: http://localhost:9001
  - User: `minioadmin`
  - Password: `minioadmin123`

- **MinIO API**: http://localhost:9000

## Notes

All data is stored in Docker volumes so it persists between restarts. If you want to completely reset:
```bash
docker-compose down -v
```
