const $ = (id) => document.getElementById(id);

const DEFAULT_WORKFLOW_ID = "5RFHzuBS"; // 划词翻译-翻译

chrome.storage.local.get(["server", "token", "workflowId"], ({ server, token, workflowId }) => {
  $("server").value = server || "http://192.168.31.73:10100";
  $("token").value = token || "";
  $("workflowId").value = workflowId || DEFAULT_WORKFLOW_ID;
  $("status").textContent = token ? "已配置 ✓" : "未配置";
});

$("save").addEventListener("click", async () => {
  await chrome.storage.local.set({
    server: $("server").value.trim(),
    token: $("token").value.trim(),
    workflowId: $("workflowId").value.trim() || DEFAULT_WORKFLOW_ID,
  });
  $("status").textContent = "已保存 ✓";
});
