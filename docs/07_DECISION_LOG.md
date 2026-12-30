# Mimari ve Teknik Karar Kayıdı

## Kullanılan durumlar

- `Önerildi`: Henüz kullanıcı veya ekip onayı beklemiyor.
- `Kararlaştırıldı`: Uygulanacak kanonik karar.
- `Değiştirildi`: Önceki karar yeniden değerlendirildi.
- `Reddedildi`: Uygulanmayacak yaklaşım.

## Kararlar

| ID | Tarih | Konu | Karar | Durum | Gerekçe |
|---|---|---|---|---|---|
| DEC-001 | 30.12.2026 | Mimari | Modular monolith | Kararlaştırıldı | Başlangıçta mikroservis karmaşasını önler |
| DEC-002 | 30.12.2026 | Tenant izolasyonu | Backend context + RLS | Kararlaştırıldı | İki katmanlı veri izolasyonu gerektirir |
| DEC-003 | 30.12.2026 | AI verisi | AI'nin veritabanına doğrudan erişimi yok | Kararlaştırıldı | İzin ve onay kontrollerini backend'den geçirmek gerekir |
| DEC-004 | 30.12.2026 | Monorepo | apps/packages yapısı kullanılacak | Kararlaştırıldı | Kaynak şartnamenin önerilen repository yapısıyla uyumlu |
| DEC-005 | 30.12.2026 | Para ve zaman | NUMERIC/TIMESTAMPTZ/UTC | Kararlaştırıldı | Veri doğruluğu ve timezone tutarlılığı |
| DEC-006 | 30.12.2026 | Paket yöneticisi | npm workspaces | Kararlaştırıldı | Yerel araçlarla uyumlu monorepo workspace yönetimi ve npm lockfile |
| DEC-007 | 30.12.2026 | Test çatısı | API Vitest + Supertest; frontend Playwright | Kararlaştırıldı | API birim ve HTTP smoke testleri aynı Vitest yapısında çalışıyor; frontend E2E Playwright kullanacak |
| DEC-008 | Açık | LLM ve embedding modeli | Karar bekliyor | Önerildi | API maliyeti, veri gizliliği ve kalite kriterleriyle değerlendirilecek |
| DEC-009 | 30.12.2026 | Access/refresh token politikası | HttpOnly cookie oturumu; frontend `credentials: include` kullanır | Kararlaştırıldı | Token'ların JavaScript tarafından okunabilir tarayıcı depolarına konmasını önler; backend cookie, refresh ve CORS davranışını bu sözleşmeyle uygulamalı |
| DEC-010 | Açık | Ürün adı ve marka | Karar bekliyor | Önerildi | Ticari lansmandan önce isim/alan adı kontrolü |
| DEC-011 | 30.12.2026 | Branch ve merge stratejisi | `main` korumalı; `feature/` ve `fix/` dalları PR ile birleştirilir; CI kontrolleri zorunlu olur ve squash merge kullanılır | Kararlaştırıldı | Kullanıcı onaylı önerilen strateji; ana dalda doğrudan değişiklik riskini azaltır |
| DEC-012 | Açık | Ürün lisansı | Karar bekliyor; lisans kararı verilene kadar LICENSE dosyası eklenmeyecek | Önerildi | Kullanıcı lisans seçimini henüz yapmadı |
| DEC-013 | 30.12.2026 | NestJS API sürümü | NestJS 11 | Kararlaştırıldı | `@nestjs/swagger` 11.4.x, NestJS 11 peer dependency ister; NestJS 12 ile npm bağımlılık çözümlemesi başarısız oldu |
| DEC-014 | 30.12.2026 | Veritabanı ORM ve migration | Prisma 6.19.1 + PostgreSQL | Kararlaştırıldı | Sprint 1 kimlik modelleri ve migration komutları Prisma şeması/CLI ile tanımlandı; Prisma CLI audit bulgusu ayrı major sürüm değerlendirmesi gerektiriyor |
| DEC-015 | 30.12.2026 | Oturum saklama | Refresh oturumları `auth_sessions` tablosunda yalnızca SHA-256 özetiyle tutulur; her yenilemede rotation, tekrar kullanımda iptal uygulanır | Kararlaştırıldı | S1-T08 güvenli rotation ve logout kabulü sunucu tarafında oturum kaydı gerektirir |
| DEC-016 | 30.12.2026 | RLS ve veritabanı rolleri | API, superuser olmayan `erp_app` rolüyle; migration ve seed sahip rolüyle bağlanır. Policy'ler `app.current_tenant` (yazma) ve `app.current_user` (context öncesi salt okuma) ayarlarını kullanır | Kararlaştırıldı | Superuser ve BYPASSRLS roller RLS'yi atlar; DEC-002 iki katmanlı izolasyon gerektirir |
