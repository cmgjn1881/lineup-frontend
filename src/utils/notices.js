// 업데이트 소식과 공지. Android 앱과 같은 Firebase Remote Config 값을 읽습니다.
// 형식: [{ id, title, body, date: 'YYYY.MM.DD', type: 'update'(없으면 공지), url }] 최신 순
const NOTICES_KEY = 'home_notices';
const SEEN_KEY = 'seenNoticeIds';

const isWebUrl = (url) => /^https?:\/\//.test(url ?? '');

export const fetchNotices = async () => {
  const { fetchConfigValue } = await import('./firebaseConfig');
  const notices = JSON.parse((await fetchConfigValue(NOTICES_KEY)) || '[]');
  return notices
    .filter(({ id, title }) => id != null && title)
    .map((notice) => ({ ...notice, url: isWebUrl(notice.url) ? notice.url : null }));
};

// 어디까지 봤는지는 이 기기에만 기억합니다.
export const getSeenNoticeIds = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(SEEN_KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

export const markNoticesSeen = (notices) => {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(notices.map(({ id }) => id)));
  } catch {
    // 저장소를 쓸 수 없는 환경에서는 다음에도 새 소식으로 보입니다.
  }
};

// '2026.12.25' → '12월 25일'. 올해가 아니면 연도를 붙이고, 다른 형식이면 그대로 보여줍니다.
export const formatNoticeDate = (date = '') => {
  const [, year, month, day] = /^(\d{4})\.(\d{1,2})\.(\d{1,2})$/.exec(date) ?? [];
  if (!year) return date;
  const monthDay = `${Number(month)}월 ${Number(day)}일`;
  return Number(year) === new Date().getFullYear() ? monthDay : `${year}년 ${monthDay}`;
};
