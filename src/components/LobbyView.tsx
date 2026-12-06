import { useState } from 'react';
import { AlertTriangle, Eye, Pencil, Play, QrCode, RotateCcw, Trophy, UserRoundPen, Users } from 'lucide-react';
import { canStartMatch, getTeamPlayers } from '../engine/rules';
import type { PackId, Player, Role, RoomPublicState, SeatTeam, SeriesLength, Team } from '../engine/types';
import { ALL_PACK_IDS, WORD_PACKS } from '../engine/words';
import { getSpymasterArt } from './art';
import { ChipAvatar } from './Avatar';
import { CustomPackModal } from './CustomPackModal';

interface LobbyViewProps {
  publicState: RoomPublicState;
  currentPlayer: Player;
  busy: boolean;
  onUpdateSeat: (team: SeatTeam, role: Role) => Promise<void>;
  onUpdatePacks: (packIds: PackId[]) => Promise<void>;
  onStartGame: () => Promise<void>;
  onOpenShare: () => void;
  onOpenAvatar: () => void;
  onUpdateCustomWords: (words: string[]) => Promise<void>;
  onUpdateSeriesLength: (length: SeriesLength) => Promise<void>;
  onResetSeries: () => Promise<void>;
}

const SERIES_OPTIONS: { value: SeriesLength; label: string }[] = [
  { value: 3, label: 'Best of 3' },
  { value: 5, label: 'Best of 5' },
  { value: 0, label: 'Endless' },
];

export function LobbyView({
  publicState,
  currentPlayer,
  busy,
  onUpdateSeat,
  onUpdatePacks,
  onStartGame,
  onOpenShare,
  onOpenAvatar,
  onUpdateCustomWords,
  onUpdateSeriesLength,
  onResetSeries,
}: LobbyViewProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const startCheck = canStartMatch(publicState.players);
  const isHost = publicState.meta.hostUid === currentPlayer.uid;
  const canDeal = currentPlayer.role === 'spymaster' || isHost;
  const { series, customWords } = publicState;
  const customSelected = publicState.meta.packIds.includes('custom');

  const togglePack = (id: PackId) => {
    const current = publicState.meta.packIds;
    const next = current.includes(id)
      ? current.length > 1
        ? current.filter((p) => p !== id)
        : current
      : [...current, id];
    void onUpdatePacks(next);
  };

  const handleCustomChip = () => {
    if (!customSelected && customWords.length === 0) {
      setCustomOpen(true);
      return;
    }
    togglePack('custom');
  };

  const renderChip = (p: Player, team: Team) => (
    <span key={p.uid} className="player-chip" data-me={p.uid === currentPlayer.uid}>
      <ChipAvatar player={p} team={team} />
      {p.name}
      {p.uid === publicState.meta.hostUid ? ' ★' : ''}
      <span className="presence-dot" data-online={p.online} />
    </span>
  );

  return (
    <div className="lobby-wrap">
      <div className="lobby-title">
        <h1>PICK YOUR TEAM</h1>
        <p>Each team needs 1 Spymaster (sees the secret key) plus Operatives who guess.</p>
        <button type="button" className="btn btn-sm lobby-look-btn" onClick={onOpenAvatar}>
          <UserRoundPen size={15} aria-hidden="true" />
          Change my agent
        </button>
      </div>

      <div className="lobby-teams">
        {(['blue', 'red'] as const).map((team) => {
          const roster = getTeamPlayers(publicState.players, team);
          const label = team === 'red' ? 'RED TEAM' : 'BLUE TEAM';
          const isMyTeam = currentPlayer.team === team;
          const isMySm = isMyTeam && currentPlayer.role === 'spymaster';
          const isMyOp = isMyTeam && currentPlayer.role === 'operative';
          const smTakenByOther = Boolean(roster.spymaster && roster.spymaster.uid !== currentPlayer.uid);
          const wins = team === 'red' ? series.redWins : series.blueWins;

          return (
            <section key={team} className="team-dossier" data-team={team}>
              <header className="team-dossier-header">
                <img src={getSpymasterArt(team)} alt="" draggable={false} />
                <h2 className="team-name">{label}</h2>
                <span className="team-count" title="Series wins">
                  <Trophy size={13} aria-hidden="true" /> {wins}
                </span>
              </header>

              <div className="team-dossier-body">
                <div className="seat-box">
                  <div className="seat-row">
                    <span className="section-label">
                      <Eye size={14} aria-hidden="true" /> Spymaster
                    </span>
                    <button
                      type="button"
                      className={`btn btn-sm ${team === 'red' ? 'btn-red' : 'btn-blue'}`}
                      disabled={busy || isMySm || smTakenByOther}
                      onClick={() => void onUpdateSeat(team, 'spymaster')}
                    >
                      {isMySm ? 'You' : smTakenByOther ? 'Taken' : 'Take Seat'}
                    </button>
                  </div>
                  <div className="player-list">
                    {roster.spymaster ? (
                      renderChip(roster.spymaster, team)
                    ) : (
                      <span className="clue-log-meta">Open — needs a Spymaster</span>
                    )}
                  </div>
                </div>

                <div className="seat-box">
                  <div className="seat-row">
                    <span className="section-label">
                      <Users size={14} aria-hidden="true" /> Operatives
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={busy || isMyOp}
                      onClick={() => void onUpdateSeat(team, 'operative')}
                    >
                      {isMyOp ? 'You' : 'Join'}
                    </button>
                  </div>
                  <div className="player-list">
                    {roster.operatives.length > 0 ? (
                      roster.operatives.map((op) => renderChip(op, team))
                    ) : (
                      <span className="clue-log-meta">No operatives yet</span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <div className="dossier-card">
        <div className="seat-row">
          <span className="section-label">Word Packs {isHost ? '(tap to toggle)' : '(chosen by host)'}</span>
          <button type="button" className="btn btn-sm" onClick={onOpenShare}>
            <QrCode size={15} aria-hidden="true" />
            Invite Friends
          </button>
        </div>
        <div className="pack-grid">
          {ALL_PACK_IDS.map((id) => {
            const info = WORD_PACKS[id];
            const selected = publicState.meta.packIds.includes(id);
            return (
              <button
                key={id}
                type="button"
                className="pack-chip"
                data-selected={selected}
                data-featured={id === 'pop_culture'}
                disabled={!isHost || busy}
                onClick={() => togglePack(id)}
                aria-pressed={selected}
              >
                <span className="pack-chip-title">
                  <span>{id === 'pop_culture' ? '🍿 ' : ''}{info.name}</span>
                  <span className="pack-chip-count">{info.words.length}</span>
                </span>
                <span className="pack-chip-desc">{info.tagline}</span>
              </button>
            );
          })}
          <div className="pack-chip pack-chip-custom" data-selected={customSelected}>
            <button
              type="button"
              className="pack-chip-hit"
              disabled={!isHost || busy}
              onClick={handleCustomChip}
              aria-pressed={customSelected}
            >
              <span className="pack-chip-title">
                <span>Custom Pack</span>
                <span className="pack-chip-count">{customWords.length}</span>
              </span>
              <span className="pack-chip-desc">
                {customWords.length > 0 ? customWords.slice(0, 4).join(' · ') : 'Your own inside jokes & favorites'}
              </span>
            </button>
            {isHost && (
              <button
                type="button"
                className="btn btn-sm pack-chip-edit"
                onClick={() => setCustomOpen(true)}
                aria-label="Edit custom words"
              >
                <Pencil size={13} aria-hidden="true" />
                Edit
              </button>
            )}
          </div>
        </div>

        <div className="series-row">
          <span className="section-label">
            <Trophy size={14} aria-hidden="true" /> Match Series
          </span>
          <div className="segmented" role="radiogroup" aria-label="Series length">
            {SERIES_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={series.length === opt.value}
                data-active={series.length === opt.value}
                disabled={!isHost || busy}
                onClick={() => void onUpdateSeriesLength(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="series-score-inline">
            <b data-team="blue">{series.blueWins}</b> – <b data-team="red">{series.redWins}</b>
          </span>
          {isHost && (series.blueWins > 0 || series.redWins > 0) && (
            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void onResetSeries()}>
              <RotateCcw size={13} aria-hidden="true" />
              Reset
            </button>
          )}
        </div>

        {!startCheck.ok && startCheck.reason && (
          <div className="info-banner">
            <AlertTriangle size={17} aria-hidden="true" />
            <span>{startCheck.reason}</span>
          </div>
        )}
        {startCheck.ok && startCheck.warning && (
          <div className="info-banner">
            <AlertTriangle size={17} aria-hidden="true" />
            <span>{startCheck.warning}</span>
          </div>
        )}

        <div className="lobby-footer lobby-footer-spaced">
          <span className="card-sub lobby-footer-note">
            {publicState.meta.startRequestedAt
              ? 'Waiting for a Spymaster to deal the secret key…'
              : canDeal
                ? 'Everyone ready? Deal the 25 cards!'
                : 'Waiting for the host or a Spymaster to start.'}
          </span>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            disabled={!startCheck.ok || !canDeal || busy}
            onClick={() => void onStartGame()}
          >
            <Play size={18} aria-hidden="true" />
            START GAME
          </button>
        </div>
      </div>

      {customOpen && (
        <CustomPackModal
          initialWords={customWords}
          onApply={async (words) => {
            await onUpdateCustomWords(words);
            if (!customSelected && words.length > 0) {
              await onUpdatePacks([...publicState.meta.packIds, 'custom']);
            }
          }}
          onClose={() => setCustomOpen(false)}
        />
      )}
    </div>
  );
}
