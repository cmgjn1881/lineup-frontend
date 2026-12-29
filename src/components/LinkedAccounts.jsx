import React, { useCallback, useEffect, useState } from 'react';
import { useApiClient } from '../api/ApiClient';
import { SOCIAL_PROVIDERS } from '../utils/socialProviders';
import LoadError from './common/LoadError';
import { ShimmerLine } from './common/Shimmer';
import SocialBadge from './SocialBadge';

// 내 정보의 로그인 계정 목록. 연결하지 않은 수단에는 연결하기 버튼을 보여줍니다.
const LinkedAccounts = () => {
  const api = useApiClient();
  const [identities, setIdentities] = useState(null); // 불러오기 전에는 null
  const [isFailed, setIsFailed] = useState(false);

  const fetchIdentities = useCallback(async () => {
    setIsFailed(false);
    try {
      const { data } = await api.getMyInfo();
      setIdentities(data.identities);
    } catch (err) {
      console.error('연결된 계정 조회 실패:', err);
      setIsFailed(true);
    }
  }, [api]);

  useEffect(() => {
    fetchIdentities();
  }, [fetchIdentities]);

  if (isFailed) {
    return <LoadError message="연결된 계정을 불러오지 못했어요" onRetry={fetchIdentities} className="px-4 py-3 text-center" />;
  }

  return (
    <ul className="px-4 divide-y divide-line">
      {Object.entries(SOCIAL_PROVIDERS).map(([provider, { label, isAvailable, start }]) => {
        const identity = identities?.find((item) => item.provider === provider);
        if (!isAvailable && !identity) return null;

        return (
          <li key={provider} className="min-h-15 py-3 flex items-center gap-3">
            <SocialBadge provider={provider} size={28} />
            <div className="grow min-w-0">
              <p className="text-body leading-snug font-medium text-ink">{label}</p>
              {identities === null ? (
                <ShimmerLine className="h-4.5" barClassName="w-[60%] h-2" />
              ) : (
                <p className="min-h-4.5 text-xs leading-4.5 text-ink-3 truncate">
                  {identity ? identity.email : `${label}로도 로그인할 수 있어요`}
                </p>
              )}
            </div>
            {identity && <span className="shrink-0 text-[13px] text-ink-3">연결됨</span>}
            {identities !== null && !identity && (
              // 보이는 버튼보다 위아래로 넓게 눌리도록 높이를 44px로 둡니다.
              <button
                type="button"
                onClick={() => start('link')}
                aria-label={`${label} 계정 연결하기`}
                className="-my-1.5 h-11 flex items-center shrink-0"
              >
                <span className="h-8.5 px-3.75 rounded-full bg-white text-black text-[13px] font-semibold flex items-center">
                  연결하기
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default LinkedAccounts;
