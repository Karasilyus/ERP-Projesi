# Öğrenme, Zorluk ve Geliştirme Kaydı

Bu dosya her görevin sonunda güncellenir. Her kayıt gerçekte yapılan değişiklik ve kanıtlanmış öğrenimi belirtmelidir.

## 2026-12-30 19:03 - S1-T13 gerçek PostgreSQL testi

### Zorluklar
- RLS açıkken PostgreSQL tekillik hatasında sütun adını gizler; Prisma `meta.target` değeri `null` olur. Aynı adlı ikinci firma 500 döndürüyordu; kontrol `meta.modelName` ile düzeltildi.
- Sahte Prisma kullanan testler bu hatayı gizledi.

### Geliştirilebilir
- Veritabanı davranışına bağlı hata yönetimi gerçek PostgreSQL entegrasyon testiyle doğrulanmalı.

## 2026-12-30 18:57 - S1-T12 RLS

### Zorluklar
- Context öncesi firma/üyelik okumaları için ayrı, salt okunur `app.current_user` policy'leri gerekti.
- Compose API'si superuser ile bağlandığından orada RLS etkisizdir (açık).

### Geliştirilebilir
- Yeni tenant tablosu eklenirken GRANT, RLS policy ve `tenant-guard.extension.ts` kaydı birlikte yapılmalı.

## 2026-12-30 18:54 - S1-T15 README/env

### Yapılanlar
- README ve `.env.example` hazırlandı (DB/DevOps); Node sürüm şartı Vitest ile uyumlu olarak `^22.12.0 || >=24.0.0` yapıldı; web örnek API portu 3002 oldu.

### Açık konular
- Depoda commit yok; `git clone` ile sıfırdan kurulum henüz mümkün değil.

## 2026-12-30 18:50 - S1-T11 tenant context

### Zorluklar
- Yalnız `app.current_tenant` tabanlı RLS, context'siz çalışan firma/üyelik akışlarını bozar.
- Compose'daki veritabanı kullanıcısı superuser'dır; RLS için ayrı uygulama rolü gerekir.

## 2026-12-30 18:48 - S1-T10 firma ve üyelik

### Yapılanlar
- Firma uçları eklendi; frontend'in beklediği `{ id, name, slug }` alanları backend yanıtıyla uyumlu.
- Davet, üye yönetimi ve firma güncelleme Sprint 2'ye bırakıldı.

### Geliştirilebilir
- Admin/Member rollerinin firma kopyaları üye yönetimi göreviyle üretilmeli.

## 2026-12-30 18:45 - S1-T07/T08/T09 kontrolü

### Yapılanlar
- API build/lint/typecheck, 12 birim ve 9 e2e test; web lint/typecheck/build yeniden çalıştırıldı, hepsi başarılı.

### Zorluklar
- Testler Prisma'yı izole eder; gerçek PostgreSQL akışı ayrıca doğrulanmalı.
- `compose.yaml` API ortamı `AUTH_ACCESS_TOKEN_SECRET` ve `AUTH_REFRESH_TOKEN_SECRET` değerlerini henüz aktarmıyor.

## 2026-12-30 16:02 - S1-T04/T05/T06 doğrulaması

### Zorluklar
- Geçici veritabanı testinde yalnız `DATABASE_URL` değiştirmek yetmez: `prisma migrate` `DATABASE_MIGRATION_URL` kullanır. İkisi birlikte değiştirilmezse migration geliştirme veritabanına gider (komut çalıştırılmadan önce düzeltildi).
- Windows PowerShell 5.1, `docker inspect --format` içindeki çift tırnakları siler; `{{json .Mounts}} | ConvertFrom-Json` kullanılmalı.

### Geliştirilebilir
- Geçici veritabanında migration ve seed doğrulaması CI adımına dönüştürülebilir.

## 2026-12-30 - S1-T05 migration ortam değişkenleri

### Zorluklar
- Kullanıcının migration denemesi eksik `DATABASE_MIGRATION_URL` nedeniyle başarısız oldu. Prisma komutu API workspace'inden çalıştığından kök `.env` ayrıca yüklenmelidir.

### Yapılanlar
- Migration ve seed komutlarına kök `.env` yüklemesi eklendi; mevcut ortam değişkenleri önceliklidir.

### Sonraki adımlar
- Yerel `.env` dosyasına `DATABASE_MIGRATION_URL` eklenmesinden sonra migration ve seed doğrulansın.

### Kanıtlar
- Kök `.env` içindeki `DATABASE_URL` değerinin komut ortamına yüklendiği ve Prisma şemasının test amaçlı migration URL'siyle veritabanına bağlanmadan doğrulandığı görüldü.
- `docker compose build api`, API lint, unit/e2e testleri ve typecheck başarılı.
- Kullanıcının paylaştığı `npm run db:deploy` çıktısına göre ilk migration başarıyla uygulandı; tekrar çalıştırma ve constraint doğrulaması henüz yapılmadı.
- Kullanıcı seed'i iki kez çalıştırdı; son çalıştırma sonrası `$LASTEXITCODE` değeri `0` idi. Kayıt içerikleri henüz doğrulanmadı.

## 2026-12-30 - Yerel port ve CORS uyumu

### Yapılanlar
- Frontend dev/start komutları web için 3000, örnek yapılandırma API için 3001 kullanır. Bu port eşlemesi karar günlüğüne onaylı karar olarak işlenmedi; kullanıcı onayı bekliyor.
- API'ye `CORS_ALLOWED_ORIGINS` ile yapılandırılan, kimlik bilgili CORS desteği eklendi; geliştirme varsayılanı `http://localhost:3000`.

### Zorluklar
- Compose `NODE_ENV=production` kullanıyor ve `CORS_ALLOWED_ORIGINS` değişkenini API'ye aktarmıyor. Bu yüzden Docker'daki API hiçbir origin'e izin vermez. Compose değişikliği güvenlik sınırını etkilediği için açık kullanıcı onayı bekliyor.

### Sonraki adımlar
- Onaydan sonra Compose'a origin'i ekle, API imajını yeniden oluştur ve tarayıcıda CORS'u doğrula.

### Kanıtlar
- API lint, typecheck, unit (9), e2e (5) ve build başarılı. Çalışan Docker API'sinde CORS doğrulanmadı.

## Kayıt şablonu

```markdown
## AAAA-AA-GG - Görev ID

### Yapılanlar
- ...

### Zorluklar
- ...

### Değişen kararlar
- ...

### Geliştirme önerileri
- ...

### Sonraki adımlar
- ...

### Kanıtlar
- Test/build komutu ve sonucu
```

## İlk temel gözlem

| Konu | Gözlem | Aksiyon |
|---|---|---|
| Tenant izolasyonu | Yalnızca RLS veya yalnızca backend kontrolü yeterli değil | İki katmanlı kontrol ve otomatik test |
| AI güvenliği | Direkt DB erişimi veri sızıntısı riski taşır | Tool allowlist, approval ve audit |
| Veritabanı | Stok/finans geçmişinin silinmemesi gerekir | Transaction ve immutable hareket kayıtları |
| Sprint planı | Bütün modülleri aynı anda geliştirmek karmaşıklığı artırır | Modülleri bağımlılıklar sırasıyla teslim etmek |

## 2026-12-30 - Sprint 1 görev takvimini eklemek

### Yapılanlar
- 15 Sprint 1 görevine tarih, saat ve 4 saatlik planlama bloğu eklendi.
- Sprint takvimi ve ilerleme tablosu aynı tarihlerle güncellendi.

### Zorluklar
- Tamamlanma eforu ölçülmediğinden ayrılan süreler yalnızca çalışma bloklarıdır.

### Değişen kararlar
- Hafta sonları ve 1 Ocak resmi tatili atlanarak görev takvimi iş günlerine dağıtıldı.
- Türkiye saati (UTC+3) ve günde 4 saat kapasite varsayıldı.

### Geliştirme önerileri
- İlk görevlerden sonra gerçek eforla takvimi yeniden tahmin et.
- Agent görevleri paralel çalıştırılacaksa günlük kapasite ve bağımlılıkları tekrar planla.

### Sonraki adımlar
- Sprint 1 görevlerini başlatınca gerçek başlangıç/bitiş zamanlarını kaydet.

## 2026-12-30 - S1-T01 repository bağlantısı

### Yapılanlar
- Kullanıcının verdiği `https://github.com/Karasilyus/ERP-Projesi.git` adresi yerel `origin` remote'u olarak ayarlandı.
- `git ls-remote origin` başarılı oldu; uzak dal referansı döndürmedi.

### Zorluklar
- `gh auth status` GitHub oturumu olmadığını bildirdi.
- GitHub API repository metadata isteği rate limit'e takıldığı için görünürlük ve varsayılan dal teyit edilemedi.
- Branch koruma ayarları kimlik doğrulama olmadan uygulanamadı.

### Değişen kararlar
- Yok.

### Geliştirme önerileri
- GitHub CLI oturumu sağlandığında repository görünürlüğünü, varsayılan dalı ve branch korumasını doğrula.

### Sonraki adımlar
- `gh auth login` sonrası `main` branch korumasını etkinleştir.

### Kanıtlar
- `git remote -v`: origin adresi beklenen URL.
- `git ls-remote origin`: başarılı, listelenecek uzak ref yok.
- `gh auth status`: oturum yok; branch koruması uygulanmadı.

## 2026-12-30 - S1-T02 Next.js uygulamasını kurmak

### Yapılanlar
- `apps/web` altında Next.js, React ve TypeScript uygulaması oluşturuldu.
- npm workspaces ile `apps/*` ve `packages/*` monorepo yapısı kuruldu; `@erp/ui` ortak paket iskeleti eklendi.
- Türkçe temel sayfa/layout, lint, typecheck, build komutları ve örnek API adresi tanımlandı.

### Zorluklar
- Next.js oluşturucusu `apps` üst dizini mevcut olmadığında uygulama yolunu yazılabilir kabul etmedi; üst dizin oluşturulduktan sonra kurulum tamamlandı.
- S1-T01 GitHub oturumu nedeniyle engelliydi; kullanıcı kararıyla bu görev bağımlılığı aşılmadan S1-T02 yürütüldü.

### Değişen kararlar
- DEC-006 kapsamında npm workspaces ve npm lockfile kararlaştırıldı.

### Geliştirme önerileri
- `.env.example` içindeki `3001` API portunu backend kurulumu sırasında doğrula.
- Ortak UI paketi için bileşen ve görsel dil kararlarını ilgili ekranlar yapılırken netleştir.

### Sonraki adımlar
- Frontend auth ve firma ekranları için S1-T10 backend akışlarının tamamlanmasını bekle; ardından S1-T14'ü uygula.

### Kanıtlar
- `npm run lint:web` başarılı.
- `npm run typecheck:web` başarılı.
- `npm run build:web` başarılı; `/` ve `/_not-found` statik üretildi.

## 2026-12-30 - S1-T03 NestJS API iskeleti

### Yapılanlar
- `apps/api` NestJS API workspace'i, liveness health endpointi, global validation ve hata yanıtı filtresi eklendi.
- Swagger/OpenAPI `/api/docs` altında açıldı; iş API yolları `/api/v1` önekini kullanır.
- Kök npm scriptleri API geliştirme, build, lint, test ve typecheck için eklendi.

### Zorluklar
- NestJS CLI'nin varsayılan NestJS 12 sürümü, seçilen `@nestjs/swagger` 11 paketiyle peer dependency uyuşmazlığı oluşturdu. NestJS 11 sürümü seçilince kurulum başarılı oldu.

### Değişen kararlar
- API için Vitest + Supertest kullanımı belirlendi; NestJS 11 sürüm gerekçesi DEC-013'te kaydedildi.

### Geliştirme önerileri
- Başka NestJS paketleri eklerken peer dependency aralığını framework sürümüyle birlikte doğrula.

### Sonraki adımlar
- PostgreSQL/Compose ve Prisma migration görevleri; ardından identity/tenant modeli.

### Kanıtlar
- `npm run build:api`, `npm run lint:api`, `npm run test:api`, `npm run test:e2e:api`, `npm run typecheck:api`: başarılı.

## 2026-12-30 - S1-T04 Docker servis doğrulaması

### Yapılanlar
- Docker Engine açıldıktan sonra PostgreSQL, Redis ve API Compose servisleri başlatıldı.
- API imajında workspace'e özel bağımlılıkların runtime aşamasına da kopyalanması sağlandı.

### Zorluklar
- İlk API konteyneri `@nestjs/config` paketini bulamadı; npm bu paketi API workspace'inin kendi `node_modules` dizinine kurmuştu.

### Sonraki adımlar
- Migration ve seed uygulamasını doğrula; volume verisinin servis yeniden başlatılması sonrasında korunduğunu test et.

### Kanıtlar
- `docker compose up --build -d api`: başarılı; `docker compose ps --all`: üç servis sağlıklı.
- `/health`: HTTP 200; `/health/ready`: `database: connected`.
- `npm run lint:api`, `npm run test:api`, `npm run test:e2e:api`, `npm run typecheck:api`: başarılı.

## 2026-12-30 - S1-T05/S1-T06 Prisma identity temeli

### Yapılanlar
- User, Company, Membership, Role, Permission, RolePermission, CompanyModule ve AuditLog Prisma modelleri eklendi.
- UUID, UTC `TIMESTAMPTZ`, JSONB, şirket slug/e-posta benzersizlikleri ve firma-rol bileşik membership ilişkisi tanımlandı.
- PostgreSQL initial migration SQL'i üretildi; Owner/Administrator/Member rol şablonları ve permission sözlüğü için idempotent seed eklendi.
- Prisma generate/migrate/deploy/seed kök ve API workspace komutlarıyla kullanılabilir hale getirildi.

### Zorluklar
- Prisma schema, client generation ve TypeScript doğrulaması başarılı; Docker Engine yokluğu migration uygulamasını ve seed tekrarlanabilirlik testini engelledi.
- `npm audit` Prisma 6 CLI'nin dev dependency ağacında yüksek seviyeli advisory bildirdi; otomatik `--force` çözümü Prisma 8'e major yükseltme önerdiği için mevcut Prisma 6 koduyla körlemesine uygulanmadı.

### Değişen kararlar
- Prisma 6.19.1 ve PostgreSQL migration CLI kullanımı eklendi; mevcut şema/migration formatı ile uyumlu sürüm sabitlendi.

### Geliştirme önerileri
- Docker Engine açıldığında initial migration'ı boş DB'ye uygula, seed'i iki kez çalıştır ve başlangıç koşullarını doğrula.
- Prisma CLI audit bulgusunu ayrı sürüm yükseltme çalışmasında Prisma 8 config/client migration gereksinimleriyle değerlendir.

### Sonraki adımlar
- Docker Engine doğrulaması tamamlandıktan sonra auth/register-login görevlerine geç.

### Kanıtlar
- `npx prisma validate --schema .\\prisma\\schema.prisma`: başarılı.
- `npm run db:generate`: başarılı.
- `npm run build:api`, `npm run lint:api`, `npm run test:api`, `npm run test:e2e:api`, `npm run typecheck:api`: başarılı.
- `docker compose config --quiet`: başarılı; container çalıştırılamadı.
- Çalışan API'de `/health` ve `/api/docs`: HTTP 200.

## 2026-12-30 - S1-T04 PostgreSQL/Compose hazırlığı

### Yapılanlar
- Kök `compose.yaml` içine PostgreSQL 17, Redis 7 ve NestJS API servisleri eklendi.
- PostgreSQL/Redis health check'leri, loopback'e bağlı host portları ve kalıcı veri volume'leri tanımlandı.
- API image build dosyası (non-root runtime), API readiness health check'i, kök `.env.example` ve Prisma üzerinden `SELECT 1` readiness endpointi eklendi.

### Zorluklar
- Docker CLI yüklü; Docker Engine named pipe yok ve Docker Desktop/service bulunamadı. Bu nedenle servisler başlatılamadı ve canlı DB bağlantısı henüz kanıtlanamadı.
- Nest build incremental cache'i `dist/main.js` çıktısını eksik bırakabildi; `apps/api/tsconfig.build.json` içinde incremental derleme kapatılınca temiz build tüm çıktıları üretti.

### Değişen kararlar
- API Compose içinde 3000 portunda, host üzerinde 3001 portunda yayınlanır; DB URL'leri host ve container ağları için ayrı ortam değişkenleridir.

### Geliştirme önerileri
- Compose ile başlatma ve readiness kontrolünü Docker Engine erişimi olan makinede tamamla; `.env.example` parolasını paylaşılan ortama taşımadan değiştir.
- Docker Engine açıldığında Compose ortam değişkenlerinin `.env` değerleriyle doğru önceliklendirildiğini doğrula; yerel API'nin kök `.env` yüklemesi HTTP smoke testiyle doğrulandı.

### Sonraki adımlar
- Docker Engine erişilebilir olduğunda container, volume ve DB readiness doğrulamasını tamamla; S1-T05 Prisma şeması eklendikten sonra temiz veritabanındaki migration akışını test et.

### Kanıtlar
- `docker compose config --quiet`: başarılı.
- `docker compose config --services`: `db`, `api`, `redis`.
- `docker info --format '{{.ServerVersion}}'`: başarısız; `dockerDesktopLinuxEngine` named pipe bulunamadı.
- `npm run build:api`, `npm run lint:api`, `npm run test:api`, `npm run test:e2e:api`, `npm run typecheck:api`: başarılı.
