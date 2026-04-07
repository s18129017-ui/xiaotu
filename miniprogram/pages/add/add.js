const TAB_LABEL_MAP = {
	year: "统计年份",
	month: "统计月份",
	day: "统计日期",
};

const EXPENSE_ICON_MAP = {
	餐饮: "/images/icons/expense-canyi.png",
	居住: "/images/icons/expense-juzhu.png",
	交通: "/images/icons/expense-jiaotong.png",
	购物: "/images/icons/expense-gouwu.png",
	娱乐: "/images/icons/expense-yule.png",
	社交: "/images/icons/expense-shejiao.png",
	健康: "/images/icons/expense-jiankang.png",
	投资: "/images/icons/expense-touzi.png",
};

const INCOME_ICON_MAP = {
	工资: "/images/icons/expense-mai.png",
	兼职: "/images/icons/share.svg",
	理财: "/images/icons/business-active.png",
	其他: "/images/icons/setting.svg",
};

const DEFAULT_API_BASE_URL = "https://api.deepseek.com";
const DEFAULT_MODEL = "deepseek-chat";
const DEFAULT_API_KEY = "";
const { playClickSound, destroyClickSound } = require("../../utils/clickSound");

Page({
	data: {
		currentDate: "04/03",
		activeTab: "month",
		activeTabLabel: TAB_LABEL_MAP.month,
		selectedDate: "2026-04",
		trendType: "expense",
		apiConnected: false,
		apiConfigVisible: false,
		apiBaseUrl: DEFAULT_API_BASE_URL,
		apiKey: DEFAULT_API_KEY,
		selectedModel: DEFAULT_MODEL,
		modelOptions: [],
		modelLoading: false,
		aiEnabled: false,
		totalIncome: "0.00",
		totalExpense: "0.00",
		balance: "0.00",
		healthScore: 0,
		healthLevel: "观察",
		localInsights: [],
		comparePrimaryLabel: "较上一周期",
		comparePrimaryValue: "0.00",
		comparePrimaryRate: "0.0",
		comparePrimaryDirection: "flat",
		compareSecondaryLabel: "较去年同期",
		compareSecondaryValue: "0.00",
		compareSecondaryRate: "0.0",
		compareSecondaryDirection: "flat",
		expenseCategories: [],
		incomeCategories: [],
		trendData: [],
		localSummary: "未接入 API 时，默认使用本地账单做统计分析。",
		aiAnalysis: "接入 API 并开启 AI 后，这里会显示智能分析建议。",
	},

	onLoad() {
		const now = new Date();
		const mm = String(now.getMonth() + 1).padStart(2, "0");
		const dd = String(now.getDate()).padStart(2, "0");
		const activeTab = this.data.activeTab;
		const config = this.loadApiConfig();
		const resolvedApiKey = config.apiKey || DEFAULT_API_KEY;

		this.setData({
			currentDate: `${mm}/${dd}`,
			apiBaseUrl: config.apiBaseUrl || DEFAULT_API_BASE_URL,
			apiKey: resolvedApiKey,
			selectedModel: config.selectedModel || DEFAULT_MODEL,
			apiConnected: this.checkApiConnected({ ...config, apiKey: resolvedApiKey }),
			selectedDate: this.getDefaultSelectedDate(activeTab),
		}, () => {
			this.computeLocalAnalysis();
		});
	},

	onShow() {
		this.computeLocalAnalysis();
	},

	switchTab(e) {
		playClickSound();
		const tab = e.currentTarget?.dataset?.tab;
		if (!tab || tab === this.data.activeTab) return;

		this.setData({
			activeTab: tab,
			activeTabLabel: TAB_LABEL_MAP[tab],
			selectedDate: this.getDefaultSelectedDate(tab),
		}, () => {
			this.computeLocalAnalysis();
		});
	},

	showDatePicker() {
		playClickSound();
		const options = this.getPeriodOptions();
		if (!options.length) {
			wx.showToast({
				title: "暂无可选周期",
				icon: "none",
			});
			return;
		}

		wx.showActionSheet({
			itemList: options.map((item) => item.label),
			success: (res) => {
				const selected = options[res.tapIndex];
				if (!selected) return;
				this.setData({
					selectedDate: selected.value,
				}, () => {
					this.computeLocalAnalysis();
				});
			},
		});
	},

	onToggleAi(e) {
		if (!this.data.apiConnected) {
			wx.showToast({
				title: "请先配置 API",
				icon: "none",
			});
			this.setData({ aiEnabled: false });
			this.onWakeRabbit();
			return;
		}

		const enabled = !!e.detail.value;
		this.setData({
			aiEnabled: enabled,
		}, () => {
			this.updateAiText();
		});
	},

	refreshAnalysis() {
		playClickSound();
		if (!this.data.apiConnected || !this.data.aiEnabled) {
			wx.showToast({
				title: "请先配置并开启 AI",
				icon: "none",
			});
			return;
		}

		this.requestAiAnalysis(true);
	},

	onSwitchTrendType(e) {
		playClickSound();
		const type = e.currentTarget?.dataset?.type;
		if (!type || type === this.data.trendType) return;
		this.setData({
			trendType: type,
		}, () => {
			this.computeLocalAnalysis();
		});
	},

	computeLocalAnalysis() {
		const allRecords = this.getAllLocalRecords();
		const filtered = this.filterRecordsByPeriod(
			allRecords,
			this.data.activeTab,
			this.data.selectedDate
		);

		const incomeTotalNum = filtered
			.filter((item) => item.kind === "income")
			.reduce((sum, item) => sum + item.amount, 0);
		const expenseTotalNum = filtered
			.filter((item) => item.kind === "expense")
			.reduce((sum, item) => sum + item.amount, 0);
		const balanceNum = incomeTotalNum - expenseTotalNum;

		const expenseCategories = this.buildCategoryStats(filtered, "expense");
		const incomeCategories = this.buildCategoryStats(filtered, "income");
		const trendData = this.buildTrendData(
			filtered,
			this.data.activeTab,
			this.data.selectedDate,
			this.data.trendType
		);
		const comparison = this.buildComparisons(
			allRecords,
			this.data.activeTab,
			this.data.selectedDate,
			this.data.trendType
		);
		const expenseComparison = this.buildComparisons(
			allRecords,
			this.data.activeTab,
			this.data.selectedDate,
			"expense"
		);
		const localSummary = this.buildLocalSummary(incomeTotalNum, expenseTotalNum, balanceNum, expenseCategories);
		const localInsightState = this.buildLocalInsights(
			filtered,
			incomeTotalNum,
			expenseTotalNum,
			balanceNum,
			expenseCategories,
			expenseComparison
		);

		this.setData({
			totalIncome: incomeTotalNum.toFixed(2),
			totalExpense: expenseTotalNum.toFixed(2),
			balance: balanceNum.toFixed(2),
			comparePrimaryLabel: comparison.primaryLabel,
			comparePrimaryValue: comparison.primaryDiff,
			comparePrimaryRate: comparison.primaryRate,
			comparePrimaryDirection: comparison.primaryDirection,
			compareSecondaryLabel: comparison.secondaryLabel,
			compareSecondaryValue: comparison.secondaryDiff,
			compareSecondaryRate: comparison.secondaryRate,
			compareSecondaryDirection: comparison.secondaryDirection,
			healthScore: localInsightState.healthScore,
			healthLevel: localInsightState.healthLevel,
			localInsights: localInsightState.localInsights,
			expenseCategories,
			incomeCategories,
			trendData,
			localSummary,
		}, () => {
			this.updateAiText();
		});
	},

	buildAiPayload() {
		const topExpense = this.data.expenseCategories[0] || {};
		return {
			activeTab: this.data.activeTab,
			selectedDate: this.data.selectedDate,
			trendType: this.data.trendType,
			totalIncome: Number(this.data.totalIncome || 0),
			totalExpense: Number(this.data.totalExpense || 0),
			balance: Number(this.data.balance || 0),
			comparePrimaryRate: Number(this.data.comparePrimaryRate || 0),
			compareSecondaryRate: Number(this.data.compareSecondaryRate || 0),
			topExpenseName: topExpense.name || "暂无",
			topExpensePercent: Number(topExpense.percent || 0),
		};
	},

	loadApiConfig() {
		return wx.getStorageSync("local_ai_api_config") || {};
	},

	checkApiConnected(config) {
		return !!(config && config.apiBaseUrl && config.apiKey && config.selectedModel);
	},

	onWakeRabbit() {
		playClickSound();
		this.setData({
			apiConfigVisible: true,
		});
	},

	onCloseApiConfig() {
		playClickSound();
		this.setData({
			apiConfigVisible: false,
		});
	},

	noop() {},

	onApiBaseUrlInput(e) {
		this.setData({
			apiBaseUrl: (e.detail.value || "").trim(),
		});
	},

	onApiKeyInput(e) {
		this.setData({
			apiKey: (e.detail.value || "").trim(),
		});
	},

	buildApiUrl(base, path) {
		const trimmed = (base || "").replace(/\/+$/, "");
		if (!trimmed) return "";
		if (/\/v\d+$/i.test(trimmed)) {
			return `${trimmed}${path}`;
		}
		if (/\/chat\/completions$/i.test(trimmed)) {
			if (path === "/chat/completions") return trimmed;
			return trimmed.replace(/\/chat\/completions$/i, path);
		}
		return `${trimmed}/v1${path}`;
	},

	onFetchModels() {
		playClickSound();
		const { apiBaseUrl, apiKey } = this.data;
		if (!apiBaseUrl || !apiKey) {
			wx.showToast({
				title: "先填写 URL 和 Key",
				icon: "none",
			});
			return;
		}

		const url = this.buildApiUrl(apiBaseUrl, "/models");
		if (!/^https:\/\//i.test(url)) {
			wx.showToast({
				title: "URL 必须是 https",
				icon: "none",
			});
			return;
		}

		this.setData({ modelLoading: true });
		wx.request({
			url,
			method: "GET",
			header: {
				Authorization: `Bearer ${apiKey}`,
			},
			success: (res) => {
				const list = (res.data && res.data.data) || [];
				const modelOptions = list
					.map((item) => item && item.id)
					.filter(Boolean)
					.slice(0, 30);

				if (!modelOptions.length) {
					this.setData({
						selectedModel: this.data.selectedModel || DEFAULT_MODEL,
					});
					wx.showToast({
						title: "未拉取到模型",
						icon: "none",
					});
					return;
				}

				const keepSelected = modelOptions.includes(this.data.selectedModel)
					? this.data.selectedModel
					: (modelOptions.includes(DEFAULT_MODEL) ? DEFAULT_MODEL : modelOptions[0]);

				this.setData({
					modelOptions,
					selectedModel: keepSelected,
				});

				wx.showToast({
					title: `已拉取 ${modelOptions.length} 个模型`,
					icon: "none",
				});
			},
			fail: () => {
				wx.showToast({
					title: "拉取模型失败",
					icon: "none",
				});
			},
			complete: () => {
				this.setData({ modelLoading: false });
			},
		});
	},

	onPickModel() {
		playClickSound();
		const { modelOptions } = this.data;
		if (!modelOptions.length) {
			wx.showToast({
				title: "请先拉取模型",
				icon: "none",
			});
			return;
		}

		wx.showActionSheet({
			itemList: modelOptions,
			success: (res) => {
				const model = modelOptions[res.tapIndex];
				if (!model) return;
				this.setData({ selectedModel: model });
			},
		});
	},

	onSaveApiConfig() {
		playClickSound();
		const config = {
			apiBaseUrl: (this.data.apiBaseUrl || "").trim(),
			apiKey: (this.data.apiKey || DEFAULT_API_KEY).trim(),
			selectedModel: (this.data.selectedModel || "").trim(),
		};

		if (!config.apiBaseUrl || !config.apiKey || !config.selectedModel) {
			wx.showToast({
				title: "URL、Key、模型都要填",
				icon: "none",
			});
			return;
		}

		if (!/^https:\/\//i.test(config.apiBaseUrl)) {
			wx.showToast({
				title: "URL 必须是 https",
				icon: "none",
			});
			return;
		}

		wx.setStorageSync("local_ai_api_config", config);
		this.setData({
			apiConnected: true,
			apiConfigVisible: false,
			aiEnabled: true,
		});

		wx.showToast({
			title: "API 配置已保存",
			icon: "none",
		});

		this.updateAiText();
	},

	async requestAiAnalysis(forceRefresh = false) {
		if (!this.data.apiConnected || !this.data.aiEnabled) return;

		this.setData({
			aiAnalysis: forceRefresh ? "正在刷新 AI 分析..." : "正在生成 AI 分析...",
		});

		const payload = this.buildAiPayload();
		const apiUrl = this.buildApiUrl(this.data.apiBaseUrl, "/chat/completions");

		if (!/^https:\/\//i.test(apiUrl)) {
			this.setData({
				aiAnalysis: `API 地址无效，已回退本地结论：${this.data.localSummary}`,
			});
			return;
		}

		const prompt = [
			"你是记账助手小兔，请基于以下统计输出简洁中文建议。",
			`统计周期：${payload.activeTab} ${payload.selectedDate}`,
			`收入：${payload.totalIncome}`,
			`支出：${payload.totalExpense}`,
			`结余：${payload.balance}`,
			`主要支出分类：${payload.topExpenseName}(${payload.topExpensePercent}%)`,
			`环比变化：${payload.comparePrimaryRate}%`,
			`同比变化：${payload.compareSecondaryRate}%`,
			"请输出：1句结论 + 2条行动建议。",
		].join("\n");

		try {
			const res = await new Promise((resolve, reject) => {
				wx.request({
					url: apiUrl,
					method: "POST",
					header: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${this.data.apiKey}`,
					},
					data: {
						model: this.data.selectedModel,
						temperature: 0.4,
						messages: [
							{ role: "system", content: "你是小兔记账的分析助手。" },
							{ role: "user", content: prompt },
						],
					},
					success: resolve,
					fail: reject,
				});
			});

			const analysis = res
				&& res.data
				&& res.data.choices
				&& res.data.choices[0]
				&& res.data.choices[0].message
				&& res.data.choices[0].message.content;

			if (!analysis) {
				throw new Error("empty analysis");
			}

			this.setData({
				aiAnalysis: analysis,
			});
		} catch (err) {
			this.setData({
				aiAnalysis: `AI 分析请求失败，已回退本地结论：${this.data.localSummary}`,
			});
		}
	},

	getAllLocalRecords() {
		const expenses = wx.getStorageSync("local_expense_records") || [];
		const incomes = wx.getStorageSync("local_income_records") || [];

		const normalizedExpense = expenses.map((item) => this.normalizeRecord(item, "expense"));
		const normalizedIncome = incomes.map((item) => this.normalizeRecord(item, "income"));
		return [...normalizedExpense, ...normalizedIncome];
	},

	normalizeRecord(item, kind) {
		const createdAt = Number(item.createdAt) || Date.now();
		const dt = new Date(createdAt);
		const year = String(dt.getFullYear());
		const month = `${year}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
		const day = `${month}-${String(dt.getDate()).padStart(2, "0")}`;

		return {
			kind,
			amount: Number(item.amount || 0),
			label: kind === "expense" ? item.category : item.source,
			createdAt,
			dateObj: dt,
			year,
			month,
			day,
		};
	},

	filterRecordsByPeriod(records, tab, selectedDate) {
		if (!selectedDate) return records;
		if (tab === "year") {
			return records.filter((item) => item.year === selectedDate);
		}
		if (tab === "month") {
			return records.filter((item) => item.month === selectedDate);
		}
		return records.filter((item) => item.day === selectedDate);
	},

	buildCategoryStats(records, kind) {
		const scoped = records.filter((item) => item.kind === kind);
		const total = scoped.reduce((sum, item) => sum + item.amount, 0);
		if (total <= 0) return [];

		const map = {};
		scoped.forEach((item) => {
			const key = item.label || (kind === "expense" ? "未分类支出" : "未分类收入");
			map[key] = (map[key] || 0) + item.amount;
		});

		return Object.keys(map)
			.map((name) => {
				const amount = map[name];
				const percent = ((amount / total) * 100).toFixed(1);
				return {
					name,
					amount: amount.toFixed(2),
					percent,
					icon: this.pickCategoryIcon(name, kind),
				};
			})
			.sort((a, b) => Number(b.amount) - Number(a.amount));
	},

	pickCategoryIcon(name, kind) {
		if (kind === "expense") {
			return EXPENSE_ICON_MAP[name] || "/images/icons/goods-active.png";
		}
		return INCOME_ICON_MAP[name] || "/images/icons/expense-mai.png";
	},

	buildTrendData(records, tab, selectedDate, trendType) {
		let buckets = [];

		if (tab === "year") {
			for (let m = 1; m <= 12; m += 1) {
				const label = String(m);
				const key = `${selectedDate}-${String(m).padStart(2, "0")}`;
				const value = records
					.filter((item) => item.kind === trendType && item.month === key)
					.reduce((sum, item) => sum + item.amount, 0);
				buckets.push({ label, value });
			}
		} else if (tab === "month") {
			const [y, m] = selectedDate.split("-");
			const daysInMonth = new Date(Number(y), Number(m), 0).getDate();
			for (let d = 1; d <= daysInMonth; d += 1) {
				const key = `${selectedDate}-${String(d).padStart(2, "0")}`;
				const value = records
					.filter((item) => item.kind === trendType && item.day === key)
					.reduce((sum, item) => sum + item.amount, 0);
				buckets.push({ label: String(d), value });
			}
		} else {
			const spans = ["00-03", "04-07", "08-11", "12-15", "16-19", "20-23"];
			buckets = spans.map((span, idx) => {
				const start = idx * 4;
				const end = start + 3;
				const value = records
					.filter((item) => {
						if (item.kind !== trendType || item.day !== selectedDate) return false;
						const hour = item.dateObj.getHours();
						return hour >= start && hour <= end;
					})
					.reduce((sum, item) => sum + item.amount, 0);
				return {
					label: span,
					value,
				};
			});
		}

		const max = Math.max(...buckets.map((item) => item.value), 1);
		return buckets.map((item) => ({
			label: item.label,
			height: Math.max(10, Math.round((item.value / max) * 180)),
		}));
	},

	buildComparisons(records, tab, selectedDate, trendType) {
		const currentValue = this.sumByPeriod(records, trendType, tab, selectedDate);
		const previousPeriod = this.getPreviousPeriod(tab, selectedDate);
		const previousValue = previousPeriod
			? this.sumByPeriod(records, trendType, tab, previousPeriod)
			: 0;

		const previousYearPeriod = this.getPreviousYearPeriod(tab, selectedDate);
		const previousYearValue = previousYearPeriod
			? this.sumByPeriod(records, trendType, tab, previousYearPeriod)
			: 0;

		let secondaryLabel = "较去年同期";
		if (tab === "year") {
			secondaryLabel = "较前两年";
		}

		return {
			primaryLabel: "较上一周期",
			secondaryLabel,
			primaryDiff: this.formatSigned(currentValue - previousValue),
			primaryRate: this.calcRate(currentValue, previousValue),
			primaryDirection: this.getDirection(currentValue - previousValue),
			secondaryDiff: this.formatSigned(currentValue - previousYearValue),
			secondaryRate: this.calcRate(currentValue, previousYearValue),
			secondaryDirection: this.getDirection(currentValue - previousYearValue),
		};
	},

	sumByPeriod(records, kind, tab, periodValue) {
		if (!periodValue) return 0;
		return records
			.filter((item) => {
				if (item.kind !== kind) return false;
				if (tab === "year") return item.year === periodValue;
				if (tab === "month") return item.month === periodValue;
				return item.day === periodValue;
			})
			.reduce((sum, item) => sum + item.amount, 0);
	},

	getPreviousPeriod(tab, selectedDate) {
		if (!selectedDate) return "";
		if (tab === "year") {
			return String(Number(selectedDate) - 1);
		}

		if (tab === "month") {
			const [year, month] = selectedDate.split("-").map(Number);
			const date = new Date(year, month - 2, 1);
			return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
		}

		const [y, m, d] = selectedDate.split("-").map(Number);
		const date = new Date(y, m - 1, d - 1);
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
	},

	getPreviousYearPeriod(tab, selectedDate) {
		if (!selectedDate) return "";
		if (tab === "year") {
			return String(Number(selectedDate) - 2);
		}

		if (tab === "month") {
			const [year, month] = selectedDate.split("-").map(Number);
			return `${year - 1}-${String(month).padStart(2, "0")}`;
		}

		const [year, month, day] = selectedDate.split("-").map(Number);
		const date = new Date(year - 1, month - 1, day);
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
	},

	calcRate(current, base) {
		if (base <= 0) {
			return current > 0 ? "100.0" : "0.0";
		}
		return (((current - base) / base) * 100).toFixed(1);
	},

	formatSigned(value) {
		if (value > 0) return `+${value.toFixed(2)}`;
		return value.toFixed(2);
	},

	getDirection(diff) {
		if (diff > 0) return "up";
		if (diff < 0) return "down";
		return "flat";
	},

	buildLocalSummary(incomeTotal, expenseTotal, balance, expenseCategories) {
		const topExpense = expenseCategories[0];
		const topText = topExpense
			? `主要支出在${topExpense.name}（${topExpense.percent}%）`
			: "当前周期暂无支出分类数据";
		return `本地统计：收入 ¥${incomeTotal.toFixed(2)}，支出 ¥${expenseTotal.toFixed(2)}，结余 ¥${balance.toFixed(2)}。${topText}。`;
	},

	buildLocalInsights(filtered, incomeTotal, expenseTotal, balance, expenseCategories, expenseComparison) {
		const localInsights = [];
		let score = 100;

		if (incomeTotal <= 0 && expenseTotal > 0) {
			score -= 35;
			localInsights.push("当前周期有支出但无收入记录，建议先补录收入来源，避免统计偏差。");
		} else if (incomeTotal > 0) {
			const savingRate = balance / incomeTotal;
			if (savingRate < 0) {
				score -= 30;
				localInsights.push("本期支出已超过收入，建议先压缩可选消费，再复盘大额支出。")
			} else if (savingRate < 0.2) {
				score -= 15;
				localInsights.push("结余率低于 20%，可尝试设置固定储蓄比例（如每笔收入先留 20%）。")
			} else {
				localInsights.push(`结余率 ${(savingRate * 100).toFixed(1)}%，资金结构相对稳定。`);
			}
		}

		const topExpense = expenseCategories[0];
		if (topExpense) {
			const topPercent = Number(topExpense.percent || 0);
			if (topPercent >= 50) {
				score -= 15;
				localInsights.push(`支出集中在${topExpense.name}（${topPercent.toFixed(1)}%），建议设置该分类上限。`);
			} else {
				localInsights.push(`最高支出分类为${topExpense.name}（${topPercent.toFixed(1)}%），结构较均衡。`);
			}
		}

		const expenseRate = Number(expenseComparison.primaryRate || 0);
		if (expenseComparison.primaryDirection === "up" && expenseRate >= 15) {
			score -= 10;
			localInsights.push(`支出较上一周期上升 ${expenseRate.toFixed(1)}%，建议关注近期新增消费项。`);
		} else if (expenseComparison.primaryDirection === "down") {
			localInsights.push(`支出较上一周期下降 ${Math.abs(expenseRate).toFixed(1)}%，控支趋势良好。`);
		}

		const expenseRecords = filtered.filter((item) => item.kind === "expense");
		const uniqueDays = new Set(expenseRecords.map((item) => item.day)).size;
		if (expenseTotal > 0 && uniqueDays > 0) {
			const avgDailyExpense = expenseTotal / uniqueDays;
			localInsights.push(`有消费记录的日均支出约 ¥${avgDailyExpense.toFixed(2)}。`);
		}

		score = Math.max(0, Math.min(100, Math.round(score)));
		let healthLevel = "观察";
		if (score >= 80) healthLevel = "良好";
		else if (score >= 60) healthLevel = "稳住";
		else if (score >= 40) healthLevel = "预警";
		else healthLevel = "风险";

		return {
			healthScore: score,
			healthLevel,
			localInsights: localInsights.slice(0, 5),
		};
	},

	updateAiText(forceRefresh = false) {
		const { apiConnected, aiEnabled, localSummary } = this.data;
		if (!apiConnected) {
			this.setData({
				aiAnalysis: `未配置 API，当前展示本地分析结论：${localSummary}`,
			});
			return;
		}

		if (!aiEnabled) {
			this.setData({
				aiAnalysis: "API 已接入，开启 AI 分析开关后可获取智能建议。",
			});
			return;
		}

		this.setData({
			aiAnalysis: forceRefresh
				? "已连接 API，可点击“使用当前配置重新分析”获取最新 AI 建议。"
				: "AI 已启用，点击“使用当前配置重新分析”后才会调用 AI。",
		});
	},

	getDefaultSelectedDate(tab) {
		const now = new Date();
		const year = String(now.getFullYear());
		const month = `${year}-${String(now.getMonth() + 1).padStart(2, "0")}`;
		const day = `${month}-${String(now.getDate()).padStart(2, "0")}`;
		if (tab === "year") return year;
		if (tab === "month") return month;
		return day;
	},

	getPeriodOptions() {
		const allRecords = this.getAllLocalRecords();
		const tab = this.data.activeTab;
		const set = new Set();

		allRecords.forEach((item) => {
			if (tab === "year") set.add(item.year);
			else if (tab === "month") set.add(item.month);
			else set.add(item.day);
		});

		if (!set.size) {
			return [{
				label: this.getDefaultSelectedDate(tab),
				value: this.getDefaultSelectedDate(tab),
			}];
		}

		return Array.from(set)
			.sort((a, b) => (a > b ? -1 : 1))
			.slice(0, 20)
			.map((value) => ({ label: value, value }));
	},

	onUnload() {
		destroyClickSound();
	},
});

