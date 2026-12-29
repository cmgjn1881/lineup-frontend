import { googleLogin } from './googleLogin';
import { kakaoLogin } from './kakaoLogin';

// 로그인 수단. 화면에는 이 순서대로 표시합니다.
export const SOCIAL_PROVIDERS = { kakao: kakaoLogin, google: googleLogin };
