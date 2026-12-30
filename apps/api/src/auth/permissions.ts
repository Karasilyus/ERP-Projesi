export const PERMISSION_DEFINITIONS = [
  ['company.read', 'Firma bilgilerini görüntüleme'],
  ['company.update', 'Firma bilgilerini güncelleme'],
  ['company.members.read', 'Firma üyelerini görüntüleme'],
  ['company.members.manage', 'Firma üyelerini ve rollerini yönetme'],
  ['crm.customers.read', 'Müşterileri görüntüleme'],
  ['crm.customers.manage', 'Müşterileri yönetme'],
  ['inventory.products.read', 'Ürünleri görüntüleme'],
  ['inventory.products.manage', 'Ürünleri yönetme'],
  ['finance.transactions.read', 'Finans hareketlerini görüntüleme'],
  ['finance.transactions.manage', 'Finans hareketlerini yönetme'],
  ['hr.employees.read', 'Çalışanları görüntüleme'],
  ['hr.employees.manage', 'Çalışanları yönetme'],
] as const;

export type PermissionCode = (typeof PERMISSION_DEFINITIONS)[number][0];
