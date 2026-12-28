// src/pages/ProfilePage.jsx

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import ConfirmDialog from '../components/common/ConfirmDialog';
import GoogleIcon from '../components/GoogleIcon';
import KakaoIcon from '../components/KakaoIcon';
import Mascot from '../components/Mascot';
import { PRIVACY_POLICY_URL } from '../utils/links';

const ROW = 'flex items-center gap-3 w-full min-h-13 px-4 text-left text-body font-medium';
const PRESSABLE = 'transition-colors duration-150 hover:bg-surface-2 active:bg-surface-2';

const KakaoBadge = () => (
  <span className="w-4 h-4 grid place-items-center rounded-full bg-kakao text-[#191600] shrink-0">
    <KakaoIcon size={10} />
  </span>
);

const GoogleBadge = () => (
  <span className="w-4 h-4 grid place-items-center rounded-full bg-white shrink-0">
    <GoogleIcon size={10} />
  </span>
);

const Section = ({ title, children }) => (
  <section>
    <h2 className="mt-6.5 mb-3 text-title font-bold text-ink">{title}</h2>
    <div className="rounded-card bg-surface-1 overflow-hidden">{children}</div>
  </section>
);

const Divider = () => <div className="h-px mx-4 bg-line" />;

const GuestInfo = () => (
  <div className="flex items-center gap-3.5 pt-3">
    <div className="w-13 h-13 grid place-items-center rounded-card bg-surface-1 shrink-0">
      <Mascot className="w-7.25" />
    </div>
    <div className="grow min-w-0">
      <p className="text-[17px] leading-snug font-bold tracking-tight text-ink">로그인해 주세요</p>
      <p className="mt-0.5 text-[13px] text-ink-3 break-keep">팀과 라인업을 저장할 수 있어요</p>
    </div>
    {/* 보이는 버튼보다 위아래로 넓게 눌리도록 높이를 44px로 둡니다. */}
    <Link to="/" className="h-11 flex items-center shrink-0">
      <span className="h-8.5 px-3.75 rounded-full bg-white text-black text-[13px] font-semibold flex items-center">
        로그인
      </span>
    </Link>
  </div>
);

const ProfilePage = () => {
  const { isAuthenticated, userName, userEmail, isSocial, socialProvider, logout, executeWithdraw } = useAuth();
  const [openDialog, setOpenDialog] = useState(null); // 'logout' | 'withdraw' | null

  const closeDialog = () => setOpenDialog(null);

  const handleConfirmLogout = () => {
    closeDialog();
    logout('user');
  };

  const handleConfirmWithdraw = () => {
    closeDialog();
    executeWithdraw();
  };

  return (
    <div className="px-4.5 pb-6">
      {isAuthenticated ? (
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
                {socialProvider === 'google' ? <GoogleBadge /> : <KakaoBadge />}
                {socialProvider === 'google' ? '구글' : '카카오'} 계정으로 로그인
              </p>
            )}
          </div>
        </div>
      ) : (
        <GuestInfo />
      )}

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

      {isAuthenticated && (
        <Section title="계정">
          <button type="button" onClick={() => setOpenDialog('logout')} className={`${ROW} ${PRESSABLE} text-ink`}>
            로그아웃
          </button>
          <Divider />
          <button type="button" onClick={() => setOpenDialog('withdraw')} className={`${ROW} ${PRESSABLE} text-danger`}>
            계정 탈퇴
          </button>
        </Section>
      )}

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
