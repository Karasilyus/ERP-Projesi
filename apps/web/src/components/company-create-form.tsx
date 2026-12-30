"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, apiErrorMessage, apiRequest } from "@/lib/api";

export function CompanyCreateForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    const formData = new FormData(event.currentTarget);

    try {
      await apiRequest("/companies", {
        method: "POST",
        body: JSON.stringify({ name: String(formData.get("name")).trim() }),
      });
      router.push("/companies");
      router.refresh();
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        router.replace("/login");
        return;
      }
      setError(
        apiErrorMessage(
          requestError,
          "Firma oluşturulamadı. Lütfen tekrar deneyin.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-700">
        Yeni çalışma alanı
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
        Firmanızı oluşturun
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Firma adı girin. Uygun firma adresi sunucu tarafından oluşturulur.
      </p>

      <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label
            className="mb-2 block text-sm font-medium text-slate-800"
            htmlFor="companyName"
          >
            Firma adı
          </label>
          <input
            autoComplete="organization"
            className="form-input"
            id="companyName"
            maxLength={120}
            minLength={2}
            name="name"
            required
          />
        </div>
        {error && <p className="status-error" role="alert">{error}</p>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link className="secondary-button justify-center" href="/companies">
            Vazgeç
          </Link>
          <button className="primary-button justify-center" disabled={pending} type="submit">
            {pending ? "Oluşturuluyor..." : "Firma oluştur"}
          </button>
        </div>
      </form>
    </section>
  );
}
