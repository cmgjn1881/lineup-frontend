import React from 'react';
import PitchField from './PitchField';
import Shirt from './Shirt';
import { getPositionGroup } from '../utils/positions';

// 카드는 항상 이 크기로 그리고, 화면에서는 바깥 요소가 확대·축소합니다. 그래서 기기와 상관없이 같은 이미지가 나옵니다.
export const CARD_WIDTH = 304;
export const CARD_HEIGHT = 380;

const MiniPitch = ({ players = [], showNames = false }) => (
  <div className="relative h-full w-full overflow-hidden rounded-[6px] bg-grass-a">
    <PitchField />
    {players.map((player) => (
      <div
        key={player.id}
        className="absolute w-9 flex flex-col items-center -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${player.x}%`, top: `${player.y}%` }}
      >
        <Shirt
          number={player.backNumber}
          isGoalkeeper={player.posKey === 'GK'}
          className={showNames ? 'w-5.5 h-5.5' : 'w-4 h-4'}
        />
        {showNames && (
          <span className="max-w-full text-[8px] leading-2.5 font-semibold text-white truncate">{player.name}</span>
        )}
      </div>
    ))}
  </div>
);

const Card = ({ ref, teamName, matchDate, title, subtitle, children }) => (
  <div
    ref={ref}
    className="flex flex-col overflow-hidden bg-share-card text-ink"
    style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
  >
    <div className="px-3.5 pt-3 flex justify-between gap-3 text-[10px] leading-3 font-bold tracking-[.06em] text-share-accent">
      <span className="min-w-0 truncate uppercase">{teamName}</span>
      <span className="shrink-0">{matchDate}</span>
    </div>
    <h3 className="px-3.5 pt-1.5 font-number text-[38px] leading-9 font-extrabold italic tracking-[.01em]">{title}</h3>
    <p className="px-3.5 pt-0.5 mb-2.5 h-4.5 text-caption text-share-text truncate">{subtitle}</p>
    {children}
  </div>
);

const ORDER = ['GK', 'DF', 'MF', 'FW'];
const byPosition = (a, b) =>
  ORDER.indexOf(getPositionGroup(a.posKey)) - ORDER.indexOf(getPositionGroup(b.posKey)) || a.backNumber - b.backNumber;

// 한 쿼터의 선발 명단. players는 자리에 배정된 선수, substitutes는 다른 쿼터에만 나오는 선수의 이름입니다.
export const QuarterCard = ({ quarter, players, substitutes, referee, opponent, place, ...card }) => (
  <Card
    {...card}
    title="STARTING XI"
    subtitle={[`${quarter}쿼터`, opponent && `vs ${opponent}`, place].filter(Boolean).join(' · ')}
  >
    <div className="grow min-h-0 px-3.5 pb-2.5 grid grid-cols-[1fr_92px] gap-2.5">
      <MiniPitch players={players} showNames />
      <ol className="min-h-0 py-0.5 grid grid-rows-11">
        {[...players].sort(byPosition).map((player) => (
          <li key={player.id} className="min-w-0 flex items-center gap-1.5 text-[10.5px] leading-4">
            <span className="w-4 shrink-0 text-right font-number text-[13px] font-bold text-share-accent">
              {player.backNumber}
            </span>
            <span className="grow min-w-0 truncate">{player.name}</span>
            <span className="shrink-0 text-[9px] text-share-muted">{getPositionGroup(player.posKey)}</span>
          </li>
        ))}
      </ol>
    </div>
    {(substitutes.length > 0 || referee) && (
      <div className="shrink-0 px-3.5 py-2 flex justify-between gap-3 bg-accent text-[10px] leading-3.5 font-semibold text-white">
        <span className="min-w-0 truncate">{substitutes.length > 0 && `교체 ${substitutes.join(' · ')}`}</span>
        <span className="shrink-0">{referee && `심판 ${referee}`}</span>
      </div>
    )}
  </Card>
);

// 네 쿼터를 한 장에 모은 카드
export const AllQuartersCard = ({ playersByQuarter, opponent, place, ...card }) => (
  <Card {...card} title="LINE UP" subtitle={[opponent && `vs ${opponent}`, place].filter(Boolean).join(' · ')}>
    <div className="grow min-h-0 px-3.5 pb-3 grid grid-cols-2 grid-rows-2 gap-x-3 gap-y-2">
      {[1, 2, 3, 4].map((quarter) => (
        <div key={quarter} className="min-h-0 flex flex-col">
          <span className="font-number text-[13px] leading-4 font-bold text-share-accent">{quarter}Q</span>
          <div className="grow min-h-0">
            <MiniPitch players={playersByQuarter[quarter]} />
          </div>
        </div>
      ))}
    </div>
  </Card>
);
