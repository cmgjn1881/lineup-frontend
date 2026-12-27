// src/components/ScrollToTop.jsx

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// 화면을 옮기면 맨 위부터 보여줍니다. 스크롤되는 영역은 window가 아니라 targetRef의 요소입니다.
const ScrollToTop = ({ targetRef }) => {
  const { pathname } = useLocation();

  useEffect(() => {
    targetRef.current?.scrollTo(0, 0);
  }, [pathname, targetRef]);

  return null;
};

export default ScrollToTop;
