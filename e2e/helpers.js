import { expect } from '@playwright/test';

export const TEAMS = [
  { teamId: 1, name: 'FC테스트', createdAt: '2026-01-01T00:00:00' },
  { teamId: 2, name: '다른팀', createdAt: '2026-01-01T00:00:00' },
];

// 로그인한 계정에 연결된 로그인 수단
export const IDENTITIES = [{ provider: 'kakao', email: 'tester@example.com', linkedAt: '2026-01-01T00:00:00Z' }];

// 기본 4-3-3 배치의 [x, y] 좌표(%)
const POSITIONS = [
  [50, 92], [84, 79], [64, 78], [36, 78], [16, 79], [68, 50], [50, 64], [32, 50], [84, 15], [50, 9], [16, 15],
];

export const PLAYERS = POSITIONS.map((_, i) => ({
  playerId: i + 1,
  name: `선수${i + 1}`,
  number: i + 1,
  position: i === 0 ? 'GK' : 'MF',
}));

export const SAVED_FORMATION = {
  formationId: 7,
  teamId: 1,
  name: '저장된 전술',
  createdAt: '2026-01-01T00:00:00',
  referees: { 1: '김심판' },
  matchAt: '2026-12-19T23:00:00Z',
  matchPlace: '탄천 풋살장',
  opponent: '강남 유나이티드',
  placements: POSITIONS.map(([x, y], i) => ({
    playerId: i + 1,
    playerName: `선수${i + 1}`,
    playerBackNumber: i + 1,
    quarter: 1,
    coordX: x * 10,
    coordY: y * 10,
  })),
};

// 서버의 다가오는 경기 기준: 1시간 넘게 남은 경기만 응답합니다.
const UPCOMING_FROM_MS = 60 * 60 * 1000;

// 목록에서는 배치 대신 1쿼터 썸네일과 작성한 쿼터 수를 응답합니다.
const toListItem = ({ formationId, name, createdAt, updatedAt = createdAt, matchAt, matchPlace, opponent, placements }) => ({
  formationId,
  name,
  createdAt,
  updatedAt,
  matchAt,
  matchPlace,
  opponent,
  thumbnail: placements
    .filter(({ quarter }) => quarter === 1)
    .map(({ playerId, playerGuest, coordX, coordY }) => ({ coordX, coordY, ...(playerGuest ? {} : { backNumber: playerId }), position: playerId === 1 ? 'GK' : 'MF' })),
  filledQuarters: new Set(placements.map(({ quarter }) => quarter)).size,
});

// 경기 정보: clearMatch면 이번에 보낸 값으로 바꾸고, 아니면 null이 아닌 값만 바꿉니다. 빈 값은 응답에서 빠집니다.
const applyMatch = (formation, { matchAt, matchPlace, opponent, clearMatch }) => {
  const { matchAt: oldAt, matchPlace: oldPlace, opponent: oldOpponent, ...rest } = formation;
  const old = clearMatch ? {} : { matchAt: oldAt, matchPlace: oldPlace, opponent: oldOpponent };
  const next = {
    matchAt: matchAt ?? old.matchAt,
    matchPlace: matchPlace ?? old.matchPlace,
    opponent: opponent ?? old.opponent,
  };
  return { ...rest, ...Object.fromEntries(Object.entries(next).filter(([, value]) => value)) };
};

// 콘솔의 home_notices와 같은 형식. 공지에는 type이 없습니다.
export const NOTICES = [
  { id: 1, title: '공유 카드를 넘겨보기 쉬워졌어요', body: '다음 카드가 옆에 살짝 보여요.', date: '2026.12.25', type: 'update', url: null },
  { id: 2, title: '개인정보처리방침 개정 안내', date: '2025.12.19', url: 'https://example.com/privacy' },
];

// Firebase Remote Config 응답을 대체합니다. value는 home_notices의 문자열 값입니다.
export const mockNotices = async (page, value = JSON.stringify(NOTICES)) => {
  await page.route('https://firebaseinstallations.googleapis.com/**', (route) =>
    route.fulfill({
      json: { fid: 'cAAAAAAAAAAAAAAAAAAAAA', refreshToken: 'test', authToken: { token: 'test', expiresIn: '604800s' } },
    })
  );
  await page.route('https://firebaseremoteconfig.googleapis.com/**', (route) =>
    route.fulfill({
      headers: { etag: `etag-${value.length}`, 'access-control-allow-origin': '*', 'access-control-expose-headers': 'etag' },
      json: { state: 'UPDATE', templateVersion: '1', entries: { home_notices: value } },
    })
  );
};

// 일괄 삭제(?ids=1,2): 하나라도 없으면 아무것도 삭제하지 않습니다.
const deleteByIds = (query, existingIds, label, remove) => {
  const ids = (query.get('ids') ?? '').split(',').filter(Boolean).map(Number);
  const missing = ids.filter((id) => !existingIds.includes(id));
  if (ids.length === 0) return { status: 400, json: { message: '삭제할 ID를 하나 이상 보내 주세요.' } };
  if (missing.length > 0) {
    return { status: 400, json: { message: `존재하지 않거나 삭제할 권한이 없는 ${label}이 있습니다: [${missing.join(', ')}]` } };
  }
  remove(ids);
  return { status: 204 };
};

// 모든 API 요청을 가짜 응답으로 대체하고, 요청 기록('GET /api/teams' 형태)을 반환합니다.
// 응답 형식은 백엔드(lineup-maker-api)의 Controller와 Response DTO에 맞춥니다. 백엔드가 바뀌면 함께 수정하세요.
export const mockApi = async (page, { identities = IDENTITIES, teamsFail = false, teams: initialTeams = TEAMS, formations: initialFormations = [SAVED_FORMATION], players: initialPlayers = PLAYERS } = {}) => {
  const calls = [];
  let nextId = 100;
  let teams = [...initialTeams];
  let players = [...initialPlayers];
  let formations = [...initialFormations];

  const handlers = [
    ['GET', /^\/api\/auth\/info$/, () => ({ json: { username: '테스터', email: identities[0].email, identities } })],
    ['GET', /^\/api\/teams$/, () => (teamsFail ? { status: 500, json: {} } : { json: teams })],
    ['POST', /^\/api\/teams$/, (_, body) => {
      const team = { teamId: nextId++, name: body.name, createdAt: '2026-02-01T00:00:00Z' };
      teams = [team, ...teams];
      return { status: 201, json: team };
    }],
    // 만들 때는 name, 이름을 바꿀 때는 newName으로 보냅니다.
    ['PUT', /^\/api\/teams\/(\d+)$/, ([teamId], { newName }) => {
      teams = teams.map((team) => (team.teamId === teamId ? { ...team, name: newName } : team));
      return { json: teams.find((team) => team.teamId === teamId) };
    }],
    ['DELETE', /^\/api\/teams\/(\d+)$/, ([teamId]) => {
      teams = teams.filter((team) => team.teamId !== teamId);
      formations = formations.filter((f) => f.teamId !== teamId);
      return { status: 204 };
    }],
    ['GET', /^\/api\/teams\/(\d+)\/players$/, () => ({ json: players })],
    // 요청은 backNumber, 응답은 number를 사용합니다.
    ['POST', /^\/api\/teams\/(\d+)\/players$/, ([teamId], { name, position, backNumber, guest = false }) => {
      if (guest && players.filter((p) => p.guest).length >= 10) {
        return { status: 400, json: { status: 400, message: '용병은 팀당 최대 10명까지 추가할 수 있습니다.' } };
      }
      const player = { playerId: nextId++, teamId, name, position, number: backNumber, guest };
      players = [...players, player];
      return { status: 201, json: player };
    }],
    ['PUT', /^\/api\/teams\/(\d+)\/players\/(\d+)$/, ([, playerId], { name, position, backNumber }) => {
      players = players.map((p) => (p.playerId === playerId ? { ...p, name, position, number: backNumber } : p));
      return { json: players.find((p) => p.playerId === playerId) };
    }],
    ['DELETE', /^\/api\/teams\/(\d+)\/players$/, (_, __, query) =>
      deleteByIds(query, players.map((p) => p.playerId), '선수', (ids) => {
        players = players.filter((p) => !ids.includes(p.playerId));
      })],
    ['GET', /^\/api\/formation\/page$/, (_, __, query) => {
      const [page, size] = [Number(query.get('page') ?? 0), Number(query.get('size') ?? 10)];
      const all = formations
        .filter((f) => String(f.teamId) === query.get('teamId'))
        .sort((a, b) => new Date(b.updatedAt ?? b.createdAt) - new Date(a.updatedAt ?? a.createdAt) || b.formationId - a.formationId);
      const content = all.slice(page * size, (page + 1) * size).map(toListItem);
      return { json: { content, page, size, hasNext: (page + 1) * size < all.length, totalCount: all.length } };
    }],
    ['GET', /^\/api\/formation\/upcoming$/, async () => {
      // 테스트에서 고정한 시각을 씁니다. 화면을 옮기는 중이면 읽지 못할 수 있습니다.
      const now = await page.evaluate(() => Date.now()).catch(() => Date.now());
      const [match] = formations
        .filter((f) => f.matchAt && new Date(f.matchAt) >= now + UPCOMING_FROM_MS)
        .sort((a, b) => new Date(a.matchAt) - new Date(b.matchAt));
      if (!match) return { status: 204 };
      const { teamId, name } = teams.find((team) => team.teamId === match.teamId);
      return { json: { ...toListItem(match), teamId, teamName: name } };
    }],
    ['GET', /^\/api\/formation\/(\d+)$/, ([id]) => ({ json: formations.find((f) => f.formationId === id) })],
    // 저장과 수정은 객체가 아니라 포메이션 ID 숫자만 응답합니다.
    ['POST', /^\/api\/formation$/, (_, body) => {
      const formationId = nextId++;
      const { teamId, name, placements, referees } = body;
      const formation = { teamId, name, placements, referees, formationId, createdAt: '2026-02-01T00:00:00Z' };
      formations = [...formations, applyMatch(formation, body)];
      return { status: 201, json: formationId };
    }],
    ['PUT', /^\/api\/formation\/(\d+)$/, ([id], body) => {
      const { name, placements, referees } = body;
      formations = formations.map((f) =>
        f.formationId === id ? applyMatch({ ...f, name, placements, referees }, body) : f
      );
      return { json: id };
    }],
    ['DELETE', /^\/api\/formation$/, (_, __, query) =>
      deleteByIds(query, formations.map((f) => f.formationId), '포메이션', (ids) => {
        formations = formations.filter((f) => !ids.includes(f.formationId));
      })],
  ];

  // 테스트 서버 밖으로 나가는 요청은 모두 막습니다.
  await page.route(
    (url) => url.hostname !== 'localhost' && url.protocol.startsWith('http'),
    (route) => route.abort()
  );
  await mockNotices(page);
  // API 서버 주소와 관계없이 가로채므로, 로컬 백엔드가 켜져 있어도 요청이 전달되지 않습니다.
  await page.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const request = route.request();
    const method = request.method();
    const { pathname, searchParams } = new URL(request.url());
    calls.push(`${method} ${pathname}`);

    for (const [handlerMethod, pattern, respond] of handlers) {
      const match = method === handlerMethod && pathname.match(pattern);
      if (match) return route.fulfill(await respond(match.slice(1).map(Number), request.postDataJSON(), searchParams));
    }
    return route.fulfill({ status: 404, json: { message: `준비되지 않은 API: ${method} ${pathname}` } });
  });
  return calls;
};

export const login = (page) =>
  page.addInitScript(() => {
    localStorage.setItem('accessToken', 'test');
    localStorage.setItem('refreshToken', 'test');
    localStorage.setItem('userName', '테스터');
  });

export const button = (page, name) => page.getByRole('button', { name, exact: true });

// 저장 시트는 바깥(위쪽)을 눌러 닫습니다.
export const closeSaveSheet = async (page) => {
  await expect(page.getByRole('dialog', { name: '포메이션 저장' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1); // 나가기 확인 창이 사라진 뒤에 누릅니다.
  await page.mouse.click(180, 20);
  await expect(page.getByRole('dialog')).toBeHidden();
};

// 쿼터 탭. 이름에 배정 인원이 함께 들어 있습니다. (예: '1Q 11명')
export const quarterTab = (page, quarter) => page.getByRole('button', { name: new RegExp(`^${quarter}Q`) });

// 홈 → 팀 → 새 라인업 순서로 이동합니다.
export const openFormation = async (page) => {
  await page.goto('/#/teams');
  await page.locator('a[href="#/teams/1"]').click();
  await page.locator('a[href="#/teams/1/formation"]').click();
  await expect(icons(page)).toHaveCount(11);
};

// 경기장의 선수 아이콘. 불러오는 동안의 자리(inert)는 누를 수 없으므로 세지 않습니다.
export const icons = (page) => page.locator('.cursor-grab:not([inert] *)');

// 포메이션 화면에서 팀 화면으로 돌아가 저장된 전술의 썸네일을 누릅니다.
export const loadSavedFormation = async (page) => {
  await button(page, '뒤로 가기').click();
  await page.getByRole('link', { name: /저장된 전술/ }).click();
  await expect(icons(page).nth(6)).toContainText('선수7');
};

// 배정되지 않은 선수를 차례로 골라 현재 쿼터의 빈 자리를 모두 채웁니다.
export const fillQuarter = async (page) => {
  const unassigned = page.getByRole('region', { name: '배정되지 않은 선수' });
  for (let index = 0; index < 11; index++) {
    await unassigned.getByRole('button', { name: /^\d*\s*선수\d+ / }).first().click();
    await icons(page).nth(index).click();
  }
  await expect(unassigned.getByText('0명')).toBeVisible();
};

// 11개 슬롯의 위치와 포지션 이름
export const getSlots = (page) =>
  icons(page).evaluateAll((elements) =>
    elements.map((el) => ({
      left: el.parentElement.style.left,
      top: el.parentElement.style.top,
      position: el.children[0].textContent.trim(),
    }))
  );

export const iconCenter = async (page, index) => {
  const box = await icons(page).nth(index).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

export const dragIcon = async (page, index, to) => {
  const from = await iconCenter(page, index);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
};

export const expectLeaveWarning = async (page) => {
  await page.evaluate(() => window.history.back());
  await expect(page.getByRole('heading', { name: '저장하지 않은 변경사항이 있어요' })).toBeVisible();
};

export const expectLeavesFreely = async (page) => {
  await page.evaluate(() => window.history.back());
  await expect(page).toHaveURL(/#\/teams\/1$/);
};

// 손가락으로 위아래로 끕니다. (hasTouch 필요)
export const swipe = async (page, from, distance, stepMs = 30) => {
  const touch = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [from]);
  for (let step = 1; step <= 10; step++) {
    await send('touchMove', [{ x: from.x, y: from.y + (distance * step) / 10 }]);
    await page.waitForTimeout(stepMs);
  }
  await send('touchEnd', []);
};
