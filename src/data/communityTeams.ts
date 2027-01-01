import { dorothyGoddessSources } from "./sources";

export type CommunityPurpose = "campaign" | "general" | "tribe" | "kraken" | "mirror" | "indivilla" | "ultra" | "harvester";

export const communityPurposes: Array<{ id: CommunityPurpose; label: string }> = [
  { id: "campaign", label: "キャンペーン" }, { id: "tribe", label: "トライブタワー" },
  { id: "kraken", label: "異常個体：クラーケン" },
  { id: "mirror", label: "異常個体：ミラーコンテナ" }, { id: "indivilla", label: "異常個体：インディビリア" },
  { id: "ultra", label: "異常個体：ウルトラ" }, { id: "harvester", label: "異常個体：ハーベスター" },
  { id: "general", label: "汎用編成" },
];

export interface CommunityTeamMember { resourceId?: number; name: string; treasure?: boolean }
export type CommunitySubstitution = (
  | { memberIndex: number; burst?: never }
  | { burst: "Ⅰ" | "Ⅱ" | "Ⅲ"; memberIndex?: never }
) & {
  candidates: CommunityTeamMember[];
  note?: string;
};
// 用途を明記した攻略・実戦記録だけをキャンペーンに登録する。
export type CommunityTeam = (
  | { purpose: "campaign"; evidence: "攻略ガイド" | "クリア記録"; condition: string }
  | { purpose: "character"; focusId: number }
  | { purpose: Exclude<CommunityPurpose, "campaign"> }
) & {
  id: string; title: string; members: CommunityTeamMember[];
  playStyle: "フルオート候補" | "手動推奨" | "操作指定なし"; orderNote: string; summary: string;
  notes: string[]; substitutions: CommunitySubstitution[]; verification: string;
  source: { title: string; url: string; updated: string; checked: string };
  reference?: { label: string; url: string };
};

const checked = "2026-11-04";
const prydwenSource = { title: "Prydwen — Story Meta Teams", url: "https://www.prydwen.gg/nikke/guides/meta-teams", updated: "2026-11-02", checked: "2027-01-01" };
const teamDatabase = { label: "Prydwen — 掲載メンバー一覧", url: "https://www.prydwen.gg/nikke/teams-database" };
const gameWithSource = { title: "GameWith — 最強パーティー編成まとめ", url: "https://gamewith.jp/nikke/article/show/376374", updated: "2026-12-31", checked: "2027-01-01" };
const tribeTowerSource = { title: "GameWith — トライブタワー企業別おすすめ編成", url: "https://gamewith.jp/nikke/article/show/370073", updated: "2026-10-27", checked };
const anomalySource = (title: string, path: string) => ({ title: `NIKKE.GG — ${title}`, url: `https://nikke.gg/${path}/`, updated: "2026-10-12", checked });
const gameWithBossSource = (title: string, article: string, updated: string) => ({ title: `GameWith — ${title}`, url: `https://gamewith.jp/nikke/article/show/${article}`, updated, checked });

// 公開攻略に掲載された完成編成だけを収録し、アプリ側で別編成へ組み替えない。
export const communityTeams: CommunityTeam[] = [
  {
    id: "gamewith-dorothy-goddess", purpose: "character", focusId: 474, title: "ドロシー：ゴッデスの汎用編成",
    members: [
      { resourceId: 17, name: "アニス：スター" },
      { resourceId: 474, name: "ドロシー：ゴッデス" },
      { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" },
      { resourceId: 472, name: "紅蓮：神殺" },
      { resourceId: 473, name: "ラプンツェル：サンクチュアリ" },
    ],
    playStyle: "操作指定なし",
    orderNote: "GameWithの掲載順です。オートでドロシー：ゴッデスがバーストⅡを使えるよう、ラプンツェル：サンクチュアリより左に置きます。",
    summary: "アニス：スターでバーストの待ち時間を短縮し、ドロシー：ゴッデスで味方の火力を高めます。",
    notes: ["ラプンツェル：サンクチュアリの回復が最大HPを超えた分を、ドロシー：ゴッデスが蓄えます。", "代用候補は掲載元のバースト段階別です。入れ替えると回復や火力支援の条件が変わります。"],
    substitutions: [
      { burst: "Ⅰ", candidates: [{ resourceId: 513, name: "リトルマーメイド" }, { resourceId: 281, name: "モラン" }, { resourceId: 272, name: "ルージュ" }] },
      { burst: "Ⅱ", candidates: [{ resourceId: 330, name: "クラウン" }, { name: "フローラ" }, { resourceId: 315, name: "エード：エージェントバニー" }, { resourceId: 223, name: "ナユタ" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }] },
      { burst: "Ⅲ", candidates: [{ resourceId: 470, name: "レッドフード" }, { resourceId: 19, name: "マリアン：クイーン" }, { name: "シンデレラ：クリスタル・ウェーブ" }, { resourceId: 262, name: "リバーレリオ" }, { resourceId: 18, name: "ネオン：ビジョン・アイ" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 225, name: "紅蓮：ブラックシャドウ" }] },
    ],
    verification: "5人と並び順はGameWithに掲載。アニス：スターとの組み合わせとバーストⅡの発動順はTL&Dでも確認。",
    reference: dorothyGoddessSources.tlnd,
    source: { title: dorothyGoddessSources.gameWith.label, url: dorothyGoddessSources.gameWith.url, updated: "2027-01-01", checked: "2027-01-01" },
  },
  {
    id: "gamewith-all-round", purpose: "general", title: "オールラウンド編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 223, name: "ナユタ" }, { resourceId: 19, name: "マリアン：クイーン" }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }, { resourceId: 330, name: "クラウン" }],
    playStyle: "操作指定なし", orderNote: "GameWithの掲載順です。", summary: "高火力と回復のバランスを取った汎用編成です。",
    notes: ["掲載元の代替候補はバースト段階別です。入れ替える場合は回復役とバーストの発動順を確認してください。"],
    substitutions: [
      { burst: "Ⅰ", candidates: [
        { resourceId: 513, name: "リトルマーメイド" },
        { resourceId: 281, name: "モラン" },
        { resourceId: 272, name: "ルージュ" },
        { resourceId: 43, name: "D：キラーワイフ" },
        { resourceId: 82, name: "リター" },
      ] },
      { burst: "Ⅱ", candidates: [{ name: "フローラ" }, { resourceId: 315, name: "エード：エージェントバニー" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }, { resourceId: 473, name: "ラプンツェル：サンクチュアリ" }, { resourceId: 450, name: "ナガ" }] },
      { burst: "Ⅲ", candidates: [{ name: "シンデレラ：クリスタル・ウェーブ" }, { resourceId: 262, name: "リバーレリオ" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 352, name: "ヘルム" }, { resourceId: 225, name: "紅蓮：ブラックシャドウ" }, { resourceId: 18, name: "ネオン：ビジョン・アイ" }] },
    ], verification: "GameWithの汎用例です。特定ステージやオートでの実績は確認していません。", source: gameWithSource,
  },
  {
    id: "gamewith-pilgrim-os", purpose: "general", title: "ピルグリム＆オーバースペック編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 223, name: "ナユタ" }, { resourceId: 19, name: "マリアン：クイーン" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 330, name: "クラウン" }],
    playStyle: "操作指定なし", orderNote: "GameWithの掲載順です。", summary: "クラウンの防御・火力支援と強力なアタッカーを組み合わせた編成です。",
    notes: ["掲載元の代替候補はバースト段階別です。入れ替える場合は回復役とバーストの発動順を確認してください。", "雑魚処理と最終ボスの両方を意識した掲載例です。"], substitutions: [
      { burst: "Ⅰ", candidates: [{ resourceId: 513, name: "リトルマーメイド" }, { resourceId: 233, name: "ドロシー" }] },
      { burst: "Ⅱ", candidates: [{ resourceId: 473, name: "ラプンツェル：サンクチュアリ" }, { resourceId: 514, name: "グレイブ" }] },
      { burst: "Ⅲ", candidates: [{ name: "シンデレラ：クリスタル・ウェーブ" }, { resourceId: 470, name: "レッドフード" }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }, { resourceId: 225, name: "紅蓮：ブラックシャドウ" }, { resourceId: 511, name: "シンデレラ" }, { resourceId: 262, name: "リバーレリオ" }] },
    ], verification: "GameWithの汎用例です。特定ステージやオートでの実績は確認していません。", source: gameWithSource,
  },
  {
    id: "prydwen-story-team-95", purpose: "campaign", evidence: "攻略ガイド", condition: "戦力差10〜20%",
    title: "メイド2人の回復と火力支援",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 355, name: "アンカー：イノセントメイド" }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }],
    playStyle: "フルオート候補", orderNote: "攻略記事の掲載順です。バーストⅢはラピ：レッドフードが左、スノーホワイト：ヘビーアームズが右です。",
    summary: "回復を挟みながらオートで進める通常ステージ向け。一撃で味方を倒す敵が多い場所は苦手です。",
    notes: ["敵の大技で全滅する場合は、手動で照準やバーストのタイミングを調整してください。"],
    substitutions: [
      { burst: "Ⅰ", candidates: [{ resourceId: 513, name: "リトルマーメイド" }, { resourceId: 272, name: "ルージュ" }, { resourceId: 43, name: "D：キラーワイフ" }, { name: "N102" }] },
      { burst: "Ⅲ", candidates: [{ resourceId: 94, name: "ベスティー：タクティカル・アップ" }, { resourceId: 19, name: "マリアン：クイーン" }, { resourceId: 472, name: "紅蓮：神殺" }, { resourceId: 225, name: "紅蓮：ブラックシャドウ" }, { resourceId: 18, name: "ネオン：ビジョン・アイ" }] },
    ],
    verification: "Prydwenのストーリー攻略でオート運用を明記。掲載メンバー一覧の「Auto Team Story」で5人を確認。", source: prydwenSource, reference: teamDatabase,
  },
  {
    id: "prydwen-story-team-35", purpose: "campaign", evidence: "攻略ガイド", condition: "戦力差20〜35%",
    title: "ベスティーで道中を突破",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 330, name: "クラウン" }, { resourceId: 94, name: "ベスティー：タクティカル・アップ" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 170, name: "プリバティ", treasure: true }],
    playStyle: "フルオート候補", orderNote: "ベスティー：タクティカル・アップをラピ：レッドフードの左に置き、先にバーストⅢを発動します。",
    summary: "宝ものプリバティを採用。道中はベスティー、ボスはラピで攻撃します。敵の出現と発動がずれる場合は手動に切り替えます。",
    notes: ["攻略記事では、オートで進められる場合がある戦力差として紹介されています。"],
    substitutions: [{ memberIndex: 4, candidates: [{ resourceId: 352, name: "ヘルム", treasure: true }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }] }],
    verification: "Prydwenの「Vesgod Team」でオート運用の条件と交代候補を確認。5人は同サイトの掲載順です。", source: prydwenSource, reference: teamDatabase,
  },
  {
    id: "prydwen-story-team-32", purpose: "campaign", evidence: "攻略ガイド", condition: "戦力差10〜20%",
    title: "クラウンとナガの火力支援",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 17, name: "アニス：スター" }, { resourceId: 450, name: "ナガ" }, { resourceId: 94, name: "ベスティー：タクティカル・アップ" }, { resourceId: 16, name: "ラピ：レッドフード" }],
    playStyle: "手動推奨", orderNote: "攻略記事の掲載順です。クラウンを先頭に置きます。",
    summary: "バーストを手動で発動できる方向け。敵の出現に合わせて火力を集中させます。",
    notes: ["ティアに交代するとバーストⅠに再突入します。アニス：スターとナガを残してください。"],
    substitutions: [{ memberIndex: 0, candidates: [{ resourceId: 451, name: "ティア" }] }, { memberIndex: 2, candidates: [{ resourceId: 354, name: "マスト：ロマンチックメイド" }] }],
    verification: "Prydwenの「Crowntr Team」で手動バーストの推奨と交代候補を確認。5人は同サイトの掲載順です。", source: prydwenSource, reference: teamDatabase,
  },
  {
    id: "prydwen-story-team-38", purpose: "campaign", evidence: "攻略ガイド", condition: "戦力差45〜50%",
    title: "高戦力差の宝ものヘルム編成",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 17, name: "アニス：スター" }, { resourceId: 352, name: "ヘルム", treasure: true }, { resourceId: 94, name: "ベスティー：タクティカル・アップ" }, { resourceId: 16, name: "ラピ：レッドフード" }],
    playStyle: "手動推奨", orderNote: "攻略記事の掲載順です。ステージごとにバーストのタイミングを調整します。",
    summary: "高い防御力の敵にベスティーで対抗。スキル・オバロの十分な育成と有利属性を前提にした難関向けです。",
    notes: ["通常戦・拠点防衛・防衛戦の操作例を掲載元で確認できます。"],
    substitutions: [{ memberIndex: 1, candidates: [{ resourceId: 513, name: "リトルマーメイド" }, { resourceId: 281, name: "モラン", treasure: true }], note: "モランは宝もの第2段階以上が条件です。" }],
    verification: "Prydwenの「God Comp #1」で戦力差と育成条件を確認。5人は同サイトの掲載順です。", source: prydwenSource, reference: teamDatabase,
  },
  {
    id: "shiro-hard-50-36", purpose: "campaign", evidence: "クリア記録", condition: "ハード50-36限定",
    title: "勝利の女神戦・灼熱編成",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 17, name: "アニス：スター" }, { resourceId: 19, name: "マリアン：クイーン" }, { resourceId: 472, name: "紅蓮：神殺" }, { resourceId: 352, name: "ヘルム", treasure: true }],
    playStyle: "手動推奨", orderNote: "クリア時の左からの配置です。ヘルムは宝もの解放済みです。",
    summary: "戦力差30.2%でのクリア記録。コアを狙い、クラウンのバリアと手動のハイドで大技をしのぎます。",
    notes: ["多段攻撃は狙われたニケだけ、第2形態の斬撃は全員をハイドさせます。","この戦力差は投稿者の実績で、必要戦力の目安ではありません。"],
    substitutions: [{ memberIndex: 3, candidates: [{ resourceId: 16, name: "ラピ：レッドフード" }] }],
    verification: "shiro氏の実戦記録から5人と操作を確認。GameWithの対風圧ボス例と4人が共通ですが、このステージの記録は1例です。",
    source: { title: "shiro — ハード50-36攻略", url: "https://note.com/shiro_gov/n/nec130b7076ee", updated: "2026-11-05", checked: "2027-01-01" },
    reference: { label: gameWithSource.title, url: gameWithSource.url },
  },
  {
    id: "tribe-elysion", purpose: "tribe", title: "エリシオンタワー編成",
    members: [{ resourceId: 43, name: "D：キラーワイフ" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }, { resourceId: 355, name: "アンカー：イノセントメイド" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 352, name: "ヘルム" }],
    playStyle: "フルオート候補", orderNote: "GameWithの掲載順です。", summary: "火力支援と回復を両立し、ラピ：レッドフードを主力にするエリシオン限定編成です。",
    notes: ["エリシオン所属と、エリシオンに対応するオーバースペックだけで編成します。", "高戦力差やボス階ではヘルムの宝もの解放、手動操作、弱点属性への入れ替えを検討してください。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 93, name: "エマ：タクティカル・アップ" }] },
      { memberIndex: 1, candidates: [{ resourceId: 95, name: "ウンファ：タクティカル・アップ" }] },
      { memberIndex: 3, candidates: [{ resourceId: 94, name: "ベスティー：タクティカル・アップ" }, { resourceId: 170, name: "プリバティ" }] },
    ], verification: "GameWithの完成形を採用。Prydwenの2026年11月更新例でもラピ：レッドフード、メイド支援、ヘルムを中核として確認。Loot & Waifusでも同じ役割構成を確認。", source: tribeTowerSource,
  },
  {
    id: "tribe-missilis", purpose: "tribe", title: "ミシリスタワー編成",
    members: [{ resourceId: 451, name: "ティア" }, { resourceId: 82, name: "リター" }, { resourceId: 450, name: "ナガ" }, { resourceId: 18, name: "ネオン：ビジョン・アイ" }, { resourceId: 162, name: "ミハラ：ボンディングチェーン" }],
    playStyle: "手動推奨", orderNote: "GameWithの掲載順です。", summary: "ティアとナガの回復・遮蔽物支援に、オーバースペック火力を組み合わせるミシリス限定編成です。",
    notes: ["ミシリス所属と、ミシリスに対応するオーバースペックだけで編成します。", "Prydwenは雑魚戦でラプラス：アルティメットヒーローと宝ものフローラを使う別の最新形も掲載しています。ステージ構成で使い分けてください。"], substitutions: [
      { memberIndex: 3, candidates: [{ resourceId: 102, name: "マクスウェル" }, { resourceId: 100, name: "ラプラス" }, { resourceId: 391, name: "アイン" }] },
    ], verification: "GameWithの完成形を採用。Prydwenでもリターとナガを中核として確認。Loot & Waifusの2026年7月例ではリター、ナガ、ネオン：ビジョン・アイ、ミハラ：ボンディングチェーンの4人が一致。", source: tribeTowerSource,
  },
  {
    id: "tribe-tetra", purpose: "tribe", title: "テトラタワー編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 600, name: "ミント" }, { resourceId: 601, name: "プリカ" }, { resourceId: 191, name: "アリス" }, { resourceId: 570, name: "アークレンジャー・ブラック" }],
    playStyle: "フルオート候補", orderNote: "GameWithの掲載順です。", summary: "ミントとプリカのセット支援で、アリスとアークレンジャー・ブラックの火力を伸ばすテトラ限定編成です。",
    notes: ["テトラ所属と、テトラに対応するオーバースペックだけで編成します。", "風圧弱点の属性バリア階では、掲載元が示すブラン＋ノワールなどへの変更を検討してください。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 272, name: "ルージュ" }, { resourceId: 281, name: "モラン" }] },
      { memberIndex: 1, candidates: [{ resourceId: 315, name: "エード：エージェントバニー" }] },
      { memberIndex: 3, candidates: [{ resourceId: 314, name: "ソーダ：トゥインクルバニー" }, { resourceId: 15, name: "アニス：スパークリングサマー" }] },
    ], verification: "GameWithの完成形を採用。Prydwenの2026年11月更新例でもアニス：スター、ミント、プリカ、アークレンジャー・ブラックを中核として確認。Loot & Waifusでもアニス：スターとアリスの採用を確認。", source: tribeTowerSource,
  },
  {
    id: "tribe-pilgrim", purpose: "tribe", title: "ピルグリム＆オーバースペックタワー編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 330, name: "クラウン" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }, { resourceId: 162, name: "ミハラ：ボンディングチェーン" }],
    playStyle: "フルオート候補", orderNote: "GameWithの掲載順です。", summary: "アニス：スターとクラウンの支援で3人のアタッカーを強化する、ピルグリム／オーバースペック限定編成です。",
    notes: ["ピルグリムとオーバースペックだけで編成します。", "属性バリアやボスに応じて掲載元の代用候補へ入れ替えてください。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 513, name: "リトルマーメイド" }] },
      { memberIndex: 1, candidates: [{ resourceId: 223, name: "ナユタ" }, { resourceId: 514, name: "グレイブ" }] },
      { memberIndex: 3, candidates: [{ resourceId: 18, name: "ネオン：ビジョン・アイ" }] },
      { memberIndex: 4, candidates: [{ resourceId: 262, name: "リバーレリオ" }] },
    ], verification: "GameWithの完成形を採用。Prydwenでもアニス：スターとラピ：レッドフードを軸にした全属性対応方針を確認。Loot & Waifusではアニス：スター、クラウン、ラピ：レッドフード、スノーホワイト：ヘビーアームズの4人が一致し、ミハラを灼熱枠に掲載。", source: tribeTowerSource,
  },
  {
    id: "kraken-nayuta", purpose: "kraken", title: "ナユタ・リバーレリオ編成",
    members: [{ resourceId: 513, name: "リトルマーメイド" }, { resourceId: 223, name: "ナユタ" }, { resourceId: 262, name: "リバーレリオ" }, { resourceId: 225, name: "紅蓮：ブラックシャドウ" }, { resourceId: 330, name: "クラウン" }],
    playStyle: "手動推奨", orderNote: "GameWithの掲載順です。", summary: "風圧の主力を集めたクラーケン向け掲載編成です。", notes: ["赤丸処理と被弾管理のため手動確認を前提にします。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 281, name: "モラン" }] },
      { memberIndex: 1, candidates: [{ resourceId: 315, name: "エード：エージェントバニー" }] },
      { memberIndex: 2, candidates: [{ resourceId: 834, name: "レイ（仮称）" }] },
      { memberIndex: 3, candidates: [{ resourceId: 835, name: "アスカ：WILLE" }, { resourceId: 284, name: "サクラ：ブルーム・イン・サマー" }] },
      { memberIndex: 4, candidates: [{ resourceId: 316, name: "ベルベット" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }] },
    ], verification: "GameWithとNIKKE.GGで同じ5人を確認。Prydwenでも同じ中核を最上位候補として掲載。", source: gameWithBossSource("クラーケン攻略", "461435", "2026-10-21"),
  },
  {
    id: "kraken-alice", purpose: "kraken", title: "アリス編成",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 225, name: "紅蓮：ブラックシャドウ" }, { resourceId: 191, name: "アリス" }, { resourceId: 513, name: "リトルマーメイド" }, { resourceId: 352, name: "ヘルム", treasure: true }],
    playStyle: "手動推奨", orderNote: "NIKKE.GGの掲載順です。", summary: "紅蓮：ブラックシャドウとアリスを組み合わせた掲載編成です。", notes: ["アリスの速射と赤丸処理を含む手動操作を前提にします。"], substitutions: [], verification: "NIKKE.GGの完成形を採用。Prydwenでも紅蓮：ブラックシャドウ、アリス、クラウンを有力候補として確認。", source: anomalySource("Anomaly Interception: Kraken", "anomaly-interception-kraken"),
  },
  {
    id: "kraken-asuka", purpose: "kraken", title: "アスカ：WILLE編成",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 225, name: "紅蓮：ブラックシャドウ" }, { resourceId: 835, name: "アスカ：WILLE" }, { resourceId: 513, name: "リトルマーメイド" }, { resourceId: 352, name: "ヘルム", treasure: true }],
    playStyle: "手動推奨", orderNote: "NIKKE.GGの掲載順です。", summary: "アスカ：WILLEを採用したクラーケン向け掲載編成です。", notes: ["赤丸処理と被弾管理のため手動確認を前提にします。"], substitutions: [], verification: "NIKKE.GGの完成形を採用。Prydwenでもアスカ：WILLEを有力な風圧アタッカーとして確認。", source: anomalySource("Anomaly Interception: Kraken", "anomaly-interception-kraken"),
  },
  {
    id: "mirror-electric", purpose: "mirror", title: "電撃特化型火力編成",
    members: [{ resourceId: 511, name: "シンデレラ" }, { resourceId: 17, name: "アニス：スター" }, { resourceId: 15, name: "アニス：スパークリングサマー" }, { resourceId: 330, name: "クラウン" }, { resourceId: 183, name: "メイデン：アイスローズ" }],
    playStyle: "手動推奨", orderNote: "GameWithの掲載順です。", summary: "有利属性の電撃アタッカーと電撃支援を集めた最新掲載編成です。", notes: ["ガラスの靴と電撃限定の赤丸を手動で処理します。", "限定キャラを含むため、未所持の場合は掲載元の代用候補を確認してください。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 840, name: "エイダ" }, { resourceId: 262, name: "リバーレリオ" }] },
      { memberIndex: 1, candidates: [{ resourceId: 272, name: "ルージュ" }, { resourceId: 281, name: "モラン" }] },
      { memberIndex: 2, candidates: [{ resourceId: 18, name: "ネオン：ビジョン・アイ" }, { resourceId: 391, name: "アイン" }] },
      { memberIndex: 3, candidates: [{ resourceId: 315, name: "エード：エージェントバニー" }, { resourceId: 223, name: "ナユタ" }] },
      { memberIndex: 4, candidates: [{ resourceId: 354, name: "マスト：ロマンチックメイド" }, { resourceId: 352, name: "ヘルム" }] },
    ], verification: "GameWithの完成形を採用。Prydwenの最新チーム例でも同じ5人を中核候補として確認。", source: gameWithBossSource("ミラーコンテナ攻略", "458118", "2026-10-26"),
  },
  {
    id: "mirror-gimmick", purpose: "mirror", title: "ガラスの靴対策編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 330, name: "クラウン" }, { resourceId: 18, name: "ネオン：ビジョン・アイ" }, { resourceId: 840, name: "エイダ" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }],
    playStyle: "手動推奨", orderNote: "GameWithの掲載順です。", summary: "一撃火力を重視し、ガラスの靴の破壊を狙う最新掲載編成です。", notes: ["ガラスの靴が露出する直前にアタッカー以外をハイドさせます。", "エイダはコラボ限定キャラです。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 272, name: "ルージュ" }, { resourceId: 281, name: "モラン" }] },
      { memberIndex: 1, candidates: [{ resourceId: 315, name: "エード：エージェントバニー" }, { resourceId: 223, name: "ナユタ" }] },
      { memberIndex: 2, candidates: [{ resourceId: 391, name: "アイン" }, { resourceId: 470, name: "レッドフード" }] },
      { memberIndex: 3, candidates: [{ resourceId: 225, name: "紅蓮：ブラックシャドウ" }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }] },
      { memberIndex: 4, candidates: [{ resourceId: 352, name: "ヘルム" }, { resourceId: 170, name: "プリバティ" }] },
    ], verification: "GameWithの完成形を採用。Prydwenでも同じ中核4人とマストの運用を確認。", source: gameWithBossSource("ミラーコンテナ攻略", "458118", "2026-10-26"),
  },
  {
    id: "indivilla-balanced", purpose: "indivilla", title: "耐久・火力バランス編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 330, name: "クラウン" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 352, name: "ヘルム" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }],
    playStyle: "手動推奨", orderNote: "GameWithの掲載順です。", summary: "クラウンのバリアとヘルムの回復を備えた、灼熱主力の最新掲載編成です。", notes: ["3回に1回マストのバーストを使う運用が紹介されています。", "フェーズ移行時の攻撃に合わせて防御を管理します。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 281, name: "モラン" }, { resourceId: 513, name: "リトルマーメイド" }] },
      { memberIndex: 1, candidates: [{ resourceId: 315, name: "エード：エージェントバニー" }, { resourceId: 223, name: "ナユタ" }] },
      { memberIndex: 2, candidates: [{ resourceId: 162, name: "ミハラ：ボンディングチェーン" }, { resourceId: 191, name: "アリス" }] },
      { memberIndex: 3, candidates: [{ resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }, { resourceId: 470, name: "レッドフード" }] },
      { memberIndex: 4, candidates: [{ resourceId: 450, name: "ナガ" }, { resourceId: 170, name: "プリバティ" }] },
    ], verification: "GameWithの完成形を採用。NIKKE.GGの主要編成と中核4人が一致。", source: gameWithBossSource("インディビリア攻略", "461602", "2026-10-27"),
  },
  {
    id: "indivilla-mihara", purpose: "indivilla", title: "ミハラ：ボンディングチェーン編成",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 17, name: "アニス：スター" }, { resourceId: 162, name: "ミハラ：ボンディングチェーン" }, { resourceId: 450, name: "ナガ" }],
    playStyle: "手動推奨", orderNote: "NIKKE.GGの掲載順です。", summary: "ミハラ：ボンディングチェーンとナガを採用した掲載編成です。", notes: ["フェーズ移行時の攻撃とバーストタイミングを管理します。"], substitutions: [], verification: "NIKKE.GGの完成形を採用。GameWithでもミハラをラピ枠の代用候補として確認。", source: anomalySource("Anomaly Interception: Indivilia", "anomaly-interception-indivilia"),
  },
  {
    id: "ultra-mast", purpose: "ultra", title: "マスト：ロマンチックメイド編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 330, name: "クラウン" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 470, name: "レッドフード" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }],
    playStyle: "手動推奨", orderNote: "GameWithの掲載順です。", summary: "クラウンのバリアで攻撃を受けつつ、火力も確保する安定型掲載編成です。", notes: ["ポイズンチャンバー、コア、属性赤丸を手動で処理します。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 513, name: "リトルマーメイド" }, { resourceId: 281, name: "モラン" }] },
      { memberIndex: 1, candidates: [{ resourceId: 315, name: "エード：エージェントバニー" }, { resourceId: 223, name: "ナユタ" }] },
      { memberIndex: 2, candidates: [{ name: "シンデレラ：クリスタル・ウェーブ" }, { resourceId: 580, name: "レイヴン" }] },
      { memberIndex: 3, candidates: [{ resourceId: 100, name: "ラプラス" }, { name: "イヴ" }] },
      { memberIndex: 4, candidates: [{ resourceId: 352, name: "ヘルム" }, { resourceId: 170, name: "プリバティ" }] },
    ], verification: "GameWithとNIKKE.GGで同じ5人を確認。", source: gameWithBossSource("ウルトラ攻略", "424570", "2026-10-14"),
  },
  {
    id: "ultra-privaty", purpose: "ultra", title: "プリバティ（宝もの）編成",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 17, name: "アニス：スター" }, { resourceId: 470, name: "レッドフード" }, { resourceId: 16, name: "ラピ：レッドフード" }, { resourceId: 170, name: "プリバティ", treasure: true }],
    playStyle: "手動推奨", orderNote: "NIKKE.GGの掲載順です。", summary: "宝ものプリバティを採用したウルトラ向け掲載編成です。", notes: ["ポイズンチャンバー、コア、属性赤丸を手動で処理します。"], substitutions: [], verification: "NIKKE.GGの完成形を採用。GameWithでもプリバティを同枠の代用候補として確認。", source: anomalySource("Anomaly Interception: Ultra", "anomaly-interception-ultra"),
  },
  {
    id: "harvester-balanced", purpose: "harvester", title: "耐久・火力バランス編成",
    members: [{ resourceId: 17, name: "アニス：スター" }, { resourceId: 330, name: "クラウン" }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }, { resourceId: 234, name: "ドロシー：セレンディピティ" }, { resourceId: 352, name: "ヘルム", treasure: true }],
    playStyle: "手動推奨", orderNote: "GameWithの掲載順です。", summary: "水冷火力、部位破壊、回復を揃えた最新掲載編成です。", notes: ["部位、コア、属性赤丸を手動で処理します。", "ヘルムは宝もの解放を前提とする掲載例です。"], substitutions: [
      { memberIndex: 0, candidates: [{ resourceId: 513, name: "リトルマーメイド" }, { resourceId: 281, name: "モラン" }] },
      { memberIndex: 1, candidates: [{ resourceId: 315, name: "エード：エージェントバニー" }, { resourceId: 223, name: "ナユタ" }] },
      { memberIndex: 2, candidates: [{ name: "シンデレラ：クリスタル・ウェーブ" }, { resourceId: 16, name: "ラピ：レッドフード" }] },
      { memberIndex: 3, candidates: [{ name: "エレグ：ブーム・アンド・ショック" }, { name: "ファントム" }] },
      { memberIndex: 4, candidates: [{ resourceId: 170, name: "プリバティ" }, { resourceId: 354, name: "マスト：ロマンチックメイド" }] },
    ], verification: "GameWithの完成形を採用。NIKKE.GGとPrydwenでも主要メンバーの役割を確認。", source: gameWithBossSource("ハーベスター攻略", "461776", "2026-10-14"),
  },
  {
    id: "harvester-mast", purpose: "harvester", title: "マスト：ロマンチックメイド編成",
    members: [{ resourceId: 330, name: "クラウン" }, { resourceId: 17, name: "アニス：スター" }, { resourceId: 471, name: "スノーホワイト：ヘビーアームズ" }, { resourceId: 352, name: "ヘルム", treasure: true }, { resourceId: 354, name: "マスト：ロマンチックメイド" }],
    playStyle: "手動推奨", orderNote: "NIKKE.GGの掲載順です。", summary: "マスト：ロマンチックメイドを採用した掲載編成です。", notes: ["部位、コア、属性赤丸を手動で処理します。"], substitutions: [], verification: "NIKKE.GGの完成形を採用。GameWithでもアニス：スター、クラウン、スノーホワイト：ヘビーアームズ、ヘルムを中核として確認し、マストは代用候補に掲載。", source: anomalySource("Anomaly Interception: Harvester", "anomaly-interception-harvester"),
  },
];
