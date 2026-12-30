# Sistem Mimarisi

## Mimari biçim

Proje bir modular monolith olarak uygulanır. NestJS uygulaması `Identity`, `Tenant`, `RBAC`, `Audit`, `CRM`, `Inventory`, `Finance`, `HR` ve `AI` modüllerine ayrılır. İlk aşamada ayrı mikroservislere geçilmez.

## Katmanlar

```text
Presentation
  Next.js, dashboard, auth, modül ekranları, AI chat

API
  NestJS controller, DTO, guard, OpenAPI

Application
  Use case, domain service, authorization orchestration

Domain
  İş kuralları, aggregate ve domain eventler

Infrastructure
  Prisma, PostgreSQL, Redis, object storage
```

## Tenant bağlam akışı

1. Access token doğrulanır.
2. İstekteki aktif firma kimliği üyelikten türetilir veya kullanıcı oturum bağlamından seçilir.
3. Kullanıcının firma üyeliği ve rolü sorgulanır.
4. Gerekli permission kontrol edilir.
5. Veritabanı transaction'ı açılır.
6. Aynı connection üzerinde `SET LOCAL app.current_tenant = '<tenant_uuid>'` uygulanır.
7. Sorgular RLS policy ile ikinci savunma olarak sınırlandırılır.
8. İşlem tamamlanır veya rollback edilir.

İstemcinin gönderdiği `company_id` tek başına tenant bağlamı belirlememelidir.

## Security boundaries

- Presentation: kullanıcı etkileşimleri ve istemci doğrulaması
- API: kimlik doğrulama, tenant/context guard ve DTO validation
- Application: permission ve iş kuralları
- Database: foreign key, transaction, unique constraint ve RLS
- AI: tool allowlist, DTO validation, approval ve audit

## Hata şeması

API hataları ortak bir JSON şemasıyla döner:

```json
{
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "İstek doğrulamasından geçmedi.",
  "errors": [],
  "requestId": "uuid",
  "timestamp": "2026-12-30T00:00:00.000Z"
}
```

## Domain modül bağımlılıkları

- CRM müşteri verisini direkt Inventory veya Finance tablolarını bilmeden servis arayüzleriyle tüketir.
- Finance ödeme ve cari işlemleri transaction içinde tutar.
- HR hassas belgeleri field/record permission ile sınırlar.
- AI modülü şirket verisine erişirken yalnızca uygulama API'inin backend tool'larını kullanır.
