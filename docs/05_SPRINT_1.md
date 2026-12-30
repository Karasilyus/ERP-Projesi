# Sprint 1 - Platform Temeli

## Sprint hedefi

İki haftada kayıt, giriş, firma oluşturma, üyelik ve tenant izolasyonunun çalıştığı bir çekirdek oluşturmak.

## Takvim varsayımları

- Plan başlangıcı: 30 Aralık 2026.
- Günlük çalışma kapasitesi: 4 saat.
- Saat dilimi: Türkiye saati (UTC+3).
- Her görev için 4 saatlik planlama bloğu ayrılmıştır; bu süre tamamlanma garantisi veya kesin efor tahmini değildir.
- Takvim hafta sonlarını ve 1 Ocak resmi tatilini atlar.
- Bağımlı görevler sıralı planlanmıştır. Bağımsız görevlerin paralel yürütülmesi kararlaştırılırsa takvim yeniden düzenlenmelidir.

| Görev | Planlanan başlangıç | Planlanan bitiş |
|---|---|---|
| S1-T01 | 2026-12-30 14:30 | 2026-12-30 18:30 |
| S1-T02 | 2026-12-31 09:00 | 2026-12-31 13:00 |
| S1-T03 | 2027-01-04 09:00 | 2027-01-04 13:00 |
| S1-T04 | 2027-01-05 09:00 | 2027-01-05 13:00 |
| S1-T05 | 2027-01-06 09:00 | 2027-01-06 13:00 |
| S1-T06 | 2027-01-07 09:00 | 2027-01-07 13:00 |
| S1-T07 | 2027-01-08 09:00 | 2027-01-08 13:00 |
| S1-T08 | 2027-01-11 09:00 | 2027-01-11 13:00 |
| S1-T09 | 2027-01-12 09:00 | 2027-01-12 13:00 |
| S1-T10 | 2027-01-13 09:00 | 2027-01-13 13:00 |
| S1-T11 | 2027-01-14 09:00 | 2027-01-14 13:00 |
| S1-T12 | 2027-01-15 09:00 | 2027-01-15 13:00 |
| S1-T13 | 2027-01-18 09:00 | 2027-01-18 13:00 |
| S1-T14 | 2027-01-19 09:00 | 2027-01-19 13:00 |
| S1-T15 | 2027-01-20 09:00 | 2027-01-20 13:00 |

## Günlük dağılım

| Zaman | İş paketi | Çıktılar |
|---|---|---|
| Gün 1-2 | Proje kurulumu | Git/branch, Next.js, NestJS, PostgreSQL, Prisma, Docker Compose, env örneği |
| Gün 3-4 | Veritabanı | User, Company, Membership, Role, Permission modelleri ve migration |
| Gün 5-6 | Authentication | Register, login, refresh, logout, parola hash, token guard |
| Gün 7-8 | Tenant yönetimi | Firma oluşturma, membership, aktif tenant, RLS, izolasyon testleri |
| Gün 9-10 | Frontend | Login, register, company setup, firma seçimi, dashboard layout |

## Görev kontrol listesi

| ID | Görev | Durum | Bağımlılık |
|---|---|---|---|
| S1-T01 | GitHub repository ve branch stratejisini oluşturmak | Devam ediyor | - |
| S1-T02 | Next.js uygulamasını kurmak | Tamamlandı | S1-T01 |
| S1-T03 | NestJS API uygulamasını kurmak | Tamamlandı | S1-T01 |
| S1-T04 | PostgreSQL ve Docker Compose ortamını hazırlamak | Tamamlandı | S1-T01 |
| S1-T05 | Prisma şemasını ve ilk migration'ı oluşturmak | Tamamlandı | S1-T04 |
| S1-T06 | Kimlik ve tenant modellerini tamamlamak | Tamamlandı | S1-T05 |
| S1-T07 | Register ve login endpointlerini geliştirmek | Tamamlandı | S1-T06 |
| S1-T08 | Token refresh ve parola hash mekanizmasını eklemek | Tamamlandı | S1-T07 |
| S1-T09 | Authentication guard ve request context oluşturmak | Tamamlandı | S1-T08 |
| S1-T10 | Firma oluşturma ve membership akışını geliştirmek | Tamamlandı | S1-T09 |
| S1-T11 | Transaction-scoped tenant context kurmak | Tamamlandı | S1-T10 |
| S1-T12 | RLS policy'lerini uygulamak | Tamamlandı | S1-T11 |
| S1-T13 | İki tenant çapraz erişim testlerini yazmak | Devam ediyor | S1-T12 |
| S1-T14 | Frontend auth ve firma ekranlarını bağlamak | Devam ediyor | S1-T10 |
| S1-T15 | README ve `.env.example` dosyasını tamamlamak | Devam ediyor | S1-T04 |

## Kabul kriterleri

- Yeni kullanıcı kayıt olabilir ve giriş yapabilir.
- Firma oluşturulduğunda Owner üyeliği otomatik atanır.
- Kullanıcı üye olduğu firmaları görebilir ve aktif firma seçebilir.
- Aktif firma, üyelik ve rol backend tarafında doğrulanır.
- Tenant A verisi Tenant B API/RLS testiyle dışarı sızmaz.
- Frontend ve backend ana akışları çalıştırır.
- Migration temiz veritabanına uygulanabilir.
