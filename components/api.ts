export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith("/api/login")) window.location.assign("/login");
  if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
  return data as T;
}
