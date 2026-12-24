export type Failure =
  | "invalid"
  | "denied"
  | "conflict"
  | "fields"
  | "slow"
  | "offline"
  | "server"
  | "early"
  | "late"
  | "config";
export class Problem extends Error {
  constructor(readonly key: Failure) {
    super(key);
  }
}
export function origin(raw?: string) {
  if (!raw || !/^https:\/\/[a-z0-9.-]+(?::\d{1,5})?\/?$/i.test(raw))
    throw new Problem("config");
  return new URL(raw).origin;
}
export function clinicLink(raw: string, site?: string) {
  const prefix = origin(site) + "/p/";
  const url = raw.trim();
  if (!url.startsWith(prefix) || url.length > 4096)
    throw new Problem("invalid");
  const path = url.slice(prefix.length);
  if (/^check-in\/[\w-]+\.[\w-]+\.[\w-]+$/.test(path))
    return { kind: "arrival" as const, token: path.slice(9) };
  if (/^budget\/[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(path))
    return { kind: "budget" as const, url };
  throw new Problem("invalid");
}
export type Account = {
  name: string;
  clinic: string;
  zone: string;
  agenda: boolean;
};
type Tokens = { access_token: string; refresh_token: string };
export function client(base?: string) {
  let pair: Tokens | undefined;
  let generation = 0;
  async function request(
    path: string,
    method: string,
    expected: number,
    body?: string,
    token?: string,
  ) {
    const url = origin(base) + "/api/v1/" + path;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(url, {
        method,
        body,
        signal: controller.signal,
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          ...(body
            ? {
                "Content-Type":
                  path === "auth/login"
                    ? "application/x-www-form-urlencoded"
                    : "application/json",
              }
            : {}),
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
      });
      if (r.redirected) throw new Problem("server");
      if (r.status !== expected) {
        if (r.status === 422 && path.startsWith("agenda/")) {
          const info = await r.json().catch(() => null);
          const detail = info?.detail ?? info?.error?.message ?? info?.message;
          if (typeof detail === "string" && detail.startsWith("too_early:"))
            throw new Problem("early");
          if (detail === "window_closed") throw new Problem("late");
        }
        const codes: Record<number, Failure> = {
          401: "invalid",
          403: "denied",
          404: "invalid",
          409: "conflict",
          422: "fields",
          429: "slow",
        };
        throw new Problem(codes[r.status] ?? "server");
      }
      if (expected === 204 || expected === 202) return;
      return await r.json().catch(() => {
        throw new Problem("server");
      });
    } catch (e) {
      if (e instanceof Problem) throw e;
      throw new Problem("offline");
    } finally {
      clearTimeout(timeout);
    }
  }
  async function revoke(t: Tokens) {
    await request(
      "auth/logout",
      "POST",
      204,
      JSON.stringify({ refresh_token: t.refresh_token }),
      t.access_token,
    );
  }
  async function logout() {
    generation++;
    const old = pair;
    pair = undefined;
    if (old) await revoke(old);
  }
  async function login(email: string, password: string): Promise<Account> {
    if (pair) throw new Problem("conflict");
    const epoch = ++generation;
    const t = await request(
      "auth/login",
      "POST",
      200,
      "username=" +
        encodeURIComponent(email.trim()) +
        "&password=" +
        encodeURIComponent(password),
    );
    if (
      !t ||
      typeof t.access_token !== "string" ||
      !t.access_token ||
      typeof t.refresh_token !== "string" ||
      !t.refresh_token
    )
      throw new Problem("server");
    try {
      if (epoch !== generation) throw new Problem("denied");
      const me = (
        await request("auth/me", "GET", 200, undefined, t.access_token)
      )?.data;
      if (
        epoch !== generation ||
        me?.user?.is_active !== true ||
        typeof me.user.first_name !== "string" ||
        !Array.isArray(me.clinics) ||
        !Array.isArray(me.permissions)
      )
        throw new Problem("denied");
      const clinic = me.clinics[0];
      if (clinic && typeof clinic.name !== "string")
        throw new Problem("server");
      pair = t;
      return {
        name: me.user.first_name,
        clinic: clinic?.name ?? "",
        zone: typeof me.timezone === "string" ? me.timezone : "",
        agenda: Boolean(
          clinic &&
          me.user.professional_id &&
          me.permissions.includes("agenda.appointments.read"),
        ),
      };
    } catch (e) {
      await revoke(t).catch(() => {});
      throw e;
    }
  }
  async function checkIn(link: string, site?: string) {
    const parsed = clinicLink(link, site);
    if (parsed.kind !== "arrival") throw new Problem("invalid");
    const result = await request(
      "agenda/public/check-in/" + parsed.token,
      "POST",
      200,
    );
    if (result?.data?.status !== "checked_in" || !result.data.appointment_id)
      throw new Problem("server");
  }
  return {
    async estimateSender(link: string, site?: string) {
      const parsed = clinicLink(link, site);
      if (parsed.kind !== "budget") throw new Problem("invalid");
      const token = parsed.url.split("/").pop();
      const data = (
        await request("budget/public/budgets/" + token + "/meta", "GET", 200)
      )?.data;
      if (data?.locked !== false || data.expired !== false)
        throw new Problem("invalid");
      if (typeof data.clinic_name !== "string" || !data.clinic_name.trim())
        throw new Problem("denied");
      return data.clinic_name.trim();
    },
    login,
    logout,
    checkIn,
    reset: (email: string, locale: string) =>
      request(
        "auth/forgot-password",
        "POST",
        202,
        JSON.stringify({ email: email.trim(), locale }),
      ),
  };
}
