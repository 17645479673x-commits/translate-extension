# 划词翻译浏览器插件

划词弹出「译」按钮 → 调 brain `/task/exec` 同步执行翻译工作流 → 原文/译文各一个按钮调 `/audio/tts` 朗读。
MV3 原生 JS，无构建无依赖。

## 加载

1. Chrome/Edge 打开 `chrome://extensions` → 开发者模式 → 「加载已解压的扩展程序」选本目录
2. 点插件图标 → 填 brain 服务器地址（默认 `http://192.168.31.73:10100`）、token 和翻译工作流 ID（默认 `5RFHzuBS` 划词翻译-翻译）→ 保存
3. 任意网页划词 → 点「译」

token 获取：已登录 brain/skin 站点的浏览器 F12 → Application → Cookies → 复制 `token` 的值。
（服务端动态 token 每 3 天轮换，过期后重新复制一次即可。）
工作流 ID 获取：skin 站点 `/workflow` 页面；翻译方向自动判断（含中文译英，否则译中）在工作流 prompt 里。

## 文件

| 文件 | 作用 |
|---|---|
| `background.js` | 统一调 brain API（service worker 不受页面 CORS 限制），token 用 `?token=` 参数鉴权；翻译走 `/task/exec` 同步执行工作流 |
| `content.js` / `content.css` | 划词按钮 + 译文面板 + 朗读 |
| `popup.html` / `popup.js` | 服务器地址、token、工作流 ID 配置 |
