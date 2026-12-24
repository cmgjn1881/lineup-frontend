// src/hooks/useFormationShare.js

import { useState } from 'react';
import { toBlob } from 'html-to-image';
import toast from 'react-hot-toast';
import { getCaptureStyles } from '../utils/captureStyles';

const RENDER_WAIT_MS = 100;
const DOWNLOAD_CLEANUP_MS = 100;
const PITCH_BACKGROUND = '#0A1F0C'; // 이미지의 빈 공간이 투명하게 나오지 않도록 경기장과 비슷한 색을 씁니다.

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const captureQuarter = async (pitchElement, quarter) => {
  const fontEmbedCSS = await getCaptureStyles(pitchElement);
  const blob = await toBlob(pitchElement, { quality: 0.95, backgroundColor: PITCH_BACKGROUND, fontEmbedCSS });
  return new File([blob], `formation_Q${quarter}.png`, { type: 'image/png' });
};

const shareFiles = async (files, teamName) => {
  try {
    await navigator.share({
      files,
      title: `${teamName} 포메이션`,
      text: `[${teamName}] 포메이션을 확인하세요.`,
    });
  } catch (error) {
    // 사용자가 공유를 취소한 경우(AbortError)는 오류로 처리하지 않습니다.
    if (error.name !== 'AbortError') {
      toast.error('공유에 실패했습니다.');
    }
  }
};

const downloadFiles = (files) => {
  toast('이미지를 다운로드합니다.');
  for (const file of files) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    document.body.appendChild(link);
    link.click();

    // 브라우저가 다운로드를 처리할 시간을 준 뒤 정리합니다.
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(link.href);
    }, DOWNLOAD_CLEANUP_MS);
  }
};

// 선택한 쿼터를 차례로 화면에 그려 이미지로 만들고, 공유하거나 다운로드합니다.
export const useFormationShare = ({ teamName, pitchElement, setActiveQuarter }) => {
  const [isSharing, setIsSharing] = useState(false);
  const [capturingQuarter, setCapturingQuarter] = useState(null);

  const shareQuarters = async (quarters) => {
    if (!pitchElement) {
      toast.error('오류: 이미지 생성 대상을 찾을 수 없습니다.');
      return;
    }

    setIsSharing(true);
    const loadingToast = toast.loading('이미지 생성 중...');

    const files = [];
    for (const quarter of quarters) {
      setActiveQuarter(Number(quarter));
      setCapturingQuarter(quarter);
      // 바뀐 쿼터가 화면에 그려지기 전에 캡처하지 않도록 기다립니다.
      await wait(RENDER_WAIT_MS);

      try {
        files.push(await captureQuarter(pitchElement, quarter));
      } catch (error) {
        console.error(`쿼터 ${quarter} 이미지 생성 실패:`, error);
        toast.error(`쿼터 ${quarter} 이미지 생성에 실패했습니다.`);
      }
    }

    setCapturingQuarter(null);
    toast.dismiss(loadingToast);

    if (files.length > 0) {
      if (navigator.share && navigator.canShare?.({ files })) {
        await shareFiles(files, teamName);
      } else {
        // PC 브라우저처럼 파일 공유를 지원하지 않는 경우
        downloadFiles(files);
      }
    }
    setIsSharing(false);
  };

  return { isSharing, capturingQuarter, shareQuarters };
};
