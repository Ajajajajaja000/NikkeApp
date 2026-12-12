import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { BlablaConnection, CharacterSummary, UpdateNikkeRecord } from "./types";
import { BottomNav, type PageId } from "./components/BottomNav";
import { HomePage } from "./pages/HomePage";
import { NikkePage, ROSTER_PAGE_SIZE, type NikkeFilters } from "./pages/NikkePage";
import { TeamsPage } from "./pages/TeamsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { fallbackCharacters } from "./data/fallback";
import { blablaErrorMessage, extractBlablaId, fetchCatalog, importBlablaRoster, mergeImportedRecord, type CatalogResult } from "./api/nikkeApi";
import { useAppData } from "./hooks/useAppData";
import { BLABLA_CONNECTION_KEY, clearConnection, createConnection, loadConnection, saveConnection, shouldAutoSync } from "./blablaConnection";
import { createDefaultData, emptyRecord, mergeRecord } from "./storage";

export default function App() {
  const initialDetailId = location.hash.startsWith("#nikke/") ? decodeURIComponent(location.hash.slice(7)) : "";
  const [page, setPage] = useState<PageId>(initialDetailId ? "nikkes" : "home");
  const { data, updateData, replaceData, saveError } = useAppData();
  const [remoteCatalog, setRemoteCatalog] = useState<CatalogResult>();
  const [catalogStatus, setCatalogStatus] = useState("APIへ接続しています…");
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [connection, setConnectionState] = useState<BlablaConnection | null>(() => loadConnection());
  const [syncState, setSyncState] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [detailNikkeId, setDetailNikkeId] = useState(initialDetailId);
  const [nikkeFilters, setNikkeFilters] = useState<NikkeFilters>({ query: "", owned: "all", element: "all", corporation: "all", weapon: "all", burst: "all", sort: "release" });
  const [nikkeLimit, setNikkeLimit] = useState(ROSTER_PAGE_SIZE);
  const connectionRef = useRef(connection);
  const syncRequest = useRef<AbortController | null>(null);
  const catalogRequest = useRef<Promise<CatalogResult> | null>(null);
  const detailOrigin = useRef<PageId>("nikkes");
  const nikkeScrollY = useRef(0);

  const setConnection = useCallback((next: BlablaConnection | null) => {
    if (next) saveConnection(next); else clearConnection();
    connectionRef.current = next;
    setConnectionState(next);
  }, []);

  const cancelSync = useCallback(() => {
    syncRequest.current?.abort();
    syncRequest.current = null;
    setIsSyncing(false);
    setSyncState("");
  }, []);

  const deleteData = async () => {
    cancelSync();
    setConnection(null);
    await replaceData(createDefaultData());
  };

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || (event.key !== BLABLA_CONNECTION_KEY && event.key !== null)) return;
      const next = loadConnection();
      if (next?.openid !== connectionRef.current?.openid) cancelSync();
      connectionRef.current = next;
      setConnectionState(next);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [cancelSync]);

  const loadCatalog = useCallback((fresh = false): Promise<CatalogResult> => {
    if (catalogRequest.current) return catalogRequest.current;
    setCatalogLoading(true);
    setCatalogStatus("APIへ接続しています…");
    const request = fetchCatalog(fresh).then((result) => {
      setRemoteCatalog(result);
      setCatalogStatus(result.fromCache
        ? `APIに接続できないため、保存済みの一覧（${result.characters.length}体）を表示しています。`
        : `非公式NIKKE APIから${result.characters.length}体を取得しました。`);
      return result;
    }).catch((error) => {
      setCatalogStatus(`マスターデータを取得できませんでした。現在の一覧を表示します。${error instanceof Error ? `（${error.message}）` : ""}`);
      throw error;
    }).finally(() => { catalogRequest.current = null; setCatalogLoading(false); });
    catalogRequest.current = request;
    return request;
  }, []);

  const refresh = () => { void loadCatalog(true).catch(() => undefined); };
  useEffect(() => { void loadCatalog().catch(() => undefined); }, [loadCatalog]);

  const catalog = useMemo(() => {
    const base = remoteCatalog?.characters ?? fallbackCharacters;
    const known = new Set(base.map((character) => character.id));
    const orphans: CharacterSummary[] = Object.entries(data.profile.records).filter(([id, record]) => !known.has(id) && record.displayName).map(([id, record]) => ({ id, name: record.displayName!, rarity: "", class: "", bursts: [], corporation: "", element: "", weapon: "", source: "fallback" }));
    return [...base, ...orphans];
  }, [remoteCatalog, data.profile.records]);

  const syncBlabla = useCallback(async (active = connectionRef.current) => {
    if (!active || syncRequest.current) return;
    const request = new AbortController();
    syncRequest.current = request;
    setIsSyncing(true);
    const attemptedAt = new Date().toISOString();
    const currentConnection = () => {
      if (request.signal.aborted) return null;
      const current = loadConnection();
      return current?.openid === active.openid && current.lastAttemptAt === attemptedAt ? current : null;
    };
    let started = false;
    try {
      setConnection({ ...active, lastAttemptAt: attemptedAt });
      started = true;
      let importCatalog = remoteCatalog?.characters;
      if (!importCatalog) {
        setSyncState("先にキャラのマスターデータを取得しています…");
        importCatalog = (await loadCatalog()).characters;
      }
      if (!currentConnection()) return;
      setSyncState("BlablaLinkから詳細データを取得中…");
      const imported = await importBlablaRoster(active.openid, active.area, request.signal);
      if (!currentConnection()) return;
      if (active.lastCount && imported.rows.length < active.lastCount * 0.6) throw new Error("前回より取得件数が大幅に少ないため、データを更新しませんでした。");
      const master = importCatalog;
      const matches = imported.rows.map((row) => ({
        row,
        character: row.resourceId === undefined ? undefined : master.find((item) => item.resourceId === row.resourceId),
      })).filter((item) => item.character);
      if (matches.length < imported.rows.length * 0.8) throw new Error(`キャラ情報との照合が不足しています（${matches.length}/${imported.rows.length}体）。保存済みデータは変更していません。`);
      const saved = await updateData((current) => {
        if (!currentConnection()) return current;
        const records = { ...current.profile.records };
        for (const { row, character } of matches) if (character) records[character.id] = { ...mergeImportedRecord(records[character.id], row.snapshot), displayName: character.name };
        return { ...current, blablaMeta: { fetchedAt: imported.fetchedAt, source: "BlablaLink公開プロフィール / 非公式NIKKE API", count: matches.length }, profile: { ...current.profile, records } };
      });
      const latest = currentConnection();
      if (!latest) return;
      if (!saved) throw new Error("取り込んだ詳細データを端末に保存できませんでした。");
      const next = { ...latest, area: imported.area, lastSuccessAt: imported.fetchedAt, lastCount: matches.length, lastError: undefined };
      setConnection(next);
      const skipped = imported.rows.length + imported.skippedDetails - matches.length;
      setSyncState(`${matches.length}体を取り込みました。${skipped ? `詳細を確認できなかった${skipped}体は更新していません。` : "取込値を最新状態へ更新しました。"}`);
    } catch (error) {
      const latest = currentConnection();
      if (request.signal.aborted || (started && !latest)) return;
      const message = blablaErrorMessage(error);
      setSyncState(message);
      // 初回失敗後は共有URLの入力画面へ戻す。
      if (latest) setConnection(latest.lastSuccessAt ? { ...latest, lastError: message } : null);
    } finally {
      if (syncRequest.current === request) {
        syncRequest.current = null;
        setIsSyncing(false);
      }
    }
  }, [loadCatalog, remoteCatalog, setConnection, updateData]);

  const connectBlabla = useCallback(async (link: string) => {
    await syncBlabla(createConnection(extractBlablaId(link)));
  }, [syncBlabla]);

  useEffect(() => {
    const check = () => { if (document.visibilityState === "visible" && shouldAutoSync(connectionRef.current)) void syncBlabla(); };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [connection, syncBlabla]);

  useLayoutEffect(() => {
    window.scrollTo({ top: page === "nikkes" && !detailNikkeId ? nikkeScrollY.current : 0, behavior: "auto" });
  }, [page, detailNikkeId]);

  useEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    return () => { history.scrollRestoration = previous; };
  }, []);

  const finishDetail = useCallback(() => {
    const target = detailOrigin.current === "home" ? "home" : "nikkes";
    setDetailNikkeId("");
    setPage(target);
  }, []);
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const nextDetailId = typeof event.state?.nikkeDetail === "string" ? event.state.nikkeDetail : "";
      if (nextDetailId) {
        setDetailNikkeId(nextDetailId);
        setPage("nikkes");
      } else if (detailNikkeId) finishDetail();
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [detailNikkeId, finishDetail]);

  const updateRecord: UpdateNikkeRecord = (id, update) => updateData((current) => {
    const record = current.profile.records[id] ?? emptyRecord();
    return { ...current, profile: { ...current.profile, records: { ...current.profile.records, [id]: mergeRecord(record, update(record)) } } };
  });
  const updateFilters = (next: NikkeFilters) => {
    if (next.query !== nikkeFilters.query) setNikkeLimit(ROSTER_PAGE_SIZE);
    setNikkeFilters(next);
  };
  const openNikkeDetail = (characterId: string) => {
    detailOrigin.current = page === "home" ? "home" : "nikkes";
    if (page === "nikkes") nikkeScrollY.current = window.scrollY;
    setDetailNikkeId(characterId);
    setPage("nikkes");
    history.pushState({ nikkeDetail: characterId }, "", `${location.pathname}${location.search}#nikke/${encodeURIComponent(characterId)}`);
  };
  const openNikkes = (characterId?: string) => {
    if (characterId) { openNikkeDetail(characterId); return; }
    setDetailNikkeId("");
    setPage("nikkes");
  };
  const closeNikkeDetail = () => {
    if (history.state?.nikkeDetail === detailNikkeId) history.back();
    else {
      history.replaceState(null, "", `${location.pathname}${location.search}`);
      finishDetail();
    }
  };
  const navigate = (next: PageId) => {
    if (page === "nikkes" && !detailNikkeId && next !== "nikkes") nikkeScrollY.current = window.scrollY;
    if (detailNikkeId) {
      history.replaceState(null, "", `${location.pathname}${location.search}`);
      setDetailNikkeId("");
    }
    setPage(next);
  };
  const content = page === "home" ? <HomePage catalog={catalog} records={data.profile.records} goNikkes={openNikkes} onRecordChange={updateRecord} />
    : page === "nikkes" ? <NikkePage catalog={catalog} records={data.profile.records} filters={nikkeFilters} limit={nikkeLimit} selectedId={detailNikkeId || undefined} onFiltersChange={updateFilters} onLoadMore={() => setNikkeLimit((limit) => limit + ROSTER_PAGE_SIZE)} onOpenDetail={openNikkeDetail} onCloseDetail={closeNikkeDetail} onRecordChange={updateRecord} />
    : page === "teams" ? <TeamsPage catalog={catalog} records={data.profile.records} />
    : <SettingsPage data={data} catalogCount={catalog.length} remoteCatalog={remoteCatalog} catalogStatus={catalogStatus} catalogLoading={catalogLoading} connection={connection} syncState={syncState} isSyncing={isSyncing} onConnect={connectBlabla} onSync={() => syncBlabla()} onConnectionChange={setConnection} onDataChange={replaceData} onDeleteData={deleteData} onRefresh={refresh} />;

  return <div className="app-shell">
    <div className="top-accent" />
    <main>{content}</main>
    {saveError && <div className="save-error" role="alert">{saveError}</div>}
    <BottomNav page={page} onChange={navigate} />
  </div>;
}
