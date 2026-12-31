import { test, expect } from '@playwright/test';
import { SAVED_FORMATION, button, fillQuarter, icons, login, mockApi, openFormation, quarterTab, TEAMS } from './helpers';

// 저장된 전술의 경기 일시는 한국 시각 2026.12.20 (일) 08:00입니다.
test.use({ timezoneId: 'Asia/Seoul' });

// 이름이 '라인업01'부터이고, 번호가 작을수록 최근의 라인업입니다.
const manyFormations = (count) =>
  Array.from({ length: count }, (_, i) => ({
    ...SAVED_FORMATION,
    formationId: 1000 - i,
    name: `라인업${String(i + 1).padStart(2, '0')}`,
  }));

const setNow = (page, time) => page.clock.setFixedTime(new Date(time));

let calls;

test.beforeEach(async ({ page }) => {
  await setNow(page, '2026-12-19T12:00:00+09:00');
  calls = await mockApi(page);
  await login(page);
});

test.describe('홈', () => {
  test('하단 메뉴는 홈과 내 정보뿐이다', async ({ page }) => {
    await page.goto('/#/teams');
    await expect(page.locator('footer').getByRole('link')).toHaveText(['홈', '내 정보']);
    const tab = (name) => page.locator('footer').getByRole('link', { name });
    await expect(tab('홈')).toHaveAttribute('aria-current', 'page');
    await tab('내 정보').click();
    await expect(tab('내 정보')).toHaveAttribute('aria-current', 'page');
    await expect(tab('홈')).not.toHaveAttribute('aria-current');
  });

  test('다가오는 경기를 보여주고, 누르면 그 포메이션을 연다', async ({ page }) => {
    await page.goto('/#/teams');
    await expect(page.getByText('D-1', { exact: true })).toBeVisible();
    await expect(page.getByText('12월 20일 (일) 오전 8:00')).toBeVisible();
    await expect(page.getByText('탄천 풋살장 · FC테스트')).toBeVisible();
    await expect(page.getByText('1/4쿼터')).toBeVisible();

    await page.getByRole('link', { name: '라인업 이어서 짜기' }).click();
    await expect(page).toHaveURL(/#\/teams\/1\/formation\/7$/);
    await expect(icons(page).nth(6)).toContainText('선수7');
  });

  // 언제까지 보여줄지는 서버가 정합니다. (지금은 시작 1시간 전까지)
  test('서버가 경기를 주면 당일에도 보여주고, 주지 않으면 경기가 없다고 안내한다', async ({ page }) => {
    await setNow(page, '2026-12-20T06:30:00+09:00');
    await page.goto('/#/teams');
    await expect(page.getByText('D-DAY', { exact: true })).toBeVisible();

    await setNow(page, '2026-12-20T07:30:00+09:00');
    await page.reload();
    await expect(page.getByText('다가오는 경기가 없어요')).toBeVisible();
    await expect(page.getByText('D-DAY', { exact: true })).toBeHidden();
  });

  test('팀마다 선수 수와 라인업의 전체 개수를 보여주고, 라인업 전체 목록은 불러오지 않는다', async ({ page }) => {
    const sizes = [];
    page.on('request', (r) => r.url().includes('/formation/page') && sizes.push(new URL(r.url()).searchParams.get('size')));
    await mockApi(page, { formations: manyFormations(23) });
    await page.goto('/#/teams');
    await expect(page.getByRole('link', { name: /FC테스트/ })).toContainText('선수 11명 · 라인업 23개');
    await expect(page.getByRole('link', { name: /다른팀/ })).toContainText('선수 11명 · 라인업 0개');
    await expect(page.getByText('2026.01.01')).toBeHidden(); // 생성일은 보여주지 않습니다.
    expect(new Set(sizes)).toEqual(new Set(['1']));
  });

  test('선수 수를 불러오지 못하면 라인업 개수만 보여준다', async ({ page }) => {
    await page.route('**/api/teams/1/players', (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/#/teams');
    await expect(page.getByRole('link', { name: /다른팀/ })).toContainText('선수 11명 · 라인업 0개');
    const failed = page.getByRole('link', { name: /FC테스트 라인업 1개/ });
    await expect(failed).toBeVisible();
    await expect(failed).not.toContainText('선수');
  });

  test('팀 목록을 불러오지 못하면 다시 시도할 수 있고, 팀이 없는 것처럼 보이지 않는다', async ({ page }) => {
    await page.route(/\/api\/teams(\?|$)/, (route) => route.fulfill({ status: 500, json: {} }));
    await page.goto('/#/teams');
    await expect(page.getByText('팀 목록을 불러오지 못했어요')).toBeVisible();
    await expect(button(page, '팀 추가하기')).toBeHidden();
    await expect(page.getByText('첫 팀을 만들어 보세요')).toBeHidden();

    await page.unroute(/\/api\/teams(\?|$)/);
    await button(page, '다시 시도').click();
    await expect(page.getByRole('link', { name: /FC테스트/ })).toBeVisible();
    await expect(page.getByText('팀 목록을 불러오지 못했어요')).toBeHidden();
  });

  test('경기가 있던 팀을 지우고 돌아오면 그 경기가 나오지 않는다', async ({ page }) => {
    await page.goto('/#/teams');
    await expect(page.getByText('D-1', { exact: true })).toBeVisible();
    await page.locator('a[href="#/teams/1"]').click();
    await button(page, 'FC테스트 더보기').click();
    await button(page, '팀 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByText('다가오는 경기가 없어요')).toBeVisible();
    await expect(page.getByText('D-1', { exact: true })).toBeHidden();
  });

  test('경기가 없으면 새 라인업과 가장 최근에 만들거나 수정한 라인업으로 갈 수 있다', async ({ page }) => {
    const plain = { ...SAVED_FORMATION, matchAt: '' };
    const formations = [
      { ...plain, formationId: 11, name: '새로 만든 것', createdAt: '2026-12-01T00:00:00' },
      { ...plain, formationId: 12, teamId: 2, name: '방금 수정한 것', createdAt: '2026-11-01T00:00:00', updatedAt: '2026-12-02T00:00:00' },
    ];
    await mockApi(page, { formations });
    await page.goto('/#/teams');
    await page.getByRole('link', { name: /최근 라인업 ?방금 수정한 것/ }).click();
    await expect(page).toHaveURL(/#\/teams\/2\/formation\/12$/);

    await page.goto('/#/teams');
    await page.getByRole('link', { name: '경기 일정 만들기' }).click();
    await expect(page).toHaveURL(/#\/teams\/2\/formation$/);
    await expect(icons(page)).toHaveCount(11);
  });

  test('라인업이 없으면 최근 라인업 줄이 없고, 불러오지 못하면 경기가 없다고 하지 않는다', async ({ page }) => {
    await mockApi(page, { formations: [] });
    await page.goto('/#/teams');
    await expect(page.getByText('다가오는 경기가 없어요')).toBeVisible();
    await expect(page.getByText('최근 라인업')).toBeHidden();

    await page.route('**/api/formation/upcoming', (route) => route.fulfill({ status: 500, json: {} }));
    const failed = page.waitForResponse('**/api/formation/upcoming');
    await page.reload();
    await failed;
    await expect(page.getByRole('link', { name: /다른팀/ })).toBeVisible();
    await expect(page.getByText('다가오는 경기가 없어요')).toBeHidden();
    await expect(page.getByLabel('다가오는 경기를 불러오지 못함')).toBeVisible();
  });

  test('모든 응답을 받을 때까지 경기 자리를 비워 두고, 다시 불러올 때는 덮지 않는다', async ({ page }) => {
    await mockApi(page, { teams: TEAMS.slice(0, 1) });
    const loading = page.getByLabel('다가오는 경기 로딩 중');
    const waiting = {};
    await page.route(/\/api\/(teams\?|formation\/page|formation\/upcoming)/, async (route) => {
      const url = new URL(route.request().url());
      await new Promise((resolve) => (waiting[url.searchParams.get('teamId') ?? url.pathname.split('/').pop()] = resolve));
      return route.fallback();
    });
    const respond = async (key) => {
      await expect.poll(() => !!waiting[key]).toBe(true);
      waiting[key]();
      delete waiting[key];
    };

    await page.goto('/#/teams');
    await expect(loading).toBeVisible();
    await respond('teams');
    await expect(page.getByRole('link', { name: /FC테스트/ })).toBeVisible();
    await expect(loading).toBeVisible();

    // 경기가 먼저 와도 팀별 응답을 기다립니다.
    await respond('upcoming');
    await expect(loading).toBeVisible();
    await respond('1');
    await expect(page.getByText('D-1', { exact: true })).toBeVisible();
    await expect(loading).toBeHidden();

    // 팀을 만들면 목록과 경기를 다시 불러옵니다.
    await button(page, '팀 추가하기').click();
    await page.getByPlaceholder(/새 팀 이름/).fill('새로운팀');
    await button(page, '팀 생성').click();
    await respond('teams');
    await expect(page.getByRole('link', { name: /새로운팀/ })).toBeVisible();
    await expect(page.getByText('D-1', { exact: true })).toBeVisible();
    await expect(loading).toBeHidden();
  });
});

test.describe('팀 화면', () => {
  test.beforeEach(({ page }) => page.goto('/#/teams/1'));

  test('썸네일을 누르면 그 포메이션이 열리고, 새로고침해도 그대로다', async ({ page }) => {
    await expect(page.getByText('선수 11명')).toBeVisible();
    const card = page.getByRole('link', { name: /저장된 전술/ });
    await expect(card.locator('svg text')).toHaveCount(11);
    await card.click();
    await expect(page).toHaveURL(/#\/teams\/1\/formation\/7$/);
    await expect(page.locator('header')).toContainText('FC테스트 vs 강남 유나이티드저장된 전술');
    await expect(icons(page).nth(6)).toContainText('선수7');

    await page.reload();
    await expect(icons(page).nth(6)).toContainText('선수7');
    // 고치지 않았으면 경고 없이 돌아갑니다.
    await button(page, '뒤로 가기').click();
    await expect(page).toHaveURL(/#\/teams\/1$/);
  });

  test('카드에 상대 팀과 경기 날짜만, 있는 것만 보여준다', async ({ page }) => {
    const { opponent, matchAt, ...plain } = SAVED_FORMATION;
    const formations = [
      { ...plain, name: '둘 다', opponent, matchAt },
      { ...plain, name: '상대만', opponent },
      { ...plain, name: '날짜만', matchAt },
      { ...plain, name: '없음' },
    ].map((formation, index) => ({ ...formation, formationId: 11 + index }));
    await mockApi(page, { formations });
    await page.reload();

    const info = (name) => page.getByRole('link').filter({ hasText: name }).locator('p').last();
    await expect(info('둘 다')).toHaveText('vs 강남 유나이티드 · 12.20');
    await expect(info('상대만')).toHaveText('vs 강남 유나이티드');
    await expect(info('날짜만')).toHaveText('12.20');
    await expect(info('없음')).toHaveText('');
  });

  test('선수 관리를 누르면 선수 화면으로 간다', async ({ page }) => {
    await page.getByRole('link', { name: '선수 관리' }).click();
    await expect(page).toHaveURL(/#\/teams\/1\/players$/);
    await expect(button(page, '전체 11')).toBeVisible();
  });

  test('팀과 선수 화면에는 하단 메뉴가 없고, 홈으로 돌아가면 다시 나온다', async ({ page }) => {
    await expect(page.getByRole('link', { name: '새 라인업' })).toBeVisible();
    await expect(page.locator('footer')).toBeHidden();
    await button(page, '뒤로 가기').click();
    await expect(page.locator('footer')).toBeVisible();
    await page.goto('/#/teams/1/players');
    await expect(button(page, '전체 11')).toBeVisible();
    await expect(page.locator('footer')).toBeHidden();
  });
});

test.describe('라인업 선택 삭제', () => {
  const checkbox = (page, name) => page.getByRole('checkbox', { name: `${name} 선택` });
  const deletes = () => calls.filter((call) => call.startsWith('DELETE')).sort();

  test.beforeEach(async ({ page }) => {
    const formations = ['첫째', '둘째', '셋째'].map((name, i) => ({ ...SAVED_FORMATION, formationId: 11 + i, name }));
    calls = await mockApi(page, { formations });
    await page.goto('/#/teams/1');
    await button(page, '선택').click();
  });

  test('체크한 라인업만 확인을 거쳐 한 번에 삭제한다', async ({ page }) => {
    await expect(button(page, '삭제할 라인업을 선택하세요')).toBeDisabled();
    await expect(page.getByRole('link', { name: '새 라인업' })).toBeHidden();

    // 체크박스뿐 아니라 카드 아무 곳이나 눌러도 체크되고, 포메이션은 열리지 않습니다.
    await page.getByText('첫째', { exact: true }).click();
    await page.getByText('둘째', { exact: true }).click();
    await page.getByText('셋째', { exact: true }).click();
    await page.getByText('둘째', { exact: true }).click();
    await expect(checkbox(page, '첫째')).toBeChecked();
    await expect(checkbox(page, '둘째')).not.toBeChecked();
    await expect(page).toHaveURL(/#\/teams\/1$/);

    await button(page, '2개 삭제').click();
    await expect(page.getByText('선택한 라인업 2개를 정말로 삭제하시겠습니까?')).toBeVisible();
    expect(deletes()).toEqual([]);
    const request = page.waitForRequest((r) => r.method() === 'DELETE');
    await button(page, '삭제').click();
    expect(new URL((await request).url()).searchParams.get('ids')).toBe('13,11');

    await expect(page.getByText('라인업 2개를 삭제했습니다.')).toBeVisible();
    await expect(page.getByRole('heading', { name: '라인업 1' })).toBeVisible();
    await expect(page.getByRole('link', { name: /둘째/ })).toBeVisible();
    await expect(button(page, '선택')).toBeVisible();
    expect(deletes()).toEqual(['DELETE /api/formation']);
  });

  test('취소하면 체크가 모두 풀리고 아무것도 지우지 않는다', async ({ page }) => {
    await page.getByText('첫째', { exact: true }).click();
    await button(page, '1개 삭제').click();
    await page.getByRole('dialog').getByRole('button', { name: '취소' }).click();
    await expect(checkbox(page, '첫째')).toBeChecked();

    await button(page, '취소').click();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await button(page, '선택').click();
    await expect(checkbox(page, '첫째')).not.toBeChecked();
    expect(deletes()).toEqual([]);
  });

  test('모두 선택하고 모두 해제한다', async ({ page }) => {
    // 일부만 체크한 상태에서는 나머지까지 모두 선택합니다.
    await page.getByText('첫째', { exact: true }).click();
    await button(page, '모두 선택').click();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(3);
    await expect(button(page, '3개 삭제')).toBeEnabled();

    await button(page, '모두 해제').click();
    await expect(page.getByRole('checkbox', { checked: false })).toHaveCount(3);
    await expect(button(page, '삭제할 라인업을 선택하세요')).toBeDisabled();

    // 하나씩 모두 체크해도 '모두 해제'로 바뀌고, 하나를 풀면 되돌아옵니다.
    for (const name of ['첫째', '둘째', '셋째']) await page.getByText(name, { exact: true }).click();
    await expect(button(page, '모두 해제')).toBeVisible();
    await page.getByText('둘째', { exact: true }).click();
    await expect(button(page, '모두 선택')).toBeVisible();
  });

  test('실패하면 이유를 알리고, 남아 있는 라인업은 체크된 채로 둔다', async ({ page }) => {
    await page.getByText('첫째', { exact: true }).click();
    await page.getByText('둘째', { exact: true }).click();

    // 그사이 다른 기기에서 '첫째'를 지웠습니다.
    await page.evaluate(() => fetch('/api/formation?ids=11', { method: 'DELETE' }));
    await button(page, '2개 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByText(/삭제할 권한이 없는 포메이션이 있습니다: \[11\]/)).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(2);
    await expect(checkbox(page, '둘째')).toBeChecked();

    await button(page, '1개 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByRole('heading', { name: '라인업 1' })).toBeVisible();
  });

  test('모두 지우면 빈 안내와 새 라인업 버튼이 나온다', async ({ page }) => {
    for (const name of ['첫째', '둘째', '셋째']) await page.getByText(name, { exact: true }).click();
    await button(page, '3개 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByText('첫 라인업을 만들어 보세요')).toBeVisible();
    await expect(page.getByRole('link', { name: '새 라인업' })).toBeVisible();
    await expect(button(page, '선택')).toBeHidden();
  });
});

test.describe('라인업 목록 페이지', () => {
  const cards = (page) => page.getByRole('link', { name: /라인업\d\d/ });
  const scrollToEnd = (page) => page.locator('main').evaluate((main) => main.scrollTo(0, main.scrollHeight));
  let pages;

  test.beforeEach(async ({ page }) => {
    pages = [];
    page.on('request', (request) => {
      const { pathname, searchParams } = new URL(request.url());
      if (pathname.endsWith('/formation/page')) pages.push(Number(searchParams.get('page')));
    });
    await mockApi(page, { formations: manyFormations(45) });
    await page.goto('/#/teams/1');
    await expect(cards(page)).toHaveCount(20);
  });

  test('20개씩, 아래로 내리면 이어서 불러온다', async ({ page }) => {
    await expect(page.getByRole('heading', { name: '라인업 45' })).toBeVisible();
    expect(new Set(pages)).toEqual(new Set([0]));

    await scrollToEnd(page);
    await expect(cards(page)).toHaveCount(40);
    await scrollToEnd(page);
    await expect(cards(page)).toHaveCount(45);
    await expect(cards(page).first()).toContainText('라인업01');
    await expect(cards(page).last()).toContainText('라인업45');
    await scrollToEnd(page);
    expect(pages.filter((number) => number > 0)).toEqual([1, 2]);
  });

  test('다음 페이지에 이미 있는 라인업이 또 와도 한 번만 보여준다', async ({ page }) => {
    // 그사이 다른 기기에서 하나를 만들어 순서가 한 칸 밀렸습니다.
    const added = { ...SAVED_FORMATION, formationId: 2000, name: '라인업00' };
    await mockApi(page, { formations: [added, ...manyFormations(45)] });
    await scrollToEnd(page);
    await expect(cards(page)).toHaveCount(39);
    await expect(page.getByText('라인업20', { exact: true })).toHaveCount(1);
  });

  test('다음 페이지를 못 불러오면 보던 목록 아래에 다시 시도를 보여준다', async ({ page }) => {
    await page.route('**/api/formation/page?*', (route) => route.fulfill({ status: 500, json: {} }));
    await scrollToEnd(page);
    await expect(page.getByText('정보를 불러오지 못했어요')).toBeVisible();
    await expect(cards(page)).toHaveCount(20);

    await page.unroute('**/api/formation/page?*');
    await button(page, '다시 시도').click();
    await expect(cards(page)).toHaveCount(40);
    await expect(page.getByText('정보를 불러오지 못했어요')).toBeHidden();
  });

  test('모두 선택하면 아직 안 불러온 라인업까지 선택해 삭제한다', async ({ page }) => {
    await button(page, '선택').click();
    await button(page, '모두 선택').click();
    await expect(button(page, '45개 삭제')).toBeEnabled();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(45);
    await expect(button(page, '모두 해제')).toBeVisible();

    await button(page, '45개 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByText('첫 라인업을 만들어 보세요')).toBeVisible();
  });

  test('나머지를 못 불러오면 모두 선택하지 않고 알린다', async ({ page }) => {
    await button(page, '선택').click();
    await page.route('**/api/formation/page?*', (route) => route.fulfill({ status: 500, json: {} }));
    await button(page, '모두 선택').click();
    await expect(page.getByText('라인업을 모두 불러오지 못했습니다.')).toBeVisible();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
    await expect(button(page, '모두 선택')).toBeEnabled();
  });

  test('삭제한 뒤에도 불러온 만큼 다시 보여주고, 빠진 자리는 뒤에서 채운다', async ({ page }) => {
    await scrollToEnd(page);
    await expect(cards(page)).toHaveCount(40);
    await button(page, '선택').click();
    await page.getByText('라인업30', { exact: true }).click();
    await button(page, '1개 삭제').click();
    await button(page, '삭제').click();

    await expect(page.getByRole('heading', { name: '라인업 44' })).toBeVisible();
    await expect(page.getByText('라인업30', { exact: true })).toBeHidden();
    await expect(page.getByText('라인업41', { exact: true })).toBeVisible();
  });
});

test.describe('라인업 불러오기 실패', () => {
  const failList = (page) =>
    page.route('**/api/formation/page?*', (route) => route.fulfill({ status: 500, json: {} }));

  test('안내와 다시 시도만 보여주고, 다시 시도하면 목록이 나온다', async ({ page }) => {
    await failList(page);
    await page.goto('/#/teams/1');
    await expect(page.getByText('정보를 불러오지 못했어요')).toBeVisible();
    await expect(page.getByRole('link', { name: '선수 관리' })).toBeVisible();
    await expect(page.getByRole('link', { name: '새 라인업' })).toBeHidden();
    await expect(page.getByRole('heading', { name: /라인업/ })).toBeHidden();
    await expect(page.getByText('첫 라인업을 만들어 보세요')).toBeHidden();

    // 다시 실패하면 안내가 또 나옵니다.
    await button(page, '다시 시도').click();
    await expect(page.getByText('정보를 불러오지 못했어요')).toBeVisible();

    await page.unroute('**/api/formation/page?*');
    await button(page, '다시 시도').click();
    await expect(page.getByText('저장된 전술')).toBeVisible();
    await expect(page.getByText('정보를 불러오지 못했어요')).toBeHidden();
    await expect(page.getByText('선수 11명')).toBeVisible();
    await expect(page.getByRole('link', { name: '새 라인업' })).toBeVisible();
  });

  test('삭제한 뒤 목록을 다시 불러오지 못해도 보던 목록은 남는다', async ({ page }) => {
    await page.goto('/#/teams/1');
    await button(page, '선택').click();
    await page.getByText('저장된 전술').click();
    await failList(page);
    await button(page, '1개 삭제').click();
    await button(page, '삭제').click();
    await expect(page.getByText('정보를 불러오지 못했어요')).toBeVisible();
    await expect(page.getByText('저장된 전술')).toBeVisible();

    await page.unroute('**/api/formation/page?*');
    await button(page, '다시 시도').click();
    await expect(page.getByText('첫 라인업을 만들어 보세요')).toBeVisible();
  });
});

test.describe('포메이션 주소', () => {
  test('없는 포메이션이면 알리고 팀 화면으로 보낸다', async ({ page }) => {
    await page.route('**/api/formation/999', (route) => route.fulfill({ status: 404, json: {} }));
    await page.goto('/#/teams/1/formation/999');
    await expect(page.getByText('포메이션을 불러오는 데 실패했습니다.')).toBeVisible();
    await expect(page).toHaveURL(/#\/teams\/1$/);
  });

  test('새로 저장하면 새로고침해도 저장한 포메이션이 열린다', async ({ page }) => {
    await openFormation(page);
    await fillQuarter(page);
    await button(page, '포메이션 저장하기').click();
    await page.getByPlaceholder('예: 공격형 4-3-3').fill('새 전술');
    await button(page, '저장').click();
    await expect(page).toHaveURL(/#\/teams\/1\/formation\/\d+$/);
    await expect(page.locator('header')).toContainText('새 전술');

    await page.reload();
    await expect(page.locator('header')).toContainText('새 전술');
    await expect(quarterTab(page, 1)).toContainText('11명');
  });

  test('새 탭에서 바로 연 화면도 뒤로 가기로 팀 화면에 간다', async ({ page }) => {
    await page.goto('/#/teams/1/formation/7');
    await expect(icons(page).nth(6)).toContainText('선수7');
    await button(page, '뒤로 가기').click();
    await expect(page).toHaveURL(/#\/teams\/1$/);
  });
});
