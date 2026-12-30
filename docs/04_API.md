# REST API Tasarımı

## Genel standartlar

- Tüm API yolları `/api/v1` altında bulunur.
- Authentication, tenant context ve permission guard zorunludur.
- Listeler pagination, filtreleme ve sıralama destekler.
- DTO ve validation kullanılır.
- Idempotency key finansal işlem ve ödeme kayıtlarında zorunlu olabilir.
- OpenAPI/Swagger otomatik üretilir.
- İstemci header'ı tek başına güven kaynağı değildir.

## Ortak query parametreleri

| Parametre | Açıklama |
|---|---|
| `page` | Sayfa numarası |
| `pageSize` | Sayfa boyutu |
| `sortBy` | Sıralama alanı |
| `sortDirection` | `asc` veya `desc` |
| `search` | Metinsel arama |
| `status` | Durum filtresi |

## Kimlik

| HTTP | Yol | Açıklama |
|---|---|---|
| POST | `/auth/register` | Kullanıcı kaydı |
| POST | `/auth/login` | Giriş |
| POST | `/auth/refresh` | Token yenileme |
| POST | `/auth/logout` | Oturum kapatma |
| GET | `/auth/me` | Mevcut kullanıcı |

## Firma ve üyelik

| HTTP | Yol | Açıklama |
|---|---|---|
| POST | `/companies` | Firma oluştur |
| GET | `/companies` | Üye olunan firmalar |
| GET | `/companies/:id` | Firma detayı |
| PATCH | `/companies/:id` | Firma güncelle |
| POST | `/companies/:id/invitations` | Davet oluştur |
| GET | `/companies/:id/members` | Üyeleri listele |
| PATCH | `/companies/:id/members/:userId` | Üye rolünü değiştir |

### Sprint 1 frontend sözleşmesi

Frontend, kayıt isteğini `POST /auth/register` adresine `{ "fullName", "email", "password" }`, giriş isteğini `POST /auth/login` adresine `{ "email", "password" }` biçiminde gönderir. Kayıt başarılı olduğunda kullanıcı giriş ekranına yönlendirilir; giriş başarılı olduğunda `/companies` ile devam eder.

Kimlik doğrulama durumu, backend'in `HttpOnly` çerezleriyle taşınır. İstemci kimlik ve firma isteklerinde `credentials: include` kullanır. Backend çerez ve CORS ayarlarını frontend origin'i (yerelde `http://localhost:3000`; API `http://localhost:3001`) ile uyumlu kurmalıdır. Refresh, access oturumu yenilemek için `POST /auth/refresh` üzerinden çalışmalıdır; access token'ı JavaScript tarafından okunabilir depolarda tutmayın.

`GET /companies`, `{ "id", "name", "slug" }` alanlarını içeren firma dizisi; `GET /companies/:id` tek firma nesnesi döndürür. Firma oluşturma isteği `POST /companies` adresine `{ "name" }` gönderir; slug sunucu tarafından üretilir.

Kullanıcının seçtiği firma kimliği tarayıcı oturumunda yalnızca arayüz tercihi olarak saklanır. Tenant kapsamlı API isteklerinde `X-Company-ID` bağlam ipucu olarak gönderilebilir; backend her istekte firma üyeliğini, rolü ve izni doğrulamalıdır. Bu header tek başına güven kaynağı değildir.

## Modüller

| Modül | Temel yollar |
|---|---|
| CRM | `/crm/customers`, `/crm/leads`, `/crm/opportunities` |
| Inventory | `/inventory/products`, `/inventory/warehouses`, `/inventory/stock-movements`, `/inventory/transfers` |
| Finance | `/finance/transactions`, `/finance/invoices`, `/finance/payments`, `/finance/reports/summary` |
| HR | `/hr/employees`, `/hr/departments`, `/hr/leave-requests/:id/decision` |

## AI

| HTTP | Yol | Açıklama |
|---|---|---|
| POST | `/ai/conversations` | Konuşma oluştur |
| GET | `/ai/conversations` | Konuşmaları listele |
| POST | `/ai/conversations/:id/messages` | Mesaj gönder |
| POST | `/ai/documents` | Belge yükleme sürecini başlat |
| GET | `/ai/documents` | Belgeleri listele |
| POST | `/ai/tool-runs/:id/approve` | AI işlem taslağını onayla |
| POST | `/ai/tool-runs/:id/reject` | AI işlem taslağını reddet |
