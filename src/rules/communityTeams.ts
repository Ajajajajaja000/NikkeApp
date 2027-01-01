import { communityTeams, type CommunityTeam, type CommunityTeamMember } from "../data/communityTeams";
import type { CharacterSummary, NikkeRecord } from "../types";
import { effectiveOwned } from "./growth";

export function teamsForCharacter(resourceId: number | undefined) {
  if (resourceId === undefined) return [];
  return communityTeams.filter((team) => team.members.some((member) => member.resourceId === resourceId));
}

export function resolveMember(member: CommunityTeamMember, catalog: CharacterSummary[]) {
  return member.resourceId === undefined
    ? catalog.find((character) => character.name === member.name)
    : catalog.find((character) => character.resourceId === member.resourceId);
}

export function sortTeamsByOwnership(teams: CommunityTeam[], catalog: CharacterSummary[], records: Record<string, NikkeRecord>) {
  return teams.map((team) => {
    const resolved = team.members.map((member) => ({ member, character: resolveMember(member, catalog) }));
    const ownedCount = resolved.filter(({ character }) => character && effectiveOwned(records[character.id])).length;
    return { team, resolved, ownedCount };
  }).sort((a, b) => b.ownedCount - a.ownedCount);
}
