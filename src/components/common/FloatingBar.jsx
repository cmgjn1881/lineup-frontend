import React from 'react';

// 화면 아래에 떠 있는 버튼 자리. 넓은 화면에서도 본문 너비 안에 두고, 버튼 밖은 뒤의 목록이 눌립니다.
const FloatingBar = ({ children }) => (
  <div className="fixed inset-x-0 bottom-5 z-10 md:max-w-md md:mx-auto px-4.5 flex justify-end pointer-events-none *:pointer-events-auto *:shadow-[0_6px_20px_rgba(0,0,0,0.5)]">
    {children}
  </div>
);

export default FloatingBar;
