// src/pages/ProfilePage.jsx

import React, { useState } from 'react';
import { useAuth } from '../context/useAuth';
import ConfirmDialog from '../components/common/ConfirmDialog';
import toast from 'react-hot-toast';

const ProfilePage = () => {
  const auth = useAuth();
  const userEmail = auth.userEmail;
  const userName = auth.userName;

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleConfirmWithdraw = () => {
    setIsConfirmOpen(false); // 다이얼로그 먼저 닫기

    // 소셜 로그인이 아닐 경우에만 비밀번호를 물어봅니다.
    if (!auth.isSocial) {
      const password = window.prompt('계정 탈퇴를 위해 비밀번호를 입력해주세요.');
      if (password === null) {
        // 사용자가 '취소'를 누른 경우
        toast('탈퇴가 취소되었습니다.');
        return;
      }
      auth.executeWithdraw(password);
    } else {
      // 소셜 로그인이면 비밀번호 없이 바로 탈퇴 실행
      auth.executeWithdraw(null);
    }
  };

  return (
    <div className="px-4.5 py-4 h-full flex flex-col">
      {/* 1. 계정 정보 영역 (남은 공간을 모두 차지) */}
      <div className="grow">
        <div className="bg-surface-1 p-4 mt-2 rounded-card">
          <h3 className="text-title font-bold text-ink mb-2">계정 정보</h3>
          <div className="flex justify-between items-center py-2">
            <span className="text-body text-ink-2">이름</span>
            <span className="text-body font-semibold text-ink">{userName}</span>
          </div>
          <div className="flex justify-between items-center py-2">
            {auth.isSocial ? (
              <span className="text-body font-semibold text-kakao">카카오 로그인</span>
            ) : (
              <span className="text-body text-ink-2">이메일</span>
            )}
            <span className="text-sm text-ink-2">{userEmail}</span>
          </div>
        </div>
      </div>

      {/* 2. 하단 버튼 영역 (flex 컨테이너의 맨 아래에 위치) */}
      {/* mt-auto: 상단에 자동 마진을 주어 아래로 밀어냅니다. */}
      <div className="mt-auto">
        <div className="space-y-3 p-4">
          <button
            onClick={() => auth.logout('user')}
            className="block py-1 text-body text-ink-2 hover:text-ink transition-colors"
          >
            로그아웃
          </button>

          <button
            onClick={() => setIsConfirmOpen(true)}
            className="block py-1 text-body text-danger transition-colors"
          >
            계정 탈퇴
          </button>
          <a
            href="https://sites.google.com/view/squadbuilder-privacypolicy"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-label text-ink-3 underline hover:text-ink-2 transition-colors"
          >
            개인정보처리방침
          </a>
        </div>
      </div>
      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmWithdraw}
        title="계정 탈퇴"
        message={'정말로 계정을 탈퇴하시겠습니까?\n모든 팀과 선수 정보가 삭제되며, 이 작업은 되돌릴 수 없습니다.'}
        confirmText="탈퇴"
        cancelText="취소"
      />
    </div>
  );
};

export default ProfilePage;
