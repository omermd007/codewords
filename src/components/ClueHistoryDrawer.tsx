import { Eye, ScrollText, Users } from 'lucide-react';
import { formatClueCount, getSortedClues, getTeamPlayers } from '../engine/rules';
import type { RoomPublicState, Team } from '../engine/types';
import { ChipAvatar } from './Avatar';

interface ClueHistoryContentProps {
  publicState: RoomPublicState;
  currentUid: string;
}

export function ClueHistoryContent({ publicState, currentUid }: ClueHistoryContentProps) {
  const clues = getSortedClues(publicState.clues);

  return (
    <>
      <div>
        <span className="section-label">
          <ScrollText size={14} aria-hidden="true" /> Clue Log
        </span>
        {clues.length === 0 ? (
          <p className="card-sub">No clues yet.</p>
        ) : (
          <div className="clue-log-list">
            {clues.map((clue) => (
              <div key={clue.id} className="clue-log-item" data-team={clue.team}>
                <div className="clue-log-head">
                  <span>
                    {clue.word} · {formatClueCount(clue.count)}
                  </span>
                  <span className="clue-log-meta">Turn {clue.turnNumber}</span>
                </div>
                <span className="clue-log-meta">by {clue.byName}</span>
                {clue.guesses && clue.guesses.length > 0 && (
                  <div className="guess-pill-list">
                    {clue.guesses.map((g, idx) => (
                      <span
                        key={`${clue.id}_${g.cardIndex}_${idx}`}
                        className="guess-pill"
                        data-color={g.color}
                        title={`Guessed by ${g.byName}`}
                      >
                        {g.word}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <hr className="divider" />

      <div className="form-stack">
        <span className="section-label">
          <Users size={14} aria-hidden="true" /> Roster
        </span>
        {(['blue', 'red'] as Team[]).map((team) => {
          const roster = getTeamPlayers(publicState.players, team);
          const members = [...(roster.spymaster ? [roster.spymaster] : []), ...roster.operatives];
          return (
            <div key={team} className="seat-box">
              <span className="roster-team-title" data-team={team}>
                {team === 'red' ? 'Red Team' : 'Blue Team'}
              </span>
              <div className="player-list">
                {members.length === 0 && <span className="clue-log-meta">No agents yet</span>}
                {members.map((p) => (
                  <span key={p.uid} className="player-chip" data-me={p.uid === currentUid}>
                    <ChipAvatar player={p} team={team} />
                    {p.role === 'spymaster' && <Eye size={13} aria-label="Spymaster" />}
                    {p.name}
                    <span className="presence-dot" data-online={p.online} />
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
