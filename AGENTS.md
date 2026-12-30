# AGENT.md - AI-Native ERP Proje Kuralları

Bu dosya depoda çalışan tüm yapay zekâ agentlarının hızlı ve tutarlı şekilde adapte olması için kanonik çalışma kuralıdır.

## 1. Öncelik sırası

1. Kullanıcının açık talebi
2. Bu dosya
3. `docs/09_AGENT_GUIDE.md`
4. İlgili teknik doküman
5. Sprint ve görev dokümanı
6. Mevcut kod

Çelişki varsa değişiklik yapmak yerine kullanıcıdan karar iste.

## 2. Çalışma akışı

Her görevde şu sırayı takip et:

1. İlgili görev, kabul kriterleri ve bağımlılıkları oku.
2. Mevcut dosyaları ve testleri incele.
3. Küçük, bağımsız ve doğrulanabilir değişiklikler yap.
4. Gerekli testleri çalıştır.
5. Görev sonrası özetini `tasks/completed/` altına yaz.
6. Zorlukları `docs/08_LEARNINGS.md` dosyasına ekle.
7. İlerleme durumunu `docs/06_PROGRESS.md` dosyasında güncelle.
8. Mimari veya teknoloji kararında `docs/07_DECISION_LOG.md` kaydı oluştur.

## 3. Doküman kuralları

- Markdown dosyaları Türkçe yazılır.
- Teknik terimler ilk geçişte açıklanır; sonra kullanımına izin verilir.
- Kaynak spesifikasyonla çelişmeyen varsayımlar açıkça işaretlenir.
- Kesinleştirilmemiş kararlar `Açık Kararlar` bölümünde tutulur.
- Bir görevin tamamlanma raporu görev sonunda yazılır; süreç içi taslaklar geçicidir.

## 4. Kod kuralları

- TypeScript strict mod kullanılacak.
- API girişleri DTO ve validation ile doğrulanacak.
- Tenant kimliği istemci gövdesi veya tek header ile güven kaynağı yapılmayacak.
- İşlemler domain sınırlarını ihlal eden doğrudan repository çağrısı yerine servis katmanı üzerinden yürütülecek.
- Hassas değerler loglanmayacak.
- Gizli anahtarlar kaynak koda ve commit geçmişine eklenmeyecek.
- Veritabanı değişiklikleri migration ile yapılacak.
- UUID, UTC/TIMESTAMPTZ ve NUMERIC standartlarına uyulacak.
- Tenant'a ait sorgular otomatik izolasyon testleriyle korunacak.

## 5. Güvenlik zorunlulukları

- AI doğrudan veritabanına erişemez.
- AI yalnızca izin verilen backend araçlarını çağırabilir.
- Kritik işlemlerde insan onayı gerekir.
- AI isteği, araç çağrısı ve onay denetim kaydı üretir.
- RAG sorgusu ve belge erişimi tenant ve kullanıcı izinleriyle filtrelenir.
- RLS tek başına yeterli değildir; backend yetkilendirmesi zorunludur.

## 6. Test ve doğrulama

- En küçük kapsamlı test komutu kullanılır.
- Tenant izolasyonu için en az iki tenantlı pozitif/negatif test bulunur.
- Migration temiz veritabanına uygulanabilir olmalı.
- Kimlik doğrulama, refresh token, firma üyeliği ve aktif tenant akışları test edilir.
- Finansal ve stok işlemlerinde transaction ve idempotency testleri bulunur.
- Değişiklik sonrası ilgili build/lint/test komutları çalıştırılır ve sonuç kaydedilir.

## 7. Bitti kabulü

Bir görev ancak şu şartlarda tamamlanmış sayılır:

- Kod ve doküman değişiklikleri uygulanmıştır.
- İlgili testler geçmiştir.
- Kabul kriterleri kanıtlanmıştır.
- Tamamlanma notu hazırlanmıştır.
- İlerleme tablosu güncellenmiştir.
- Açık sorunlar ve sonraki görevler yazılmıştır.
