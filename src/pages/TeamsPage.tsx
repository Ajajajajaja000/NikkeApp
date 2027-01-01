import { useState } from "react";
import { communityPurposes, communityTeams, type CommunityPurpose } from "../data/communityTeams";
import { compareByReleaseOrder } from "../data/releaseOrder";
import type { CharacterSummary, NikkeRecord } from "../types";
import { CharacterTeams, TeamList } from "../components/TeamList";

const participants = new Set(communityTeams.flatMap((team) => team.members.map((member) => member.resourceId)));
const campaignStyles = ["すべて", "フルオート候補", "手動推奨"] as const;

interface Props {
  catalog: CharacterSummary[];
  records: Record<string, NikkeRecord>;
}

export function TeamsPage({ catalog, records }: Props) {
  const [byCharacter, setByCharacter] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [purpose, setPurpose] = useState<CommunityPurpose>("campaign");
  const [style, setStyle] = useState<typeof campaignStyles[number]>("すべて");
  const activePurpose = communityPurposes.find((item) => item.id === purpose) ?? communityPurposes[0];
  const teams = communityTeams.filter((team) => team.purpose === purpose &&
    (purpose !== "campaign" || style === "すべて" || team.playStyle === style));
  const choices = byCharacter ? catalog.filter((item) => item.resourceId !== undefined && participants.has(item.resourceId))
    .sort((a, b) => compareByReleaseOrder(a.resourceId, b.resourceId)) : [];
  const character = choices.find((item) => item.id === selectedId) ?? choices[0];

  return <section className="page">
    <div className="page-title">
      <p className="eyebrow">COMMUNITY TEAMS</p>
      <h1>編成支援</h1>
    </div>
    <div className="team-switch" role="group" aria-label="編成の探し方">
      <button aria-pressed={!byCharacter} onClick={() => setByCharacter(false)}>用途別</button>
      <button aria-pressed={byCharacter} onClick={() => setByCharacter(true)}>ニケ別</button>
    </div>
    {byCharacter ? character ? <>
      <label className="team-picker">掲載編成に参加するニケ
        <select value={character.id} onChange={(event) => setSelectedId(event.target.value)}>
          {choices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <CharacterTeams key={character.id} character={character} catalog={catalog} records={records} />
    </> : <p className="team-note">図鑑に掲載メンバーが見つかりません。設定からマスターデータを更新してください。</p> : <>
      <div className="purpose-tabs" role="tablist" aria-label="編成用途">
        {communityPurposes.map((item) => <button key={item.id} className={purpose === item.id ? "active" : ""} onClick={() => setPurpose(item.id)} role="tab" aria-selected={purpose === item.id}>{item.label}</button>)}
      </div>
      <select className="purpose-select" aria-label="編成用途" value={purpose} onChange={(event) => setPurpose(event.target.value as CommunityPurpose)}>
        {communityPurposes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      {purpose === "campaign" && <>
        <div className="team-switch styles" role="group" aria-label="操作方法">
          {campaignStyles.map((label) => <button key={label} aria-pressed={style === label} onClick={() => setStyle(label)}>{label}</button>)}
        </div>
        <p className="team-note">戦力差は、基準戦闘力に対して部隊の戦闘力がどれだけ低いかを示します。</p>
      </>}
      {purpose === "general" && <p className="team-note">特定のステージを指定していない編成です。</p>}
      <TeamList title={activePurpose.label} items={teams} catalog={catalog} records={records} />
    </>}
  </section>;
}
