// pages/my/my.js
const { playClickSound, destroyClickSound } = require("../../utils/clickSound");

Page({
  data: {
    currentDate: "04/03",
    userInfo: {
      nickName: "我的账本",
      avatar: "/images/icons/avatar.png",
    },
    tempNickName: "",
    localStorage: {
      expenseCount: 0,
      incomeCount: 0,
      totalExpense: "0.00",
      totalIncome: "0.00",
      recentExpense: "0.00",
      recentDays: 0,
      monthExpense: "0.00",
      monthDays: 0,
    },
  },

  onLoad(options) {
    this.loadUserInfo();
    this.loadStorageStats();
  },

  onShow() {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    this.setData({ currentDate: `${mm}/${dd}` });
    this.loadStorageStats();
  },

  loadUserInfo() {
    const userInfo = wx.getStorageSync("local_user_info") || {
      nickName: "我的账本",
      avatar: "/images/icons/avatar.png",
    };
    this.setData({ userInfo });
  },

  loadStorageStats() {
    const expenses = wx.getStorageSync("local_expense_records") || [];
    const incomes = wx.getStorageSync("local_income_records") || [];

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const currentMonth = today.substring(0, 7);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const sevenDaysAgoStr = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, "0")}-${String(sevenDaysAgo.getDate()).padStart(2, "0")}`;

    const expenseTotal = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const incomeTotal = incomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const recentExpenses = expenses.filter((item) => {
      const itemDate = item.createdAt
        ? new Date(Number(item.createdAt)).toISOString().split("T")[0]
        : today;
      return itemDate >= sevenDaysAgoStr && itemDate <= today;
    });
    const recentExpenseTotal = recentExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const recentExpenseDays = new Set(
      recentExpenses.map((item) => {
        const itemDate = item.createdAt
          ? new Date(Number(item.createdAt)).toISOString().split("T")[0]
          : today;
        return itemDate;
      })
    ).size;

    const monthExpenses = expenses.filter((item) => {
      const itemDate = item.createdAt
        ? new Date(Number(item.createdAt)).toISOString().split("T")[0]
        : today;
      return itemDate.substring(0, 7) === currentMonth;
    });
    const monthExpenseTotal = monthExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const monthExpenseDays = new Set(
      monthExpenses.map((item) => {
        const itemDate = item.createdAt
          ? new Date(Number(item.createdAt)).toISOString().split("T")[0]
          : today;
        return itemDate;
      })
    ).size;

    this.setData({
      localStorage: {
        expenseCount: expenses.length,
        incomeCount: incomes.length,
        totalExpense: expenseTotal.toFixed(2),
        totalIncome: incomeTotal.toFixed(2),
        recentExpense: recentExpenseTotal.toFixed(2),
        recentDays: recentExpenseDays,
        monthExpense: monthExpenseTotal.toFixed(2),
        monthDays: monthExpenseDays,
      },
    });
  },

  onEditAvatar() {
    playClickSound();
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      success: (res) => {
        if (!res.tempFiles || !res.tempFiles[0]) return;

        const tempPath = res.tempFiles[0].tempFilePath;
        const fileName = `avatar_${Date.now()}.png`;
        const savePath = `${wx.env.USER_DATA_PATH}/${fileName}`;

        wx.getFileSystemManager().saveFile({
          tempFilePath: tempPath,
          filePath: savePath,
          success: () => {
            const userInfo = { ...this.data.userInfo, avatar: savePath };
            wx.setStorageSync("local_user_info", userInfo);
            this.setData({ userInfo });
            wx.showToast({ title: "头像已更新", icon: "success" });
          },
          fail: () => {
            wx.showToast({ title: "头像保存失败", icon: "none" });
          },
        });
      },
    });
  },

  onNickNameInput(e) {
    this.setData({ tempNickName: e.detail.value });
  },

  onSaveNickName() {
    playClickSound();
    const nickName = (this.data.tempNickName || "").trim();
    if (!nickName) {
      wx.showToast({ title: "昵称不能为空", icon: "none" });
      return;
    }

    const userInfo = { ...this.data.userInfo, nickName };
    wx.setStorageSync("local_user_info", userInfo);
    this.setData({
      userInfo,
      tempNickName: "",
    });
    wx.showToast({ title: "昵称已保存", icon: "success" });
  },

  onExportData() {
    playClickSound();
    const expenses = wx.getStorageSync("local_expense_records") || [];
    const incomes = wx.getStorageSync("local_income_records") || [];

    const csvContent = this.buildCsv(expenses, incomes);
    const fileName = `小兔记账_${new Date().toISOString().split("T")[0]}.csv`;

    wx.getFileSystemManager().writeFile({
      filePath: `${wx.env.USER_DATA_PATH}/${fileName}`,
      data: csvContent,
      encoding: "utf8",
      success: () => {
        wx.showToast({
          title: `已导出到 ${fileName}`,
          icon: "success",
        });
      },
      fail: () => {
        wx.showToast({ title: "导出失败", icon: "none" });
      },
    });
  },

  onImportData() {
    playClickSound();
    wx.chooseMessageFile({
      count: 1,
      type: "file",
      extension: ["csv", "txt"],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file || !file.path) {
          wx.showToast({ title: "未选择文件", icon: "none" });
          return;
        }

        wx.getFileSystemManager().readFile({
          filePath: file.path,
          encoding: "utf8",
          success: (readRes) => {
            try {
              const imported = this.parseImportCsv(readRes.data || "");
              if (!imported.expenses.length && !imported.incomes.length) {
                wx.showToast({ title: "未解析到有效数据", icon: "none" });
                return;
              }

              wx.showModal({
                title: "导入本地数据",
                content: `将覆盖当前本地账单并导入 ${imported.expenses.length + imported.incomes.length} 条记录，是否继续？`,
                confirmText: "继续导入",
                cancelText: "取消",
                success: (modalRes) => {
                  if (!modalRes.confirm) return;

                  wx.setStorageSync("local_expense_records", imported.expenses);
                  wx.setStorageSync("local_income_records", imported.incomes);
                  this.loadStorageStats();
                  wx.showToast({ title: "导入成功", icon: "success" });
                },
              });
            } catch (error) {
              wx.showToast({ title: "文件格式不正确", icon: "none" });
            }
          },
          fail: () => {
            wx.showToast({ title: "读取文件失败", icon: "none" });
          },
        });
      },
      fail: () => {
        wx.showToast({ title: "未选择文件", icon: "none" });
      },
    });
  },

  buildCsv(expenses, incomes) {
    const header = "类型,金额,分类,描述,记录时间,时间戳\n";
    const expenseRows = expenses
      .map((item) => this.buildCsvRow([
        "支出",
        item.amount,
        item.category || "未分类",
        item.note || item.remark || "",
        new Date(Number(item.createdAt || 0)).toISOString(),
        Number(item.createdAt || 0),
      ]))
      .join("\n");
    const incomeRows = incomes
      .map((item) => this.buildCsvRow([
        "收入",
        item.amount,
        item.source || "未分类",
        item.note || item.remark || "",
        new Date(Number(item.createdAt || 0)).toISOString(),
        Number(item.createdAt || 0),
      ]))
      .join("\n");

    return header + expenseRows + (incomeRows ? "\n" + incomeRows : "");
  },

  buildCsvRow(values) {
    return values
      .map((value) => {
        const text = value === null || value === undefined ? "" : String(value);
        if (/[",\n\r]/.test(text)) {
          return `"${text.replace(/"/g, '""')}"`;
        }
        return text;
      })
      .join(",");
  },

  parseImportCsv(content) {
    const rows = this.parseCsv(content);
    if (!rows.length) {
      throw new Error("empty csv");
    }

    const header = rows[0].map((cell) => this.normalizeImportHeader(cell));
    const typeIndex = this.findHeaderIndex(header, ["类型", "type"]);
    const amountIndex = this.findHeaderIndex(header, ["金额", "amount"]);
    const categoryIndex = this.findHeaderIndex(header, ["分类", "category", "来源", "source"]);
    const noteIndex = this.findHeaderIndex(header, ["描述", "备注", "note", "remark"]);
    const timeIndex = this.findHeaderIndex(header, ["记录时间", "时间", "createdat", "recordtime"]);
    const timestampIndex = this.findHeaderIndex(header, ["时间戳", "timestamp", "created_at"]);

    const expenses = [];
    const incomes = [];

    for (let i = 1; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row || !row.length || row.every((cell) => !String(cell || "").trim())) {
        continue;
      }

      const type = String((typeIndex >= 0 ? row[typeIndex] : row[0]) || "").trim();
      const amount = Number(String((amountIndex >= 0 ? row[amountIndex] : row[1]) || "").trim());
      const label = String((categoryIndex >= 0 ? row[categoryIndex] : row[2]) || "").trim();
      const note = String((noteIndex >= 0 ? row[noteIndex] : row[3]) || "").trim();
      const recordTime = String((timeIndex >= 0 ? row[timeIndex] : row[4]) || "").trim();
      const timestampValue = String((timestampIndex >= 0 ? row[timestampIndex] : row[5]) || "").trim();
      const createdAt = this.resolveImportTime(timestampValue, recordTime);

      if (!type || !Number.isFinite(amount) || amount <= 0) {
        continue;
      }

      if (this.isExpenseType(type)) {
        expenses.push({
          id: `exp_${createdAt}_${i}`,
          type: "expense",
          amount: amount.toFixed(2),
          category: label || "未分类",
          note,
          createdAt,
        });
        continue;
      }

      if (this.isIncomeType(type)) {
        incomes.push({
          id: `inc_${createdAt}_${i}`,
          type: "income",
          amount: amount.toFixed(2),
          source: label || "未分类",
          note,
          createdAt,
        });
      }
    }

    return { expenses, incomes };
  },

  parseCsv(content) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    const pushCell = () => {
      row.push(cell);
      cell = "";
    };

    const pushRow = () => {
      if (row.length > 0) {
        rows.push(row);
      }
      row = [];
    };

    for (let i = 0; i < content.length; i += 1) {
      const char = content[i];
      const nextChar = content[i + 1];

      if (inQuotes) {
        if (char === '"' && nextChar === '"') {
          cell += '"';
          i += 1;
        } else if (char === '"') {
          inQuotes = false;
        } else {
          cell += char;
        }
        continue;
      }

      if (char === '"') {
        inQuotes = true;
        continue;
      }

      if (char === ',') {
        pushCell();
        continue;
      }

      if (char === '\n') {
        pushCell();
        pushRow();
        continue;
      }

      if (char === '\r') {
        continue;
      }

      cell += char;
    }

    if (cell.length > 0 || row.length > 0) {
      pushCell();
      pushRow();
    }

    return rows;
  },

  normalizeImportHeader(value) {
    return String(value || "").trim().toLowerCase();
  },

  findHeaderIndex(headers, candidates) {
    return headers.findIndex((header) => candidates.includes(header));
  },

  resolveImportTime(timestampValue, recordTime) {
    const timestamp = Number(timestampValue);
    if (Number.isFinite(timestamp) && timestamp > 0) {
      return timestamp;
    }

    const parsed = Date.parse(recordTime);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }

    return Date.now();
  },

  isExpenseType(value) {
    const normalized = String(value || "").trim().toLowerCase();
    return normalized === "支出" || normalized === "expense" || normalized === "out";
  },

  isIncomeType(value) {
    const normalized = String(value || "").trim().toLowerCase();
    return normalized === "收入" || normalized === "income" || normalized === "in";
  },

  onClearData() {
    playClickSound();
    wx.showModal({
      title: "清除全部数据",
      content: "此操作不可恢复，确认清除本地所有账单数据吗？",
      confirmText: "确认清除",
      cancelText: "取消",
      success: (res) => {
        if (!res.confirm) return;

        wx.removeStorageSync("local_expense_records");
        wx.removeStorageSync("local_income_records");
        wx.removeStorageSync("local_user_info");

        this.setData({
          userInfo: { nickName: "我的账本", avatar: "/images/icons/avatar.png" },
          localStorage: {
            expenseCount: 0,
            incomeCount: 0,
            totalExpense: "0.00",
            totalIncome: "0.00",
            recentExpense: "0.00",
            recentDays: 0,
            monthExpense: "0.00",
            monthDays: 0,
          },
        });

        wx.showToast({ title: "数据已清除", icon: "success" });
      },
    });
  },

  onOpenAbout() {
    playClickSound();
    wx.showModal({
      title: "关于小兔记账",
      content: "小兔记账 v1.0\n\n一个简洁轻巧的本地记账应用，支持分类统计和趋势分析。\n\n所有数据存储在本地，隐私安全有保障。",
      showCancel: false,
      confirmText: "知道了",
    });
  },

  onOpenFeedback() {
    playClickSound();
    wx.showModal({
      title: "意见反馈",
      content: "感谢你使用小兔记账！\n\n如有建议或问题，可通过以下方式反馈：\n\n邮箱3660192071@qq.com\n📧 联系开发者",
      showCancel: false,
      confirmText: "好的",
    });
  },

  onReady() {},
  onHide() {},
  onUnload() {
    destroyClickSound();
  },
  onPullDownRefresh() {},
  onReachBottom() {},
  onShareAppMessage() {},
});
