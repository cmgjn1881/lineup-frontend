// 경기 정보(일시, 장소, 상대 팀). 서버는 UTC 시각을, 화면은 기기 시간대의 'YYYY-MM-DDTHH:mm'을 씁니다.
export const EMPTY_MATCH = { matchAt: '', matchPlace: '', opponent: '' };
export const MATCH_TEXT_MAX_LENGTH = 100; // 서버의 저장 한도

const pad = (number) => String(number).padStart(2, '0');

// 기기 시간대의 'YYYY-MM-DDTHH:mm'
export const toLocalInput = (value) => {
  const date = new Date(value);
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

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const formatYear = (date) => (date.getFullYear() === new Date().getFullYear() ? '' : `${date.getFullYear()}.`);

// '12.20' 형태. 올해가 아니면 연도를 붙입니다.
export const formatShortDate = (isoString) => {
  const date = new Date(isoString);
  return `${formatYear(date)}${date.getMonth() + 1}.${date.getDate()}`;
};

const formatMatchAt = (matchAt) => {
  const date = new Date(matchAt);
  return `${formatShortDate(matchAt)} (${WEEKDAYS[date.getDay()]}) ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// 공유 카드에 쓰는 'SUN 12.20 · 08:00' 형태
const ENGLISH_WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const formatCardDate = (matchAt) => {
  const date = new Date(matchAt);
  return `${ENGLISH_WEEKDAYS[date.getDay()]} ${formatShortDate(matchAt)} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// '12월 20일 (일)' 형태
export const formatMatchDay = (matchAt) => {
  const date = new Date(matchAt);
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;
};

// '오전 8:00' 형태
export const formatMatchTime = (matchAt) => {
  const date = new Date(matchAt);
  const hours = date.getHours();
  return `${hours < 12 ? '오전' : '오후'} ${hours % 12 || 12}:${pad(date.getMinutes())}`;
};

// '12월 20일 (일) 오전 8:00' 형태
export const formatMatchDate = (matchAt) => `${formatMatchDay(matchAt)} ${formatMatchTime(matchAt)}`;

// '12.20 (일) 08:00 · 탄천 풋살장' 형태. 없는 항목은 건너뜁니다.
export const formatMatch = ({ matchAt, matchPlace }) =>
  [matchAt && formatMatchAt(matchAt), matchPlace].filter(Boolean).join(' · ');

// 경기 중에도 라인업을 바로 열 수 있도록, 시작하고 3시간까지는 다가오는 경기로 봅니다.
const MATCH_DURATION_MS = 3 * 60 * 60 * 1000;

export const isUpcoming = (matchAt) => !!matchAt && new Date(matchAt).getTime() + MATCH_DURATION_MS > Date.now();

// 날짜 기준으로 며칠 남았는지 'D-1', 'D-DAY' 형태로 표시합니다.
export const getDDay = (matchAt) => {
  const startOfDay = (value) => new Date(value).setHours(0, 0, 0, 0);
  const days = Math.round((startOfDay(matchAt) - startOfDay(Date.now())) / (24 * 60 * 60 * 1000));
  return days <= 0 ? 'D-DAY' : `D-${days}`;
};

const withTeam = (teams, formationsByTeam) =>
  teams.flatMap((team) => (formationsByTeam[team.teamId] ?? []).map((formation) => ({ team, formation })));

// 모든 팀의 포메이션 중 가장 최근에 만든 것을 찾습니다.
export const findLatestFormation = (teams, formationsByTeam) =>
  withTeam(teams, formationsByTeam).sort(
    (a, b) => new Date(b.formation.createdAt) - new Date(a.formation.createdAt)
  )[0];

// 모든 팀의 포메이션 중 가장 가까운 경기를 찾습니다.
export const findUpcomingMatch = (teams, formationsByTeam) =>
  withTeam(teams, formationsByTeam)
    .filter(({ formation }) => isUpcoming(formation.matchAt))
    .sort((a, b) => new Date(a.formation.matchAt) - new Date(b.formation.matchAt))[0];
