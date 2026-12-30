# Katkı Rehberi

## Geliştirme akışı

1. İlgili görev ve kabul kriterlerini okuyun.
2. `main` dalından `feature/<gorev-id>-<kisa-ad>` veya `fix/<gorev-id>-<kisa-ad>` biçiminde dal açın.
3. Değişikliği küçük tutun; ilgili testleri ve doğrulamaları çalıştırın.
4. Pull request açın; amaç, kapsam, test sonuçları ve varsa riskleri açıklayın.
5. Zorunlu kontroller başarılı olduktan sonra pull request'i squash merge ile birleştirin.

## Ana dal kuralları

- `main` korumalı olmalı; doğrudan push ve force push kapalı tutulmalıdır.
- Değişiklikler pull request üzerinden birleştirilmelidir.
- Repository'de CI kontrolleri tanımlanınca başarılı zorunlu kontroller merge ön koşulu olmalıdır.
- Korumalar GitHub repository'si ve gerekli CI kontrolleri hazır olduğunda etkinleştirilmelidir.

## Güvenlik ve veri

- `.env` dosyalarını, erişim anahtarlarını veya gerçek kullanıcı verilerini commit etmeyin.
- Yeni ortam değişkenlerini `.env.example` içine yalnızca güvenli örnek/boş değerlerle ekleyin.
- Veritabanı değişikliklerini migration ile yapın; migration ve tenant izolasyonu testlerini çalıştırın.

## Pull request

PR şablonundaki kapsam, doğrulama ve risk bölümlerini doldurun. İlgisiz değişiklikleri aynı PR'a eklemeyin.
