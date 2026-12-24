import PageLoadError from '../components/PageLoadError';

const RELOAD_KEY = 'formationPageReloadedAt';
const RELOAD_INTERVAL_MS = 10_000;

const importFormationPage = () => import('../pages/FormationPage');

// 화면을 열 때 기다리지 않도록 미리 받아둡니다. 실패해도 실제로 열 때 다시 처리합니다.
export const preloadFormationPage = () => {
  importFormationPage().catch(() => {});
};

// 앱을 켜 둔 사이 새 버전이 배포되면 이전 파일이 사라져 불러오기에 실패할 수 있습니다.
// 이때 한 번 새로고침하여 최신 버전을 받고, 그래도 실패하면 안내 화면을 보여줍니다.
export const loadFormationPage = async () => {
  try {
    return await importFormationPage();
  } catch (error) {
    console.error('포메이션 페이지를 불러오지 못했습니다.', error);

    const reloadedAt = Number(sessionStorage.getItem(RELOAD_KEY));
    if (navigator.onLine && Date.now() - reloadedAt > RELOAD_INTERVAL_MS) {
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      window.location.reload();
      return new Promise(() => {}); // 새로고침될 때까지 로딩 화면을 유지합니다.
    }
    return { default: PageLoadError };
  }
};
