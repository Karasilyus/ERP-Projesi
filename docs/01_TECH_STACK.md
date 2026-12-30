# Teknoloji Envanteri

## Ana teknolojiler

| Katman | Teknoloji | İlk sürüm |
|---|---|---|
| Monorepo | npm/pnpm workspace veya Turborepo | Sprint 1 sonunda varsayılan karar |
| Frontend | Next.js, React, TypeScript | Evet |
| Backend | NestJS, TypeScript | Evet |
| Veri erişimi | Prisma | Evet |
| Veritabanı | PostgreSQL | Evet |
| Cache/Queue | Redis, BullMQ | Gerektiğinde |
| Dosya saklama | S3 uyumlu object storage | Sonraki sprint |
| AI | LLM API, RAG | Sprint 8-9 |
| Gözlemlenebilirlik | OpenTelemetry, Prometheus, Grafana | Sonraki aşama |

## Geliştirme araçları

| Amaç | Araç |
|---|---|
| Yerel ortam | Docker Compose |
| API dokümantasyonu | Swagger/OpenAPI |
| Test | Vitest veya Jest, Supertest, Playwright |
| TypeScript kontrolü | ESLint, Prettier, TypeScript strict |
| Migration | Prisma Migrate |
| CI/CD | GitHub Actions |
| Secret yönetimi | `.env` yerel, secret manager production |
| Kod inceleme | Pull request ve agent review |

## Kullanılacak sürümler

Sürümler proje kurulurken mevcut LTS sürümlere bağlanacaktır. En düşük Node.js sürümü, paket yöneticisi ve lockfile ilk Sprint 1 kurulum görevinde seçilip `docs/07_DECISION_LOG.md` ve `.nvmrc` dosyasına kaydedilecektir.

## Ortam değişkenleri

| Grup | Örnek değişkenler |
|---|---|
| Uygulama | `NODE_ENV`, `APP_URL`, `API_PORT`, `WEB_PORT` |
| Veritabanı | `DATABASE_URL`, `DATABASE_MIGRATION_URL` |
| Kimlik | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_TTL` |
| Redis | `REDIS_URL` |
| Nesne depolama | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` |
| AI | `LLM_API_KEY`, `LLM_MODEL`, `EMBEDDING_MODEL` |

Gerçek değerler `.env` dışında tutulmalı ve `.env.example` dosyasında yalnızca boş veya güvenli örnek değerler bulunmalıdır.
