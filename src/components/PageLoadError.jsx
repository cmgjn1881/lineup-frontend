import React from 'react';
import Button from './common/Button';

const PageLoadError = () => (
  <div className="p-4 mt-8 text-center">
    <p className="text-ink-2">페이지를 불러오지 못했습니다. 네트워크 연결을 확인해주세요.</p>
    <Button
      variant="secondary"
      onClick={() => window.location.reload()}
      className="mt-4 mx-auto"
    >
      새로고침
    </Button>
  </div>
);

export default PageLoadError;
