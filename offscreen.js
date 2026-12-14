// offscreen 文档里放音频：扩展页面不受网页 CSP 限制，data: 音频可播。
let audio = null;

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type !== "play") return;
  audio?.pause();
  audio = new Audio("data:audio/mpeg;base64," + msg.mp3);
  audio.play().then(() => reply({ ok: true })).catch((e) => reply({ error: "播放失败：" + e }));
  return true;
});
