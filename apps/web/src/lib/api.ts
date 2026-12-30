export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    return "API'ye ulaşılamadı. Backend'in çalıştığını ve API adresini kontrol edin.";
  }

  return error instanceof Error ? error.message : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function apiRequest(
  path: string,
  init: RequestInit = {},
  options: { companyScoped?: boolean } = {},
): Promise<unknown> {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!apiBaseUrl) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL tanımlanmalıdır.");
  }

  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options.companyScoped) {
    const companyId =
      typeof window === "undefined"
        ? null
        : window.sessionStorage.getItem("erp.activeCompanyId");
    if (!companyId) {
      throw new Error("Devam etmek için önce bir firma seçin.");
    }
    headers.set("X-Company-ID", companyId);
  }

  const baseUrl = apiBaseUrl.replace(/\/+$/, "");
  const requestUrl = `${baseUrl}/${path.replace(/^\/+/, "")}`;

  const request = () =>
    fetch(requestUrl, {
      ...init,
      headers,
      credentials: "include",
    });
  let response = await request();

  if (
    response.status === 401 &&
    !["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"].includes(
      path,
    )
  ) {
    const refreshResponse = await fetch(`${baseUrl}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (refreshResponse.ok) {
      response = await request();
    } else if (refreshResponse.status !== 401) {
      response = refreshResponse;
    }
  }

  const responseText = await response.text();
  let payload: unknown;

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error("API geçerli JSON yanıtı döndürmedi.");
      }
    }
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : `İstek başarısız oldu (HTTP ${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return payload;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
}

export function parseCompany(payload: unknown): Company {
  if (
    !isRecord(payload) ||
    typeof payload.id !== "string" ||
    typeof payload.name !== "string" ||
    typeof payload.slug !== "string"
  ) {
    throw new Error("API geçerli firma kaydı döndürmedi.");
  }

  return {
    id: payload.id,
    name: payload.name,
    slug: payload.slug,
  };
}

export function parseCompanies(payload: unknown): Company[] {
  if (!Array.isArray(payload)) {
    throw new Error("API firma listesini beklenen biçimde döndürmedi.");
  }

  return payload.map(parseCompany);
}
