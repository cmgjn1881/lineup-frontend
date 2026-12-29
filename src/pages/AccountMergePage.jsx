// src/pages/AccountMergePage.jsx

import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Check } from 'lucide-react';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingOverlay from '../components/common/LoadingOverlay';
import SocialBadge from '../components/SocialBadge';
import { useHeaderActions } from '../context/HeaderActionsContext.jsx';
import { useAccountMerge } from '../hooks/useAccountMerge';
import { SOCIAL_PROVIDERS } from '../utils/socialProviders';

const TeamChoice = ({ team, isSelected, onToggle }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={isSelected}
    onClick={onToggle}
    className={`w-full px-4 py-3.5 flex items-center gap-3 rounded-card text-left ring-[1.5px] ring-inset transition-colors duration-150 ${
      isSelected ? 'bg-accent-soft ring-accent' : 'bg-surface-1 ring-transparent'
    }`}
  >
    <span
      className={`size-6 grid place-items-center rounded-full shrink-0 ${
        isSelected ? 'bg-accent text-white' : 'ring-[1.5px] ring-inset ring-ink-3 text-transparent'
      }`}
    >
      <Check className="size-4" strokeWidth={3.2} aria-hidden="true" />
    </span>
    <span className="grow min-w-0">
      <span className="block text-body font-semibold text-ink truncate">{team.name}</span>
      <span className="mt-0.5 block text-label text-ink-3">{SOCIAL_PROVIDERS[team.provider].label} 계정</span>
    </span>
    <SocialBadge provider={team.provider} size={22} />
  </button>
);

const TeamChooser = ({ merge }) => {
  const { setTitle } = useHeaderActions();
  const { isMerging, mergeAccounts } = useAccountMerge(merge);
  const [keepIds, setKeepIds] = useState([]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const { teams, keepCount, maxTeams } = merge;

  useEffect(() => {
    setTitle('남길 팀 선택');
    return () => setTitle(null);
  }, [setTitle]);

  // 다 골랐으면 먼저 고른 팀을 풀어야 다른 팀을 고를 수 있습니다.
  const toggle = (teamId) =>
    setKeepIds((prev) => {
      if (prev.includes(teamId)) return prev.filter((id) => id !== teamId);
      return prev.length < keepCount ? [...prev, teamId] : prev;
    });

  const leftCount = keepCount - keepIds.length;
  const removedNames = teams
    .filter(({ teamId }) => !keepIds.includes(teamId))
    .map(({ name }) => name)
    .join(', ');

  const handleConfirm = () => {
    setIsConfirmOpen(false);
    mergeAccounts(keepIds);
  };

  return (
    <div className="h-full flex flex-col">
      <LoadingOverlay isActive={isMerging} mainText="계정을 합치는 중이에요" subText="잠시만 기다려주세요." />

      <div className="grow min-h-0 overflow-y-auto px-4.5 pt-4 pb-3">
        <h1 className="text-headline leading-7 font-bold tracking-tight text-ink">남길 팀을 {keepCount}개 골라주세요</h1>
        <p className="mt-2 mb-5 text-sm leading-5.5 font-medium text-ink-2">
          팀은 최대 {maxTeams}개까지 가질 수 있어요.
          <br />
          두 계정의 팀을 합치면 {teams.length}개예요.
        </p>
        <div className="grid gap-2">
          {teams.map((team) => (
            <TeamChoice
              key={team.teamId}
              team={team}
              isSelected={keepIds.includes(team.teamId)}
              onToggle={() => toggle(team.teamId)}
            />
          ))}
        </div>
      </div>

      <div className="shrink-0 px-4.5 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {leftCount === 0 && (
          <p role="status" className="mb-3 text-[13px] leading-4.5 text-danger break-keep wrap-anywhere">
            {removedNames} 팀은 선수, 라인업과 함께 삭제되고 되돌릴 수 없어요.
          </p>
        )}
        <Button
          variant={leftCount > 0 ? 'secondary' : 'danger'}
          onClick={() => setIsConfirmOpen(true)}
          disabled={leftCount > 0 || isMerging}
          className="h-12.5 w-full"
        >
          {leftCount > 0 ? `팀을 ${leftCount}개 더 골라주세요` : `${keepCount}개 남기고 합치기`}
        </Button>
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirm}
        title="계정을 합칠까요?"
        message={`${removedNames} 팀은 선수, 라인업과 함께 삭제돼요.\n합친 뒤에는 되돌리거나 다시 나눌 수 없어요.`}
        confirmText="합치기"
      />
    </div>
  );
};

// 두 계정의 팀이 최대 개수를 넘을 때 남길 팀을 고르는 화면. 합칠 정보는 SocialCallback이 state로 넘겨줍니다.
const AccountMergePage = () => {
  const { state } = useLocation();
  return state?.merge ? <TeamChooser merge={state.merge} /> : <Navigate to="/profile" replace />;
};

export default AccountMergePage;
