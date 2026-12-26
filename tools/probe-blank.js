// 空白度探针：确认页面里没有多余元素、样式表与脚本
(() => {
  const de = document.documentElement;
  return JSON.stringify({
    bodyChildCount: document.body.children.length,
    bodyHTMLLength: document.body.innerHTML.length,
    elementCount: document.querySelectorAll('*').length,
    styleSheetCount: document.styleSheets.length,
    scriptCount: document.querySelectorAll('script').length,
    linkCount: document.querySelectorAll('link').length,
    imgCount: document.querySelectorAll('img').length,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    scrollHeight: de.scrollHeight,
    clientWidth: de.clientWidth
  });
})()
