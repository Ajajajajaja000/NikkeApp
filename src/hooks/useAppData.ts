import { useCallback, useEffect, useState } from "react";
import type { AppData } from "../types";
import { createDefaultData, loadAppData, saveAppData, STORAGE_KEY, updateStoredAppData, withAppDataLock } from "../storage";

function readDataState() {
  try {
    return { data: loadAppData(), loadError: "" };
  } catch {
    return { data: createDefaultData(), loadError: "保存済みデータを読み込めませんでした。JSONから復元するか、全データを削除するまで保存を停止しています。" };
  }
}

export function useAppData() {
  const [{ data, loadError }, setState] = useState(readDataState);
  const [saveError, setSaveError] = useState("");

  const refreshData = useCallback(() => {
    setState(readDataState());
    setSaveError("");
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea === localStorage && (event.key === STORAGE_KEY || event.key === null)) refreshData();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [refreshData]);

  const updateData = useCallback(async (update: (current: AppData) => AppData) => {
    try {
      await updateStoredAppData(update);
      refreshData();
      return true;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "保存できませんでした。");
      return false;
    }
  }, [refreshData]);

  const replaceData = async (next: AppData) => {
    await withAppDataLock(() => saveAppData(next));
    refreshData();
  };

  return { data, updateData, replaceData, saveError: loadError || saveError };
}
