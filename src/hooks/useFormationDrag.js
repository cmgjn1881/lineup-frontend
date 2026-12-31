// src/hooks/useFormationDrag.js

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  SLOT_ZONES_BOUNDS,
  calculateInitialFormation,
  fillMissingSlots,
  findZoneKeyByCoordinates,
} from '../utils/formationConstants';
import { QUARTERS } from '../utils/quarters';
import { applyShape } from '../utils/shapes';

const DRAG_THRESHOLD_PX = 3; // 이 거리보다 많이 움직여야 드래그로 봅니다.
const DRAG_BOTTOM_LIMIT = 87; // 필드 선수의 유니폼은 이 높이(%) 아래로 내려가지 않습니다. (골키퍼 자리)
const SWAP_THRESHOLD = 5; // 이 거리(%) 안에 다른 선수가 있으면 자리를 바꿉니다.

const findTouch = (touches, id) => [...(touches ?? [])].find(({ identifier }) => identifier === id);

// 마우스와 터치 이벤트에서 화면 좌표를 꺼냅니다. 터치는 선수를 끄는 손가락(touchId)의 좌표입니다. (손을 떼면 changedTouches에만 있습니다.)
const getClientPoint = (event, touchId) => {
  const { clientX, clientY } = findTouch(event.touches, touchId) ?? findTouch(event.changedTouches, touchId) ?? event;
  return { clientX, clientY };
};

// 화면 좌표를 경기장 좌표(%)로 바꿉니다. 아이콘이 경기장 밖이나 GK 구역으로 나가지 않도록 제한합니다.
const toPitchPosition = ({ clientX, clientY }, pitchElement) => {
  const rect = pitchElement.getBoundingClientRect();
  const { offsetWidth, offsetHeight } = pitchElement.querySelector('[data-player-icon]'); // 화면 높이에 따라 다릅니다.
  const halfWidth = (offsetWidth / 2 / rect.width) * 100;
  const halfHeight = (offsetWidth / 2 / rect.height) * 100;
  const topMargin = ((offsetHeight / 2 + 2) / rect.height) * 100;
  const maxY = DRAG_BOTTOM_LIMIT - halfHeight;

  const x = ((clientX - rect.left) / rect.width) * 100;
  const y = ((clientY - rect.top) / rect.height) * 100;
  return {
    x: Math.max(halfWidth, Math.min(100 - halfWidth, x)),
    y: Math.max(topMargin, Math.min(maxY, y)),
  };
};

// 끌던 선수를 drop에 놓으면 어떻게 되는지 정합니다. 끄는 동안의 표시와 놓았을 때의 결과가 같도록 함께 씁니다.
// targetPosKey(놓으면 서게 될 구역)가 없으면 제자리로 돌아가고, swapWith가 있으면 그 선수와 자리를 바꿉니다.
const resolveDrop = (formation, draggedId, start, drop) => {
  const targetPosKey = findZoneKeyByCoordinates(drop.x, drop.y);
  const originalPosKey = findZoneKeyByCoordinates(start.x, start.y);

  const otherPlayers = formation.filter((player) => player.id !== draggedId);

  // 다른 선수 아이콘 위에 놓으면 자리를 바꿉니다.
  const overlappingPlayer = otherPlayers.find(
    (player) =>
      player.posKey !== 'GK' &&
      Math.abs(player.x - drop.x) < SWAP_THRESHOLD &&
      Math.abs(player.y - drop.y) < SWAP_THRESHOLD
  );
  if (overlappingPlayer) {
    // 구역의 경계에서는 놓은 곳과 그 선수가 서 있는 구역이 다를 수 있습니다. 그 선수의 위치로 가므로 그 구역을 씁니다.
    return { targetPosKey: overlappingPlayer.posKey, originalPosKey, swapWith: overlappingPlayer };
  }

  // 구역에 이미 선수가 있으면 자리를 바꾸고, 비어 있으면 그 위치로 옮깁니다.
  const occupyingPlayer = otherPlayers.find((player) => player.posKey === targetPosKey);
  if (!occupyingPlayer) return { targetPosKey };
  if (occupyingPlayer.posKey === 'GK') return {};
  return { targetPosKey, originalPosKey, swapWith: occupyingPlayer };
};

const hasSamePositions = (a, b) =>
  a.length === b.length && a.every((slot, i) => slot.id === b[i].id && slot.x === b[i].x && slot.y === b[i].y);

// 저장 여부 비교용 스냅샷을 만듭니다.
// 쿼터 탭을 눌러 보기만 해도 기본 포메이션이 생성되므로, 기본 상태 그대로인 쿼터는 제외합니다.
const serializeQuarter = (formation) => JSON.stringify(formation.map((p) => [p.dbPlayerId, p.x, p.y]));
const DEFAULT_QUARTER = serializeQuarter(calculateInitialFormation());

const createSnapshot = (formationsByQuarter, referees) =>
  JSON.stringify({
    quarters: Object.entries(formationsByQuarter)
      .map(([quarter, formation]) => [quarter, serializeQuarter(formation)])
      .filter(([, serialized]) => serialized !== DEFAULT_QUARTER),
    referees: QUARTERS.map((quarter) => (referees[quarter] || '').trim()),
  });

const EMPTY_SNAPSHOT = createSnapshot({}, {});

export const useFormationDrag = (referees) => {
  const [formationsByQuarter, setFormationsByQuarter] = useState({
    1: calculateInitialFormation(),
  });
  const [activeQuarter, setActiveQuarter] = useState(1);
  const [draggingId, setDraggingId] = useState(null);
  const [swapTargetId, setSwapTargetId] = useState(null); // 지금 놓으면 끌던 선수와 자리가 바뀔 선수
  const [dropPosKey, setDropPosKey] = useState(null); // 지금 놓으면 끌던 선수가 서게 될 구역
  const [pitchRef, setPitchRef] = useState(null);
  // 마지막으로 저장하거나 불러온 상태
  const [savedSnapshot, setSavedSnapshot] = useState(EMPTY_SNAPSHOT);

  // 마지막으로 바꾼 대형 { quarter, name, before, after }. 그 뒤에 선수를 옮기지 않았을 때만 되돌릴 수 있습니다.
  const [lastShapeChange, setLastShapeChange] = useState(null);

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

  // 쿼터를 바꿉니다. 처음 여는 쿼터이면 기본 배치를 만듭니다.
  const handleQuarterChange = useCallback((quarter) => {
    setFormationsByQuarter((prev) => {
      if (!prev[quarter]) {
        return { ...prev, [quarter]: calculateInitialFormation() };
      }
      return prev;
    });
    setActiveQuarter(quarter);
  }, []);

  useEffect(() => {
    formationRef.current = formationsByQuarter[activeQuarter] || [];
  }, [formationsByQuarter, activeQuarter]);

  // 서버에 저장된 배치를 경기장에 엽니다.
  const loadFormation = useCallback(
    (loadedPlacements, allPlayers, loadedReferees) => {
      const newFormationsByQuarter = {};

      loadedPlacements.forEach((p) => {
        const { quarter } = p;
        const playerInfo = allPlayers.find((player) => player.id === p.playerId);

        if (!newFormationsByQuarter[quarter]) {
          newFormationsByQuarter[quarter] = [];
        }

        // 서버 좌표(0-1000)를 경기장 좌표(0-100)로 바꿉니다.
        const newX = p.coordX / 10;
        const newY = p.coordY / 10;

        newFormationsByQuarter[quarter].push({
          id: newFormationsByQuarter[quarter].length + 1,
          dbPlayerId: p.playerId,
          name: p.playerName || playerInfo?.name || 'Unknown',
          backNumber: p.playerBackNumber || playerInfo?.backNumber,
          guest: p.playerGuest ?? playerInfo?.guest ?? false,
          posKey: findZoneKeyByCoordinates(newX, newY),
          x: newX,
          y: newY,
        });
      });

      // 배정했던 선수를 삭제하면 서버의 배치에서도 빠지므로, 다른 선수를 넣을 수 있게 빈 자리로 채웁니다.
      Object.entries(newFormationsByQuarter).forEach(([quarter, formation]) => {
        newFormationsByQuarter[quarter] = fillMissingSlots(formation);
      });
      const firstQuarter = Number(Object.keys(newFormationsByQuarter)[0] ?? 1);
      newFormationsByQuarter[firstQuarter] ??= calculateInitialFormation(); // 모든 선수가 삭제된 라인업

      setFormationsByQuarter(newFormationsByQuarter);

      // 불러온 상태를 저장된 상태로 기록하여, 이후 변경 사항만 감지합니다.
      setSavedSnapshot(createSnapshot(newFormationsByQuarter, loadedReferees));

      // 저장된 첫 쿼터부터 보여줍니다.
      setActiveQuarter(firstQuarter);
    },
    []
  );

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
                backNumber: player.guest ? undefined : player.backNumber || '+',
                guest: !!player.guest,
              }
            : p
        ),
      }));
    },
    [activeQuarter]
  );

  // 끌던 선수와 놓은 자리의 선수를 서로 바꿉니다.
  const handlePlayerSwap = useCallback(
    (draggedPlayerId, targetPlayerId, targetPosKey, originalPosKey, draggedPlayerInitialPos) => {
      setFormationsByQuarter((prev) => {
        const formationToUpdate = prev[activeQuarter];
        if (!formationToUpdate) return prev;

        const draggedPlayer = formationToUpdate.find((p) => p.id === draggedPlayerId);
        const targetPlayer = formationToUpdate.find((p) => p.id === targetPlayerId);

        if (!draggedPlayer || !targetPlayer || !targetPosKey || !originalPosKey || typeof targetPlayer.x !== 'number') {
          return prev;
        }

        const newFormation = formationToUpdate.map((player) => {
          if (player.id === draggedPlayerId) {
            return {
              ...player,
              x: targetPlayer.x,
              y: targetPlayer.y,
              posKey: targetPosKey,
            };
          }
          if (player.id === targetPlayerId) {
            const origZone = SLOT_ZONES_BOUNDS[originalPosKey];

            if (!origZone) return player;

            return {
              ...player,
              x: draggedPlayerInitialPos.x,
              y: draggedPlayerInitialPos.y,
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

  const handleMouseMove = useCallback(
    (e) => {
      const currentDraggingId = draggingIdRef.current;
      if (!currentDraggingId || !pitchRef) return;

      // 끄는 동안 화면이 스크롤되지 않게 합니다.
      if (e.cancelable) {
        e.preventDefault();
      }

      const point = getClientPoint(e, startPositionRef.current?.touchId);

      // 일정 거리 이상 움직였을 때만 드래그로 봅니다.
      if (!isDraggingRef.current) {
        const startPos = startPositionRef.current;
        if (startPos) {
          const dx = Math.abs(point.clientX - startPos.clientX);
          const dy = Math.abs(point.clientY - startPos.clientY);
          if (dx > DRAG_THRESHOLD_PX || dy > DRAG_THRESHOLD_PX) {
            isDraggingRef.current = true;
          } else {
            return;
          }
        }
      }

      const position = toPitchPosition(point, pitchRef);
      const { targetPosKey, swapWith } = resolveDrop(
        formationRef.current,
        currentDraggingId,
        startPositionRef.current,
        position
      );
      setDropPosKey(targetPosKey ?? null);
      setSwapTargetId(swapWith?.id ?? null);
      updatePlayer(currentDraggingId, position);
    },
    [pitchRef, updatePlayer]
  );

  // 드래그를 마치면 놓은 위치에 따라 옮기거나, 자리를 바꾸거나, 되돌립니다.
  const handleMouseUp = useCallback(
    (event) => {
      const finalDraggingId = draggingIdRef.current;
      const initialPosition = startPositionRef.current;
      const wasDragging = isDraggingRef.current;

      // 다른 손가락을 뗀 것이면 계속 끕니다.
      if (findTouch(event.touches, initialPosition?.touchId)) return;

      setDraggingId(null);
      setSwapTargetId(null);
      setDropPosKey(null);
      draggingIdRef.current = null;
      startPositionRef.current = null;

      // 뒤이어 발생하는 click에서 드래그였는지 알 수 있도록(isDragClick) 조금 늦게 초기화합니다.
      setTimeout(() => {
        isDraggingRef.current = false;
      }, 0);

      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
      window.removeEventListener('touchcancel', handleMouseUp);

      // 드래그가 아닌 단순 클릭/탭이면 위치를 바꾸지 않습니다.
      if (!wasDragging) return;

      if (!finalDraggingId || !initialPosition) return;

      const returnToStart = () => updatePlayer(finalDraggingId, { x: initialPosition.x, y: initialPosition.y });

      // 전화가 오는 등 터치가 중간에 취소되면 놓은 것이 아니므로 원래 위치로 되돌립니다.
      if (event.type === 'touchcancel') {
        returnToStart();
        return;
      }

      const drop = toPitchPosition(getClientPoint(event, initialPosition.touchId), pitchRef);
      const { targetPosKey, originalPosKey, swapWith } = resolveDrop(
        formationRef.current,
        finalDraggingId,
        initialPosition,
        drop
      );

      if (!targetPosKey) returnToStart();
      else if (swapWith) handlePlayerSwap(finalDraggingId, swapWith.id, targetPosKey, originalPosKey, initialPosition);
      else updatePlayer(finalDraggingId, { ...drop, posKey: targetPosKey });
    },
    [handleMouseMove, pitchRef, handlePlayerSwap, updatePlayer]
  );

  const handleMouseDown = useCallback(
    (e, id) => {
      if (draggingIdRef.current) return; // 한 번에 한 명만 끕니다.
      const playerToDrag = formationRef.current.find((p) => p.id === id);
      if (!playerToDrag || playerToDrag.posKey === 'GK') return;

      // 드래그 시작 시점의 화면 좌표(clientX, clientY)도 함께 저장합니다.
      const touchId = e.changedTouches?.[0].identifier;
      startPositionRef.current = {
        x: playerToDrag.x,
        y: playerToDrag.y,
        touchId,
        ...getClientPoint(e, touchId),
      };

      setDraggingId(id);
      draggingIdRef.current = id;

      // 손가락이나 마우스가 선수 밖으로 나가도 따라오도록 window에서 듣습니다.
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
      window.addEventListener('touchcancel', handleMouseUp);
    },
    [handleMouseMove, handleMouseUp]
  );

  // 끌던 중에 화면을 떠나면 더 듣지 않습니다.
  useEffect(() => {
    const handleMove = handleMouseMove;
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('touchmove', handleMove);
    };
  }, [handleMouseMove]);

  // 현재 쿼터의 선수들을 대형에 맞춰 옮깁니다.
  const changeShape = (shape) => {
    const before = formationsByQuarter[activeQuarter];
    const after = applyShape(before, shape);
    if (hasSamePositions(before, after)) return;
    setFormationsByQuarter((prev) => ({ ...prev, [activeQuarter]: after }));
    setLastShapeChange({ quarter: activeQuarter, name: shape.name, before, after });
  };

  const isShapeUndoable =
    lastShapeChange?.quarter === activeQuarter &&
    hasSamePositions(formationsByQuarter[activeQuarter], lastShapeChange.after);

  // 위치만 되돌립니다. 대형을 바꾼 뒤에 배정한 선수는 그대로입니다.
  const undoShapeChange = () => {
    setFormationsByQuarter((prev) => ({
      ...prev,
      [activeQuarter]: prev[activeQuarter].map((slot, i) => {
        const { x, y, posKey } = lastShapeChange.before[i];
        return { ...slot, x, y, posKey };
      }),
    }));
    setLastShapeChange(null);
  };

  // 1쿼터의 기본 배치만 있는 처음 상태로 되돌립니다.
  const resetFormation = useCallback(() => {
    setFormationsByQuarter({ 1: calculateInitialFormation() });
    setActiveQuarter(1);
    setSavedSnapshot(EMPTY_SNAPSHOT);
    setLastShapeChange(null);
  }, []);

  return {
    formationsByQuarter,
    activeQuarter,
    setActiveQuarter: handleQuarterChange,
    draggingId,
    swapTargetId,
    dropPosKey,
    setPitchRef,
    handleMouseDown,
    changeShape,
    changedShapeName: isShapeUndoable ? lastShapeChange.name : null,
    undoShapeChange,
    resetFormation,
    isDragClick,
    handleAssignPlayer,
    isDirty,
    loadFormation,
    markAsSaved,
  };
};
