import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useApiClient } from '../api/ApiClient';

// 두 계정을 합칩니다. 합쳤거나 이 요청으로는 더 합칠 수 없으면 내 정보로 돌아갑니다.
export const useAccountMerge = (merge) => {
  const api = useApiClient();
  const navigate = useNavigate();
  const [isMerging, setIsMerging] = useState(false);

  const goToProfile = () => navigate('/profile', { replace: true, state: null });

  const mergeAccounts = async (keepTeamIds) => {
    setIsMerging(true);
    try {
      await api.mergeAccounts(merge.mergeToken, keepTeamIds);
      toast.success('두 계정을 합쳤어요.');
      goToProfile();
    } catch (err) {
      console.error('계정 합치기 실패:', err);
      toast.error(err.response?.data?.message || '계정을 합치지 못했습니다. 잠시 후 다시 시도해 주세요.');
      // 400: 10분이 지났거나 그사이 팀이 바뀌었으므로 처음부터 다시 연결해야 합니다.
      if (err.response?.status === 400) goToProfile();
    } finally {
      setIsMerging(false);
    }
  };

  return { isMerging, mergeAccounts, goToProfile };
};
