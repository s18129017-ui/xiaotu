# 小兔记账（微信小程序）

一个偏可爱复古风格的本地记账小程序，支持收入/支出记录、账单统计分析、数据导入导出，以及可选的 AI 分析能力。

## 项目简介

小兔记账以"本地优先"为核心：

- 日常记账不依赖后端，主要数据存储在本地缓存中
- 支持导出 CSV 做备份，支持从 CSV 导入恢复
- 统计页可按年/月/日维度查看，提供分类占比和趋势对比
- 可选接入 AI 接口，根据当前统计数据生成简要建议

## 功能亮点

- 本地账单管理：收入、支出记录新增/编辑/删除
- 多维统计分析：年/月/日切换、分类占比、趋势图、环比/同比
- AI 分析（可选）：接入 API 后手动触发分析
- 数据导出：导出本地账单为 CSV 文件
- 数据导入：导入 CSV 覆盖当前本地账单
- 交互音效：主要按钮点击有提示音反馈

## 页面说明

- 首页 `pages/index/index`
	- 快捷进入"记支出"、"记收入"
	- 展示近期账单
- 记支出 `pages/expense/index`
	- 输入金额、选择分类、填写备注
- 记收入 `pages/income/index`
	- 输入金额、选择来源、填写备注
- 统计分析 `pages/add/add`
	- 本地统计总览、分类统计、趋势预览
	- API 配置与 AI 建议展示
- 我的 `pages/my/my`
	- 头像与昵称管理
	- 本地数据统计
	- 数据导入/导出/清空
- 记录页 `pages/records/index`
	- 账单筛选、编辑、删除

## 技术栈

- 微信小程序原生框架（WXML / WXSS / JS）
- 本地存储：`wx.setStorageSync` / `wx.getStorageSync`
- 网络请求：`wx.request`
- 音频能力：`wx.createInnerAudioContext`

## 目录结构

```text
miniprogram/
	app.js
	app.json
	pages/
		index/
		expense/
		income/
		add/
		records/
		my/
	utils/
		clickSound.js
	assets/
		sounds/
			click.mp3
cloudfunctions/
	quickstartFunctions/
```

## 本地运行

1. 使用微信开发者工具打开项目根目录。
2. 确认 `project.config.json` 中 `miniprogramRoot` 为 `miniprogram/`。
3. 点击"编译"即可运行。

说明：当前项目主要走本地数据逻辑，日常使用不依赖云函数。

## 数据说明

- 支出数据键：`local_expense_records`
- 收入数据键：`local_income_records`
- 用户信息键：`local_user_info`
- AI 配置键：`local_ai_api_config`

导出文件：

- 文件名示例：`小兔记账_2026-04-07.csv`
- 存储位置：小程序沙盒目录 `wx.env.USER_DATA_PATH`

## AI 分析说明

统计页支持可选 AI 分析。

- 配置 API URL、API Key、模型后可启用 AI
- 已改为手动触发：仅点击"使用当前配置重新分析"时才调用接口
- 请求失败会回退到本地分析文案

## 注意事项

- 当前为前端本地存储方案，卸载小程序或清空缓存会导致数据丢失（建议定期导出）
- 若启用 AI，建议将密钥改为云函数代理方案，避免前端明文暴露
- 导入操作会覆盖当前本地账单，请先导出备份

## 后续可迭代方向

- 云端同步与多端一致性
- 预算管理与超支提醒
- 更细粒度的报表（周报、分类趋势对比）
- AI 提示词与结果可视化优化

