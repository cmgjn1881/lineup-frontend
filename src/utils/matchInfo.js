// 경기 정보(일시, 장소, 상대 팀). 서버는 UTC 시각을, 입력창(datetime-local)은 기기 시간대의 'YYYY-MM-DDTHH:mm'을 씁니다.
export const EMPTY_MATCH = { matchAt: '', matchPlace: '', opponent: '' };
export const MATCH_TEXT_MAX_LENGTH = 100; // 서버의 저장 한도

const pad = (number) => String(number).padStart(2, '0');

const toLocalInput = (isoString) => {
  const date = new Date(isoString);
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// 서버 응답 → 화면에서 쓰는 값. 값이 없는 항목은 응답에서 빠져 있습니다.
export const toMatchForm = ({ matchAt, matchPlace, opponent }) => ({
  matchAt: matchAt ? toLocalInput(matchAt) : '',
  matchPlace: matchPlace || '',
  opponent: opponent || '',
});

// 화면에서 쓰는 값 → 서버 요청.
// clearMatch: 수정할 때 비워 둔 항목(특히 일시)도 지워지도록, 기존 값을 이번에 보낸 값으로 바꿉니다.
export const toMatchPayload = ({ matchAt, matchPlace, opponent }) => ({
  matchAt: matchAt ? new Date(matchAt).toISOString() : null,
  matchPlace: matchPlace.trim(),
  opponent: opponent.trim(),
  clearMatch: true,
});

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const formatMatchAt = (matchAt) => {
  const date = new Date(matchAt);
  const year = date.getFullYear() === new Date().getFullYear() ? '' : `${date.getFullYear()}.`;
  const day = `${date.getMonth() + 1}.${date.getDate()} (${WEEKDAYS[date.getDay()]})`;
  return `${year}${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// 'vs 강남 유나이티드 · 12.20 (일) 08:00 · 탄천 풋살장' 형태. 없는 항목은 건너뜁니다.
export const formatMatch = ({ matchAt, matchPlace, opponent }) =>
  [opponent && `vs ${opponent}`, matchAt && formatMatchAt(matchAt), matchPlace].filter(Boolean).join(' · ');
