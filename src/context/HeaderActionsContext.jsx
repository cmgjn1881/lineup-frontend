/* eslint-disable react-refresh/only-export-components */

import React, { createContext, useState, useContext, useMemo } from 'react';

const HeaderActionsContext = createContext();

// 페이지에서 헤더 오른쪽 버튼(actions)과 가운데 제목(title)을 바꿀 때 사용합니다.
export const useHeaderActions = () => useContext(HeaderActionsContext);

const HeaderActionsProvider = ({ children }) => {
  const [actions, setActions] = useState(null);
  const [title, setTitle] = useState(null);

  const value = useMemo(() => ({ actions, setActions, title, setTitle }), [actions, title]);

  return <HeaderActionsContext.Provider value={value}>{children}</HeaderActionsContext.Provider>;
};

export default HeaderActionsProvider;
