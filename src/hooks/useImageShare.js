// src/hooks/useImageShare.js

import { useRef, useState } from 'react';
import { toBlob } from 'html-to-image';
import toast from 'react-hot-toast';
import { getCaptureStyles } from '../utils/captureStyles';

const DOWNLOAD_CLEANUP_MS = 100;
const PIXEL_RATIO = 4; // 304x380 카드를 1216x1520 이미지로 만듭니다.

const createFile = async ({ element, fileName }) => {
  const fontEmbedCSS = await getCaptureStyles(element);
  const blob = await toBlob(element, { pixelRatio: PIXEL_RATIO, fontEmbedCSS });
  if (!blob) throw new Error('이미지를 만들지 못했습니다.');
  return new File([blob], fileName, { type: 'image/png' });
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

// 화면의 카드를 이미지로 만들어 저장하거나 공유합니다. images는 { element, fileName } 목록입니다.
// 이 훅을 쓰는 동안 카드 내용은 바뀌지 않는다고 보고, 한 번 만든 이미지는 다시 씁니다.
export const useImageShare = () => {
  const [isWorking, setIsWorking] = useState(false);
  const filesRef = useRef(new Map());

  const createFiles = async (images) => {
    const files = [];
    for (const image of images) {
      if (!filesRef.current.has(image.fileName)) filesRef.current.set(image.fileName, await createFile(image));
      files.push(filesRef.current.get(image.fileName));
    }
    return files;
  };

  const run = async (images, action) => {
    setIsWorking(true);
    try {
      await action(await createFiles(images));
    } catch (error) {
      console.error('이미지 생성 실패:', error);
      toast.error('이미지 생성에 실패했습니다.');
    } finally {
      setIsWorking(false);
    }
  };

  const saveImages = (images) => run(images, downloadFiles);

  const shareImages = (images, teamName) =>
    run(images, async (files) => {
      // PC 브라우저처럼 파일 공유를 지원하지 않는 경우
      if (!navigator.share || !navigator.canShare?.({ files })) {
        downloadFiles(files);
        return;
      }
      try {
        await navigator.share({
          files,
          title: `${teamName} 포메이션`,
          text: `[${teamName}] 포메이션을 확인하세요.`,
        });
      } catch (error) {
        if (error.name === 'AbortError') return; // 사용자가 공유를 취소했습니다.
        // 이미지를 만드는 데 오래 걸리면 브라우저가 공유 창을 막습니다. 다시 누르면 만들어 둔 이미지로 바로 열립니다.
        toast.error(
          error.name === 'NotAllowedError' ? '이미지가 준비됐어요. 공유하기를 한 번 더 눌러주세요.' : '공유에 실패했습니다.'
        );
      }
    });

  return { isWorking, saveImages, shareImages };
};
