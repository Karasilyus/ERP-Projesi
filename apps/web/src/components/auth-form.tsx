"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiErrorMessage, apiRequest } from "@/lib/api";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setNotice("");

    const formData = new FormData(event.currentTarget);
    const payload = isRegister
      ? {
          fullName: String(formData.get("fullName")).trim(),
          email: String(formData.get("email")).trim(),
          password: String(formData.get("password")),
        }
      : {
          email: String(formData.get("email")).trim(),
          password: String(formData.get("password")),
        };

    try {
      await apiRequest(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (isRegister) {
        setNotice("Hesabınız oluşturuldu. Şimdi giriş yapabilirsiniz.");
      } else {
        router.push("/companies");
      }
    } catch (requestError) {
      setError(
        apiErrorMessage(requestError, "İstek tamamlanamadı. Lütfen tekrar deneyin."),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-700">
        ERP Platformu
      </p>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-950">
        {isRegister ? "Hesabınızı oluşturun" : "Hesabınıza giriş yapın"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {isRegister
          ? "ERP çalışma alanınıza başlamak için bilgilerinizi girin."
          : "Firma çalışma alanınıza güvenli şekilde devam edin."}
      </p>

      <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
        {isRegister && (
          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-800"
              htmlFor="fullName"
            >
              Ad soyad
            </label>
            <input
              autoComplete="name"
              className="form-input"
              id="fullName"
              maxLength={120}
              minLength={2}
              name="fullName"
              required
            />
          </div>
        )}
        <div>
          <label
            className="mb-2 block text-sm font-medium text-slate-800"
            htmlFor="email"
          >
            E-posta
          </label>
          <input
            autoComplete="email"
            className="form-input"
            id="email"
            name="email"
            required
            type="email"
          />
        </div>
        <div>
          <label
            className="mb-2 block text-sm font-medium text-slate-800"
            htmlFor="password"
          >
            Parola
          </label>
          <input
            autoComplete={isRegister ? "new-password" : "current-password"}
            className="form-input"
            id="password"
            name="password"
            required
            type="password"
          />
        </div>

        {error && (
          <p
            aria-live="polite"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            role="alert"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            aria-live="polite"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            role="status"
          >
            {notice}
          </p>
        )}

        <button className="primary-button w-full" disabled={pending} type="submit">
          {pending
            ? "İşleniyor..."
            : isRegister
              ? "Hesap oluştur"
              : "Giriş yap"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        {isRegister ? "Zaten hesabınız var mı? " : "Henüz hesabınız yok mu? "}
        <Link
          className="font-semibold text-indigo-700 underline-offset-4 hover:underline"
          href={isRegister ? "/login" : "/register"}
        >
          {isRegister ? "Giriş yapın" : "Kayıt olun"}
        </Link>
      </p>
    </section>
  );
}
