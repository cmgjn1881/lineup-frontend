import { defineConfig } from '@playwright/test';

const PORT = 4179;
const OUT_DIR = 'node_modules/.cache/e2e-dist';

// 환경 변수는 .env.development를 사용하고, 운영과 같은 방식으로 빌드한 결과물을 테스트합니다.
// API는 테스트에서 가짜 응답으로 대체하므로 백엔드가 필요 없습니다.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 430, height: 900 },
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: `npx vite build --mode development --outDir ${OUT_DIR} --emptyOutDir && npx vite preview --mode development --outDir ${OUT_DIR} --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    // Firebase와 구글 요청도 가짜 응답으로 대체하므로 실제 값을 쓰지 않습니다. (helpers.js의 mockNotices)
    env: {
      VITE_FIREBASE_API_KEY: 'test',
      VITE_FIREBASE_PROJECT_ID: 'test',
      VITE_FIREBASE_APP_ID: '1:1:web:1',
      VITE_FIREBASE_MEASUREMENT_ID: 'G-TEST',
      VITE_GOOGLE_CLIENT_ID: 'test-google',
    },
  },
});
