# Kaynak Şartname İncelemesi

Kaynak: `AI-Native ERP | Teknik Tasarım Dokümanı`, sürüm 1.0, 28 Aralık 2026.

## Ürün özeti

Platform çok kiracılı bir SaaS ERP olarak tasarlanmalıdır. İlk kapsam ortak ERP çekirdeği ile CRM, Inventory, Finance ve HR modüllerini kapsar. MVP'de tam muhasebe, e-Fatura/e-Arşiv, bordro ve ileri üretim/lojistik kapsam dışındadır.

## Kesin gereksinimler

| Alan | Gereksinim |
|---|---|
| Mimari | Modüler monolit; NestJS modülleri domain sınırlarıyla ayrılır |
| Frontend | Next.js + TypeScript |
| Backend | NestJS + TypeScript |
| Veri erişimi | Prisma |
| Veritabanı | PostgreSQL |
| Tenant izolasyonu | `company_id`, backend tenant context ve PostgreSQL RLS |
| Kimlik | Register, login, refresh, logout |
| Yetkilendirme | Veritabanında dinamik rol ve permission |
| API | REST, `/api/v1`, OpenAPI, DTO validation |
| AI | Backend tool calling, RAG, allowlist, insan onayı |
| Depolama | S3 uyumlu object storage |

## Sprint 1 çıktıları

Sprint 1 sonunda register/login, firma oluşturma, üyelik, aktif tenant seçimi ve tenant izolasyonu çalışan bir platform çekirdeği olarak teslim edilmelidir.

### Kabul kriterleri

- Yeni kullanıcı kayıt olabilir ve giriş yapabilir.
- Firma oluşturulduğunda Owner üyeliği otomatik atanır.
- Kullanıcı üye olduğu firmaları listeleyebilir ve aktif firma seçebilir.
- Aktif firma üyeliği ve rolü backend tarafında doğrulanır.
- Tenant A, Tenant B verisine API veya RLS ile erişemez.
- Frontend ve backend temel akışlarda birlikte çalışır.
- Migration temiz veritabanına uygulanabilir.

## Tespit edilen açık teknik kararlar

1. Ürün adı ve marka adı henüz belirlenmemiş.
2. Token erişim süresi, refresh rotasyonu ve cookie/CORS politikaları netleştirilmeli.
3. Firma slug oluşturma ve benzersizlik davranışı belirlenmeli.
4. Davet akışının token formatı ve süreleri tasarlanmalı.
5. Şifre reset, MFA, e-posta doğrulama ve hesap kilitleme MVP sonrası mı uygulansın karar verilmelidir.
6. RLS policy'lerinin Prisma transaction bağlantısında kurulum davranışı doğrulanmalı.
7. AI sağlayıcı/LLM modeli ve embedding modeli henüz seçilmemiş.
8. KVKK, yedekleme, saklama ve mevzuat kapsamları ticari lansman öncesi hukuk uzmanı ile değerlendirilmeli.

## İlk uygulama sırası

1. Repository ve geliştirme ortamı
2. Kimlik ve tenant veri modeli
3. Register/login/refresh/logout
4. Firma oluşturma ve üyelik
5. Tenant context ve RLS
6. İki tenant izolasyon testi
7. Auth ve firma ekranları
8. README, çevre değişkenleri ve OpenAPI
