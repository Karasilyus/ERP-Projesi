# Frontend

Next.js, React ve TypeScript uygulaması `apps/web` altında bulunur. Uygulama
App Router, Tailwind CSS ve ESLint kullanır.

## Gereksinimler

- Node.js 22.12 veya üzeri 22.x, ya da 24 ve üzeri
- npm

## Yerel geliştirme

Önce depo kökünde `npm install` çalıştırın. Ardından:

```powershell
npm run dev:web
```

Uygulama `http://localhost:3000` adresinde açılır. API örnek adresi
`http://localhost:3002/api/v1` olarak ayarlanmıştır (API'yi `PORT=3002` ile
çalıştırın; 3001 Docker Compose API'sine aittir).

## Doğrulama

Depo kökünden aşağıdaki komutlar kullanılabilir:

```powershell
npm run lint:web
npm run typecheck:web
npm run build:web
```

## Ortam değişkenleri

`.env.example` güvenli örnek yapılandırmayı içerir. Yerel kullanım için
`apps/web/.env.local` dosyasına kopyalayın. `NEXT_PUBLIC_API_BASE_URL` yalnızca
API adresidir; gizli anahtarları `NEXT_PUBLIC_` değişkenlerinde tutmayın.
Mevcut yerel ortam dosyanız varsa üzerine yazmadan API adresini kontrol edin.
Değişken, frontend derlemesinde tarayıcı koduna dahil edilir; değişiklikten
sonra geliştirme sunucusunu yeniden başlatın veya production derlemesini yeniden alın.

Kimlik istekleri `credentials: include` ile gönderilir. Oturum çerezi,
backend'in HTTP-only çerez politikası ve CORS ayarlarıyla eşleşmelidir. Seçili
firma kimliği yalnızca `X-Company-ID` bağlam ipucu olarak tenant kapsamlı
isteklere eklenir; backend üyelik ve rolü her zaman kendisi doğrulamalıdır.
