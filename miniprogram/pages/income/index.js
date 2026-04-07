const { playClickSound, destroyClickSound } = require("../../utils/clickSound");

Page({
  data: {
    currentDate: "",
    amount: "",
    source: "工资",
    note: "",
    canSubmit: false,
    sources: [
      { name: "工资", icon: "/images/icons/expense-mai.png" },
      { name: "兼职", icon: "/images/icons/share.svg" },
      { name: "理财", icon: "/images/icons/business-active.png" },
      { name: "其他", icon: "/images/icons/setting.svg" },
    ],
    chatText: "收入也要记清楚，本兔帮你看看进账结构是否健康。",
    aiTips: [
      "收入也要记清楚，本兔帮你看看进账结构是否健康。",
      "固定收入和波动收入分开记，复盘更清晰。",
      "进账也要写备注，月底核对会轻松很多。",
      "本兔提醒: 收入到账时间也很重要，别忘了写。",
    ],
  },

  onLoad() {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    this.setData({
      currentDate: `${mm}/${dd}`,
    });
  },

  onReady() {
    wx.hideLoading();
  },

  onAmountInput(e) {
    const raw = (e.detail.value || "").replace(/[^\d.]/g, "");
    const parts = raw.split(".");
    const normalized = parts.length > 1
      ? `${parts[0]}.${parts.slice(1).join("")}`
      : parts[0];
    const limited = normalized.replace(/^(\d+)(\.\d{0,2}).*$/, "$1$2");

    this.setData({
      amount: limited,
      canSubmit: Number(limited) > 0,
    });
  },

  onNoteInput(e) {
    this.setData({
      note: e.detail.value || "",
    });
  },

  onSelectSource(e) {
    playClickSound();
    const { name } = e.currentTarget.dataset;
    if (!name) return;

    this.setData({
      source: name,
    });
  },

  refreshAiMessage() {
    playClickSound();
    const { aiTips, chatText } = this.data;
    const candidates = aiTips.filter((tip) => tip !== chatText);
    const next = candidates[Math.floor(Math.random() * candidates.length)] || aiTips[0];
    this.setData({
      chatText: next,
    });
  },

  handleSaveIncome() {
    playClickSound();
    const { amount, source, note } = this.data;
    const amountNum = Number(amount);
    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
      wx.showToast({
        title: "请输入有效金额",
        icon: "none",
      });
      return;
    }

    const record = {
      id: `inc_${Date.now()}`,
      type: "income",
      amount: amountNum.toFixed(2),
      source,
      note: note.trim(),
      createdAt: Date.now(),
    };

    const key = "local_income_records";
    const list = wx.getStorageSync(key) || [];
    wx.setStorageSync(key, [record, ...list]);

    wx.showToast({
      title: "已保存",
      icon: "success",
    });

    this.setData({
      amount: "",
      note: "",
      source: "工资",
      canSubmit: false,
    });
  },

  onUnload() {
    destroyClickSound();
  },
});
