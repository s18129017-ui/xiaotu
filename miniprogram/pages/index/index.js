// index.js
const { playClickSound, destroyClickSound } = require("../../utils/clickSound");

Page({
  data: {
    showTip: false,
    powerList: [
      {
        title: "云托管",
        tip: "不限语言的全托管容器服务",
        showItem: false,
        item: [
          {
            type: "cloudbaserun",
            title: "云托管调用",
          },
        ],
      },
      {
        title: "云函数",
        tip: "安全、免鉴权运行业务代码",
        showItem: false,
        item: [
          {
            type: "getOpenId",
            title: "获取OpenId",
          },
          {
            type: "getMiniProgramCode",
            title: "生成小程序码",
          },
        ],
      },
      {
        title: "数据库",
        tip: "安全稳定的文档型数据库",
        showItem: false,
        item: [
          {
            type: "createCollection",
            title: "创建集合",
          },
          {
            type: "selectRecord",
            title: "增删改查记录",
          },
          // {
          //   title: '聚合操作',
          //   page: 'sumRecord',
          // },
        ],
      },
      {
        title: "云存储",
        tip: "自带CDN加速文件存储",
        showItem: false,
        item: [
          {
            type: "uploadFile",
            title: "上传文件",
          },
        ],
      },
      {
        title: "AI 接入能力",
        tip: "云开发 AI 接入能力",
        showItem: false,
        item: [
          {
            type: "model-guide",
            title: "大模型对话指引",
          },
        ],
      },
      {
        title: "AI 智能开发小程序",
        tip: "连接 AI 开发工具与 MCP 开发小程序",
        type: "ai-assistant",
        skipEnvCheck: true,
        showItem: false,
        item: [],
      },
    ],
    haveCreateCollection: false,
    title: "",
    content: "",
    isNavigatingExpense: false,
    isNavigatingIncome: false,
    recentRecords: [],
  },

  onShow() {
    this.loadRecentRecords();
  },

  loadRecentRecords() {
    const expenseList = wx.getStorageSync("local_expense_records") || [];
    const incomeList = wx.getStorageSync("local_income_records") || [];

    const normalizedExpense = expenseList.map((item) =>
      this.normalizeRecentRecord(item, "expense")
    );
    const normalizedIncome = incomeList.map((item) =>
      this.normalizeRecentRecord(item, "income")
    );

    const recentRecords = [...normalizedExpense, ...normalizedIncome]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, 4);

    this.setData({
      recentRecords,
    });
  },

  normalizeRecentRecord(item, kind) {
    const dt = new Date(item.createdAt || Date.now());
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    const hh = String(dt.getHours()).padStart(2, "0");
    const mi = String(dt.getMinutes()).padStart(2, "0");
    const label = kind === "expense" ? item.category : item.source;

    return {
      id: item.id || `${kind}_${dt.getTime()}`,
      type: kind === "expense" ? "out" : "in",
      name: label || (kind === "expense" ? "支出" : "收入"),
      note: item.note || "无备注",
      time: `${mm}/${dd} ${hh}:${mi}`,
      amount: Number(item.amount || 0).toFixed(2),
      icon: this.pickRecentIcon(label, kind),
      createdAt: item.createdAt || Date.now(),
    };
  },

  pickRecentIcon(label, kind) {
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

  onGoExpense() {
    playClickSound();
    if (this._isNavigatingExpense) {
      return;
    }

    this._isNavigatingExpense = true;

    wx.navigateTo({
      url: "/pages/expense/index",
      fail: () => {
        this._isNavigatingExpense = false;
      },
      complete: () => {
        this._isNavigatingExpense = false;
      },
    });
  },

  onGoIncome() {
    playClickSound();
    if (this._isNavigatingIncome) {
      return;
    }

    this._isNavigatingIncome = true;

    wx.navigateTo({
      url: "/pages/income/index",
      fail: () => {
        this._isNavigatingIncome = false;
      },
      complete: () => {
        this._isNavigatingIncome = false;
      },
    });
  },

  onGoRecords() {
    playClickSound();
    wx.navigateTo({
      url: "/pages/records/index",
    });
  },

  onUnload() {
    destroyClickSound();
  },

  onClickPowerInfo(e) {
    const app = getApp();
    const index = e.currentTarget.dataset.index;
    const powerList = this.data.powerList;
    const selectedItem = powerList[index];
    
    // 检查是否跳过环境配置检测
    if (!selectedItem.skipEnvCheck && !app.globalData.env) {
      wx.showModal({
        title: "提示",
        content: "请在 `miniprogram/app.js` 中正确配置 `env` 参数",
      });
      return;
    }
    if (selectedItem.link) {
      wx.navigateTo({
        url: `../web/index?url=${selectedItem.link}&title=${selectedItem.title}`,
      });
    } else if (selectedItem.type) {
      wx.navigateTo({
        url: `/pages/example/index?envId=${this.data.selectedEnv?.envId}&type=${selectedItem.type}`,
      });
    } else if (selectedItem.page) {
      wx.navigateTo({
        url: `/pages/${selectedItem.page}/index`,
      });
    } else if (
      selectedItem.title === "数据库" &&
      !this.data.haveCreateCollection
    ) {
      this.onClickDatabase(powerList, selectedItem);
    } else {
      selectedItem.showItem = !selectedItem.showItem;
      this.setData({
        powerList,
      });
    }
  },

  jumpPage(e) {
    const { type, page } = e.currentTarget.dataset;
    console.log("jump page", type, page);
    if (type) {
      wx.navigateTo({
        url: `/pages/example/index?envId=${this.data.selectedEnv?.envId}&type=${type}`,
      });
    } else {
      wx.navigateTo({
        url: `/pages/${page}/index?envId=${this.data.selectedEnv?.envId}`,
      });
    }
  },

  onClickDatabase(powerList, selectedItem) {
    wx.showLoading({
      title: "",
    });
    wx.cloud
      .callFunction({
        name: "quickstartFunctions",
        data: {
          type: "createCollection",
        },
      })
      .then((resp) => {
        if (resp.result.success) {
          this.setData({
            haveCreateCollection: true,
          });
        }
        selectedItem.showItem = !selectedItem.showItem;
        this.setData({
          powerList,
        });
        wx.hideLoading();
      })
      .catch((e) => {
        wx.hideLoading();
        const { errCode, errMsg } = e;
        if (errMsg.includes("Environment not found")) {
          this.setData({
            showTip: true,
            title: "云开发环境未找到",
            content:
              "如果已经开通云开发，请检查环境ID与 `miniprogram/app.js` 中的 `env` 参数是否一致。",
          });
          return;
        }
        if (errMsg.includes("FunctionName parameter could not be found")) {
          this.setData({
            showTip: true,
            title: "请上传云函数",
            content:
              "在'cloudfunctions/quickstartFunctions'目录右键，选择【上传并部署-云端安装依赖】，等待云函数上传完成后重试。",
          });
          return;
        }
      });
  },
});
