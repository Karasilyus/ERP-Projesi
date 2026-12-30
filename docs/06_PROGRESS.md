# İlerleme ve Yol Haritası

Son güncelleme: 30 Aralık 2026

Sprint 1 için planlanan çalışma blokları 30 Aralık 2026 - 20 Ocak 2027 tarihleri arasındadır. Günlük kapasite 4 saat varsayılmıştır; her blok tahminidir ve ilerleme durumuna göre güncellenecektir. Ayrıntılar: [Sprint 1 takvimi](./05_SPRINT_1.md).

## Genel durum

| Bölüm | Durum | Tamamlanma | Not |
|---|---|---:|---|
| Teknik şartname analizi | Tamamlandı | 100% | Kaynak doküman proje planına aktarıldı |
| Planlama dokümanları | Devam ediyor | 80% | Ana doküman seti oluşturuldu |
| Repository kurulumu | Devam ediyor | 60% | origin URL'si bağlandı; branch koruması ve uzak repository metadata doğrulaması bekliyor |
| Platform çekirdeği | Devam ediyor | 75% | Veritabanı, authentication, firma/üyelik, tenant context ve RLS gerçek PostgreSQL'de doğrulandı; kalanlar CI, frontend entegrasyonu ve kurulum doğrulaması |
| CRM | Bekliyor | 0% | Sprint 4 |
| Inventory | Bekliyor | 0% | Sprint 5 |
| Finance | Bekliyor | 0% | Sprint 6 |
| HR | Bekliyor | 0% | Sprint 7 |
| AI Core | Bekliyor | 0% | Sprint 8 |
| RAG | Bekliyor | 0% | Sprint 9 |
| AI Analytics | Bekliyor | 0% | Sprint 10 |

## Sprint planı

| Sprint | Hedef | Durum | Çıktı |
|---|---|---|---|
| 1 | Platform temeli | Devam ediyor | Authentication + Tenant |
| 2 | Yetkilendirme | Bekliyor | RBAC + firma yönetimi |
| 3 | ERP dashboard | Bekliyor | Modül altyapısı + audit |
| 4 | CRM | Bekliyor | Müşteri ve satış yönetimi |
| 5 | Inventory | Bekliyor | Ürün, depo ve stok |
| 6 | Finance | Bekliyor | Temel finans işlemleri |
| 7 | HR | Bekliyor | Çalışan ve izin yönetimi |
| 8 | AI Core | Bekliyor | LLM + tool calling |
| 9 | RAG | Bekliyor | Doküman arama/retrieval |
| 10 | AI Analytics | Bekliyor | ERP verileri üzerinden analiz |

## Sprint 1 ilerleme

| ID | Görev | Planlanan tarih/saat | Durum | Tamamlanma kanıtı |
|---|---|---|---|---|
| S1-T01 | GitHub repository/branch | 2026-12-30 14:30-18:30 | Devam ediyor | origin URL'si ayarlandı, `git ls-remote origin` başarılı (uzak dal listelenmedi); branch koruması auth bekliyor |
| S1-T02 | Next.js kurulumu | 2026-12-31 09:00-13:00 | Tamamlandı | Build, lint ve TypeScript kontrolü başarılı; S1-T01 Engellendi iken kullanıcı onayıyla başlatıldı |
| S1-T03 | NestJS kurulumu | 2027-01-04 09:00-13:00 | Tamamlandı | Build/lint/unit/e2e/typecheck başarılı; canlı `/health` ve `/api/docs` HTTP 200 |
| S1-T04 | PostgreSQL/Compose | 2027-01-05 09:00-13:00 | Tamamlandı | 30.12.2026 16:02: servisler sağlıklı, container yenilenince volume ve veri korundu |
| S1-T05 | Prisma migration | 2027-01-06 09:00-13:00 | Tamamlandı | 30.12.2026 16:02: boş DB'de 8 tablo oluştu; tekrar çalıştırmada bekleyen migration yok |
| S1-T06 | Identity/tenant modeli | 2027-01-07 09:00-13:00 | Tamamlandı | 30.12.2026 16:02: 12 izin, 3 rol, 29 ilişki; tekrar yok, seed iki kez çalıştı |
| S1-T07 | Register/login | 2027-01-08 09:00-13:00 | Tamamlandı | 30.12.2026 19:03: gerçek PostgreSQL testi başarılı |
| S1-T08 | Token mekanizması | 2027-01-11 09:00-13:00 | Tamamlandı | 30.12.2026 19:03: rotation, yeniden kullanım reddi ve logout gerçek DB'de doğrulandı |
| S1-T09 | Auth guard/context | 2027-01-12 09:00-13:00 | Tamamlandı | 30.12.2026 19:03: gerçek üyelik sorguları doğrulandı |
| S1-T10 | Firma/membership | 2027-01-13 09:00-13:00 | Tamamlandı | 30.12.2026 19:03: aynı adlı firma hatası bulunup düzeltildi |
| S1-T11 | Tenant transaction context | 2027-01-14 09:00-13:00 | Tamamlandı | 30.12.2026 19:03: context gerçek bağlantıda doğrulandı |
| S1-T12 | RLS policy | 2027-01-15 09:00-13:00 | Tamamlandı | 30.12.2026 19:03: `erp_app` ile RLS doğrulandı; geliştirme DB'sine uygulanacak |
| S1-T13 | Çapraz tenant testleri | 2027-01-18 09:00-13:00 | Devam ediyor | Yerel 5/5 başarılı; CI commit/push bekliyor |
| S1-T14 | Frontend akışlar | 2027-01-19 09:00-13:00 | Devam ediyor | UI, lint/typecheck/build ve mock API tarayıcı akışları başarılı; gerçek entegrasyon S1-T07/T08/T10 endpointlerini ve Compose CORS origin ayarını bekliyor |
| S1-T15 | README/env | 2027-01-20 09:00-13:00 | Devam ediyor | Yerel kurulum tekrarlanabilir |
