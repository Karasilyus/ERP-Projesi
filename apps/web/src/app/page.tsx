import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12 text-slate-900">
      <section className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
          AI-Native ERP
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          Platform temeli
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
          Firmanızı güvenli bir çalışma alanında yönetin. Başlamak için giriş
          yapın veya yeni bir hesap oluşturun.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link className="primary-button" href="/login">
            Giriş yap
          </Link>
          <Link className="secondary-button" href="/register">
            Hesap oluştur
          </Link>
        </div>
      </section>
    </main>
  );
}
