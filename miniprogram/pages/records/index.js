const { playClickSound, destroyClickSound } = require("../../utils/clickSound");

Page({
  data: {
    currentDate: "",
    allRecords: [],
    records: [],
    filterType: "all",
    showEditModal: false,
    editForm: {
      id: "",
      kind: "",
      amount: "",
      note: "",
    },
  },

  onLoad() {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    this.setData({
      currentDate: `${mm}/${dd}`,
    });
  },

  onShow() {
    this.loadLocalRecords();
  },

  loadLocalRecords() {
    const expenseList = wx.getStorageSync("local_expense_records") || [];
    const incomeList = wx.getStorageSync("local_income_records") || [];

    const normalizedExpense = expenseList.map((item) =>
      this.normalizeRecord(item, "expense")
    );
    const normalizedIncome = incomeList.map((item) =>
      this.normalizeRecord(item, "income")
    );

    const allRecords = [...normalizedExpense, ...normalizedIncome]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    this.setData({
      allRecords,
    }, () => {
      this.applyFilter();
    });
  },

  normalizeRecord(item, kind) {
    const dt = new Date(item.createdAt || Date.now());
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    const hh = String(dt.getHours()).padStart(2, "0");
    const mi = String(dt.getMinutes()).padStart(2, "0");
    const label = kind === "expense" ? item.category : item.source;
    const icon = this.pickIcon(label, kind);
    const amount = Number(item.amount || 0).toFixed(2);

    return {
      ...item,
      kind,
      type: kind === "expense" ? "out" : "in",
      category: label || (kind === "expense" ? "支出" : "收入"),
      note: item.note || "无备注",
      time: `${mm}/${dd} ${hh}:${mi}`,
      amount: `${kind === "expense" ? "-" : "+"} ¥${amount}`,
      icon,
      createdAt: item.createdAt || Date.now(),
    };
  },

  pickIcon(label, kind) {
    const expenseMap = {
      餐饮: "/images/icons/expense-canyi.png",
      居住: "/images/icons/expense-juzhu.png",
      交通: "/images/icons/expense-jiaotong.png",
      购物: "/images/icons/expense-gouwu.png",
      娱乐: "/images/icons/expense-yule.png",
      社交: "/images/icons/expense-shejiao.png",
      健康: "/images/icons/expense-jiankang.png",
      投资: "/images/icons/expense-touzi.png",
    };
    const incomeMap = {
      工资: "/images/icons/expense-mai.png",
      兼职: "/images/icons/share.svg",
      理财: "/images/icons/business-active.png",
      其他: "/images/icons/setting.svg",
    };

    if (kind === "expense") {
      return expenseMap[label] || "/images/icons/goods-active.png";
    }
    return incomeMap[label] || "/images/icons/expense-mai.png";
  },

  onSelectFilterType(e) {
    playClickSound();
    const { type } = e.currentTarget.dataset;
    if (!type) return;

    this.setData({
      filterType: type,
    }, () => {
      this.applyFilter();
    });
  },

  applyFilter() {
    const { allRecords, filterType } = this.data;
    const records = allRecords.filter((item) => {
      if (filterType === "all") return true;
      if (filterType === "expense") return item.kind === "expense";
      return item.kind === "income";
    });

    this.setData({
      records,
    });
  },

  onEditRecord(e) {
    playClickSound();
    const { id, kind } = e.currentTarget.dataset;
    const target = this.data.allRecords.find((item) => item.id === id && item.kind === kind);
    if (!target) return;

    this.setData({
      showEditModal: true,
      editForm: {
        id: target.id,
        kind: target.kind,
        amount: String(target.amount || "").replace(/[^\d.]/g, ""),
        note: target.note === "无备注" ? "" : target.note,
      },
    });
  },

  onDeleteRecord(e) {
    playClickSound();
    const { id, kind } = e.currentTarget.dataset;
    if (!id || !kind) return;

    wx.showModal({
      title: "删除记录",
      content: "确认删除这条记录吗？",
      success: (res) => {
        if (!res.confirm) return;

        const storageKey = kind === "expense" ? "local_expense_records" : "local_income_records";
        const list = wx.getStorageSync(storageKey) || [];
        const next = list.filter((item) => item.id !== id);
        wx.setStorageSync(storageKey, next);

        this.loadLocalRecords();
        wx.showToast({
          title: "已删除",
          icon: "success",
        });
      },
    });
  },

  onEditAmountInput(e) {
    const raw = (e.detail.value || "").replace(/[^\d.]/g, "");
    const parts = raw.split(".");
    const normalized = parts.length > 1
      ? `${parts[0]}.${parts.slice(1).join("")}`
      : parts[0];
    const limited = normalized.replace(/^(\d+)(\.\d{0,2}).*$/, "$1$2");

    this.setData({
      "editForm.amount": limited,
    });
  },

  onEditNoteInput(e) {
    this.setData({
      "editForm.note": e.detail.value || "",
    });
  },

  closeEditModal() {
    playClickSound();
    this.setData({
      showEditModal: false,
    });
  },

  confirmEditRecord() {
    playClickSound();
    const { id, kind, amount, note } = this.data.editForm;
    const amountNum = Number(amount);
    if (!id || !kind) return;
    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
      wx.showToast({
        title: "请输入有效金额",
        icon: "none",
      });
      return;
    }

    const storageKey = kind === "expense" ? "local_expense_records" : "local_income_records";
    const list = wx.getStorageSync(storageKey) || [];
    const next = list.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        amount: amountNum.toFixed(2),
        note: note.trim(),
      };
    });
    wx.setStorageSync(storageKey, next);

    this.setData({
      showEditModal: false,
    });
    this.loadLocalRecords();
    wx.showToast({
      title: "已更新",
      icon: "success",
    });
  },

  noop() {},

  onUnload() {
    destroyClickSound();
  },
});
