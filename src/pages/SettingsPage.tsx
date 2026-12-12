import { useRef, useState } from "react";
import type { AppData, BlablaConnection } from "../types";
import { validateImport } from "../storage";
import { sources } from "../data/sources";
import { blablaErrorMessage, type CatalogResult } from "../api/nikkeApi";

interface Props {
  data: AppData;
  catalogCount: number;
  remoteCatalog?: CatalogResult;
  catalogStatus: string;
  catalogLoading: boolean;
  connection: BlablaConnection | null;
  syncState: string;
  isSyncing: boolean;
  onConnect: (link: string) => Promise<void>;
  onSync: () => void;
  onConnectionChange: (value: BlablaConnection | null) => void;
  onDataChange: (data: AppData) => Promise<void>;
  onDeleteData: () => Promise<void>;
  onRefresh: () => void;
}

export function SettingsPage({ data, catalogCount, remoteCatalog, catalogStatus, catalogLoading, connection, syncState, isSyncing, onConnect, onSync, onConnectionChange, onDataChange, onDeleteData, onRefresh }: Props) {
  const [link, setLink] = useState("");
  const [importState, setImportState] = useState("");
  const [connectionError, setConnectionError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [replacing, setReplacing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `nikke-compass-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const importFile = async (file?: File) => {
    if (!file || replacing) return;
    setReplacing(true);
    setImportState("");
    try {
      const parsed = validateImport(JSON.parse(await file.text()));
      if (!window.confirm(`バックアップでこの端末のデータを上書きします。所持記録 ${Object.keys(parsed.profile.records).length}件。続けますか？`)) return;
      await onDataChange(parsed);
      setImportState("バックアップを復元しました。");
    } catch (error) {
      setImportState(error instanceof Error ? error.message : "読み込めませんでした。");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
      setReplacing(false);
    }
  };
  const connect = async () => {
    setConnectionError("");
    try { await onConnect(link); setLink(""); }
    catch (error) { setConnectionError(blablaErrorMessage(error)); }
  };
  const clear = async () => {
    if (replacing) return;
    if (!window.confirm("この端末の所持・育成・保存編成をすべて削除します。JSONバックアップは作成しましたか？")) return;
    if (!window.confirm("元に戻せません。本当に全データを削除しますか？")) return;
    setDeleteError("");
    setReplacing(true);
    try {
      await onDeleteData();
      setImportState("");
      setConnectionError("");
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "データを削除できませんでした。");
    } finally {
      setReplacing(false);
    }
  };

  return <section className="page">
    <div className="page-title"><p className="eyebrow">CONTROL</p><h1>設定</h1><p>更新・取り込み・バックアップ・出典</p></div>
    <article className="panel" aria-busy={catalogLoading}><div className="panel-head"><div><h2>マスターデータ</h2><p role="status">{catalogStatus}</p></div><button className="secondary" onClick={onRefresh} disabled={catalogLoading}>{catalogLoading && <span className="spinner" aria-hidden="true" />}{catalogLoading ? "更新中…" : "手動更新"}</button></div><div className="status-row"><span>現在 {catalogCount}体</span><span>取得元 {remoteCatalog?.fromCache ? "保存済みの非公式NIKKE API" : remoteCatalog ? "非公式NIKKE API" : "内蔵最小データ"}</span><span>取得日時 {remoteCatalog ? new Date(remoteCatalog.fetchedAt).toLocaleString("ja-JP") : "未取得"}</span></div></article>

    <article className="panel" aria-busy={isSyncing}><h2>BlablaLink詳細取り込み</h2><p>所持・レベル・スキル・装備・オバロ・キューブ・コレクションを公開プロフィールから取得します。手動の所持指定とオバロ目標は取り込み後も維持します。</p>
      {connection ? <>
        <div className="status-row"><span>サーバー {connection.area ?? "自動判定"}</span><span>前回成功 {connection.lastSuccessAt ? new Date(connection.lastSuccessAt).toLocaleString("ja-JP") : "未取得"}</span><span>前回件数 {connection.lastCount ?? "—"}体</span></div>
        <label className="check wide"><input type="checkbox" checked={connection.autoSync} onChange={(event) => onConnectionChange({ ...connection, autoSync: event.target.checked })} />アプリを開いた時、前回の取り込み成功から1週間経過していれば自動で取り込む</label>
        <div className="button-row"><button className="primary" onClick={onSync} disabled={isSyncing}>{isSyncing && <span className="spinner dark" aria-hidden="true" />}{isSyncing ? "取り込み中…" : "今すぐ取り込む"}</button><button className="secondary" disabled={isSyncing} onClick={() => { if (window.confirm("この端末に保存したBlablaLink接続情報を削除しますか？取り込み済みの育成データは残ります。")) onConnectionChange(null); }}>接続を解除</button></div>
        {connection.lastError && <p className="error-text">前回エラー: {connection.lastError}</p>}
      </> : <div className="action-row"><input type="url" aria-label="BlablaLink共有URL" placeholder="BlablaLinkの共有URLを貼り付け" value={link} disabled={isSyncing} onChange={(e) => setLink(e.target.value)} /><button className="primary" onClick={connect} disabled={!link.trim() || isSyncing}>{isSyncing && <span className="spinner dark" aria-hidden="true" />}{isSyncing ? "取り込み中…" : "接続して取り込む"}</button></div>}
      <details className="share-guide"><summary>公開BlablaLink共有URLの取得方法</summary><ol><li>NIKKE公式BlablaLinkへログインし、自分のプロフィールを開きます。</li><li>プロフィールの共有設定を公開にして「共有」からURLをコピーします。</li><li>コピーした共有URLをそのまま上へ貼り付けます。</li></ol><p>ゲームのパスワード、Cookie、認証トークンは入力しないでください。</p></details>
      <p className="muted">接続中は共有URLから読み取った接続情報と選択サーバーだけをこの端末へ別保存します。JSONバックアップには含めません。バックグラウンド常駐や定期ポーリングは行いません。</p>{(syncState || connectionError) && <p className="notice" role="status">{connectionError || syncState}</p>}
    </article>

    <article className="panel"><h2>バックアップ</h2><p>Safariのサイトデータ削除や別端末への移行に備えて、定期的にJSONを書き出してください。画像・API詳細キャッシュは含みません。</p><div className="button-row"><button className="primary" onClick={exportData} disabled={replacing}>JSONを書き出す</button><button className="secondary" onClick={() => fileRef.current?.click()} disabled={replacing}>JSONから復元</button><input ref={fileRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={(e) => importFile(e.target.files?.[0])} /></div><p className="muted">夫婦それぞれの端末で独立保存されます。自動同期・アカウント機能はありません。</p>{importState && <p className="notice" role="status">{importState}</p>}</article>

    <article className="panel"><h2>ホーム画面に追加</h2><p>iPhone Safariの共有メニューから「ホーム画面に追加」を選ぶと、PWAとして利用できます。オンラインで一度開き、オフライン用のファイルが保存されると、通信できないときも起動できます。</p></article>

    <article className="panel danger-zone"><h2>データ削除</h2><p>この端末のlocalStorageだけを削除します。API側や他端末には影響しません。</p><button className="danger" onClick={clear} disabled={replacing}>全データを削除</button>{deleteError && <p className="error-text" role="alert">{deleteError}</p>}</article>

    <div className="section-heading"><div><p className="eyebrow">SOURCES</p><h2>出典・利用条件</h2></div></div>
    <div className="sources">{sources.map((source) => <article className="source-card" key={source.url}><div><h3>{source.title}</h3><span>確認日 {source.checked}</span></div><p>{source.note}</p><a href={source.url} target="_blank" rel="noreferrer">原典を開く ↗</a></article>)}</div>
    <p className="legal">本アプリは個人用・非商用の非公式ファンツールです。『勝利の女神：NIKKE』およびゲーム内素材の権利は SHIFT UP / Level Infinite に帰属します。各外部APIの継続提供は保証されません。</p>
  </section>;
}
