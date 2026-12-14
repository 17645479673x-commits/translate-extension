// brain 平台 API 代理。内容脚本的 fetch 受页面 CORS 限制，service worker 不受，所以统一走这里。
// 鉴权：用户在弹窗里粘贴 token，brain 的 UserContextInterceptor 支持 ?token= 参数。
// 朗读：页面 CSP 会拦内容脚本里的 data: 音频，所以 mp3 转给 offscreen 文档播放。

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: "offscreen.html",
    reasons: ["AUDIO_PLAYBACK"],
    justification: "播放 brain TTS 返回的语音（页面 CSP 拦截了注入音频）",
  });
}

async function handle(msg) {
  const { server, token } = await chrome.storage.local.get(["server", "token"]);
  if (!server || !token) return { error: "请先在插件弹窗里配置服务器地址和 token" };
  const post = (path, body) => fetch(server.replace(/\/+$/, "") + path + "?token=" + encodeURIComponent(token), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  switch (msg.type) {
    case "translate": {
      const text = String(msg.text || "").trim();
      // ponytail: 单向自动判断——含中文译成中文，否则译成英文；要手动切换语言再加个按钮
      const toEn = !/[\u4e00-\u9fff]/.test(text);
      const res = await post("/ai/chat", {
        input: `把下面的内容${toEn ? "翻译成英文" : "翻译成中文"}，只输出译文，不要任何解释：\n${text}`,
      });
      if (res.status === 401) return { error: "token 无效或已过期，请在插件弹窗里更新" };
      if (!res.ok) return { error: "翻译接口错误 " + res.status };
      const data = await res.json();
      return { output: (data.output || "").trim() };
    }
    case "tts": {
      const res = await post("/audio/tts", { text: msg.text });
      if (res.status === 401) return { error: "token 无效或已过期，请在插件弹窗里更新" };
      if (!res.ok) return { error: "朗读接口错误 " + res.status };
      const bytes = new Uint8Array(await res.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      await ensureOffscreen();
      const r = await chrome.runtime.sendMessage({ type: "play", mp3: btoa(bin) });
      if (r?.error) return { error: r.error };
      return { ok: true };
    }
  }
  return { error: "未知消息 " + msg.type };
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  handle(msg).then(reply).catch((e) => reply({ error: String(e?.message || e) }));
  return true; // 异步回复
});
