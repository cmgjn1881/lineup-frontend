import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import Button from './common/Button';
import { CARD_HEIGHT, CARD_WIDTH, PlayingTableCard, QuarterCard } from './ShareCard';
import { useCloseRequest } from '../hooks/useCloseRequest';
import { useImageShare } from '../hooks/useImageShare';
import { formatCardDate } from '../utils/matchInfo';
import { QUARTERS } from '../utils/quarters';

const TABLE = 'table'; // 출전표
const CARDS = [...QUARTERS, TABLE]; // 카드를 보여주고 공유하는 순서
const GAP = 10;
const SIDE = 18; // 한 장일 때 카드 양옆의 여백
const PEEK_SIDE = 34; // 여러 장일 때의 여백. 옆 카드가 살짝 보입니다.

const Pill = ({ isOn, ...props }) => (
  <button
    type="button"
    aria-pressed={isOn}
    className={`h-8 px-3 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 disabled:opacity-40 ${
      isOn ? 'bg-white text-black' : 'bg-surface-2 text-ink-2'
    }`}
    {...props}
  />
);

// 공유할 카드를 미리 보며 고르는 화면
const ShareScreen = ({ team, match, formationsByQuarter, referees, onClose }) => {
  // 선수가 한 명이라도 배정된 쿼터만 공유할 수 있습니다.
  const playersByQuarter = useMemo(
    () =>
      Object.fromEntries(
        QUARTERS.map((quarter) => [quarter, (formationsByQuarter[quarter] ?? []).filter((player) => player.dbPlayerId)])
      ),
    [formationsByQuarter]
  );
  const filledQuarters = QUARTERS.filter((quarter) => playersByQuarter[quarter].length > 0);

  const [cards, setCards] = useState(filledQuarters); // 공유할 카드
  const [page, setPage] = useState(0);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const areaRef = useRef(null);
  const pagerRef = useRef(null);
  const addedCardRef = useRef(null);
  const cardElements = useRef(new Map());
  const { isWorking, saveImages, shareImages } = useImageShare();
  useCloseRequest(() => !isWorking && onClose());

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setArea({ width: contentRect.width, height: contentRect.height })
    );
    observer.observe(areaRef.current);
    return () => observer.disconnect();
  }, []);

  const hasMany = cards.length > 1;
  const currentPage = Math.min(page, cards.length - 1);

  // 남는 공간에 맞춘 카드 크기
  const side = hasMany ? PEEK_SIDE : SIDE;
  const width = Math.max(0, Math.min(area.width - side * 2, (area.height * CARD_WIDTH) / CARD_HEIGHT));
  const scale = width / CARD_WIDTH;

  const goTo = (index) => pagerRef.current.scrollTo({ left: index * (width + GAP), behavior: 'smooth' });

  const toggleCard = (card) => {
    const isAdding = !cards.includes(card);
    addedCardRef.current = isAdding ? card : null;
    setCards(CARDS.filter((c) => (c === card ? isAdding : cards.includes(c))));
  };

  // 새로 고른 카드가 화면 밖에 추가되면 보이도록 넘깁니다.
  useLayoutEffect(() => {
    if (addedCardRef.current === null) return;
    const index = cards.indexOf(addedCardRef.current);
    addedCardRef.current = null;
    pagerRef.current.scrollTo({ left: index * (width + GAP), behavior: 'smooth' });
  }, [cards, width]);

  const renderCard = (card) => {
    const props = {
      ref: (element) => {
        cardElements.current.set(card, element);
        return () => cardElements.current.delete(card);
      },
      teamName: team.name,
      matchDate: match.matchAt && formatCardDate(match.matchAt),
      opponent: match.opponent,
      place: match.matchPlace,
    };
    if (card === TABLE) return <PlayingTableCard {...props} playersByQuarter={playersByQuarter} />;
    return (
      <QuarterCard
        {...props}
        quarter={card}
        players={playersByQuarter[card]}
        referee={referees[card]?.trim()}
      />
    );
  };

  const getImages = () =>
    cards.map((card) => ({
      element: cardElements.current.get(card),
      fileName: card === TABLE ? 'formation_table.png' : `formation_Q${card}.png`,
    }));

  const isDisabled = cards.length === 0 || isWorking;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      className="fixed inset-0 z-50 md:max-w-md md:mx-auto flex flex-col bg-canvas animate-fade-in motion-reduce:animate-none"
    >
      <div className="shrink-0 h-14 px-1.5 grid grid-cols-[44px_1fr_44px] items-center">
        <button
          type="button"
          onClick={onClose}
          disabled={isWorking}
          className="w-11 h-11 grid place-items-center text-ink"
          aria-label="닫기"
        >
          <X className="w-6 h-6" />
        </button>
        <h2 id="share-title" className="text-center text-title font-semibold text-ink">
          라인업 공유
        </h2>
      </div>

      <div className="grow min-h-0 pt-2 flex flex-col">
        <div ref={areaRef} className="grow min-h-0 max-h-[calc((100vw-36px)*1.25)] md:max-h-[515px]">
          {cards.length === 0 ? (
            <p className="h-full grid place-items-center text-sm text-ink-3">
              {filledQuarters.length > 0 ? '공유할 카드를 골라주세요' : '선수를 배정한 쿼터가 없어요'}
            </p>
          ) : (
            <div
              ref={pagerRef}
              onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / (width + GAP)))}
              className="relative h-full flex items-center overflow-x-auto overscroll-x-contain snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ gap: GAP, paddingInline: (area.width - width) / 2 }}
            >
              {cards.map((card, index) => (
                <div
                  key={card}
                  role="group"
                  aria-label={card === TABLE ? '출전표 카드' : `${card}쿼터 카드`}
                  onClick={() => index !== currentPage && goTo(index)}
                  className={`shrink-0 snap-center overflow-hidden rounded-card transition duration-200 motion-reduce:transition-none ${
                    index === currentPage ? '' : 'scale-90 opacity-50 cursor-pointer'
                  }`}
                  style={{ width, height: CARD_HEIGHT * scale }}
                >
                  <div className="origin-top-left" style={{ width: CARD_WIDTH, transform: `scale(${scale})` }}>
                    {renderCard(card)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0 h-4 mt-2">
          {hasMany && (
            <div
              role="img"
              aria-label={`${cards.length}장 중 ${currentPage + 1}번째`}
              className="h-full flex items-center justify-center gap-1"
            >
              {cards.map((card, index) => (
                <span
                  key={card}
                  className={`size-1.25 rounded-full transition-colors duration-150 ${index === currentPage ? 'bg-accent' : 'bg-ink-3'}`}
                />
              ))}
            </div>
          )}
        </div>
        <div className="shrink-0 mt-3 px-2 flex justify-center gap-1.5">
          {QUARTERS.map((quarter) => (
            <Pill
              key={quarter}
              isOn={cards.includes(quarter)}
              disabled={isWorking || !filledQuarters.includes(quarter)}
              onClick={() => toggleCard(quarter)}
            >
              {quarter}Q
            </Pill>
          ))}
          <Pill
            isOn={cards.includes(TABLE)}
            disabled={isWorking || filledQuarters.length === 0}
            onClick={() => toggleCard(TABLE)}
          >
            출전표
          </Pill>
        </div>
      </div>

      <div className="shrink-0 px-4.5 pt-4 pb-5 grid grid-cols-[1fr_1.4fr] gap-2">
        <Button variant="secondary" disabled={isDisabled} onClick={() => saveImages(getImages())}>
          이미지 저장
        </Button>
        <Button disabled={isDisabled} onClick={() => shareImages(getImages(), team.name)}>
          {isWorking ? '이미지 만드는 중...' : '공유하기'}
        </Button>
      </div>
    </div>
  );
};

export default ShareScreen;
