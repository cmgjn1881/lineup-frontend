// src/hooks/useFormationManager.js

import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { EMPTY_MATCH, toMatchForm, toMatchPayload } from '../utils/matchInfo';
import { EMPTY_REFEREES } from '../utils/quarters';

export const useFormationManager = ({
  api,
  teamId,
  formationsByQuarter,
  loadFormation,
  markAsSaved,
  teamPlayers,
  referees,
  setReferees,
  onFormationChange, // 편집 중인 포메이션이 바뀌면 ID(없으면 null)를 알립니다.
}) => {
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [newFormationName, setNewFormationName] = useState('');
  const [newMatch, setNewMatch] = useState(EMPTY_MATCH); // 저장 창에서 입력 중인 경기 정보
  const [editingFormationId, setEditingFormationId] = useState(null);
  const [currentFormationName, setCurrentFormationName] = useState(null);
  const [currentMatch, setCurrentMatch] = useState(EMPTY_MATCH); // 저장된 경기 정보
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingFormation, setIsLoadingFormation] = useState(false);

  // 저장 창을 엽니다. 저장할 수 없는 상태이면 이유를 알리고 false를 돌려줍니다.
  const handleSave = () => {
    let hasContent = false;
    for (const quarterNum in formationsByQuarter) {
      const formation = formationsByQuarter[quarterNum];
      const isQuarterStarted = formation.some((player) => player.dbPlayerId !== null);
      if (isQuarterStarted) {
        hasContent = true;
        const isComplete = formation.every((player) => player.dbPlayerId !== null);
        if (!isComplete) {
          toast.error(`저장할 수 없습니다: ${quarterNum}쿼터의 모든 포지션에 선수를 할당해 주세요.`);
          return false;
        }
      }
    }
    if (!hasContent) {
      toast.error('저장할 내용이 없습니다. 최소 한 명 이상의 선수를 배치해 주세요.');
      return false;
    }
    // 불러오거나 저장한 포메이션이면 기존 이름과 경기 정보를 미리 채워 둡니다.
    setNewFormationName(currentFormationName || '');
    setNewMatch(currentMatch);
    setIsSaveModalOpen(true);
    return true;
  };

  // 저장에 성공하면 true를 돌려줍니다.
  const handleConfirmSave = async () => {
    if (!newFormationName.trim()) {
      toast.error('포메이션 이름을 입력해 주세요.');
      return false;
    }

    const nameToDisplay = newFormationName;
    setIsSaveModalOpen(false);
    setIsProcessing(true);

    const placementsData = [];
    for (const quarterNum in formationsByQuarter) {
      const formationForQuarter = formationsByQuarter[quarterNum];
      if (formationForQuarter.some((player) => player.dbPlayerId !== null)) {
        formationForQuarter.forEach((player) => {
          placementsData.push({
            playerId: player.dbPlayerId,
            quarter: parseInt(quarterNum),
            coordX: Math.round(player.x * 10),
            coordY: Math.round(player.y * 10),
          });
        });
      }
    }

    const formationSaveData = {
      teamId,
      name: newFormationName,
      placements: placementsData,
      referees,
      ...toMatchPayload(newMatch),
    };

    try {
      let response;
      if (editingFormationId) {
        response = await api.updateFormation(editingFormationId, formationSaveData);
        toast.success(`포메이션 "${nameToDisplay}"이(가) 성공적으로 수정되었습니다!`);
      } else {
        response = await api.saveTeamFormation(formationSaveData);
        toast.success(`포메이션 "${nameToDisplay}"이(가) 성공적으로 저장되었습니다!`);
        setEditingFormationId(response.data); // 서버는 생성된 ID 숫자만 응답합니다.
        onFormationChange(response.data);
      }
      setCurrentFormationName(nameToDisplay);
      setCurrentMatch(newMatch);
      setNewFormationName('');
      markAsSaved();
      return true;
    } catch (error) {
      // 개수 제한을 넘으면 서버가 이유를 알려 줍니다.
      toast.error(error.response?.data?.message || '포메이션 처리(저장/수정)에 실패했습니다.');
      console.error(error);
      setIsSaveModalOpen(true); // 입력한 내용 그대로 다시 저장할 수 있게 합니다.
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  // 저장된 포메이션을 경기장에 엽니다. 성공하면 이름을, 실패하면 null을 돌려줍니다.
  const openFormation = useCallback(
    async (formationId) => {
      setIsLoadingFormation(true);
      try {
        const response = await api.getFormationDetail(formationId);
        const detailedFormation = response.data;
        const loadedReferees = { ...EMPTY_REFEREES, ...detailedFormation.referees };
        loadFormation(detailedFormation.placements, teamPlayers, loadedReferees);
        setReferees(loadedReferees);

        setEditingFormationId(detailedFormation.formationId); // 주소에서 온 formationId는 문자열이므로 응답 값을 씁니다.
        setCurrentFormationName(detailedFormation.name);
        setCurrentMatch(toMatchForm(detailedFormation));
        onFormationChange(formationId);
        return detailedFormation.name;
      } catch (error) {
        toast.error('포메이션을 불러오는 데 실패했습니다.');
        console.error(error);
        return null;
      } finally {
        setIsLoadingFormation(false);
      }
    },
    [api, loadFormation, teamPlayers, setReferees, onFormationChange]
  );

  const resetFormationName = () => {
    setCurrentFormationName(null);
    setCurrentMatch(EMPTY_MATCH);
    setEditingFormationId(null);
    onFormationChange(null);
  };

  return {
    isSaveModalOpen,
    setIsSaveModalOpen,
    newFormationName,
    setNewFormationName,
    newMatch,
    setNewMatch,
    currentFormationName,
    currentMatch,
    isLoadingFormation,
    isProcessing,
    handleSave,
    handleConfirmSave,
    openFormation,
    resetFormationName,
  };
};
