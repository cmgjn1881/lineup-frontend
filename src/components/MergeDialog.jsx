import React from 'react';
import { useAccountMerge } from '../hooks/useAccountMerge';
import { SOCIAL_PROVIDERS } from '../utils/socialProviders';
import Button from './common/Button';
import Modal from './common/Modal';

// 연결하려는 계정에 이미 팀이 있고, 합쳐도 모든 팀을 남길 수 있을 때의 확인 창
const MergeDialog = ({ merge }) => {
  const { isMerging, mergeAccounts, goToProfile } = useAccountMerge(merge);
  const { provider, otherEmail, teams } = merge;

  return (
    <Modal
      title="팀을 합칠까요?"
      onClose={() => !isMerging && goToProfile()}
      actions={
        <>
          <Button variant="secondary" onClick={goToProfile} disabled={isMerging}>
            취소
          </Button>
          <Button variant="neutral" onClick={() => mergeAccounts(teams.map(({ teamId }) => teamId))} disabled={isMerging}>
            {isMerging ? '합치는 중...' : '합치기'}
          </Button>
        </>
      }
    >
      <p className="mt-2 text-sm leading-relaxed text-ink-2 break-keep wrap-anywhere">
        {SOCIAL_PROVIDERS[provider].label} 계정{otherEmail && `(${otherEmail})`}에 이미 팀이 있어요. 합치면 두 계정의 팀이
        한곳에 모여요.
      </p>
      <ul className="mt-3.5 px-3.5 py-1 rounded-control bg-surface-3">
        {teams.map((team) => (
          <li key={team.teamId} className="py-2.25 flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-body font-semibold text-ink">{team.name}</span>
            <span className="shrink-0 text-xs text-ink-2">{SOCIAL_PROVIDERS[team.provider].label}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-[13px] leading-4.5 text-danger">합친 뒤에는 다시 나눌 수 없어요.</p>
    </Modal>
  );
};

export default MergeDialog;
