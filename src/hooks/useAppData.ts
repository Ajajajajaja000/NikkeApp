import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import type { AppData } from "../types";
import { createDefaultData, loadAppData, saveAppData } from "../storage";

export function useAppData() {
  const [{ data, loadError }, setState] = useState(() => {
    try {
      return { data: loadAppData(), loadError: "" };
    } catch {
      return { data: createDefaultData(), loadError: "保存済みデータを読み込めませんでした。JSONから復元するか、全データを削除するまで保存を停止しています。" };
    }
  });
  const [saveError, setSaveError] = useState("");
  const savedData = useRef(data);
  const pendingSave = useRef<number | undefined>(undefined);

  const setData = useCallback((update: SetStateAction<AppData>) => {
    setState((current) => ({ ...current, data: typeof update === "function" ? update(current.data) : update }));
  }, []);

  const replaceData = (next: AppData) => {
    saveAppData(next);
    window.clearTimeout(pendingSave.current);
    savedData.current = next;
    setState({ data: next, loadError: "" });
    setSaveError("");
  };

  useEffect(() => {
    if (loadError || data === savedData.current) return;
    const timer = window.setTimeout(() => {
      try {
        saveAppData(data);
        savedData.current = data;
        setSaveError("");
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "保存できませんでした。");
      }
    }, 350);
    pendingSave.current = timer;
    return () => window.clearTimeout(timer);
  }, [data, loadError]);

  return { data, setData, replaceData, saveError: loadError || saveError };
}
