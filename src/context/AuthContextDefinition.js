// src/context/AuthContextDefinition.js

import { createContext } from 'react';

// 컴포넌트와 같은 파일에 두면 Fast Refresh가 동작하지 않아 분리합니다. 값은 AuthContext.jsx의 AuthProvider가 채웁니다.
export const AuthContext = createContext(null);
