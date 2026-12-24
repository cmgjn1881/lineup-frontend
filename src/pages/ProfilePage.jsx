// src/pages/ProfilePage.jsx

import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import ConfirmDialog from '../components/common/ConfirmDialog';

const PRIVACY_POLICY_URL = 'https://sites.google.com/view/squadbuilder-privacypolicy';
const ROW = 'flex items-center gap-3 w-full min-h-13 px-4 text-left text-body font-medium';
const PRESSABLE = 'transition-colors duration-150 hover:bg-surface-2 active:bg-surface-2';

const KakaoBadge = () => (
  <span className="w-4 h-4 grid place-items-center rounded-full bg-kakao text-[#191600] shrink-0">
    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z" />
    </svg>
  </span>
);

const Section = ({ title, children }) => (
  <section>
    <h2 className="mt-6.5 mb-3 text-title font-bold text-ink">{title}</h2>
    <div className="rounded-card bg-surface-1 overflow-hidden">{children}</div>
  </section>
);

const Divider = () => <div className="h-px mx-4 bg-line" />;

const ProfilePage = () => {
  const { userName, userEmail, isSocial, logout, executeWithdraw } = useAuth();
  const [openDialog, setOpenDialog] = useState(null); // 'logout' | 'withdraw' | null

  const closeDialog = () => setOpenDialog(null);

  const handleConfirmLogout = () => {
    closeDialog();
    logout('user');
  };

  const handleConfirmWithdraw = () => {
    closeDialog();

    // 소셜 로그인이면 비밀번호 없이 바로 탈퇴합니다.
    if (isSocial) {
      executeWithdraw(null);
      return;
    }

    const password = window.prompt('계정 탈퇴를 위해 비밀번호를 입력해주세요.');
    if (password === null) {
      toast('탈퇴가 취소되었습니다.');
      return;
    }
    executeWithdraw(password);
  };

  return (
    <div className="px-4.5 pb-6">
      <div className="flex items-center gap-3.5 pt-3">
        <div
          className="w-13 h-13 grid place-items-center rounded-card bg-surface-1 text-xl font-bold text-accent-text shrink-0"
          aria-hidden="true"
        >
          {userName?.trim().charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="text-[17px] leading-snug font-bold tracking-tight text-ink truncate">{userName}</p>
          {isSocial && (
            <p className="mt-0.5 flex items-center gap-1.25 text-[13px] text-ink-3">
              <KakaoBadge />
              카카오 계정으로 로그인
            </p>
          )}
        </div>
      </div>

      <Section title="정보">
        <a href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer" className={`${ROW} ${PRESSABLE} text-ink`}>
          <span className="grow">개인정보처리방침</span>
          <ChevronRight className="w-4 h-4 text-ink-3" aria-hidden="true" />
        </a>
        {userEmail && (
          <>
            <Divider />
            <div className={`${ROW} text-ink`}>
              <span className="grow shrink-0">이메일</span>
              <span className="min-w-0 truncate text-sm text-ink-3">{userEmail}</span>
            </div>
          </>
        )}
      </Section>

      <Section title="계정">
        <button type="button" onClick={() => setOpenDialog('logout')} className={`${ROW} ${PRESSABLE} text-ink`}>
          로그아웃
        </button>
        <Divider />
        <button type="button" onClick={() => setOpenDialog('withdraw')} className={`${ROW} ${PRESSABLE} text-danger`}>
          계정 탈퇴
        </button>
      </Section>

      <ConfirmDialog
        isOpen={openDialog === 'logout'}
        onClose={closeDialog}
        onConfirm={handleConfirmLogout}
        title="로그아웃"
        message="로그아웃할까요?"
        confirmText="로그아웃"
        confirmVariant="neutral"
      />
      <ConfirmDialog
        isOpen={openDialog === 'withdraw'}
        onClose={closeDialog}
        onConfirm={handleConfirmWithdraw}
        title="계정 탈퇴"
        message={'탈퇴하면 이 계정으로 만든 팀과 라인업을\n더 이상 볼 수 없어요. 탈퇴할까요?'}
        confirmText="탈퇴하기"
      />
    </div>
  );
};

export default ProfilePage;
