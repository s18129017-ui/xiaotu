// app.js
const { envList } = require("./envList");

const ENABLE_CLOUD = false;

App({
  globalData: {
    env: "",
    enableCloud: ENABLE_CLOUD,
  },

  onLaunch() {
    if (!ENABLE_CLOUD) {
      console.log("当前为纯本地 + 外部 API 模式，已跳过云开发初始化");
      return;
    }

    if (!wx.cloud) {
      console.error("请使用 2.2.3 或以上的基础库以使用云能力");
      return;
    }

    const firstEnv = envList[0];
    const env = typeof firstEnv === "string" ? firstEnv : firstEnv?.envId;

    this.globalData.env = env || "";

    if (!env) {
      console.error("请在 miniprogram/envList.js 中配置可用的云环境 envId");
      return;
    }

    wx.cloud.init({
      env,
      traceUser: true,
    });
  },
});