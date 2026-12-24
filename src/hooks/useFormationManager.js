// src/hooks/useFormationManager.js

import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { EMPTY_MATCH, toMatchForm, toMatchPayload } from '../utils/matchInfo';

export const useFormationManager = ({
  api,
  teamId,
  isDirty,
  formationsByQuarter,
  loadFormation,
  markAsSaved,
  markAsUnsaved,
  setConfirmDialog,
  teamPlayers,
  referees,
  setReferees,
  onFormationChange, // 편집 중인 포메이션이 바뀌면 ID(없으면 null)를 알립니다.
}) => {
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [newFormationName, setNewFormationName] = useState('');
  const [newMatch, setNewMatch] = useState(EMPTY_MATCH); // 저장 창에서 입력 중인 경기 정보
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);
  const [savedFormations, setSavedFormations] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [editingFormationId, setEditingFormationId] = useState(null);
  const [currentFormationName, setCurrentFormationName] = useState(null);
  const [currentMatch, setCurrentMatch] = useState(EMPTY_MATCH); // 저장된 경기 정보
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingFormation, setIsLoadingFormation] = useState(false);

  const handleLoad = useCallback(async () => {
    setLoadError(null);
    try {
      const response = await api.getFormationList(teamId);
      setSavedFormations(response.data);
      setIsLoadModalOpen(true);
    } catch (error) {
      const errorMessage = '포메이션 목록을 불러오는 데 실패했습니다.';
      setLoadError(errorMessage);
      toast.error(errorMessage);
      console.error(error);
    }
  }, [api, teamId]);

  const handleSave = async () => {
    let hasContent = false;
    for (const quarterNum in formationsByQuarter) {
      const formation = formationsByQuarter[quarterNum];
      const isQuarterStarted = formation.some((player) => player.dbPlayerId !== null);
      if (isQuarterStarted) {
        hasContent = true;
        const isComplete = formation.every((player) => player.dbPlayerId !== null);
        if (!isComplete) {
          toast.error(`저장할 수 없습니다: ${quarterNum}쿼터의 모든 포지션에 선수를 할당해 주세요.`);
          return;
        }
      }
    }
    if (!hasContent) {
      toast.error('저장할 내용이 없습니다. 최소 한 명 이상의 선수를 배치해 주세요.');
      return;
    }
    // 불러오거나 저장한 포메이션이면 기존 이름과 경기 정보를 미리 채워 둡니다.
    setNewFormationName(currentFormationName || '');
    setNewMatch(currentMatch);
    setIsSaveModalOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!newFormationName.trim()) {
      toast.error('포메이션 이름을 입력해 주세요.');
      return;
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
    } catch (error) {
      // 개수 제한을 넘으면 서버가 이유를 알려 줍니다.
      toast.error(error.response?.data?.message || '포메이션 처리(저장/수정)에 실패했습니다.');
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteFormation = (formationId, formationName) => {
    setConfirmDialog({
      isOpen: true,
      title: '포메이션 삭제',
      message: `포메이션 "${formationName}"을(를) 정말로 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`,
      onConfirm: async () => {
        try {
          await api.deleteFormation(formationId);
          // 편집 중이던 포메이션을 삭제했다면, 다음 저장은 새로 저장되도록 연결을 끊습니다.
          if (formationId === editingFormationId) {
            resetFormationName();
            markAsUnsaved();
          }
          toast.success(`포메이션 "${formationName}"이(가) 성공적으로 삭제되었습니다.`);
          handleLoad();
        } catch (error) {
          toast.error('포메이션 삭제에 실패했습니다.');
          console.error(error);
        }
      },
      confirmText: '삭제',
      cancelText: '취소',
    });
  };

  // 저장된 포메이션을 경기장에 엽니다. 성공하면 이름을, 실패하면 null을 돌려줍니다.
  const openFormation = useCallback(
    async (formationId) => {
      setIsLoadingFormation(true);
      try {
        const response = await api.getFormationDetail(formationId);
        const detailedFormation = response.data;
        const loadedReferees = { 1: '', 2: '', 3: '', 4: '', ...detailedFormation.referees };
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

  const handleSelectFormation = (formation) => {
    const load = async () => {
      const loadedName = await openFormation(formation.formationId);
      if (loadedName) toast.success(`포메이션 "${loadedName}"이(가) 경기장에 적용되었습니다.`);
    };

    setIsLoadModalOpen(false);
    if (isDirty) {
      setConfirmDialog({
        isOpen: true,
        title: '포메이션 불러오기',
        message: `"${formation.name}"을(를) 불러오면 현재 변경사항이 손실됩니다.\n계속 진행하시겠습니까?`,
        onConfirm: load,
        confirmText: '계속',
        cancelText: '취소',
      });
    } else {
      load();
    }
  };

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
    isLoadModalOpen,
    setIsLoadModalOpen,
    savedFormations,
    loadError,
    setLoadError,
    editingFormationId,
    currentFormationName,
    currentMatch,
    handleLoad,
    isLoadingFormation,
    isProcessing,
    handleSave,
    handleConfirmSave,
    handleDeleteFormation,
    handleSelectFormation,
    openFormation,
    resetFormationName,
  };
};
