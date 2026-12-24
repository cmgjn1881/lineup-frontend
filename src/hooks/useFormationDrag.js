// src/hooks/useFormationDrag.js

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
// 💡 constants는 FormationPage와 동일한 경로에서 import해야 합니다.
import { SLOT_ZONES_BOUNDS, findZoneKeyByCoordinates, POSITIONS, DEFAULT_PLAYERS } from '../utils/formationConstants';

// 🔑 [도우미 함수] 초기 포메이션 데이터 준비
const calculateInitialFormation = () => {
  return DEFAULT_PLAYERS.map((player, index) => {
    const [y, x] = POSITIONS[player.posKey];
    return {
      ...player,
      id: index + 1,
      dbPlayerId: null, // DB 선수가 할당되면 여기에 실제 ID를 저장
      x: x, // 초기 X 좌표 (%)
      y: y, // 초기 Y 좌표 (%)
    };
  });
};

const ICON_SIZE_PX = 64;
const POSITION_TEXT_OFFSET_PX = 12;
const DRAG_THRESHOLD_PX = 3; // 이 거리보다 많이 움직여야 드래그로 봅니다.
const SWAP_THRESHOLD = 5; // 이 거리(%) 안에 다른 선수가 있으면 자리를 바꿉니다.

// 마우스와 터치 이벤트에서 화면 좌표를 꺼냅니다. (touchend에는 touches가 비어 있습니다.)
const getClientPoint = (event) => {
  const { clientX, clientY } = event.touches?.[0] ?? event.changedTouches?.[0] ?? event;
  return { clientX, clientY };
};

// 화면 좌표를 경기장 좌표(%)로 바꿉니다. 아이콘이 경기장 밖이나 GK 구역으로 나가지 않도록 제한합니다.
const toPitchPosition = ({ clientX, clientY }, pitchElement) => {
  const rect = pitchElement.getBoundingClientRect();
  const halfWidth = (ICON_SIZE_PX / 2 / rect.width) * 100;
  const halfHeight = (ICON_SIZE_PX / 2 / rect.height) * 100;
  const topMargin = ((ICON_SIZE_PX / 2 + POSITION_TEXT_OFFSET_PX) / rect.height) * 100;
  const maxY = SLOT_ZONES_BOUNDS.GK.minY - halfHeight;

  const x = ((clientX - rect.left) / rect.width) * 100;
  const y = ((clientY - rect.top) / rect.height) * 100;
  return {
    x: Math.max(halfWidth, Math.min(100 - halfWidth, x)),
    y: Math.max(topMargin, Math.min(maxY, y)),
  };
};

// 저장 여부 비교용 스냅샷을 만듭니다.
// 쿼터 탭을 눌러 보기만 해도 기본 포메이션이 생성되므로, 기본 상태 그대로인 쿼터는 제외합니다.
const serializeQuarter = (formation) => JSON.stringify(formation.map((p) => [p.dbPlayerId, p.x, p.y]));
const DEFAULT_QUARTER = serializeQuarter(calculateInitialFormation());

const createSnapshot = (formationsByQuarter, referees) =>
  JSON.stringify({
    quarters: Object.entries(formationsByQuarter)
      .map(([quarter, formation]) => [quarter, serializeQuarter(formation)])
      .filter(([, serialized]) => serialized !== DEFAULT_QUARTER),
    referees: [1, 2, 3, 4].map((quarter) => (referees[quarter] || '').trim()),
  });

const EMPTY_SNAPSHOT = createSnapshot({}, {});

export const useFormationDrag = (referees) => {
  // 1. 상태 및 Ref 정의
  const [initialFormation] = useState(calculateInitialFormation);
  const [formationsByQuarter, setFormationsByQuarter] = useState({
    1: calculateInitialFormation(),
  });
  const [activeQuarter, setActiveQuarter] = useState(1);
  const [draggingId, setDraggingId] = useState(null);
  const [activeSlot, setActiveSlot] = useState(null);
  const [pitchRef, setPitchRef] = useState(null);
  // 마지막으로 저장하거나 불러온 상태
  const [savedSnapshot, setSavedSnapshot] = useState(EMPTY_SNAPSHOT);

  const draggingIdRef = useRef(null);
  const isDraggingRef = useRef(false);
  const startPositionRef = useRef(null);
  const formationRef = useRef([]);

  const currentSnapshot = useMemo(
    () => createSnapshot(formationsByQuarter, referees),
    [formationsByQuarter, referees]
  );
  const isDirty = currentSnapshot !== savedSnapshot;

  // 현재 상태를 '저장됨'으로 표시합니다.
  const markAsSaved = useCallback(() => {
    setSavedSnapshot(currentSnapshot);
  }, [currentSnapshot]);

  // 저장본이 삭제된 경우처럼, 현재 상태를 '저장된 적 없음'으로 표시합니다.
  const markAsUnsaved = useCallback(() => {
    setSavedSnapshot(EMPTY_SNAPSHOT);
  }, []);

  // ⭐️ [개선 제안] 쿼터 변경 및 자동 생성 로직
  const handleQuarterChange = useCallback((quarter) => {
    setFormationsByQuarter((prev) => {
      // 만약 클릭한 쿼터에 아직 포메이션 데이터가 없다면,
      // 초기 포메이션을 생성하여 추가합니다.
      if (!prev[quarter]) {
        return { ...prev, [quarter]: calculateInitialFormation() };
      }
      return prev; // 이미 데이터가 있으면 상태를 변경하지 않습니다.
    });
    setActiveQuarter(quarter); // 활성 쿼터를 변경합니다.
  }, []);

  useEffect(() => {
    formationRef.current = formationsByQuarter[activeQuarter] || [];
  }, [formationsByQuarter, activeQuarter]);

  // [핵심 추가] 외부에서 포메이션 데이터를 받아 상태를 업데이트하는 함수
  const loadFormation = useCallback(
    (loadedPlacements, allPlayers, loadedReferees) => {
      // 1. 쿼터별로 그룹화할 객체 초기화
      const newFormationsByQuarter = {};

      // 2. 서버에서 받은 placements 배열을 순회
      loadedPlacements.forEach((p) => {
        const quarter = p.quarter; // 백엔드 데이터의 quarter 필드 사용
        const playerInfo = allPlayers.find((player) => player.id === p.playerId);

        // 3. 해당 쿼터의 배열이 없으면 새로 생성
        if (!newFormationsByQuarter[quarter]) {
          newFormationsByQuarter[quarter] = [];
        }

        // [수정] 서버 좌표(0-1000)를 경기장 좌표(0-100)로 먼저 변환합니다.
        const newX = p.coordX / 10;
        const newY = p.coordY / 10;

        // [수정] 서버 데이터(p)와 선수 정보(playerInfo)를 조합하여 상태 객체를 만듭니다.
        const positionKey = findZoneKeyByCoordinates(newX, newY); // 변환된 좌표로 포지션을 찾습니다.
        newFormationsByQuarter[quarter].push({
          id: newFormationsByQuarter[quarter].length + 1,
          dbPlayerId: p.playerId,
          name: p.playerName || playerInfo?.name || 'Unknown',
          backNumber: p.playerBackNumber || playerInfo?.backNumber,
          position: positionKey,
          posKey: positionKey,
          x: newX,
          y: newY,
        });
      });

      // 5. 그룹화된 객체로 상태 업데이트
      setFormationsByQuarter(newFormationsByQuarter);

      // 불러온 상태를 저장된 상태로 기록하여, 이후 변경 사항만 감지합니다.
      setSavedSnapshot(createSnapshot(newFormationsByQuarter, loadedReferees));

      // 6. 불러온 후 첫 번째 쿼터를 활성화
      const firstQuarter = Object.keys(newFormationsByQuarter)[0] || 1;
      setActiveQuarter(parseInt(firstQuarter));
    },
    []
  );

  // 2. 💡 [추가] 슬롯 클릭 및 배정 핸들러
  const handleSlotClick = useCallback((id, posKey) => {
    if (isDraggingRef.current) {
      return;
    }

    if (id === null) {
      setActiveSlot(null);
      return;
    }

    setActiveSlot((prev) => (prev?.id === id ? null : { id, posKey }));
  }, []);

  // 드래그 직후 발생하는 click 이벤트를 실제 클릭과 구분할 때 사용합니다.
  const isDragClick = useCallback(() => isDraggingRef.current, []);

  const handleAssignPlayer = useCallback(
    (slotId, player) => {
      setFormationsByQuarter((prevFormation) => ({
        ...prevFormation,
        [activeQuarter]: prevFormation[activeQuarter].map((p) =>
          p.id === slotId
            ? {
                ...p,
                dbPlayerId: player.id || null,
                name: player.name || 'PLAYER',
                backNumber: player.backNumber || player.number || '+',
                //position: player.position, // 포지션은 변경하지 않음
                posKey: p.posKey,
              }
            : p
        ),
      }));
      setActiveSlot(null); // 배정 후 모달 닫기
    },
    [activeQuarter]
  );

  // [추가] 선수 위치 교환 로직 (handlePlayerSwap)
  const handlePlayerSwap = useCallback(
    (draggedPlayerId, targetPlayerId, targetPosKey, originalPosKey, draggedPlayerInitialPos) => {
      setFormationsByQuarter((prev) => {
        const formationToUpdate = prev[activeQuarter];
        if (!formationToUpdate) return prev; // 안전장치

        const draggedPlayer = formationToUpdate.find((p) => p.id === draggedPlayerId);
        const targetPlayer = formationToUpdate.find((p) => p.id === targetPlayerId);

        // [핵심 안전성 체크] 유효성 검사
        if (!draggedPlayer || !targetPlayer || !targetPosKey || !originalPosKey || typeof targetPlayer.x !== 'number') {
          return prev;
        }

        const newFormation = formationToUpdate.map((player) => {
          if (player.id === draggedPlayerId) {
            return {
              ...player,
              x: targetPlayer.x,
              y: targetPlayer.y,
              position: targetPosKey,
              posKey: targetPosKey,
            };
          }
          if (player.id === targetPlayerId) {
            const origZone = SLOT_ZONES_BOUNDS[originalPosKey]; // SLOT_ZONES_BOUNDS 참조

            if (!origZone) return player;

            return {
              ...player,
              x: draggedPlayerInitialPos.x,
              y: draggedPlayerInitialPos.y,
              position: originalPosKey,
              posKey: originalPosKey,
            };
          }
          return player;
        });
        return { ...prev, [activeQuarter]: newFormation };
      });
    },
    [activeQuarter]
  );

  // 현재 쿼터에서 선수 한 명의 정보만 바꿉니다.
  const updatePlayer = useCallback(
    (id, changes) => {
      setFormationsByQuarter((prev) => {
        if (!prev[activeQuarter]) return prev;
        return {
          ...prev,
          [activeQuarter]: prev[activeQuarter].map((player) => (player.id === id ? { ...player, ...changes } : player)),
        };
      });
    },
    [activeQuarter]
  );

  // [핵심] 마우스 이동 감지 핸들러 (handleMouseMove)
  const handleMouseMove = useCallback(
    (e) => {
      const currentDraggingId = draggingIdRef.current;
      if (!currentDraggingId || !pitchRef) return;

      // [핵심 수정] 드래그 중 스크롤 방지 로직 강화
      // 이벤트가 취소 가능할 때만 preventDefault를 호출하여 오류를 방지하고, 스크롤을 확실하게 막습니다.
      if (e.cancelable) {
        e.preventDefault();
      }

      const point = getClientPoint(e);

      // [추가] 드래그 임계값(threshold) 로직
      // 사용자가 선수를 잡고 일정 거리 이상 움직였을 때만 드래그로 간주합니다.
      if (!isDraggingRef.current) {
        const startPos = startPositionRef.current;
        if (startPos) {
          const dx = Math.abs(point.clientX - startPos.clientX);
          const dy = Math.abs(point.clientY - startPos.clientY);
          if (dx > DRAG_THRESHOLD_PX || dy > DRAG_THRESHOLD_PX) {
            isDraggingRef.current = true;
          } else {
            // 임계값 미만이면 아무것도 하지 않음 (스크롤 허용)
            return;
          }
        }
      }

      updatePlayer(currentDraggingId, toPitchPosition(point, pitchRef));
    },
    [pitchRef, updatePlayer]
  );

  // [핵심] 드래그 종료/드롭 처리 핸들러 (handleMouseUp)
  const handleMouseUp = useCallback(
    (event) => {
      const finalDraggingId = draggingIdRef.current;
      const initialPosition = startPositionRef.current;
      const wasDragging = isDraggingRef.current;

      // 1. 드래그 종료 상태 업데이트 (클린업 시작)
      setDraggingId(null);
      draggingIdRef.current = null;
      startPositionRef.current = null;

      // [핵심 수정] isDraggingRef.current를 즉시 false로 바꾸면, 뒤이어 발생하는 click 이벤트에서
      // 드래그 여부를 판단할 수 없습니다. setTimeout으로 초기화를 지연시켜 이 문제를 해결합니다.
      setTimeout(() => {
        isDraggingRef.current = false;
      }, 0);

      // 2. [필수] 전역 이벤트 리스너 제거
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);

      // 드래그가 아닌 단순 클릭/탭이면 위치를 바꾸지 않습니다.
      if (!wasDragging) return;

      if (!finalDraggingId || !initialPosition) return;

      // 3. 드롭 위치와 구역 계산
      const drop = toPitchPosition(getClientPoint(event), pitchRef);
      const targetPosKey = findZoneKeyByCoordinates(drop.x, drop.y);
      const originalPosKey = findZoneKeyByCoordinates(initialPosition.x, initialPosition.y);
      const returnToStart = () => updatePlayer(finalDraggingId, { x: initialPosition.x, y: initialPosition.y });

      // 구역 밖에 놓으면 원래 위치로 되돌립니다.
      if (!targetPosKey) {
        returnToStart();
        return;
      }

      const otherPlayers = formationRef.current.filter((player) => player.id !== finalDraggingId);

      // 4. 다른 선수 아이콘 위에 놓으면 자리를 바꿉니다.
      const overlappingPlayer = otherPlayers.find(
        (player) =>
          player.position !== 'GK' &&
          Math.abs(player.x - drop.x) < SWAP_THRESHOLD &&
          Math.abs(player.y - drop.y) < SWAP_THRESHOLD
      );
      if (overlappingPlayer && originalPosKey) {
        handlePlayerSwap(finalDraggingId, overlappingPlayer.id, targetPosKey, originalPosKey, initialPosition);
        return;
      }

      // 5. 구역에 이미 선수가 있으면 자리를 바꾸고, 비어 있으면 그 위치로 옮깁니다.
      const occupyingPlayer = otherPlayers.find((player) => player.posKey === targetPosKey);
      if (!occupyingPlayer) {
        updatePlayer(finalDraggingId, { ...drop, position: targetPosKey, posKey: targetPosKey });
      } else if (occupyingPlayer.position === 'GK') {
        returnToStart();
      } else {
        handlePlayerSwap(finalDraggingId, occupyingPlayer.id, targetPosKey, originalPosKey, initialPosition);
      }
    },
    [handleMouseMove, pitchRef, handlePlayerSwap, updatePlayer]
  );

  // [핵심] 드래그 시작 핸들러 (handleMouseDown)
  const handleMouseDown = useCallback(
    (e, id) => {
      const playerToDrag = formationRef.current.find((p) => p.id === id);
      if (!playerToDrag || playerToDrag.position === 'GK') return;

      // 드래그 시작 시점의 화면 좌표(clientX, clientY)도 함께 저장합니다.
      startPositionRef.current = {
        x: playerToDrag.x,
        y: playerToDrag.y,
        ...getClientPoint(e),
      };

      setDraggingId(id);
      draggingIdRef.current = id;

      // 리스너 등록
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
    },
    [handleMouseMove, handleMouseUp]
  );

  // [클린업] 컴포넌트 언마운트 시 전역 이벤트 리스너 정리
  useEffect(() => {
    const handleMove = handleMouseMove;
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('touchmove', handleMove);
    };
  }, [handleMouseMove]);

  // [리셋 함수] 초기 포메이션 상태로 되돌립니다.
  const resetFormation = useCallback(() => {
    setFormationsByQuarter({ 1: initialFormation }); // 1쿼터만 있는 초기 객체로 리셋
    setActiveQuarter(1); // 활성 쿼터도 1로 리셋
    setSavedSnapshot(EMPTY_SNAPSHOT);
  }, [initialFormation]);

  return {
    formationsByQuarter,
    activeQuarter,
    setActiveQuarter: handleQuarterChange,
    draggingId,
    pitchRef,
    activeSlot,
    setPitchRef,
    handleMouseDown,
    resetFormation,
    handleSlotClick,
    isDragClick,
    handleAssignPlayer,
    isDirty,
    loadFormation,
    markAsSaved,
    markAsUnsaved,
  };
};
