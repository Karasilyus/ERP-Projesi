"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ApiError,
  apiErrorMessage,
  apiRequest,
  parseCompanies,
  type Company,
} from "@/lib/api";

export function CompanyPicker() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCompanies() {
      try {
        const result = parseCompanies(await apiRequest("/companies"));
        if (active) setCompanies(result);
      } catch (requestError) {
        if (requestError instanceof ApiError && requestError.status === 401) {
          router.replace("/login");
          return;
        }
        if (active) {
          setError(apiErrorMessage(requestError, "Firmalar yüklenemedi."));
        }
      } finally {
        if (active) setPending(false);
      }
    }

    void loadCompanies();
    return () => {
      active = false;
    };
  }, [router]);

  function chooseCompany(companyId: string) {
    sessionStorage.setItem("erp.activeCompanyId", companyId);
    router.push("/dashboard");
  }

  return (
    <section className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-700">
            Çalışma alanı
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
            Firmanızı seçin
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Devam etmek için üyesi olduğunuz firmayı seçin.
          </p>
        </div>
        <Link className="secondary-button shrink-0" href="/companies/new">
          Yeni firma oluştur
        </Link>
      </div>

      {pending && (
        <p aria-live="polite" className="mt-8 text-sm text-slate-600">
          Firmalar yükleniyor...
        </p>
      )}
      {error && (
        <p className="status-error mt-8" role="alert">
          {error}
        </p>
      )}
      {!pending && !error && companies.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="font-medium text-slate-900">Henüz bir firmanız yok</p>
          <p className="mt-2 text-sm text-slate-600">
            İlk çalışma alanınızı oluşturarak başlayabilirsiniz.
          </p>
          <Link className="primary-button mt-5" href="/companies/new">
            Firma oluştur
          </Link>
        </div>
      )}
      <ul className="mt-7 space-y-3">
        {companies.map((company) => (
          <li key={company.id}>
            <button
              className="company-option"
              onClick={() => chooseCompany(company.id)}
              type="button"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-lg font-semibold text-indigo-700">
                {company.name.slice(0, 1).toLocaleUpperCase("tr-TR")}
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate font-semibold text-slate-900">
                  {company.name}
                </span>
                <span className="mt-1 block truncate text-sm text-slate-500">
                  {company.slug}
                </span>
              </span>
              <span aria-hidden="true" className="text-slate-400">
                →
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
