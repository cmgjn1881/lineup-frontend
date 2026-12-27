import React from 'react';

const FIELD = {
  body: 'M13.2 3.5 5.4 7.4Q3.6 8.3 2.8 10.2L1.5 14.6l6.3 3.1 2.1-2.2V35a1.5 1.5 0 0 0 1.5 1.5h17.2a1.5 1.5 0 0 0 1.5-1.5V15.5l2.1 2.2 6.3-3.1-1.3-4.4q-.8-1.9-2.6-2.8L26.8 3.5C25.6 6.3 23 8 20 8s-5.6-1.7-6.8-4.5Z',
  cuffs: 'M2.2 12.3l6.6 3.2-1 2.2-6.3-3.1ZM37.8 12.3l-6.6 3.2 1 2.2 6.3-3.1Z',
  fill: 'var(--color-kit-field)',
  numberFill: 'var(--color-kit-field-number)',
};

// 골키퍼는 긴팔입니다.
const GOALKEEPER = {
  body: 'M13.2 3.5 5.4 7.4Q3.4 8.4 3 10.6L.9 27.3l5.3.9 3.7-12.2V35a1.5 1.5 0 0 0 1.5 1.5h17.2a1.5 1.5 0 0 0 1.5-1.5V16l3.7 12.2 5.3-.9L37 10.6q-.4-2.2-2.4-3.2L26.8 3.5C25.6 6.3 23 8 20 8s-5.6-1.7-6.8-4.5Z',
  cuffs: 'M1.2 25l5.6.9-.6 2.3-5.3-.9ZM38.8 25l-5.6.9.6 2.3 5.3-.9Z',
  fill: 'var(--color-kit-gk)',
  numberFill: 'var(--color-kit-gk-number)',
};

// 팀을 나타내는 유니폼. 등번호 대신 글자를 넣습니다.
const TEAM = {
  ...FIELD,
  fill: 'var(--color-kit-team)',
  numberFill: 'var(--color-kit-team-label)',
};

// 용병이 유니폼 위에 입는 조끼. 등번호가 없습니다.
const VEST =
  'M13.6 4.2 10.4 5.8Q12.4 11 9.9 15.8V35a1.5 1.5 0 0 0 1.5 1.5h17.2a1.5 1.5 0 0 0 1.5-1.5V15.8Q27.6 11 29.6 5.8L26.4 4.2C25.2 9 22.8 11.6 20 11.6S14.8 9 13.6 4.2Z';

const COLLAR = 'M13.6 4.2C14.9 6.8 17.2 8.4 20 8.4s5.1-1.6 6.4-4.2';

// SVG 안쪽의 색은 클래스로 주면 공유 이미지에 반영되지 않으므로 속성으로 지정합니다. (captureStyles.js 참고)
// 등번호가 적힌 유니폼. isEmpty는 아직 선수를 배정하지 않은 자리입니다.
const Shirt = ({ number, isGoalkeeper = false, isGuest = false, isTeam = false, isEmpty = false, className = '' }) => {
  const kit = isTeam ? TEAM : isGoalkeeper ? GOALKEEPER : FIELD;
  const fontSize = isTeam ? 11 : String(number).length > 1 ? 15 : 16;

  return (
    <svg
      viewBox="0 0 40 40"
      className={`shrink-0 ${className}`}
      {...(isGuest ? { role: 'img', 'aria-label': '용병' } : { 'aria-hidden': number === undefined })}
    >
      <path
        d={kit.body}
        fill={isEmpty ? 'rgba(0,0,0,0.35)' : kit.fill}
        stroke={isEmpty ? 'rgba(255,255,255,0.6)' : undefined}
        strokeDasharray={isEmpty ? '2.5 2' : undefined}
      />
      {!isEmpty && (
        <>
          <path d={kit.cuffs} fill="#000" fillOpacity=".22" />
          {isGuest ? (
            <path d={VEST} fill="var(--color-kit-guest-vest)" />
          ) : (
            <path d={COLLAR} fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="1.6" strokeLinecap="round" />
          )}
        </>
      )}
      {number !== undefined && !isGuest && (
        <text
          x="20"
          y="28.5"
          textAnchor="middle"
          fontFamily="var(--font-number)"
          fontWeight="700"
          fontSize={fontSize}
          fill={isEmpty ? '#fff' : kit.numberFill}
        >
          {number}
        </text>
      )}
    </svg>
  );
};

export default Shirt;
