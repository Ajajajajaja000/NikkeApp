import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const scope = "https://app.example/NikkeApp/";
const api = "https://nikke-api.pages.dev";
const catalog = `${api}/api/nikkes?lang=ja`;
const script = "assets/index-fingerprint.js";
const stylesheet = "assets/index-fingerprint.css";

function worker() {
  const handlers = new Map<string, (event: unknown) => void>();
  const values = new Map<string, Response>();
  const cache = {
    addAll: vi.fn(async (requests: Request[]) => {
      for (const request of requests) values.set(request.url, new Response(request.url));
    }),
    match: async (request: Request | string) => values.get(typeof request === "string" ? request : request.url)?.clone(),
    put: async (request: Request, response: Response) => { values.set(request.url, response.clone()); },
  };
  const fetch = vi.fn(async (_request: Request): Promise<Response> => { throw new Error("offline"); });
  const self = {
    registration: { scope },
    addEventListener: (name: string, handler: (event: unknown) => void) => handlers.set(name, handler),
    skipWaiting: vi.fn(),
    NIKKE_BUILD: {},
  };
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self, Headers, Request, Response, URL, fetch, caches: { open: async () => cache },
    importScripts: () => { self.NIKKE_BUILD = { version: "fixture", assets: [script, stylesheet] }; },
  });
  const install = () => new Promise<void>((resolve) => handlers.get("install")?.({ waitUntil: resolve }));
  const fetchEvent = (request: Request | { url: string; method: string; mode: string }) => {
    let response: Promise<Response> | undefined;
    handlers.get("fetch")?.({ request, respondWith: (value: Promise<Response>) => { response = value; } });
    return response;
  };
  return { cache, fetch, install, fetchEvent };
}

it("初回インストールだけでHTMLと同じ版のJS・CSSをオフラインで返す", async () => {
  const sw = worker();
  await sw.install();
  expect(sw.cache.addAll.mock.calls[0][0].map((request) => request.url)).toEqual(
    expect.arrayContaining([`${scope}index.html`, `${scope}${script}`, `${scope}${stylesheet}`]),
  );
  const html = await sw.fetchEvent({ url: scope, method: "GET", mode: "navigate" });
  expect(await html?.text()).toBe(`${scope}index.html`);
  for (const asset of [script, stylesheet]) {
    const response = await sw.fetchEvent(new Request(scope + asset));
    expect(await response?.text()).toBe(scope + asset);
  }
});

it("マスター手動更新は古い応答を返さず、通常読込の失敗時は元の取得日時を返す", async () => {
  const sw = worker();
  const request = new Request(catalog, { cache: "no-cache" });
  const refresh = new Request(catalog, { cache: "reload" });
  sw.fetch.mockResolvedValueOnce(Response.json({ characters: ["old"] }));
  await sw.fetchEvent(request);
  sw.fetch.mockResolvedValueOnce(Response.json({ characters: ["new"] }));
  const fresh = await sw.fetchEvent(refresh);
  expect(await fresh?.json()).toEqual({ characters: ["new"] });
  expect(fresh?.headers.get("X-Nikke-From-Cache")).toBeNull();
  const fetchedAt = fresh?.headers.get("X-Nikke-Catalog-Fetched-At");
  expect(fetchedAt).toBeTruthy();

  sw.fetch.mockResolvedValueOnce(Response.json({ characters: [] }));
  await sw.fetchEvent(refresh);
  await expect(sw.fetchEvent(refresh)).rejects.toThrow("offline");
  const fallback = await sw.fetchEvent(request);
  expect(await fallback?.json()).toEqual({ characters: ["new"] });
  expect(fallback?.headers.get("X-Nikke-From-Cache")).toBe("1");
  expect(fallback?.headers.get("X-Nikke-Catalog-Fetched-At")).toBe(fetchedAt);
});

it("BlablaLinkのユーザー応答はService Workerで扱わない", () => {
  const sw = worker();
  expect(sw.fetchEvent(new Request(`${api}/api/user/sample/roster`))).toBeUndefined();
  expect(sw.fetch).not.toHaveBeenCalled();
});
