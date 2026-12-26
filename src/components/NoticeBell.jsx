import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchNotices, getSeenNoticeIds } from '../utils/notices';

// 홈 오른쪽 위의 알림 버튼. 아직 보지 않은 소식이 있으면 점을 표시합니다.
const NoticeBell = () => {
  const [hasNew, setHasNew] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetchNotices()
      .then((notices) => {
        const seenIds = getSeenNoticeIds();
        if (!ignore) setHasNew(notices.some(({ id }) => !seenIds.includes(id)));
      })
      .catch((error) => console.error('알림 조회 실패:', error));

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <Link
      to="/notices"
      className="relative w-11 h-11 grid place-items-center text-ink"
      aria-label={hasNew ? '알림, 새 소식 있음' : '알림'}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-5.5 h-5.5" aria-hidden="true">
        <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" />
        <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
      </svg>
      {hasNew && <span className="absolute top-2.75 right-2.5 size-1.5 rounded-full bg-accent" />}
    </Link>
  );
};

export default NoticeBell;
