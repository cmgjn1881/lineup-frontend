import React from 'react';
import mascot from '../assets/mascot.svg';

// 앱을 여는 동안의 화면. index.html에 있는 첫 화면과 같은 모양이며, 스타일도 index.html의 .splash를 함께 씁니다.
// children에는 아래쪽에 보여줄 안내를 넣습니다.
const Splash = ({ children }) => (
  <div className="splash">
    <span className="splash-mascot">
      <img src={mascot} alt="" />
    </span>
    squad builder
    {children}
  </div>
);

export default Splash;
