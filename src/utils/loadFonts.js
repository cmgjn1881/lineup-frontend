// 첫 화면이 느려지지 않도록 글꼴을 따로 불러옵니다. 실패하면 기기의 기본 글꼴로 보입니다.
export const loadFonts = () => {
  import('../fonts.css').catch(() => {});
};
