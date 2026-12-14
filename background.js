// brain 平台 API 代理。内容脚本的 fetch 受页面 CORS 限制，service worker 不受，所以统一走这里。
// 鉴权：brain 的 UserContextInterceptor 支持 cookie 或 ?token= 参数，这里用参数，免管 cookie。

async function handle(msg) {
  const { server, token } = await chrome.storage.local.get(["server", "token"]);
  // login 自带 server（首次使用还没存过），其余消息才要求已配置
  const base = msg.type === "login" ? msg.server : server;
  if (msg.type !== "login" && !base) return { error: "请先在插件弹窗里配置服务器地址并登录" };
  const url = (path) => base.replace(/\/+$/, "") + path + (token ? `?token=${encodeURIComponent(token)}` : "");
  const post = (path, body) => fetch(url(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  switch (msg.type) {
    case "login": {
      const res = await post("/auth/login", { name: msg.name, passwd: msg.passwd });
      if (!res.ok) return { error: "登录失败（账号或密码错误）" };
      const token = (res.headers.get("set-cookie") || "").match(/token=([^;]+)/)?.[1];
      if (!token) return { error: "登录响应里没有 token" };
      await chrome.storage.local.set({ server: msg.server, token });
      return { ok: true };
    }
    case "translate": {
      const text = String(msg.text || "").trim();
      // ponytail: 单向自动判断——含中文译成中文，否则译成英文；要手动切换语言再加个按钮
      const toEn = !/[\u4e00-\u9fff]/.test(text);
      const res = await post("/ai/chat", {
        input: `把下面的内容${toEn ? "翻译成英文" : "翻译成中文"}，只输出译文，不要任何解释：\n${text}`,
      });
      if (res.status === 401) return { error: "登录已过期，请在插件弹窗里重新登录" };
      if (!res.ok) return { error: "翻译接口错误 " + res.status };
      const data = await res.json();
      return { output: (data.output || "").trim() };
    }
    case "tts": {
      const res = await post("/audio/tts", { text: msg.text });
      if (!res.ok) return { error: "朗读接口错误 " + res.status };
      const bytes = new Uint8Array(await res.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { mp3: btoa(bin) }; // 内容脚本直接用 data:audio/mpeg;base64 播放，免建 blob
    }
  }
  return { error: "未知消息 " + msg.type };
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  handle(msg).then(reply).catch((e) => reply({ error: String(e?.message || e) }));
  return true; // 异步回复
});
