const dataUrls = new Map();

const toDataUrl = (url) => {
  if (!dataUrls.has(url)) {
    const request = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`글꼴 요청 실패: ${response.status}`);
        return response.blob();
      })
      .then(
        (blob) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          })
      );
    request.catch(() => dataUrls.delete(url));
    dataUrls.set(url, request);
  }
  return dataUrls.get(url);
};

const getFontFaces = () =>
  [...document.styleSheets].flatMap((sheet) => {
    try {
      return [...sheet.cssRules]
        .filter((rule) => rule instanceof CSSFontFaceRule)
        .map((rule) => ({ rule, baseUrl: sheet.href || document.baseURI }));
    } catch {
      return []; // 다른 도메인의 스타일시트는 읽을 수 없습니다.
    }
  });

// 'U+ac00-ac02, U+20' 형태의 범위에 해당하는 글자가 있는지 확인합니다.
const coversText = (unicodeRange, codePoints) => {
  if (!unicodeRange) return true;
  return unicodeRange.split(',').some((range) => {
    const [start, end = start] = range
      .trim()
      .replace(/^U\+/i, '')
      .split('-')
      .map((hex) => parseInt(hex, 16));
    return codePoints.some((code) => code >= start && code <= end);
  });
};

// 글꼴 CSS를 만듭니다. 한글 글꼴은 조각이 많아, 실제로 쓰인 글자의 조각만 넣습니다.
const getFontCSS = async (element) => {
  const inputs = [...element.querySelectorAll('input')].map((input) => input.value);
  const codePoints = [...new Set([element.textContent, ...inputs].join(''))].map((char) => char.codePointAt(0));

  const faces = getFontFaces().filter(({ rule }) =>
    coversText(rule.style.getPropertyValue('unicode-range'), codePoints)
  );
  const css = await Promise.all(
    faces.map(async ({ rule, baseUrl }) => {
      const url = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)["']?\)/)?.[1];
      if (!url) return '';
      const dataUrl = await toDataUrl(new URL(url, baseUrl).href);
      const property = (name) => `${name}:${rule.style.getPropertyValue(name)};`;
      return `@font-face{${property('font-family')}${property('font-style')}${property('font-weight')}${
        rule.style.getPropertyValue('unicode-range') && property('unicode-range')
      }src:url(${dataUrl});}`;
    })
  );
  return css.join('\n');
};

// SVG 안에서 var(--color-...)로 쓴 디자인 값을 실제 값으로 정의합니다.
const getVariableCSS = (element) => {
  const names = new Set([...element.innerHTML.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]));
  const rootStyle = getComputedStyle(document.documentElement);
  return `*{${[...names].map((name) => `${name}:${rootStyle.getPropertyValue(name)};`).join('')}}`;
};

// html-to-image가 이미지에 담지 못하는 디자인 값과 글꼴을 CSS로 만듭니다.
export const getCaptureStyles = async (element) => {
  // 글꼴을 못 넣어도 공유는 되어야 하므로, 실패하면 기기의 기본 글꼴로 만듭니다.
  const fontCSS = await getFontCSS(element).catch((error) => {
    console.error('이미지에 글꼴을 넣지 못했습니다.', error);
    return '';
  });
  return `${getVariableCSS(element)}\n${fontCSS}`;
};
