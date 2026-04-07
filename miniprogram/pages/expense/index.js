const { playClickSound, destroyClickSound } = require("../../utils/clickSound");

Page({
  data: {
    currentDate: "",
    amount: "",
    category: "餐饮",
    note: "",
    canSubmit: false,
    categories: [
      { name: "餐饮", icon: "/images/icons/expense-canyi.png" },
      { name: "居住", icon: "/images/icons/expense-juzhu.png" },
      { name: "交通", icon: "/images/icons/expense-jiaotong.png" },
      { name: "购物", icon: "/images/icons/expense-gouwu.png" },
      { name: "娱乐", icon: "/images/icons/expense-yule.png" },
      { name: "社交", icon: "/images/icons/expense-shejiao.png" },
      { name: "健康", icon: "/images/icons/expense-jiankang.png" },
      { name: "投资", icon: "/images/icons/expense-touzi.png" },
    ],
    chatText: "把账单填好，等下本兔帮你看看有没有乱花钱。",
    aiTips: [
      "把账单填好，等下本兔帮你看看有没有乱花钱。",
      "试试写上备注，月底复盘会更快找到高频支出。",
      "先记下来就赢了，记账最难的是第一步。",
      "本兔提醒: 大额支出可以在备注里写用途。",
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

  onSelectCategory(e) {
    playClickSound();
    const { name } = e.currentTarget.dataset;
    if (!name) return;

    this.setData({
      category: name,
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

  handleSaveExpense() {
    playClickSound();
    const { amount, category, note } = this.data;
    const amountNum = Number(amount);
    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
      wx.showToast({
        title: "请输入有效金额",
        icon: "none",
      });
      return;
    }

    const record = {
      id: `exp_${Date.now()}`,
      type: "expense",
      amount: amountNum.toFixed(2),
      category,
      note: note.trim(),
      createdAt: Date.now(),
    };

    const key = "local_expense_records";
    const list = wx.getStorageSync(key) || [];
    wx.setStorageSync(key, [record, ...list]);

    wx.showToast({
      title: "已保存",
      icon: "success",
    });

    this.setData({
      amount: "",
      note: "",
      category: "餐饮",
      canSubmit: false,
    });
  },

  onUnload() {
    destroyClickSound();
  },
});
