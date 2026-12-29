import { SOCIAL_PROVIDERS } from './socialProviders';

// 계정 연결의 409 응답(MERGE_REQUIRED)을 화면에서 쓰는 형태로 바꿉니다.
// 계정마다 같은 종류의 로그인 수단은 하나뿐이므로, 지금 계정의 수단은 연결하려는 것이 아닌 나머지 하나입니다.
export const toAccountMerge = ({ mergeToken, provider, otherEmail, keepCount, maxTeams, myTeams, otherTeams }) => {
  const myProvider = Object.keys(SOCIAL_PROVIDERS).find((key) => key !== provider);
  return {
    mergeToken,
    provider,
    otherEmail,
    keepCount,
    maxTeams,
    teams: [
      ...myTeams.map((team) => ({ ...team, provider: myProvider })),
      ...otherTeams.map((team) => ({ ...team, provider })),
    ],
  };
};

// 모든 팀을 남길 수 있으면 고르지 않고 확인만 합니다.
export const needsTeamChoice = ({ teams, keepCount }) => teams.length > keepCount;
