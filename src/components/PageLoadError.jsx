import React from 'react';

const PageLoadError = () => (
  <div className="p-4 mt-8 text-center">
    <p className="text-red-500">페이지를 불러오지 못했습니다. 네트워크 연결을 확인해주세요.</p>
    <button
      onClick={() => window.location.reload()}
      className="mt-4 py-2 px-4 border border-[#6B6B6B] bg-[#0D1117] text-white rounded-lg hover:bg-gray-700"
    >
      새로고침
    </button>
  </div>
);

export default PageLoadError;
