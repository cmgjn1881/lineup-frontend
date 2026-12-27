// 포메이션 화면과 그 로딩 화면(FormationSkeleton)이 함께 쓰는 크기입니다.

// 경기장을 남는 공간에 꽉 채웁니다. (6rem은 경기장 위쪽 영역의 높이) 세로로 긴 화면에서도 2:3보다 길어지지는 않습니다.
// 10rem은 키보드가 올라온 때처럼 아주 낮은 화면을 위한 최소 높이이며, 이때만 스크롤됩니다.
export const PITCH_SIZE = 'h-[max(10rem,min(100cqh-6rem,150cqw))]';

// 맨 위나 아래에 있는 선수의 이름과 출전 막대가 경기장 밖으로 잘리지 않도록 남겨 두는 높이.
// 화면에 그리는 위치만 바꾸고, 저장하는 좌표는 그대로입니다.
export const PITCH_INSET = '[--inset-top:2.5rem] [--inset-bottom:3.125rem] compact:[--inset-top:1.875rem] compact:[--inset-bottom:2.375rem]';

// 이보다 낮은 화면(아이폰 SE 등)에서는 선수 목록까지 놓으면 경기장이 너무 작아져 자리 이름을 표시할 수 없습니다.
// 이때는 목록을 빼고, 자리를 누르면 바텀 시트에서 선수를 고르게 합니다.
export const LOW_SCREEN = '(max-height: 757px)';
