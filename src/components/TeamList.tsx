import { communityPurposes, type CommunityTeam } from "../data/communityTeams";
import type { CharacterSummary, NikkeRecord } from "../types";
import { burstLabel, elementLabel } from "../presentation/labels";
import { effectiveCollection, effectiveOwned } from "../rules/growth";
import { resolveMember, sortTeamsByOwnership, teamsForCharacter } from "../rules/communityTeams";

interface Props {
  catalog: CharacterSummary[];
  records: Record<string, NikkeRecord>;
}

export function CharacterTeams({ character, catalog, records }: Props & { character: CharacterSummary }) {
  const teams = teamsForCharacter(character.resourceId);
  const featured = teams.filter((team) => team.purpose === "character" && team.focusId === character.resourceId);
  const others = teams.filter((team) => !featured.includes(team));
  if (!teams.length) return <p className="panel team-note">このニケを含む5人編成はまだ掲載していません。</p>;
  return <>
    {featured.length > 0 && <TeamList title="このニケが主役の編成" items={featured} catalog={catalog} records={records} highlight={character.resourceId} />}
    {others.length > 0 && <TeamList title="メンバーとして参加" items={others} catalog={catalog} records={records} highlight={character.resourceId} />}
  </>;
}

export function TeamList({ title, items, catalog, records, highlight }: Props & { title: string; items: CommunityTeam[]; highlight?: number }) {
  const teams = sortTeamsByOwnership(items, catalog, records);
  return <>
    <div className="teams-result-head"><strong>{title}</strong><span>{teams.length}編成{teams.length > 1 && " · 所持数が多い順"}</span></div>
    {teams.map((entry) => {
      const team = entry.team;
      const purposeLabel = team.purpose === "character" ? "キャラ別・汎用" : communityPurposes.find((item) => item.id === team.purpose)?.label;
      const byBurst = entry.team.substitutions.some((item) => item.burst);
      return <article className="panel community-team-card" key={team.id}>
        <div className="team-context">
          <strong>{purposeLabel}{team.purpose === "campaign" && ` · ${team.condition}`}</strong>
          <span>{team.purpose === "campaign" && `${team.evidence} · `}{team.source.updated.replaceAll("-", "/")}</span>
        </div>
        <div className="suggestion-head">
          <div>
            <span className={`mode ${team.playStyle === "フルオート候補" ? "auto" : ""}`}>{team.playStyle}</span>
            <h2>{entry.team.title}</h2>
          </div>
          <div className={`team-readiness ${entry.ownedCount === 5 ? "complete" : ""}`} aria-label={`所持 ${entry.ownedCount} / 5`}>
            <div><span>所持</span><strong>{entry.ownedCount}<small>/5</small></strong></div>
            <span className="readiness-track" aria-hidden="true"><i style={{ width: `${entry.ownedCount * 20}%` }} /></span>
          </div>
        </div>

        <div className="team-line" aria-label={`${entry.team.title}のメンバー`}>
          {entry.resolved.map(({ member, character }, index) => {
            const record = character ? records[character.id] : undefined;
            const owned = effectiveOwned(record);
            const treasure = effectiveCollection(record).treasure;
            return <div className={`team-member ${owned ? "is-owned" : ""} ${highlight !== undefined && member.resourceId === highlight ? "is-highlighted" : ""}`} key={`${member.resourceId ?? member.name}-${index}`}>
              <span className="position">{index + 1}</span>
              <div className="team-avatar">{character?.icon ? <img src={character.icon} alt="" loading="lazy" /> : member.name.slice(0, 1)}</div>
              <strong title={character?.name ?? member.name}>{character?.name ?? member.name}</strong>
              <small>{character ? `${burstLabel(character.bursts)} · ${elementLabel(character.element)}` : "図鑑データ確認中"}</small>
              <span className={`ownership ${owned ? "owned" : "unowned"}`}>{!character ? "未照合" : owned ? "所持" : "未所持"}</span>
              {member.treasure && <span className={`treasure-status ${treasure ? "ready" : "needed"}`}>{treasure ? "宝もの解放済" : owned ? "宝もの未解放" : "宝もの必要"}</span>}
            </div>;
          })}
        </div>

        <p className="team-summary">{entry.team.summary}</p>
        <details className="team-more">
          <summary><span>運用・代替・出典</span><small>{byBurst ? "バースト別" : entry.team.substitutions.length > 0 ? `代替 ${entry.team.substitutions.length}枠` : "代替なし"}</small><b aria-hidden="true">⌄</b></summary>
          <div className="team-more-body">
            <p className="order-note"><strong>並び順：</strong>{entry.team.orderNote}</p>
            <div className="team-guidance">
              <h3>実戦時の確認</h3>
              <ul>{entry.team.notes.map((note) => <li key={note}>{note}</li>)}</ul>
            </div>
            {entry.team.substitutions.length > 0 && <div className="team-substitutions">
              <h3>掲載元の{byBurst ? "バースト別" : "枠別"}代替候補</h3>
              <div className="substitution-list">{entry.team.substitutions.map((substitution) => {
                const { burst, memberIndex } = substitution;
                return <div className="substitution-row" key={burst ?? memberIndex}>
                  <div className="substitution-original">
                    {burst ? <strong>バースト{burst}</strong> : <>
                      <small>{memberIndex + 1}枠目</small>
                      <strong>{entry.team.members[memberIndex].name}</strong>
                    </>}
                  </div>
                  <span className="substitution-arrow" aria-label="の代替">→</span>
                  <div className="substitution-candidates">{substitution.candidates.map((candidate) => {
                    const character = resolveMember(candidate, catalog);
                    const owned = character ? effectiveOwned(records[character.id]) : false;
                    return <span className={`substitute-chip ${owned ? "is-owned" : ""}`} key={`${candidate.resourceId ?? candidate.name}`}>
                      <span>{character?.name ?? candidate.name}</span>
                      <small>{!character ? "未照合" : owned ? "所持" : "未所持"}</small>
                    </span>;
                  })}</div>
                  {substitution.note && <p>{substitution.note}</p>}
                </div>;
              })}</div>
            </div>}
            <p className="verification-note"><strong>掲載の根拠：</strong>{entry.team.verification}</p>
            <div className="community-source">
              {team.reference && <a href={team.reference.url} target="_blank" rel="noreferrer">{team.reference.label}</a>}
              <span>確認日：{entry.team.source.checked.replaceAll("-", "/")}</span>
              <a href={entry.team.source.url} target="_blank" rel="noreferrer">掲載元を開く · {entry.team.source.title}</a>
            </div>
          </div>
        </details>
      </article>;
    })}
  </>;
}
