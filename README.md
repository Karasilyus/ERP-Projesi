# AI-Native ERP

Bu depo, çok kiracılı, modüler ve yapay zekâ destekli ERP platformunun teknik tasarımını ve geliştirme sürecini yönetir.

## Kurulum

Komutlar PowerShell içindir ve aksi belirtilmedikçe depo kökünde çalıştırılır.

### Gereksinimler

- Node.js 22.12 veya üzeri 22.x ya da 24.x (test aracı Vitest bunu gerektirir) ve npm
- Docker Desktop (Docker Compose dahil)
- Git

### Sıfırdan yerel kurulum

1. Depoyu alın ve bağımlılıkları kurun:

   ```powershell
   git clone https://github.com/Karasilyus/ERP-Projesi.git
   Set-Location ERP-Projesi
   npm install
   ```

2. Ortam dosyalarını oluşturun. Komutlar mevcut dosyaların üzerine yazmaz:

   ```powershell
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   if (-not (Test-Path apps\web\.env.local)) { Copy-Item apps\web\.env.example apps\web\.env.local }
   ```

3. `apps/web/.env.local` içinde API adresini yerel API portuna ayarlayın:

   ```text
   NEXT_PUBLIC_API_BASE_URL=http://localhost:3002/api/v1
   ```

4. Auth secret'larını üretin. Komutu **iki kez** çalıştırın; ilk sonucu `.env` içindeki `AUTH_ACCESS_TOKEN_SECRET`, ikincisini `AUTH_REFRESH_TOKEN_SECRET` değerine yazın:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
   ```

5. PostgreSQL ve Redis'i başlatın, ardından Prisma istemcisini üretip migration'ları uygulayın:

   ```powershell
   docker compose up -d --wait db redis
   npm run db:generate
   npm run db:deploy
   ```

   Migration `erp_app` uygulama rolünü parolasız oluşturur. Yeni bir yerel kurulumda
   bu rol için parolayı etkileşimli olarak belirleyin (örnek varsayılan `erp`
   sahibi ve veritabanı içindir; farklıysa kendi değerlerinizi kullanın):

   ```powershell
   docker compose exec db psql -U erp -d erp -c '\password erp_app'
   ```

   `DATABASE_URL` içindeki `replace-with-app-password` bölümünü aynı parolayla
   değiştirin. Güçlü, URL'de kaçış gerektirmeyen bir parola kullanın; özel
   karakterler kullanılırsa URL içinde yüzde kodlaması gerekir. Parolayı
   paylaşmayın veya repoya eklemeyin. `DATABASE_MIGRATION_URL` sahip rolün
   bağlantısı olarak kalmalıdır. **Mevcut kurulumlarda** `erp_app` parolasını
   değiştirmeden önce diğer uygulamalarla koordine edin: PostgreSQL rolleri
   aynı sunucudaki veritabanları arasında paylaşılır.

   Sonra başlangıç verilerini (seed) yükleyin:

   ```powershell
   npm run db:seed
   ```

6. API ve web uygulamasını iki ayrı terminalde başlatın:

   ```powershell
   npm run dev:api
   ```

   ```powershell
   npm run dev:web
   ```

7. API'yi ve veritabanı bağlantısını kontrol edin:

   ```powershell
   Invoke-RestMethod http://localhost:3002/health
   Invoke-RestMethod http://localhost:3002/health/ready
   ```

### Portlar

| Bileşen | Adres |
| --- | --- |
| Web | `http://localhost:3000` |
| API (host üzerinde, `PORT=3002`) | `http://localhost:3002` (Swagger: `/api/docs`) |
| API (Docker Compose) | `http://localhost:3001` |
| PostgreSQL | `localhost:5432` |
| Redis | `localhost:6379` |

`PORT` tanımlı değilse host üzerindeki API 3000 portunu kullanır ve web ile çakışır. Mevcut bir `.env` dosyanızda `PORT` yoksa `PORT=3002` ekleyin veya yalnız o terminal için verin:

```powershell
$env:PORT='3002'; npm run dev:api
```

### Ortam değişkenleri

- `.env` ve `.env.local` commit edilmez; `.env.example` yalnız yerel geliştirmeye yönelik örnek değerler içerir.
- `DATABASE_URL` ayrı ve kısıtlı `erp_app` uygulama rolünü, `DATABASE_MIGRATION_URL` ise migration ve seed için sahip rolü kullanır. Başka bir veritabanını hedeflerken **ikisini birlikte** değiştirin; yalnız `DATABASE_URL` değiştirilirse migration ve seed yine `DATABASE_MIGRATION_URL` adresine uygulanır. Uygulamada sahip veya superuser rolü kullanmayın; satır düzeyi güvenlik (RLS) koruması aşılabilir.
- `CORS_ALLOWED_ORIGINS` virgülle ayrılmış, yol içermeyen açık origin listesidir; joker kabul edilmez. Tanımlı değilse geliştirmede yalnız `http://localhost:3000` kabul edilir, production'da hiçbir origin kabul edilmez.
- PostgreSQL kullanıcı adı ve parolası yalnız veri volume'ü ilk oluşturulurken uygulanır; sonradan `.env` içinde değiştirmek mevcut veritabanını güncellemez.

### Docker

```powershell
docker compose ps          # servis ve sağlık durumu
docker compose logs db     # servis logları
docker compose stop        # servisleri durdurur
docker compose down        # container'ları kaldırır, verileri korur
```

`docker compose down -v` (`--volumes`) veritabanı verilerini kalıcı olarak siler; bilinçli bir sıfırlama dışında kullanmayın.

**Güvenlik uyarısı:** Compose API servisi şu anda veritabanına superuser ile bağlanır; bu bağlantıda RLS uygulanmaz. Ayrıca auth secret'ları ve `CORS_ALLOWED_ORIGINS` servise aktarılmaz. Bu nedenle Compose API servisini kullanmayın; API'yi yukarıdaki gibi `erp_app` ile host üzerinde çalıştırın. Ayrıntılar: [Backend API](apps/api/README.md).

### Migration ve seed

```powershell
npm run db:deploy    # mevcut migration'ları uygular
npm run db:migrate   # şema değişikliğinden yeni migration üretir (yalnız geliştirme)
npm run db:seed      # izin sözlüğü ve sistem rollerini ekler; tekrar çalıştırılabilir
```

Migration ve seed sahip rolün `DATABASE_MIGRATION_URL` bağlantısını kullanır.
İki tenantlı RLS testi ve mevcut doğrulama durumu için [S1-T12 notuna](tasks/completed/S1-T12.md) bakın.

### Test ve doğrulama

```powershell
npm run test:api        # API birim testleri
npm run test:e2e:api    # API e2e testleri (veritabanı gerektirmez)
npm run lint:api
npm run typecheck:api
npm run build:api
npm run lint:web
npm run typecheck:web
npm run build:web
```

API testleri, typecheck ve build için önce `npm run db:generate` çalışmış olmalıdır.

## Agentlar için başlangıç

Sırasıyla [Agent kuralları](AGENTS.md), [Agent çalışma kılavuzu](docs/09_AGENT_GUIDE.md), ilgili teknik doküman, [Sprint 1 planı](docs/05_SPRINT_1.md), [görev dosyaları](tasks/) ve [tamamlanma notları](tasks/completed/) okunur.

## Dokümanlar

- [Kaynak incelemesi](docs/00_SOURCE_ANALYSIS.md)
- [Teknoloji envanteri](docs/01_TECH_STACK.md)
- [Mimari tasarım](docs/02_ARCHITECTURE.md)
- [Veritabanı tasarımı](docs/03_DATABASE.md)
- [API tasarımı](docs/04_API.md)
- [Backend API uygulaması](apps/api/README.md)
- [Frontend uygulaması](apps/web/README.md)
- [Sprint 1 planı](docs/05_SPRINT_1.md)
- [İlerleme tablosu](docs/06_PROGRESS.md)
- [Karar kaydı](docs/07_DECISION_LOG.md)
- [Öğrenme ve geri bildirim kaydı](docs/08_LEARNINGS.md)
- [Agent çalışma kılavuzu](docs/09_AGENT_GUIDE.md)
- [Agent kuralları](AGENTS.md)
- [Görev şablonu](tasks/TASK_TEMPLATE.md)
- [Katkı rehberi](CONTRIBUTING.md)

## Mevcut aşama

Sprint 1 devam ediyor; güncel görev durumu [ilerleme tablosunda](docs/06_PROGRESS.md) tutulur. GitHub repository'si: https://github.com/Karasilyus/ERP-Projesi.

## Genel hedefler

1. Güvenli multi-tenant platform çekirdeği
2. Kimlik doğrulama ve temel RBAC
3. CRM, Inventory, Finance ve HR modülleri
4. Backend servisleri üzerinden güvenli AI araç çağrıları
5. Tenant erişimli RAG ve denetlenebilir AI kayıtları
