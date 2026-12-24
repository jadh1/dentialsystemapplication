import { client, clinicLink, origin } from "../src/api";
import { row, shape, samples } from "../src/teeth";
import { paths } from "../src/paths";
import { words } from "../src/words";
const site = "https://test.invalid",
  url = site + "/p/check-in/a.b.c";
let api;
const response = (status, data) => ({ status, json: async () => data });
beforeEach(() => {
  api = client(site);
  global.fetch = jest.fn();
});
afterEach(() => jest.restoreAllMocks());
test("52 unique FDI IDs in correct anatomical orientation", () => {
  const all = [
    row(false, false),
    row(true, false),
    row(false, true),
    row(true, true),
  ];
  expect(all.map((a) => [a[0], a.at(-1)])).toEqual([
    [18, 28],
    [48, 38],
    [55, 65],
    [85, 75],
  ]);
  expect(new Set(all.flat()).size).toBe(52);
  for (const id of all.flat())
    expect(paths[shape(id) - 1][2].length).toBeGreaterThan(100);
  expect(samples[1][16]).toBeUndefined();
});
test("locale parity", () =>
  Object.values(words).forEach((v) => {
    expect(v).toHaveLength(3);
    expect(v.every(Boolean)).toBe(true);
  }));
test.each([
  "http://test.invalid",
  "https://test.invalid@other.invalid",
  "https://test.invalid/path",
  undefined,
])("reject origin %p", (v) => expect(() => origin(v)).toThrow("config"));
test.each([
  url + "?next=bad",
  url + "#bad",
  url.replace("test", "other"),
  site + "/p/check-in/../user",
  site + "/p/budget/x",
])("reject malformed or foreign link %s", (v) =>
  expect(() => clinicLink(v, site)).toThrow("invalid"),
);
test("budget stays on trusted host", () =>
  expect(
    clinicLink(site + "/p/budget/12345678-1234-1234-1234-123456789abc", site)
      .kind,
  ).toBe("budget"));
test.each([
  [401, "invalid"],
  [403, "denied"],
  [409, "conflict"],
  [422, "fields"],
  [429, "slow"],
  [500, "server"],
  [422, "late", "window_closed"],
  [422, "early", "too_early:12:45"],
])("safe failure %s %s", async (code, key, detail = undefined) => {
  fetch.mockResolvedValue(response(code, { detail }));
  await expect(api.checkIn(url, site)).rejects.toMatchObject({ key });
  expect(fetch).toHaveBeenCalledTimes(1);
});
test("offline never retries", async () => {
  fetch.mockRejectedValue(new Error("network"));
  await expect(api.checkIn(url, site)).rejects.toThrow("offline");
  expect(fetch).toHaveBeenCalledTimes(1);
});
test("only explicit server acknowledgement is success", async () => {
  fetch
    .mockResolvedValueOnce(response(200, { data: { status: "scheduled" } }))
    .mockResolvedValueOnce(
      response(200, { data: { status: "checked_in", appointment_id: "a" } }),
    );
  await expect(api.checkIn(url, site)).rejects.toThrow("server");
  await api.checkIn(url, site);
  expect(fetch).toHaveBeenCalledWith(
    site + "/api/v1/agenda/public/check-in/a.b.c",
    expect.objectContaining({ method: "POST", credentials: "omit" }),
  );
});
const tokens = { access_token: "example", refresh_token: "refresh" };
const me = {
  user: { first_name: "Test", is_active: true },
  permissions: ["odontogram.read"],
  clinics: [{ name: "A" }, { name: "B" }],
};
test("form, bearer, minimum account projection, family logout", async () => {
  fetch
    .mockResolvedValueOnce(response(200, tokens))
    .mockResolvedValueOnce(response(200, { data: me }))
    .mockResolvedValueOnce(response(204));
  expect(await api.login("a+b@test.invalid", "&")).toEqual({
    name: "Test",
    zone: "",
    clinic: "A",
    agenda: false,
  });
  expect(fetch.mock.calls[0][1].body).toBe(
    "username=a%2Bb%40test.invalid&password=%26",
  );
  expect(fetch.mock.calls[1][1].headers.Authorization).toBe("Bearer example");
  await api.logout();
  await api.logout();
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(fetch.mock.calls[2][1].body).toBe(
    JSON.stringify({ refresh_token: "refresh" }),
  );
});
test("late login after logout is revoked without profile fetch", async () => {
  fetch
    .mockResolvedValueOnce(response(200, tokens))
    .mockResolvedValueOnce(response(204));
  const p = api.login("a", "b");
  await api.logout();
  await expect(p).rejects.toThrow("denied");
  expect(fetch.mock.calls[1][0]).toMatch(/logout$/);
});
test("reset accepts only 202", async () => {
  fetch
    .mockResolvedValueOnce(response(202))
    .mockResolvedValueOnce(response(200));
  await api.reset("a@test.invalid", "fr");
  await expect(api.reset("a@test.invalid", "fr")).rejects.toThrow("server");
});
import { surfacePoint } from "../src/teeth";
test("surface locations mirror across the midline without mirroring the anatomy for RTL", () => {
  expect(
    [16, 26, 36, 46, 55, 65, 75, 85].map((id) => surfacePoint(id, "D")[0]),
  ).toEqual([-10, 10, -10, 10, -10, 10, -10, 10]);
  expect(surfacePoint(24, "M")).toEqual([-10, 0]);
});
test("estimate verification reads only the public clinic identity", async () => {
  const link = site + "/p/budget/12345678-1234-1234-1234-123456789abc";
  const meta = { clinic_name: "Clinic", locked: false, expired: false };
  fetch.mockResolvedValueOnce(response(200, { data: meta }));
  expect(await api.estimateSender(link, site)).toBe("Clinic");
  expect(fetch.mock.calls[0][0]).toMatch(/\/meta$/);
  for (const item of [
    { ...meta, locked: true },
    { ...meta, expired: true },
    {},
  ]) {
    fetch.mockResolvedValueOnce(response(200, { data: item }));
    await expect(api.estimateSender(link, site)).rejects.toThrow("invalid");
  }
});
