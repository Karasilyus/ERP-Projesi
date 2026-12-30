# Veritabanı Tasarımı

## Standartlar

- Birincil anahtarlar UUID'dir.
- Tarihler `TIMESTAMPTZ` ve UTC olarak saklanır.
- Para alanları `NUMERIC` kullanır.
- Tenant kapsamlı benzersiz alanlar bileşik unique constraint ile korunur.
- Kritik hareketler hard delete yerine status/archived bilgisiyle tutulur.
- Stok ve finans hareketleri geçmişi izlenebilir olacak şekilde tasarlanır.

## Identity ve tenant tabloları

| Tablo | Alanlar |
|---|---|
| `users` | `id`, `email`, `password_hash`, `full_name`, `status`, `created_at` |
| `companies` | `id`, `name`, `slug`, `status`, `created_at` |
| `memberships` | `id`, `user_id`, `company_id`, `role_id`, `status` |
| `roles` | `id`, `company_id`, `name`, `is_system` |
| `permissions` | `id`, `code`, `description` |
| `role_permissions` | `role_id`, `permission_id` |
| `company_modules` | `id`, `company_id`, `module_code`, `enabled` |
| `audit_logs` | `id`, `company_id`, `actor_id`, `action`, `entity_type`, `entity_id`, `metadata` |

`roles.company_id` sistem rol şablonlarında boş bırakılır; firmaya atanabilir roller firma kimliğine bağlıdır. Üyelik hem firma hem de aynı firmaya ait rol bileşik ilişkisiyle korunur. Sistem rol/permission sözlüğü idempotent seed ile yüklenir; firma oluşturma akışı seçilen şablondan firma kapsamlı Owner rolü üretmelidir. Kayıt servisi e-postayı normalize ederek küçük harfli saklamalıdır.

## İş modülü tabloları

| Modül | Tablolar |
|---|---|
| CRM | customers, customer_contacts, leads, opportunities, activities |
| Inventory | products, product_categories, warehouses, stock_balances, stock_movements, stock_transfers |
| Finance | financial_accounts, financial_transactions, invoices, invoice_items, payments, expense_categories |
| HR | employees, departments, positions, leave_requests, employee_documents |

## AI tabloları

| Tablo | Alanlar |
|---|---|
| ai_conversations | id, company_id, user_id, title |
| ai_messages | id, conversation_id, role, content |
| knowledge_documents | id, company_id, file_key, status |
| document_chunks | id, company_id, document_id, content, embedding |
| ai_tool_runs | id, company_id, user_id, tool_name, status |
| ai_feedback | id, company_id, user_id, message_id, rating |

## İlişkiler

```mermaid
erDiagram
  USERS ||--o{ MEMBERSHIPS : has
  COMPANIES ||--o{ MEMBERSHIPS : contains
  ROLES ||--o{ MEMBERSHIPS : assigned
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : defines
  COMPANIES ||--o{ CUSTOMERS : owns
  COMPANIES ||--o{ PRODUCTS : owns
  COMPANIES ||--o{ WAREHOUSES : owns
  COMPANIES ||--o{ EMPLOYEES : employs
  COMPANIES ||--o{ FINANCIAL_TRANSACTIONS : records
  CUSTOMERS ||--o{ OPPORTUNITIES : has
  CUSTOMERS ||--o{ INVOICES : receives
  PRODUCTS ||--o{ STOCK_MOVEMENTS : tracks
  WAREHOUSES ||--o{ STOCK_MOVEMENTS : contains
  EMPLOYEES }o--|| DEPARTMENTS : belongs_to
  INVOICES ||--o{ INVOICE_ITEMS : contains
  PRODUCTS ||--o{ INVOICE_ITEMS : references
  COMPANIES ||--o{ AUDIT_LOGS : records
  COMPANIES ||--o{ AI_CONVERSATIONS : owns
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : contains
```

## RLS

Tenant'a ait her tablo için iki kontrol birlikte uygulanır:

1. Backend membership ve permission kontrolü
2. PostgreSQL RLS tenant filtresi

Prisma sorguları tenant context'i aynı transaction/connection üzerinde kuracaktır. Uygulama DB rolü superuser veya `BYPASSRLS` olmamalıdır.
