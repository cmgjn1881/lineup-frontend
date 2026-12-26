// src/pages/NoticePage.jsx

import React, { useCallback, useEffect, useState } from 'react';
import mascot from '../assets/mascot.svg';
import { ShimmerBox, ShimmerLine } from '../components/common/Shimmer';
import EmptyState from '../components/EmptyState';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import { fetchNotices, formatNoticeDate, getSeenNoticeIds, markNoticesSeen } from '../utils/notices';

const ROW = 'w-full px-4.5 py-3 flex gap-3';

const NoticeIcon = ({ type }) =>
  type === 'update' ? (
    <span className="relative size-11 shrink-0 rounded-control bg-accent-soft overflow-hidden" aria-hidden="true">
      {/* 그림 둘레의 빈 공간을 잘라 캐릭터를 크게 보여줍니다. */}
      <img src={mascot} alt="" className="absolute w-[170.7%] max-w-none -left-[39.3%] -top-[20.7%]" />
    </span>
  ) : (
    <span className="size-11 shrink-0 grid place-items-center rounded-control bg-surface-1 text-ink-2" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-6"
      >
        <path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1Z" />
        <path d="M8 15v4.5h2.5V16.2" />
        <path d="M19 9.5a4 4 0 0 1 0 5" />
      </svg>
    </span>
  );

const NoticeRow = ({ notice: { type, title, body, date, url }, isNew }) => {
  const content = (
    <>
      <NoticeIcon type={type} />
      <div className="grow min-w-0">
        <p className="text-body leading-5 font-semibold text-ink break-keep wrap-anywhere">
          {title}
          {isNew && (
            <span role="img" aria-label="새 소식" className="relative -top-px ml-1.5 inline-block size-1.5 rounded-full bg-accent align-middle" />
          )}
        </p>
        {body && <p className="mt-0.75 text-[13px] leading-4.75 text-ink-2 whitespace-pre-line break-keep wrap-anywhere">{body}</p>}
        <p className="mt-1.5 text-xs text-ink-3">
          {formatNoticeDate(date)}
          {url && (
            <>
              {date && ' · '}
              <b className="font-semibold text-ink">자세히 보기</b>
            </>
          )}
        </p>
      </div>
    </>
  );

  return (
    <li>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className={`${ROW} transition duration-150 active:opacity-70`}>
          {content}
        </a>
      ) : (
        <div className={ROW}>{content}</div>
      )}
    </li>
  );
};

const NoticeSection = ({ title, notices, isNew }) => (
  <section>
    {title && <h2 className="px-4.5 pt-4.5 pb-1 text-[13px] font-semibold text-ink-3">{title}</h2>}
    <ul>
      {notices.map((notice) => (
        <NoticeRow key={notice.id} notice={notice} isNew={isNew} />
      ))}
    </ul>
  </section>
);

const NoticePage = () => {
  const { setTitle } = useHeaderActions();
  const [notices, setNotices] = useState(null); // 불러오기 전에는 null
  const [hasError, setHasError] = useState(false);
  // 이 화면을 여는 순간 모두 읽은 것이 되지만, 보고 있는 동안에는 새 소식으로 남겨 둡니다.
  const [seenIds] = useState(getSeenNoticeIds);

  useEffect(() => {
    setTitle('알림');
    return () => setTitle(null);
  }, [setTitle]);

  const loadNotices = useCallback(async () => {
    setHasError(false);
    try {
      const loaded = await fetchNotices();
      setNotices(loaded);
      markNoticesSeen(loaded);
    } catch (error) {
      console.error('알림 조회 실패:', error);
      setHasError(true);
    }
  }, []);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  if (hasError) {
    return (
      <p role="alert" className="pt-11.5 text-center text-sm text-ink-2">
        알림을 불러오지 못했어요
        <button type="button" onClick={loadNotices} className="h-11 px-2 font-semibold text-accent-text">
          다시 시도
        </button>
      </p>
    );
  }

  if (notices === null) {
    return (
      <div className="pt-2" role="status" aria-label="알림 로딩 중">
        {[1, 2, 3].map((key) => (
          <div key={key} className={ROW}>
            <ShimmerBox className="size-11 shrink-0 rounded-control" />
            <div className="grow">
              <ShimmerLine className="h-5" barClassName="w-[60%] h-3" />
              <ShimmerLine className="mt-0.75 h-4.75" barClassName="w-[85%] h-2.5" />
              <ShimmerLine className="mt-1.5 h-4" barClassName="w-[25%] h-2.5" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (notices.length === 0) {
    return (
      <div className="min-h-full pb-15 grid content-center">
        <EmptyState title="새 알림이 없어요" description="업데이트 소식과 공지를 여기서 알려드려요" />
      </div>
    );
  }

  const newNotices = notices.filter(({ id }) => !seenIds.includes(id));
  const oldNotices = notices.filter(({ id }) => seenIds.includes(id));

  return (
    <div className="pb-6">
      {newNotices.length > 0 ? <NoticeSection title="새 소식" notices={newNotices} isNew /> : <div className="h-2" />}
      {oldNotices.length > 0 && (
        <NoticeSection title={newNotices.length > 0 ? '지난 소식' : null} notices={oldNotices} />
      )}
    </div>
  );
};

export default NoticePage;
