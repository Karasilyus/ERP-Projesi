# Backend API

NestJS ve TypeScript ile geliştirilen REST API uygulaması. Uygulama, depo kökündeki npm workspace'in parçasıdır.

## Komutlar

Depo kökünden:

```bash
npm run dev:api
npm run build:api
npm run lint:api
npm run test:api
npm run test:e2e:api
npm run typecheck:api
npm run db:generate
npm run db:migrate
npm run db:deploy
npm run db:seed
```

Yerel bağımlılıkları başlatmak için depo kökünde `.env.example` dosyasını `.env` olarak kopyalayıp çalıştırın:

```bash
docker compose up --build
```

NestJS, depo kökündeki `.env` dosyasını yerel geliştirme sırasında yükler. Compose API'yi `http://localhost:3001`, PostgreSQL'i `localhost:5432` ve Redis'i `localhost:6379` üzerinde sunar. Host üzerinde çalışan API varsayılan olarak `http://localhost:3000` adresini kullanır; `PORT` ortam değişkeni ile port değiştirilebilir. Liveness kontrolü `/health`, PostgreSQL readiness kontrolü `/health/ready`, Swagger/OpenAPI arayüzü `/api/docs` adresindedir; iş API yolları `/api/v1` öneki kullanır.

Kimlik bilgili çapraz kaynak istekleri için `CORS_ALLOWED_ORIGINS` ortam değişkenine virgülle ayrılmış, yol içermeyen açık origin adresleri verilir (ör. `https://erp.example.com,https://admin.example.com`). Joker kabul edilmez. Değişken tanımlı değilse geliştirmede yalnızca `http://localhost:3000` kabul edilir; `NODE_ENV=production` ortamında hiçbir origin varsayılan olarak izinli değildir. Mevcut Compose dosyası bu değişkeni API servisine aktarmaz ve `NODE_ENV=production` kullanır; bu nedenle Compose ile çalışan API'de izinli origin yoktur.

PostgreSQL verisi `postgres_data` adlı kalıcı Compose volume'ünde tutulur. `docker compose down` volume'ü korur; yalnızca yerel veriyi sıfırlamak için `docker compose down --volumes` kullanın. `.env.example` içindeki kimlik bilgileri yalnızca yerel geliştirme içindir.

Prisma şeması depo kökündeki `prisma/schema.prisma` dosyasındadır. Veritabanı komutları kök `.env` dosyasını yükler; dosyada `DATABASE_URL` ve `DATABASE_MIGRATION_URL` bulunmalıdır. `db:migrate` geliştirme veritabanında migration oluşturup uygular; `db:deploy` mevcut migration'ları uygular; `db:seed` izin sözlüğü ve sistem rol şablonlarını ekler.

Kimlik uç noktaları `POST /api/v1/auth/register` ve `POST /api/v1/auth/login`; oturum uç noktaları `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout` ve `GET /api/v1/auth/me` adreslerindedir. Access ve refresh token'lar yalnızca `HttpOnly` cookie olarak gönderilir. Parolalar Argon2id ile hash'lenir; refresh token'ın kendisi yerine SHA-256 özeti veritabanında saklanır.

Firma uç noktaları `POST /api/v1/companies`, `GET /api/v1/companies` ve `GET /api/v1/companies/:id` adreslerindedir. Firma, firma kapsamlı Owner rolü ve üyelik tek transaction içinde oluşturulur; bunun için önce `db:seed` çalışmış olmalıdır (aksi halde `503` döner). Slug sunucuda firma adından üretilir, çakışmada rastgele bir sonek eklenir. Üye olunmayan veya var olmayan firma için detay isteği `403` döner.

Tenant'a ait veriler (`companyModule`, `auditLog` ve ileride eklenecek iş tabloları) `TenantDatabase.run({ userId, companyId }, (tx) => ...)` içinde sorgulanır. Wrapper üyeliği doğrular ve transaction süresince `app.current_tenant` ayarını kurar; `PrismaService` üzerinden doğrudan sorgu hata verir.

Geliştirme `.env` dosyasında `AUTH_ACCESS_TOKEN_SECRET` ve `AUTH_REFRESH_TOKEN_SECRET` için birbirinden farklı, en az 32 karakterlik rastgele değerler kullanın. PowerShell'de her secret için ayrı ayrı `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"` çalıştırıp sonucu yalnızca yerel `.env` dosyasına koyun; değerleri repoya eklemeyin. Bu değerler `compose.yaml` içine aktarılmadığı için Compose üzerinden çalışan API'nin auth/token başlatması için ayrıca ortam aktarımının yapılandırılması gerekir.
