"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ApiError,
  apiErrorMessage,
  apiRequest,
  parseCompany,
  type Company,
} from "@/lib/api";

export function DashboardShell() {
  const router = useRouter();
  const [company, setCompany] = useState<Company | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        await apiRequest("/auth/me");
        const selectedCompany = sessionStorage.getItem("erp.activeCompanyId");
        if (!selectedCompany) {
          router.replace("/companies");
          return;
        }
        const selected = parseCompany(
          await apiRequest(
            `/companies/${encodeURIComponent(selectedCompany)}`,
            {},
            { companyScoped: true },
          ),
        );
        if (active) setCompany(selected);
      } catch (requestError) {
        if (requestError instanceof ApiError && requestError.status === 401) {
          router.replace("/login");
          return;
        }
        if (active) {
          setError(apiErrorMessage(requestError, "Oturum doğrulanamadı."));
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    setError("");
    try {
      await apiRequest("/auth/logout", { method: "POST" });
      sessionStorage.removeItem("erp.activeCompanyId");
      router.replace("/login");
    } catch (requestError) {
      setError(apiErrorMessage(requestError, "Oturum kapatılamadı."));
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link className="font-semibold tracking-tight text-slate-950" href="/dashboard">
            ERP Platformu
          </Link>
          <div className="flex items-center gap-3">
            <Link className="secondary-button" href="/companies">
              Firma değiştir
            </Link>
            <button className="text-sm font-medium text-slate-600 hover:text-slate-950" onClick={logout} type="button">
              Çıkış yap
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-700">
          Genel bakış
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          ERP çalışma alanınız
        </h1>
        {checkingSession ? (
          <p aria-live="polite" className="mt-5 text-sm text-slate-600">
            Oturum doğrulanıyor...
          </p>
        ) : error ? (
          <p className="status-error mt-5" role="alert">{error}</p>
        ) : (
          <>
            <p className="mt-3 text-sm text-slate-600">
              Seçili firma: <span className="font-medium text-slate-900">{company?.name}</span>
            </p>
            <section aria-label="ERP modülleri" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {["CRM", "Stok", "Finans", "İnsan Kaynakları"].map((module) => (
                <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={module}>
                  <h2 className="font-semibold text-slate-900">{module}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Modül altyapısı hazırlandıkça burada görüntülenecek.
                  </p>
                </article>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
