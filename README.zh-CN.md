<img align="right" src="public/puff.svg" width="114" alt="">

# 一屁了然

[English](README.md) · [Русский](README.ru-RU.md) · [Español](README.es-ES.md) · [Bahasa Indonesia](README.id-ID.md) · **简体中文**

**一个屁，四道菜。** 录上几秒钟，看看你今天吃了什么。自带音乐的豌豆汤？来点饥饿蝎子的鱼子酱？猫郑重声明，这回真不是它。

**[试试「一屁了然」 →](https://msartaev.github.io/pukoskop/zh.html)**

## 试一试

1. 点 **「试听示例」**，不用打开麦克风就能体验。调高音量前，先看看旁边坐着谁。
2. 想生成自己的报告，点 **「录个屁」**。你有 7 秒钟，提前结束就点 **「完成」**。也可以选择一段时长不超过 1 分钟、大小不超过 10 MB 的音频。
3. 报告里有录音时长、信号峰值、爆发次数和全天菜单。你可以直接在结果页切换语言，场景、菜品和分量都会保持不变。

点 **「分享」** 可以发送一张 1080 × 1350 的 PNG 卡片，附上“快来试试「一屁了然」！”和当前语言版本的链接。如果聊天应用丢掉了配文，可以点 **「复制邀请语和链接」**。如果浏览器无法分享文件，也可以把卡片保存到设备上。

## 哪些数据会留在设备上

浏览器在内存中处理音频。离开当前标签页时，录音会自动停止。「一屁了然」不会上传录音，也不会保存报告。如果本地存储可用，应用会记住你选择的语言和近期出现的场景编号。[首页](https://msartaev.github.io/pukoskop/) 优先使用你上次选择的语言，其次参考浏览器的语言设置。如果都不匹配，就显示英文。打开别人分享的链接会显示对方选定的语言，同时保留你原来的偏好。

公开总数只包括麦克风录音和音频文件生成的报告，不含示例。只有 GitHub Pages 版本会向计数器发送操作类型。计数器按莫斯科时间保存每日访问次数、生成报告次数（含示例）、示例启动次数和分享按钮点击次数。浏览器记录上次打开时间，两次打开间隔不足 30 分钟算作同一次访问。

应用免费使用，无需注册。如果想显示自愿赞助链接，可以在 [src/config.ts](src/config.ts) 中填入公开的 Boosty 个人主页地址，然后重新构建。

## 工作原理

- 分析器以 dBFS 为单位测量信号峰值，每 20 毫秒计算一次振幅均方根值（RMS）。相隔至少 120 毫秒的两段声音会被计为两次爆发。
- 声音共分 7 类，每类都有 8 个场景。同一类的场景每轮随机出现一次。新一轮开始时会避开最近的 4 个场景。示例轮流播放 7 种合成声音，每轮的音高和音色都会变化。
- 食材库分为 32 组，每组有 8 种食物和 8 种做法，共有 2,048 种组合。相同的音频会得到相同的菜品和分量。前两次示例有专属菜单。四份食物的总重量不超过 5 千克。

## 在本地运行

需要 Node.js 20 或更高版本、npm 和本地 Web 服务器。安装 Python 3 后，在仓库根目录运行以下命令。

```sh
npm ci
npm test
python3 -m http.server 8080 --bind 127.0.0.1
```

打开 [本地应用](http://127.0.0.1:8080/dist/zh.html) 或 [浏览器音频测试](http://127.0.0.1:8080/tests/audio.html)。测试使用合成音频流和 WAV 文件，无需麦克风权限。实时录音需要 HTTPS 或 localhost。

| 命令 | 用途 |
| --- | --- |
| `npm run typecheck` | 以严格模式检查 TypeScript 类型，不生成文件 |
| `npm run build` | 编译应用，在 `dist/` 中生成五种语言的页面 |
| `npm test` | 构建项目并运行 Node.js 测试 |
| `npm run deploy` | 运行测试并将构建结果发布到 `gh-pages` |

源代码在 `main` 分支上。GitHub Pages 从 `gh-pages` 分支的根目录发布网站。发布前请先提交修改。脚本会检查远程仓库地址和工作区状态，将发布分支克隆到临时目录，再推送更新，保留原有历史记录。发布需要仓库写入权限。

## 项目结构

- [audio.ts](src/audio.ts) 和 [capture.ts](src/capture.ts) 处理音频输入。[sound.ts](src/sound.ts) 负责信号测量、示例声音合成及分量选择。
- [events.ts](src/events.ts) 和 [pantry.ts](src/pantry.ts) 定义场景和菜谱。请确保 [en.ts](src/en.ts)、[es.ts](src/es.ts)、[id.ts](src/id.ts) 和 [zh.ts](src/zh.ts) 的条目与原文顺序一致。
- [copy.ts](src/copy.ts)、[language.ts](src/language.ts) 和 [reports.ts](src/reports.ts) 负责翻译和语言选择。
- [app.ts](src/app.ts)、[display.ts](src/display.ts)、[card.ts](src/card.ts) 和 [share.ts](src/share.ts) 分别处理界面、波形、卡片和邀请语。应用运行时无外部依赖。

## 数据来源和许可

部分食物名称和能量值来自美国农业部的 [FoodData Central，SR Legacy，2018 年 4 月版](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip)，采用 CC0 1.0 许可。访问日期为 2026 年 12 月 16 日。如有对应的参考数据，食物条目的第三个字段会记录 FDC ID。能量值对应的营养素编号为 1008。应用已内置全部数据。

Manrope 字体采用 [SIL Open Font License 1.1](public/OFL.txt) 许可。
