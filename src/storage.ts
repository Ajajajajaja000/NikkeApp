import type { AppData, CoreDustState, GearRecord, GearSlot, LocalProfile, NikkeRecord } from "./types";
import { parseOverloadTarget } from "./rules/overload";

export const STORAGE_KEY = "nikke-compass:data";

export const defaultCoreDust = (): CoreDustState => ({
  currentLevel: 200,
  targetLevel: 201,
  currentDust: 0,
  hourlyRate: 0,
  cases: { h1: 0, h2: 0, h8: 0, h12: 0, h24: 0 },
});

export const defaultGear = (): Record<GearSlot, GearRecord> => ({
  head: { tier: "未設定", level: 0, overload: false },
  chest: { tier: "未設定", level: 0, overload: false },
  arms: { tier: "未設定", level: 0, overload: false },
  legs: { tier: "未設定", level: 0, overload: false },
});

export const emptyRecord = (): NikkeRecord => ({
  owned: false,
  favorite: false,
});

const profile = (): LocalProfile => ({ id: "local", name: "この端末", records: {}, coreDust: defaultCoreDust() });

export const createDefaultData = (): AppData => ({
  version: 6,
  profile: profile(),
});

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type Check = (value: unknown) => boolean;
const isText: Check = (value) => typeof value === "string";
const isNumber: Check = (value) => typeof value === "number" && Number.isFinite(value);
const isBoolean: Check = (value) => typeof value === "boolean";
const oneOf = (...choices: string[]): Check => (value) => typeof value === "string" && choices.includes(value);
const arrayOf = (check: Check): Check => (value) => Array.isArray(value) && value.every(check);

function shape(required: Record<string, Check>, optional: Record<string, Check> = {}): Check {
  return (value) => isObject(value)
    && Object.entries(required).every(([key, check]) => check(value[key]))
    && Object.entries(optional).every(([key, check]) => value[key] === undefined || check(value[key]));
}

const isSkills: Check = (value) => Array.isArray(value) && value.length === 3 && value.every(isNumber);
const isOption = shape({ name: isText }, { id: isNumber, rank: isNumber, value: isNumber, unit: isText });
const isGearSlot = shape(
  { tier: isText, level: isNumber, overload: isBoolean },
  { id: isNumber, name: isText, icon: isText, corporation: isText, options: arrayOf(isOption) },
);
const isGear = shape({}, { head: isGearSlot, chest: isGearSlot, arms: isGearSlot, legs: isGearSlot });
const isCube = shape({ name: isText, level: isNumber }, { id: isNumber });
const isCollection = shape({ rarity: oneOf("なし", "R", "SR", "SSR"), level: isNumber, treasure: isBoolean }, { id: isNumber, name: isText });
const isOverloadCondition: Check = (value) => isObject(value) && (
  value.type === "present" || value.type === "absent"
  || (value.type === "lines" && isNumber(value.minimum) && (value.recommended === undefined || isNumber(value.recommended)))
  || (value.type === "percent" && isNumber(value.minimum))
);
const isOverloadTarget = shape({ effect: isText, condition: isOverloadCondition, priority: oneOf("required", "optional") });
const isGrowthTarget = shape({}, {
  skills: isSkills, gearTier: isText, overloadCount: isNumber, cubeLevel: isNumber, overloadGoals: arrayOf(isOverloadTarget),
});
const statusFields = {
  level: isNumber, limitBreak: isNumber, combatPower: isNumber, skills: isSkills, gear: isGear, cube: isCube, collection: isCollection,
};
const isSnapshot = shape({ fetchedAt: isText, source: isText }, statusFields);
const isNikkeRecord = shape({ owned: isBoolean, favorite: isBoolean }, {
  ...statusFields, ownedOverride: isBoolean, displayName: isText, growthPriority: oneOf("high", "medium", "low"), target: isGrowthTarget,
  notes: isText, manualUpdatedAt: isText, imported: isSnapshot,
});
const isCoreDust = shape({
  currentLevel: isNumber, targetLevel: isNumber, currentDust: isNumber, hourlyRate: isNumber,
  cases: shape({ h1: isNumber, h2: isNumber, h8: isNumber, h12: isNumber, h24: isNumber }),
});
const isMetadata = shape({ fetchedAt: isText, source: isText, count: isNumber });

export function validateImport(value: unknown): AppData {
  if (!isObject(value) || ![2, 3, 4, 5, 6].some((version) => value.version === version) || !isObject(value.profile)) {
    throw new Error("対応していないバックアップ形式です（データバージョン2〜6が必要です）。");
  }
  const item = value.profile;
  if (typeof item.id !== "string" || typeof item.name !== "string" || !isObject(item.records)) {
    throw new Error("端末データが壊れています。");
  }
  const normalized = value.version === 6 ? value : structuredClone({
    ...value,
    version: 6,
    profile: { ...item, records: item.records },
  });
  const normalizedProfile = normalized.profile as Record<string, unknown>;
  const records = normalizedProfile.records as Record<string, unknown>;
  if (value.version === 2 || value.version === 3) delete normalizedProfile.savedTeams;

  for (const [id, record] of Object.entries(records)) {
    if (isObject(record)) {
      // 旧版で取込済みなのに未所持なら、取り込み後に手動で切り替えた状態を引き継ぐ。
      if (value.version !== 6 && record.imported && record.owned === false && record.ownedOverride === undefined) {
        record.ownedOverride = false;
        record.owned = true;
      }
      if (value.version === 2 || value.version === 3) {
        // v2では所持切替だけでも初期値が「手入力」として保存された。編集日時がない初期値だけを除き、v3の取込値を表示できるようにする。
        if (value.version === 2 && !record.manualUpdatedAt) {
          if (JSON.stringify(record.skills) === "[1,1,1]") delete record.skills;
          if (JSON.stringify(record.cube) === JSON.stringify({ name: "なし", level: 0 })) delete record.cube;
          if (JSON.stringify(record.collection) === JSON.stringify({ rarity: "なし", level: 0, treasure: false })) delete record.collection;
          if (record.gear && JSON.stringify(record.gear) === JSON.stringify(defaultGear())) delete record.gear;
        }
        const target = record.target;
        if (isObject(target) && Array.isArray(target.overloadGoals)) {
          target.overloadGoals = target.overloadGoals.map((goal: unknown) => (
            isObject(goal) && typeof goal.effect === "string" && typeof goal.target === "string"
              ? parseOverloadTarget(goal.effect, goal.target) : goal
          ));
        }
      }
    }
    if (!isNikkeRecord(record)) throw new Error(`所持・育成記録（ID ${id}）の形式が正しくありません。`);
  }
  if (!isCoreDust(normalizedProfile.coreDust) || !shape({}, { catalogMeta: isMetadata, blablaMeta: isMetadata })(normalized)) {
    throw new Error("端末データが壊れています。");
  }
  return normalized as unknown as AppData;
}

export function loadAppData(): AppData {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw === null ? createDefaultData() : validateImport(JSON.parse(raw));
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    if (error instanceof DOMException && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")) {
      throw new Error("Safariの保存容量が不足しています。先にJSONバックアップを作成してください。");
    }
    throw error;
  }
}

export async function withAppDataLock<T>(operation: () => T): Promise<T> {
  return navigator.locks ? navigator.locks.request(STORAGE_KEY, operation) : operation();
}

export function updateStoredAppData(update: (current: AppData) => AppData): Promise<AppData> {
  return withAppDataLock(() => {
    const current = loadAppData();
    const next = update(current);
    if (next !== current) saveAppData(next);
    return next;
  });
}

export function mergeRecord(base: NikkeRecord | undefined, patch: Partial<NikkeRecord>): NikkeRecord {
  return { ...emptyRecord(), ...base, ...patch };
}
