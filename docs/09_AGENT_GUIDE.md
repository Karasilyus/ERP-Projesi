# Agent Çalışma Kılavuzu

Bu kılavuz, projeye yeni eklenen veya görevler arası devam eden agentların hızlı adapte olması içindir.

## Göreve başlamadan önce

1. `AGENTS.md` dosyasını oku.
2. `README.md` içindeki doküman haritasını takip et.
3. İlgili Sprint/görev satırını `docs/05_SPRINT_1.md` veya ilgili roadmap dosyasından seç.
4. İlgili teknik tasarımı oku.
5. Mevcut değişiklikleri ve dosya durumunu kontrol et.
6. Görevi `docs/06_PROGRESS.md` üzerinde `Devam ediyor` yap.

## Görev başlatma formatı

Her agent göreve şu bilgileriyle başlamalıdır:

- Görev ID
- Hedef
- Kapsam
- Kabul kriterleri
- Bağımlılıklar
- Çıkış dosyaları
- Test planı

## Görev çalışma formatı

- Önce mevcut davranışı anlamadan dosya değiştirme.
- Küçük ve ince değişiklikler yap.
- Gizli anahtar veya kişisel veri ekleme.
- Birden fazla bağımsız görevi tek commit'e yükleme.
- Değişiklikle ilgisiz dosyaları düzenleme.
- Hata veya test sonucu uydurma.
- Değişiklikleri kanıtsız "tamamlandı" olarak işaretleme.

## Görev bitirme formatı

Görev tamamlandığında şunları üret:

1. `tasks/completed/<GOREV-ID>.md`
2. `docs/06_PROGRESS.md` güncellemesi
3. Gerekirse `docs/07_DECISION_LOG.md` kararı
4. Gerekirse `docs/08_LEARNINGS.md` öğrenim kaydı
5. Test/build sonuçları
6. Açık riskler ve bir sonraki görev

## Ayrı agentlara görev verme

Görev mümkün olduğunda küçük ve bağımsız bir agent paketine bölünmelidir:

- Repository ve ortam agentı
- Backend kimlik agentı
- Veritabanı/RLS agentı
- Frontend agentı
- Test ve tenant izolasyon agentı
- Dokümantasyon agentı

Her paketin kapsamı; girişler, çıkışlar, kabul kriterleri, bağımlılıklar ve yasaklar içermelidir.
