// src/hooks/useFormationList.js

import { useCallback, useEffect, useRef, useState } from 'react';
import { FORMATION_PAGE_SIZE, useApiClient } from '../api/ApiClient';

const EMPTY = { formations: null, totalCount: null, pageCount: 0, hasNext: false, loadId: 0 };

const range = (from, to) => Array.from({ length: to - from }, (_, index) => from + index);

// 팀의 라인업 목록을 페이지 단위로 불러옵니다. formations는 처음 불러오기 전까지 null입니다.
// error: 'list'(처음부터 다시 불러오기 실패) | 'more'(다음 페이지 실패) | null
export const useFormationList = (teamId) => {
  const api = useApiClient();
  const [list, setList] = useState(EMPTY);
  const [error, setError] = useState(null);
  const listRef = useRef(EMPTY); // 화면이 다시 그려지기 전에도 최신 목록을 읽습니다.
  const requestId = useRef(0); // 마지막 요청의 응답만 반영합니다.
  const isLoading = useRef(false);

  // from부터 to 앞까지의 페이지를 불러옵니다. 0부터 불러오면 목록을 새로 바꾸고, 아니면 뒤에 붙입니다.
  // 성공하면 true, 실패하면 false, 응답을 버렸으면 undefined를 반환합니다.
  const loadPages = useCallback(
    async (from, to) => {
      const id = ++requestId.current;
      const isMore = from > 0;
      isLoading.current = true;

      try {
        const pages = await Promise.all(range(from, to).map((page) => api.getFormationPage(teamId, { page })));
        if (id !== requestId.current) return undefined;

        // 그사이 다른 기기에서 라인업을 만들면 순서가 밀려 같은 라인업이 다음 페이지에 또 올 수 있습니다.
        const loaded = [...(isMore ? listRef.current.formations : []), ...pages.flatMap(({ data }) => data.content)];
        const { totalCount, hasNext } = pages.at(-1).data;
        listRef.current = {
          formations: [...new Map(loaded.map((formation) => [formation.formationId, formation])).values()],
          totalCount,
          pageCount: to,
          hasNext,
          loadId: id,
        };
        setList(listRef.current);
        setError(null);
        return true;
      } catch (err) {
        if (id !== requestId.current) return undefined;
        console.error('포메이션 목록 조회 실패:', err);
        setError(isMore ? 'more' : 'list');
        return false;
      } finally {
        if (id === requestId.current) isLoading.current = false;
      }
    },
    [api, teamId]
  );

  // 보던 위치가 유지되도록, 지금까지 불러온 만큼 다시 불러옵니다.
  const reload = useCallback(() => loadPages(0, Math.max(listRef.current.pageCount, 1)), [loadPages]);

  // 다른 요청이 끝나기를 기다리는 동안에는 무시합니다. 그 요청이 끝나면 loadId가 바뀌어 화면이 다시 부릅니다.
  const loadMore = useCallback(() => {
    const { pageCount, hasNext } = listRef.current;
    if (hasNext && !isLoading.current) loadPages(pageCount, pageCount + 1);
  }, [loadPages]);

  // 남은 페이지를 모두 불러온 뒤 전체 목록을 반환합니다. 실패하면 null, 그사이 화면을 떠났으면 undefined입니다.
  const loadAll = useCallback(async () => {
    const { pageCount, hasNext, totalCount } = listRef.current;
    if (hasNext) {
      const lastPage = Math.max(Math.ceil(totalCount / FORMATION_PAGE_SIZE), pageCount + 1);
      const isLoaded = await loadPages(pageCount, lastPage);
      if (!isLoaded) return isLoaded === false ? null : undefined;
    }
    return listRef.current.formations;
  }, [loadPages]);

  useEffect(() => {
    listRef.current = EMPTY;
    loadPages(0, 1);
    return () => {
      requestId.current += 1; // 화면을 떠난 뒤에 온 응답은 버립니다.
    };
  }, [loadPages]);

  return { ...list, error, setError, reload, loadMore, loadAll };
};
