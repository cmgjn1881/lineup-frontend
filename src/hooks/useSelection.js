// src/hooks/useSelection.js

import { useCallback, useState } from 'react';

// 목록에서 여러 개를 골라 한 번에 처리할 때의 선택 상태. 시작하거나 끝내면 고른 것을 모두 비웁니다.
export const useSelection = () => {
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const startSelecting = useCallback(() => {
    setSelectedIds([]);
    setIsSelecting(true);
  }, []);

  const stopSelecting = useCallback(() => {
    setSelectedIds([]);
    setIsSelecting(false);
  }, []);

  const toggleSelected = useCallback(
    (id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((other) => other !== id) : [...prev, id])),
    []
  );

  return { isSelecting, selectedIds, setSelectedIds, startSelecting, stopSelecting, toggleSelected };
};
