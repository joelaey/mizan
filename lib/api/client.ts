import { z } from "zod";
import { ApiErrorSchema, type ApiError } from "@/lib/schemas";

export class ApiClientError extends Error {
  readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.message);
    this.name = "ApiClientError";
    this.apiError = apiError;
  }
}

function getApiBaseUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
  ).trim();
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  const scheme =
    raw.startsWith("localhost") || raw.startsWith("127.0.0.1")
      ? "http://"
      : "https://";
  return `${scheme}${raw}`;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit | undefined,
  schema: z.ZodType<T>
): Promise<T> {
  const url = `${getApiBaseUrl().replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;

  const headers = new Headers(init?.headers);
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
    });
  } catch (error) {
    throw new ApiClientError({
      code: "NETWORK_ERROR",
      message:
        error instanceof Error
          ? error.message
          : "Gagal menghubungi server API.",
    });
  }

  let payload: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const parsedError = ApiErrorSchema.safeParse(payload);
    if (parsedError.success) {
      throw new ApiClientError({
        ...parsedError.data,
        status: parsedError.data.status ?? response.status,
      });
    }

    throw new ApiClientError({
      code: `HTTP_${response.status}`,
      message: `Permintaan API gagal dengan status ${response.status}.`,
      status: response.status,
    });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError({
      code: "INVALID_RESPONSE",
      message: "Format respons API tidak sesuai dengan skema yang diharapkan.",
      details: { issues: parsed.error.issues },
      status: response.status,
    });
  }

  return parsed.data;
}
