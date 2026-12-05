# 作品站的交互审查与 skill 选型

2026-11-26 针对两条访客操作评分：查看真实项目截图和对照两个外部案例。各维度满分 5 分。场景匹配看是否覆盖这些操作，可验证性看能否重放并断言结果，接入成本分数越高表示额外依赖越少，互补性看相对本站既有检查新增多少覆盖。

| GitHub 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 本次选择 |
|---|---:|---:|---:|---:|---:|---|
| [Vercel Web Design Guidelines](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines/references/command.md) | 5 | 4 | 5 | 4 | 18/20 | 用固定规则审查键盘焦点、遮挡、窄屏行为，转成可观测的验收条件。 |
| [Anthropic Webapp Testing](https://github.com/anthropics/skills/blob/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/skills/webapp-testing/SKILL.md) | 5 | 5 | 4 | 4 | 18/20 | 借鉴本地 Playwright 实测方法，结合本站 Node 工具链编写回归脚本。 |
| [Impeccable Audit](https://github.com/pbakaus/impeccable/blob/2fc5e1459efbbf06d92c7306517c286bf12490cf/skill/reference/audit.md) | 4 | 4 | 4 | 3 | 15/20 | 适合检查视觉层级、响应式和对比度。本站此前已做过此类检查，这轮优先投入能复现的操作问题。 |

## 实际结果

旧版 `d6f5562` 与新版运行相同的 8 组浏览器场景。320×568、390×844、844×390、1280×800 四个视口各测试一次图集和一次案例对照。旧版 1 组通过、7 组失败；新版 8 组通过。这是针对本轮问题的回归结果。

- 在 1280×800 的旧版，1200px 高的 JMSAI 截图挤进约 400px 高的画框。新版适应模式显示完整截图，原尺寸模式可以平移。横屏下的下一张按钮可直接点击。
- 在 390×844 的旧版，用键盘选中第二项后还要按 38 次 Tab 才能到达打开按钮。新版自动将键盘焦点移至该按钮，Enter 打开，Escape 回到入口。清空或移除案例后，焦点回到剩余选项、相关案例或搜索框。
- 对照弹窗只保留一处固定标题偏移。跳到「做法」时，章节标题紧跟在固定栏下方。

[仓库内的审查 skill](../.agents/skills/portfolio-ui-review/SKILL.md) · [浏览器回归脚本](../scripts/check-interactions.mjs)

## 搜索与合作咨询的选型

沿用上述四维量表评估第二轮候选。目标是让访客用键盘找到作品，并生成反映本人意愿的咨询来信。

| 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 本次采用 |
|---|---:|---:|---:|---:|---:|---|
| [GitHub Awesome Copilot · Accessibility Runtime Tester](https://github.com/github/awesome-copilot/blob/93fc8b9ee3ef56b9b5e7261e6ce92d314cb2c1cf/agents/accessibility-runtime-tester.agent.md) | 5 | 4 | 5 | 5 | 19/20 | 采用其运行时审查方法，验证键盘搜索、表单出错和修正后的实际状态。 |
| [W3C ARIA Practices · Combobox](https://github.com/w3c/aria-practices/blob/f14b2490a6728cda85fd7feafbd148b3c3eaf038/test/tests/combobox_autocomplete-list.js) | 4 | 5 | 4 | 5 | 18/20 | 参考可执行的组合框测试，在本站断言活动选项、输入焦点、方向键与确认行为。 |
| [Deque axe-core](https://github.com/dequelabs/axe-core/blob/e797173108eadfa4355fe06af331791734e1757f/doc/API.md) | 4 | 4 | 5 | 4 | 17/20 | 复用已锁定的 4.14.0 开发依赖，在 Playwright 打开真实状态后扫描指定区域。 |
| [Microsoft VS Code Accessibility skill](https://github.com/microsoft/vscode/blob/5ed23da5a646d452ec58eaa62fcfa68968189671/.github/skills/accessibility/SKILL.md) | 3 | 4 | 2 | 2 | 11/20 | 其工作台视图和扩展宿主要求限制了对普通网页的直接复用，保留作参考。 |

本轮的 agent 方法归入 [本站 skill](../.agents/skills/portfolio-ui-review/SKILL.md)，W3C 的行为预期写入 [搜索回归](../scripts/check-interactions.mjs)，表单状态由 [咨询回归](../scripts/check-inquiry.mjs) 检查。开发依赖只在测试中加载。

- 搜索三种实际写法 `HYALORIA工作台`、`多模型API`、`JMSAI选股`。区分输入法候选词确认与选择站内结果的回车。
- 检查未填写、选择了方式和时间、重新编辑这三种咨询来信。沟通偏好根据实际输入生成。
- 在短视口核对弹窗、当前结果和底部帮助的可见边界。在搜索弹窗及咨询报错、生成状态对 axe 的指定区域扫描结果作断言。

用相同的 16 组场景在上一版 d6882d1 和本版 Chrome 中复测：上一版通过 8 组，本版通过 16 组。四个视口各覆盖实屏图集、快速前往、案例对照与咨询来信。新版 12 次局部 axe 扫描均通过；输入法候选确认使用模拟事件验证。

## 手机联系与微信二维码

访客在同一部手机上浏览时，可以直接复制微信号；使用另一台设备时，可以扫描二维码。本轮沿用前述四项评分，重点看候选方法能否发现二维码被裁、复制权限被拒、键盘关闭后找不到原入口等问题。

| GitHub 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 采用内容与边界 |
|---|---:|---:|---:|---:|---:|---|
| [Chrome DevTools · a11y-debugging](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/8e1a05ebe6faf1502451394cd3dd10cae1db3425/skills/a11y-debugging/SKILL.md) | 5 | 5 | 5 | 4 | 19/20 | 将技能中的正向与反向 Tab、焦点观测和触控目标检查用于微信弹窗。复用本站 Playwright 检查实际焦点。 |
| [jsQR 1.4.0](https://github.com/cozmo/jsQR/blob/49a9633931fb8030ac2fc9cecc121d6e5a19f9a3/README.md) | 4 | 5 | 5 | 5 | 19/20 | 作为开发依赖读取浏览器截图和原图的 RGBA 像素，比对两次解码所得内容。设备相机的对焦和反光需现场验证。 |
| [W3C ARIA Practices · Modal Dialog](https://github.com/w3c/aria-practices/blob/f14b2490a6728cda85fd7feafbd148b3c3eaf038/content/patterns/dialog-modal/examples/dialog.html) | 5 | 5 | 5 | 3 | 18/20 | 借鉴示例按内容决定初始焦点、关闭后回到触发按钮的做法。本站另行覆盖连续打开的两层弹窗。 |
| [clipboard.js](https://github.com/zenorocha/clipboard.js/blob/899378dee9681dcf4cb3d702c23a3f3cd9f473d8/readme.md) | 5 | 4 | 4 | 3 | 16/20 | 采用出错后选中文字、提示手动复制的交互。上游依赖旧版 `execCommand`，本站沿用原生剪贴板 API。 |

浏览器回归从三个角度验收联系流程。[联系回归脚本](../scripts/check-contact.mjs) · [仓库内的审查 skill](../.agents/skills/portfolio-ui-review/SKILL.md)

- **扫码与保存。** 从访客实际看到的弹窗截取二维码，检查完整边界，再与原图解码结果比对。保留原始名片的下载入口。解码成功和布局完整分别判定，以免二维码的纠错能力掩盖裁切。
- **复制与回焦。** 手机优先展示复制微信号。权限被拒时，手动复制框应选中全部文字。用键盘逐层关闭，先回到微信卡片内的复制按钮，再回到打开卡片的入口。电话、邮箱按各自入口核对。
- **先后顺序。** 连续复制时让后一次请求先失败，再使前一次失败；最终显示的内容应属于后一次请求。另从联系方式发起复制并立即打开微信卡片，随后才返回的旧结果应保留微信卡片当时的界面与焦点。

同一套 24 组 Chrome 交互测试在上一版 `3f90e7e` 通过 16 组，更新后通过 24 组。四种视口的微信卡片截图均解码到原图的同一联系人。另在 320×568 视口触发真实文件下载，校验下载字节与最初提供的名片一致。

## 作品目录与单个案例分享

2026-11-27 沿用四项各 5 分的本站适配量表。访客可能从「全部」选中一个应用，也可能从「过往实践」分享一个案例，收件人应能从独立标签直接看到发送者选中的项目与目录视图。

| GitHub 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 本站采用 |
|---|---:|---:|---:|---:|---:|---|
| [Platform Design Skills · Web](https://github.com/ehmo/platform-design-skills/blob/eeb5d15e610f1ddb8ed9f54a5a935ee5dd852442/skills/web/SKILL.md#8-navigation-and-state-medium) | 5 | 4 | 5 | 5 | 19/20 | 采用其“URL 表达可分享视图”的原则，以项目片段和有效筛选生成分享链接。在本站另加白名单，排除跟踪参数。 |
| [Microsoft CAT Agent Skills · 目录历史测试](https://github.com/microsoft/cat-agent-skills/blob/181cf68702014d05b69ed502e01e76030e98a308/scripts/gallery-history.test.ts#L28-L65) | 5 | 5 | 4 | 4 | 18/20 | 参考其分别核对离开与返回两条历史记录的方法。本站沿用原生 History API，用目录与可见卡片核对恢复的视图。 |
| [Microsoft Playwright CLI skill](https://github.com/microsoft/playwright/blob/80290e838ba588b841e49c0945dc5ac2f2dbc82f/packages/playwright-core/src/tools/skills/playwright-cli/SKILL.md) | 4 | 5 | 5 | 3 | 17/20 | 借鉴导航后读取页面状态的步骤，用现有 Playwright 接口重放往返、刷新和新标签访问。 |

键盘回归从归档目录进入 AIMEGApro，按后退检查焦点是否回到原目录项，再按前进检查项目标题。分享回归在独立新标签打开案例链接，核对筛选与项目。运行时沿用本站的 HTML 与 JavaScript，回归使用现有开发依赖。[目录回归脚本](../scripts/check-catalog.mjs) · [仓库审查技能](../.agents/skills/portfolio-ui-review/SKILL.md)

## FDE 参考库的筛选与对照分享

访客可以分享一次搜索得到的案例列表，也可以把按特定次序摆放的两个案例分享给别人。选型考察打开链接后的内容是否准确，以及访客在查询条件太窄时能否找回案例。

| GitHub 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 在参考库的用法 |
|---|---:|---:|---:|---:|---:|---|
| [Algolia · InstantSearch UI skill](https://github.com/algolia/skills/blob/476d5c32dd249940ab7a7ded3330d9cfb0199ac3/skills/algolia-instantsearch-ui/SKILL.md#L46-L60) | 5 | 5 | 4 | 5 | 19/20 | 采用其成套检验搜索、筛选、空结果与网址恢复的方法。以本地案例重算各主题的命中数，在独立标签核对分享结果。 |
| [nuqs · 参数解析测试](https://github.com/47ng/nuqs/blob/3fb340529b6da70402e8bb93610f1a6d399506d9/packages/nuqs/src/parsers.test.ts#L187-L217) | 5 | 5 | 4 | 4 | 18/20 | 借鉴已知值校验和编码、解析往返的测试。本站以实际案例 ID 为允许集合，两个不同 ID 的排列决定对照顺序，并单测无效组合。 |
| [Impeccable · Clarify](https://github.com/pbakaus/impeccable/blob/2fc5e1459efbbf06d92c7306517c286bf12490cf/skill/reference/clarify.md#L55-L61) | 4 | 3 | 5 | 4 | 16/20 | 采用其针对空结果给出下一步操作的方法。在选定场景为零、其他场景有匹配时，优先保留关键词并放宽场景。 |

本站沿用原生 JavaScript 筛选本地案例。查询回归使用全角英文与中文连写，验证输入、浏览器往返及空结果恢复。对照回归另查接收方看到的左右两列是否保持分享时的顺序。[参考库回归](../scripts/check-reference-discovery.mjs) · [项目 skill](../.agents/skills/portfolio-ui-review/SKILL.md)

## 首页作品图与动效

首页的任务是让访客读到张建华的定位，并从真实产品画面进入案例。评分考察首帧能否读和点、离开作品区后还有哪些动画工作，以及浏览器为首屏下载了哪一张图。

| GitHub 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 采用内容 |
|---|---:|---:|---:|---:|---:|---|
| [Vercel Labs · Web Animation Design](https://github.com/vercel-labs/open-agents/blob/cf865e94de7729751c747171785b6ce57e7b178c/.agents/skills/web-animation-design/SKILL.md#L199-L214) | 5 | 4 | 5 | 5 | 19/20 | 将入场位移和旋转用在作品图上，首帧保留完整文字和入口。另按该 skill 的[减弱动画与触屏章节](https://github.com/vercel-labs/open-agents/blob/cf865e94de7729751c747171785b6ce57e7b178c/.agents/skills/web-animation-design/SKILL.md#L249-L301)检查系统偏好与触控操作。 |
| [Anime.js · Engine](https://github.com/juliangarnier/anime/blob/01b81be1df6843ccfe0a71c0699a746bf740dd77/src/engine/engine.js#L157-L168) | 5 | 5 | 4 | 4 | 18/20 | 引用其监听页面可见性、成对暂停和恢复的处理方式。本站用原生事件管理预览光标与滚动更新，并单独处理访客保存的动效开关。 |
| [Chrome DevTools · Debug and Optimize LCP](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/aacf611faf0d329f3c49e4a1f9828864a5c13752/skills/debug-optimize-lcp/SKILL.md#L49-L68) | 4 | 5 | 4 | 4 | 17/20 | 在同一视口、像素比和缓存条件下识别最大内容绘制元素，对照网络请求与渲染时刻。首屏 JMSAI 图片独立选取尺寸，案例详情保留原始实屏。 |

动效使用已有 CSS 和浏览器 API。首屏性能记录注明视口、像素比、缓存和采样条件；浏览器实测的资源字节、首帧可见性及 LCP 各有独立证据。[首页交互回归](../scripts/check-home-motion.mjs)

在 390×844、DPR 2、冷缓存的 Chrome 中，以 4 倍 CPU 降速、80ms 延迟、400,000 B/s 下载速率交替测量新旧版本各三次。最大内容元素均为首页主文案，LCP 中位数从 1,420ms 到 1,188ms。四张首屏实图合计从 155,060 B 到 91,810 B。实验室结果受设备和网络条件影响。

滚动回归另用八次小幅滚动计数，确保作品区外的阅读文案与流程图不会被反复测量，移回实际预览时自定义指针仍会响应。[屏外动效回归](../scripts/check-motion-work.mjs)

## 从案例进入合作咨询

访客看完作品可以带着它来谈自己的需求，也可以把外部公开案例的原文附给收件人。这轮评分考察带入的内容能否修改、换入口会不会盖掉已填信息，以及收件人能否找到所讨论的案例。

| GitHub 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 在本站的用法 |
|---|---:|---:|---:|---:|---:|---|
| [React Hook Form · 保留已编辑字段的测试](https://github.com/react-hook-form/react-hook-form/blob/239aed829b3e23b60c0fd61dff0946771b525402/src/__tests__/useForm/reset.test.tsx#L1158-L1238) | 5 | 5 | 4 | 5 | 19/20 | 借鉴其逐字段验证预填更新的方法。本站分别记录访客是否手选过服务和作品，保留主动清空作品的选择。 |
| [GOV.UK Design System · Check answers](https://github.com/alphagov/govuk-design-system/blob/0c6de5736a4e755a3808fb31d3a7723a33b7c705/src/patterns/check-answers/index.md#L44-L62) | 5 | 4 | 5 | 4 | 18/20 | 采用确认前核对、保留已填答案的流程。本站用同一份正文生成预览、邮件草稿与下载文件，方便逐项复核。 |
| [Marketing Skills · CRO 表单指南](https://github.com/coreyhaines31/marketingskills/blob/2bf95edb4ebd37198ab7fd18b99ba95c2145ec64/skills/cro/references/form.md#L176-L198) | 5 | 3 | 5 | 4 | 17/20 | 采用保留输入、将焦点移到首个错误、按操作结果命名按钮的检查方式。项目测试可直接核对焦点和正文，转化率仍需真实访客数据。 |

本站作品随需求单附上个人网站中的作品链接。参考库对照中的两条外部案例保留来源和原文，可以一起取消附上。两类引用都要在预览与最终导出中保持一致。[项目评审 skill](../.agents/skills/portfolio-ui-review/SKILL.md)

## 阅读产品截图中的细节

看 JMSAI 的策略界面时，访客可能只想读图中某个字段。放大后能否找到刚才点中的位置、拖动会不会误切图、加载中断后能否继续读，决定了大图是否好用。以下分数按本站已有原生查看器和 Playwright 测试环境评定，各维满分为 5。

| GitHub 项目 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 选取的方法 |
|---|---:|---:|---:|---:|---:|---|
| [Microsoft Playwright · Test Planner agent](https://github.com/microsoft/playwright/blob/d73823e63502a6386a408a25d74ebcbeb4a58f1c/packages/playwright/src/agents/playwright-test-planner.agent.md#L47-L71) | 5 | 5 | 5 | 5 | 20/20 | 把正常放大、边缘钳制和断图重试写成可独立重放的场景，给出起始状态和可观察的通过条件。配合官方 CLI skill 的[图片请求拦截与解除](https://github.com/microsoft/playwright/blob/80290e838ba588b841e49c0945dc5ac2f2dbc82f/packages/playwright-core/src/tools/skills/playwright-cli/SKILL.md#L169-L176)和[鼠标操作](https://github.com/microsoft/playwright/blob/80290e838ba588b841e49c0945dc5ac2f2dbc82f/packages/playwright-core/src/tools/skills/playwright-cli/SKILL.md#L88-L99)，均可通过仓库已有的 Playwright API 执行。 |
| [PhotoSwipe · 围绕指定坐标缩放](https://github.com/dimsemenov/PhotoSwipe/blob/696d042fd3b6e0100f0ac6a58e3e8df1e424051f/src/js/slide/slide.js#L377-L406) | 5 | 5 | 4 | 5 | 19/20 | 借鉴其按图像位置计算两轴偏移、将平移限制在图片边界内的做法。本站使用原生滚动容器，在测试中分别核对点中的文字与边缘位置。 |
| [W3C · 键盘焦点的延续](https://github.com/w3c/aria-practices/blob/b20627c7b353cc13e71b245457dff2c9c83ed3ea/content/practices/keyboard-interface/keyboard-interface-practice.html#L110-L113) | 4 | 4 | 5 | 4 | 17/20 | 用 APG 对活动元素消失的说明审查「重试」按钮的生命周期。核对恢复图片后的焦点位置，再按 Escape 验证焦点回到当初打开大图的链接。 |

维护时可用同一张截图对比两次构建，记录选中的原图坐标、放大后的可见范围、重试所发出的请求和最后获得焦点的元素。[项目验收步骤](../.agents/skills/portfolio-ui-review/SKILL.md#查看作品实屏细节)

使用相同的 JMSAI 原图与 Chrome 视口测量，320×568 下的整图显示尺寸从 199×213 增至 302×324 CSS 像素，1280×800 下从 369×395 增至 699×748。站内沿用原始图片和原生滚动。窄屏可用作品选择框直达其他实屏，宽屏使用缩略图。从图册标题进入案例后，后退可返回打开图册的作品入口。[缩放及触摸测试](../scripts/check-viewer-zoom.mjs) · [失败恢复测试](../scripts/check-viewer-recovery.mjs) · [图册与案例跳转测试](../scripts/check-viewer-detail.mjs)

## 查阅并引用过往实践的职责

CouponMega、AIMEGApro 与 SEARateGuide 各有一段关于本人参与环节的记录。访客可以把其中一段发给同事，也可以从这次实践出发谈自己的需求。评估以下项目时，考察链接在新浏览器里能否重现同一段内容，以及收件人能否看清张建华当时的职责。

| GitHub 来源 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 本站采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [Web Platform Tests · 折叠内容的片段导航](https://github.com/web-platform-tests/wpt/blob/7430f58d8a3e091f2b152f13b2828078efb5b128/html/semantics/interactive-elements/the-details-element/auto-expand-details-element-fragment.html#L9-L27) | 5 | 5 | 5 | 5 | 20/20 | 从折叠状态导航到具体目标，同时核对展开状态和滚动位置。本站还需要验证作品筛选、外层归档和内层职责三个条件。 |
| [Impeccable · Clarify skill](https://github.com/pbakaus/impeccable/blob/2b1f36c43e51bb7ce12972b0fa7b25527457b773/plugin/skills/impeccable/reference/clarify.md#L23-L39) | 5 | 4 | 5 | 5 | 19/20 | 沿着归档卡片、咨询入口、来信预览阅读同一项目的名称与身份。让折叠标题说清展开后的内容，让分享入口说明收件人将看到哪段记录。归属与职责以简历为据。 |
| [AnchorJS · 元素 ID 与段落链接](https://github.com/bryanbraun/anchorjs/blob/8ae6db23ef4f8e3e3fde1c2d1be1bbba0d054a40/anchor.js#L97-L142) | 5 | 5 | 5 | 3 | 18/20 | 沿用既有项目 ID 为职责段建立稳定片段。分享与咨询来信引用同一个目标，在空白标签中核对它指向的案例和正文。 |

WPT 的用例定位到折叠区域内部的子元素。定位到折叠控件自身时，需要另外验证正文是否展开。本站将段落地址与作品筛选联动，使接收链接的访客可以直接读到相应职责。[项目验收步骤](../.agents/skills/portfolio-ui-review/SKILL.md#归档职责的精确链接与咨询)

## 按业务问题找到合作服务

访客可能知道「想让同事查产品文档」，却不知道这项服务叫「AI 应用与智能体」。服务摘要用业务问题和交付物帮助选择；搜索结果保留服务名称，让访客能在详情和咨询表单中认出刚才选的方向。

| GitHub 来源 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 本站采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [UX Writing & Content Design skill](https://github.com/hueyexe/frontend-agent-skills/blob/2841c079dd8a9c634882227194dc42e25227710d/ux-writing-content-design/SKILL.md#L142-L153) | 5 | 4 | 5 | 5 | 19/20 | 先写访客想完成的工作，再写能交付什么。分别以查文档、串接审核步骤、整理运营内容为情境，检查三项摘要能否帮助访客选到对应服务。实际理解程度需要访客测试。 |
| [cmdk · 搜索别名](https://github.com/pacocoursey/cmdk/blob/dd2250ed608443e8f32bafc5fa2d1d07a3746aa3/README.md#L119-L129) | 5 | 5 | 4 | 4 | 18/20 | 一项服务可有多个可检索的业务词，仍指向同一详情。沿用本站的搜索索引，通过输入业务词和正式名称分别核对结果。 |
| [W3C APG · 导航到正文后的焦点](https://github.com/w3c/aria-practices/blob/8b055382087cf39d55fffa275d94b30112471d89/content/patterns/treeview/examples/treeview-navigation.html#L318-L330) | 4 | 5 | 4 | 4 | 17/20 | 参考其按后续任务决定焦点位置的方法。从搜索选中服务意味着开始阅读，所以详情展开后检查焦点已到该服务；取消搜索时则检查焦点回到原入口。原例使用树形导航，本站采用已有的搜索框与原生折叠控件。 |

三项服务分别拥有可重开的段落地址。评审从访客输入的问题开始，一直走到咨询表单，核对搜索目标、屏幕上的服务说明与实际预选值。[项目验收步骤](../.agents/skills/portfolio-ui-review/SKILL.md#按业务词查找服务)

## 从 Amiweave 案例查验公开交付物

访客读完「产品设计 · 全链路开发」后，可以读一篇中秋教学指南，打开指南对应的月饼活动样张，再查阅买家如何找回下载文件。三项材料分别展示内容组织、教材成品和交付说明。个人职责另由原项目记录核对。

| GitHub 来源 | 场景匹配 | 可验证性 | 接入成本 | 互补性 | 总分 | 在本站的用法 |
|---|---:|---:|---:|---:|---:|---|
| [Community Access · Link Checker skill](https://github.com/Community-Access/accessibility-agents/blob/a538edc9edfb98cdd8bae96d6b79542874b478f7/skills/link-checker/references/validation-checklist.md#L19-L27) | 5 | 5 | 5 | 5 | 20/20 | 给三个入口写出实际材料名称，提示新标签，并让样张链接读出格式与大小。用键盘遍历每个入口，逐项核对。 |
| [GOV.UK Design Guide · Attachment](https://github.com/alphagov/govuk-design-guide/blob/feebf0eb0cecd44848056829f5fdb23497844925/docs/components/attachment.md#L168-L198) | 5 | 5 | 5 | 4 | 19/20 | 用月饼活动 PDF 原页生成缩略图。整份样张只有一个链接，预览图与文件说明共用这一个入口。 |
| [Microsoft · Playwright CLI skill](https://github.com/microsoft/playwright/blob/80290e838ba588b841e49c0945dc5ac2f2dbc82f/packages/playwright-core/src/tools/skills/playwright-cli/SKILL.md#L441-L450) | 4 | 5 | 5 | 4 | 18/20 | 借鉴多标签例程，在本站已有的 Playwright 回归中同时核对资料落点和原页状态。咨询中的访客可以另开作品核实细节，回来继续写草稿。 |

附件组件的检查集中在 PDF。浏览器切换标签后可以验证页面和草稿状态，资料内容则要核对实际网页或文件。[项目验收步骤](../.agents/skills/portfolio-ui-review/SKILL.md#查验公开作品资料)

## 招聘方核对职责与纯文本投递 · 2026-12-01

本轮评分针对阅读中文技术简历、核对个人贡献、将履历贴进招聘表单三个任务。任务匹配占 40 分，事实与归属约束占 30 分，与本静态站的适配占 20 分，复验成本占 10 分。分数由本站维护者评定。

| GitHub skill | 匹配 | 证据 | 适配 | 复验 | 总分 | 本站实现 |
|---|---:|---:|---:|---:|---:|---|
| [Evidence-First Resume](https://github.com/Dannyvice/evidence-first-resume-skill/blob/de5407f266c16adf8873625a7ae38b06cbd71b2b/references/quality-gates.md) | 39 | 30 | 18 | 9 | 96/100 | 任职和技能指向对应项目的个人职责。增长技能链接到有内容结构和 SEO 交付说明的 Amiweave。世界杯指标保留历史回测的样本量与命中率口径。 |
| [Tech Resume](https://github.com/mzupan/tech-resume/blob/c04dde4baed04bc0b475ec60ddb9c5274dadc093/scripts/verify.py) | 37 | 27 | 19 | 9 | 92/100 | 从同一公开来源生成 UTF-8 单栏文本。用中文标题、实际公司、学历和关键技术词核对下载内容与顺序。 |
| [Repo to Resume](https://github.com/keananwongso/repo-to-resume/blob/de6516525d3987cdae7edd3b7f62c316abb8aeb8/SKILL.md) | 33 | 28 | 14 | 8 | 83/100 | 使用其中的来源追溯方法。项目标题通往案例，原站与公开教材样张提供可访问的交付物；个人贡献来自已确认的简历记录。 |

阅读页面和文本导出沿用项目的本地构建流程。[验收技能](../.agents/skills/portfolio-ui-review/SKILL.md) · [阅读回归](../scripts/check-resume-reader.mjs)

## 简历打印、文字提取与转发 · 2026-12-02

这次选型以已发布文件为基准。按页面位置从旧 PDF 取字会让技能与学历在同一行相遇；单独列出作品链接时，原来六个标题都显示「查看在线案例」。评分由本站维护者针对这两个问题给出，按任务匹配（40）、成品可验（30）、与既有工具适配（20）、维护成本（10）相加。

| GitHub skill | 匹配 | 可验 | 适配 | 成本 | 总分 | 采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [Community Access · PDF Accessibility](https://github.com/Community-Access/accessibility-agents/blob/a538edc9edfb98cdd8bae96d6b79542874b478f7/skills/pdf-accessibility/SKILL.md) | 39 | 29 | 19 | 9 | 96/100 | 从已导出文件读取中文语言标记、文档标题、标签树和实际链接注释；申请者的联系方式及六条案例链接均应与源资料一致。 |
| [OpenAI · PDF](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/pdf/SKILL.md) | 36 | 29 | 20 | 9 | 94/100 | 分别把下载版和阅读页打印为 A4，逐页渲染后核对中文、段落、页码以及断页位置。 |
| [Daylon · PDF Accessibility Remediation](https://github.com/Daylon/skill-pdf-accessibility-remediation/blob/6d08cb6f0d743aadd4c00bf718e8b0479d9fecbe/SKILL.md) | 37 | 29 | 16 | 8 | 90/100 | 把实际页面与文本顺序逐段对照。直接调整来源 HTML/CSS，让技能在教育之前完整结束，并将预期写入回归。 |

[PDF 验收脚本](../scripts/check-resume-pdf.py) · [阅读与分享回归](../scripts/check-resume-reader.mjs)

## 技术面试中的两个工程案例 · 2026-12-02

选型围绕三个问题展开：面试官能否认出候选人负责的部分，是否能从技术过程找到真实资料，以及协作设计能否转化为可检查的场景。按岗位匹配 40 分、证据约束 30 分、静态站适配 20 分和复验成本 10 分评分。

| GitHub skill | 匹配 | 证据 | 适配 | 复验 | 本站适配分 | 本轮采用 |
|---|---:|---:|---:|---:|---:|---|
| [Project Deep Dive Interview](https://github.com/doctCui/project-deep-dive-interview-skill/blob/11c9fad7cdedd44b5517f42888d47ea5cc9dcebf/project-deep-dive-interview/SKILL.md) | 39 | 30 | 19 | 9 | 97/100 | 两个案例引用既有任职和个人职责；六 Agent 的故障场景、建议解法和测试样例在独立小节呈现。 |
| [Reactive Resume · Interview Prep](https://github.com/reactive-resume/skills/blob/38f48f0d5b37fa8cf78bf7f042fad9fec4c2470a/skills/interview-prep/SKILL.md) | 39 | 28 | 18 | 9 | 94/100 | 从使用场景进入个人动作和交付物。提供产品原图、拍摄日期、原站入口；JMSAI 的每一个建议方案对应一项可复现的验收条件。 |
| [Microsoft HVE Core · C4 Architecture](https://github.com/microsoft/hve-core/blob/c7a549ff68d2ad96257e36abe0e724cada063002/.github/skills/hve-core/c4-architecture/SKILL.md) | 33 | 29 | 17 | 9 | 88/100 | 采用系统上下文视图的表达方式，写清调用方、动作及目标。HYALORIA 的端点口径链接到公开接口文档，JMSAI 的数据来源及模型接入按已确认履历表述。 |

[案例内容源](../src/engineering-cases.json) · [生成器](../scripts/render-engineering-case.mjs) · [浏览器回归](../scripts/check-engineering-cases.mjs)

## 回放 JMSAI 六 Agent 汇总方案 · 2026-12-02

这次要检验一个具体问题：六份分析中的两份需要重试时，读者能否指出哪些结果被保留，以及旧响应会不会改写新结果。评分为本站适配分，按场景匹配（40）、来源支撑（30）、静态实现适配（20）和可复验性（10）相加。

| GitHub 来源 | 匹配 | 依据 | 适配 | 复验 | 得分 | 采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [LangChain · LangGraph Persistence skill](https://github.com/langchain-ai/skills-benchmarks/blob/4fcf03fabb806e2bfb8def5aca971e2c9ee9d33f/skills/main/langgraph-persistence/SKILL.md#L162-L181) | 39 | 29 | 18 | 10 | 96/100 | 在同一次示例任务中查看各步的状态历史。切换步骤时保留对应的快照和每个 Agent 的尝试编号。 |
| [Google Agents CLI · Evaluation skill](https://github.com/google/agents-cli/blob/ea7a3c9003d11514c5ba5a46a7ceaffb333e5b76/skills/google-agents-cli-eval/SKILL.md#L94-L119) | 39 | 28 | 17 | 9 | 93/100 | 分别验收过程和结果。点到有效 6/6 后，仍要核对只有两个 Agent 重试、迟到响应被忽略、结论分歧得到保留。 |
| [Temporal · Workflow Replay 测试指南](https://github.com/temporalio/documentation/blob/4910c6df8de1c24195ab85cd2d4e283e54d015a0/docs/develop/typescript/best-practices/testing-suite.mdx#L562-L574) | 35 | 28 | 18 | 10 | 91/100 | 固定输入事件，向前、后退、重置再播放，将每一步六个位置的结果和尝试编号逐项比对。 |

[JMSAI 案例推演](https://erick-huazi.github.io/cases/jmsai/#replay) 仅在浏览器处理样例事件，前两项提供设计与验收方法，第三项提供回放的测试依据。生产项目的个人职责由同页“我的职责”说明。 [浏览器验收代码](../scripts/check-engineering-cases.mjs)

## Amiweave · 一堂中秋课的选用与领取

评分针对招聘方的一个阅读任务：能否沿着同一份教材，核对产品设计、搜索入口、付款后的交付和个人工程职责。下列分数由本站按问题匹配（40）、证据约束（30）、静态站适配（20）、复验成本（10）评定。

| GitHub skill | 匹配 | 证据 | 适配 | 复验 | 得分 | 案例中的使用方式 |
|---|---:|---:|---:|---:|---:|---|
| [Creem API](https://github.com/armitage-labs/creem/blob/55674ee109a551b5cf04c5858680625e200cf852/packages/docs/skills/creem-api/skills/creem-api/SKILL.md#L17-L25) | 40 | 30 | 18 | 9 | 97/100 | 区分结账返回、服务端确认订单、买家领取文件。查阅原项目并运行本地模拟订单测试，核对重复成功通知和教材改版后的下载结果。 |
| [Site Architecture](https://github.com/coreyhaines31/marketingskills/blob/68882ca594fc09dccb6385118df4b06ded66a26e/skills/site-architecture/SKILL.md#L260-L279) | 38 | 28 | 19 | 10 | 95/100 | 从针对教师备课的指南，追到同一节课的商品、样张与领取说明。检查原站的规范网址、商品和指南的结构化数据、商店站点地图，并在本站发布检查中核对工程页的规范网址和站点地图。 |
| [Anthropic Write Spec](https://github.com/anthropics/knowledge-work-plugins/blob/7c79abd1e3d642ae1c56c128d65c9e818d121c33/product-management/skills/write-spec/SKILL.md#L194-L220) | 36 | 28 | 18 | 10 | 92/100 | 用动作和可观察结果写验收。无需登录能读什么、样张应是什么规格、付款后买家如何取回哪一版教材，分别给出可检查的材料。 |

[Amiweave 工程案例](https://erick-huazi.github.io/cases/amiweave/) · [四份原站材料](https://erick-huazi.github.io/cases/amiweave/#delivery) · [浏览器回归](../scripts/check-engineering-cases.mjs)

## World Cup AI Forecast · 胜平负与比分怎样计分

评分围绕三个问题：百分比能否追溯到每场记录、读者能否区分方向与精确比分，以及评估是否交代数据缺口和时间范围。本站适配分由任务匹配（40）、证据约束（30）、静态实现适配（20）和复验成本（10）相加。

| GitHub 来源 | 匹配 | 依据 | 适配 | 复验 | 得分 | 本站采用 |
|---|---:|---:|---:|---:|---:|---|
| [Model Card Writer skill](https://github.com/SkillMedev/data-science-ml/blob/8943c035d1e5efa4b357e7454bffc494951cee42/skills/model-card-writer/SKILL.md#L26-L42) | 39 | 29 | 19 | 9 | 96/100 | 在命中率旁标明样本、计算方法和核对日期，列出两种结果的交叉计数。下载明细可以逐场追溯到复盘页。 |
| [scikit-learn · 概率校准](https://github.com/scikit-learn/scikit-learn/blob/be5598c80620ed4e2759cc2455025bd373b6f107/doc/modules/calibration.rst#L17-L53) | 39 | 30 | 17 | 9 | 95/100 | 区分选对胜平负方向与估准概率两个问题。用对照赛例解释方向和具体比分可能不同，说明验证主胜概率时需要按预测概率分组看实际频率。 |
| [sktime · 时间序列回测](https://github.com/sktime/sktime/blob/d805c9ff38274b1b0c6afe52e5e2d06a957f0b95/sktime/forecasting/model_evaluation/_functions.py#L416-L444) | 36 | 29 | 17 | 9 | 91/100 | 按数据的时间与出处解释指标。表格按原产品赛后发布的方向标签重计；预测 CSV 用于核对概率字段覆盖，赛前冻结和向前验证需要另有带时间的记录。 |

[逐场复盘原始索引](https://worldcupaiforecast.com/blog/matches/reviews.html) · [产品预测表](https://worldcupaiforecast.com/predictions/game_predictions.csv) · [录入的字段与核对日期](../src/worldcup-reviews.json) · [计算与 CSV 导出](../scripts/worldcup-evaluation.mjs) · [公开案例](https://erick-huazi.github.io/cases/worldcup/#evaluation)

## Astrrot · 怎样读懂一次反思练习

招聘方能否沿着一次具体体验理解产品、独立开发者的职责和可核对的历史材料？本站按任务匹配（40）、证据约束（30）、静态实现适配（20）和复验成本（10）评定以下三份 GitHub skill。分数表示对本案例的适用程度。

| GitHub skill | 匹配 | 证据 | 适配 | 复验 | 得分 | 案例中的取舍 |
|---|---:|---:|---:|---:|---:|---|
| [Browser Use · QA](https://github.com/browser-use/browser-use/blob/211fd14d6db10abbe843c2da8b567274776910f0/skills/qa/SKILL.md#L65-L78) | 39 | 29 | 18 | 10 | 96/100 | 借用它按任务核对入口、结果和证据的做法。把原站可达性与本地阅读分开查，原站暂时打不开时仍可用键盘走完整个示例。 |
| [Microsoft HVE Core · Privacy by Design](https://github.com/microsoft/hve-core/blob/c7a549ff68d2ad96257e36abe0e724cada063002/.github/skills/project-planning/privacy-by-design/SKILL.md#L37-L46) | 38 | 29 | 19 | 9 | 95/100 | 只评估本站阅读示例的数据流。使用预写的虚构场景，读者直接展开文字即可，省去输入、提交和保存个人经历三个环节。 |
| [Dean Peters · User Story Mapping](https://github.com/deanpeters/Product-Manager-Skills/blob/476ae12917b8e77609eb956bcc2203a4e4ec857d/skills/user-story-mapping/SKILL.md#L39-L48) | 38 | 27 | 19 | 9 | 93/100 | 沿同一个场景依次展开事实、想法和行动。用三个具体动作讲清这段体验，版本、功能与个人职责在旁边另有出处。 |

[Astrrot 工程案例](https://erick-huazi.github.io/cases/astrrot/) · [浏览器验收](../scripts/check-engineering-cases.mjs)

## HYALORIA Playground · 从创作选项读懂模型请求

一位招聘方看到工作台实屏后，能否说清楚一张方形海报和一段五秒短片分别要传哪些参数、怎样取回成品？评分按任务匹配（40）、证据约束（30）、静态站适配（20）和可复验性（10）相加。两个 skill 用于设计与检查案例，HYALORIA 字段按产品自己的文档核对。

| GitHub skill | 匹配 | 证据 | 适配 | 复验 | 本站适配分 | 落地与取舍 |
|---|---:|---:|---:|---:|---:|---|
| [fal 社区 · genmedia](https://github.com/fal-ai-community/skills/blob/ca79376d624d244e601f9182fa80b5bf66efec9c/skills/genmedia/SKILL.md#L14-L29) | 39 | 29 | 18 | 10 | 96/100 | 采用先核对模型输入、再区分直接返回与轮询任务的方法。切换同一份咖啡杯需求，可以看到哪一方返回作品地址、哪一方返回任务编号，以及何时取回文件。 |
| [PnP Copilot Prompts · API Docs Generator](https://github.com/pnp/copilot-prompts/blob/cb690b4c0358715ccea5857a78410ca02a476143/samples/skills/api-docs-generator/SKILL.md#L48-L68) | 37 | 30 | 18 | 10 | 95/100 | 把方法、路径、请求体和响应字段放在同一阅读位置。两份代码分别是可解析的 JSON，能按公开示例逐项检查参数名、嵌套层级和字段类型。 |

[查看请求对照](https://erick-huazi.github.io/cases/hyaloria-playground/#inputs) · [HYALORIA 图片接口](https://api.hyaloria.cn/docs#image) · [HYALORIA 视频接口](https://api.hyaloria.cn/docs#video)

## Amiweave · 一条中秋短答的来源核对

读者可以用同一道问题检查英文网页、Markdown 和结构化数据如何指向原始资料。选型按任务匹配（40）、证据约束（30）、静态站适配（20）和复验成本（10）计分。分数衡量这些方法对本案例的适用程度。

| GitHub 项目或 skill | 匹配 | 证据 | 适配 | 复验 | 得分 | 采用的方法与范围 |
|---|---:|---:|---:|---:|---:|---|
| [Mozilla Readability 0.6.0](https://github.com/mozilla/readability/blob/04fd32f72b448c12b02ba6c40928b67e510bac49/README.md#L42-L61) | 39 | 29 | 19 | 10 | 97/100 | Culture Studio 的首批指南曾用阅读器提取后的 HTML 逐条检查回答与邻近来源。这个历史批次有 12 条短答；本次单题三格式核对另行记录。 |
| [Claims Verifier](https://github.com/SkillMedev/skills/blob/97a13607d669157a4a16d5ba79b77f208319f7b9/skills/claims-verifier/SKILL.md#L21-L37) | 38 | 30 | 19 | 9 | 96/100 | 采用逐项追溯原始资料的方法。香港教育局资料解释节日在农历八月十五，香港天文台年历用于核对 2027 年对应的公历日期。读者可以分别检查这两个判断。 |
| [mdast-util-from-markdown](https://github.com/syntax-tree/mdast-util-from-markdown/blob/afe9516d97683e51974694f944a799a915a242c0/readme.md#L91-L109) | 36 | 26 | 19 | 10 | 91/100 | 借鉴按文档结构读取 Markdown 的方法。从问题标题定位到本题，按出现顺序提取来源链接。其他小节和页尾资料不计入这道题。 |

HTML 和 Markdown 均可核对答案正文与日期。JSON-LD 可核对问题名、段落标识和有序来源。复核者可以先在本站切换这三种视图，再打开同一段原文或下载核验记录。[作品案例](https://erick-huazi.github.io/cases/amiweave/#seo-geo) · [原站问题段落](https://amiweave.com/guides/mid-autumn-festival-activities#mid-autumn-2027-date) · [原站 Markdown](https://amiweave.com/guides/mid-autumn-festival-activities.md)

## HYALORIA API 网关 · 同一句标语怎样返回

给咖啡店写一句标语时，应用可以等完整答复，也可以边收边显示。这次选型关注读者能否找到两种模式的取值位置，以及能否从示例逐段还原这句标语。按任务匹配（40）、证据约束（30）、静态站适配（20）和复验成本（10）评分。

| GitHub 项目或 skill | 匹配 | 证据 | 适配 | 复验 | 得分 | 本案例采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [LambdaTest · API Documentation skill](https://github.com/LambdaTest/agent-skills/blob/f86b2ffbdcb7f74cd25c180472d74cd22ec0b480/api-skill/api-documentation/SKILL.md#L164-L171) | 39 | 29 | 19 | 9 | 96/100 | 从产品文档核对接口与字段，以同一个模型和提示词对照两份请求，指出客户端从哪里读到回答。保留网关原文入口，并标明两份响应是写给读者的示例。 |
| [OpenAI Python SDK · Chat Completions 流式事件](https://github.com/openai/openai-python/blob/ca8a5912e786a8b191091ed58ef7538cc1eadf24/helpers.md#L232-L255) | 38 | 29 | 18 | 10 | 95/100 | 借用 SDK 将新到的文字与已累积文字分别记录的做法。按事件顺序拼接文本，对照一次返回的整句。角色信息、停止原因与结束标记各自有用，均不应进入标语。 |

HYALORIA 文档给出接口、完整回复的取值路径、流式数据行及结束标记。兼容 SDK 在收到 `choice.delta.content` 时提取新文字，案例用相同字段演示拼接。两份固定样例在本地核对，读者无需 API Key 即可查看。[公开接口文档](https://api.hyaloria.cn/docs#chat) · [SDK 读取增量的源码](https://github.com/openai/openai-python/blob/ca8a5912e786a8b191091ed58ef7538cc1eadf24/src/openai/lib/streaming/chat/_completions.py#L511-L519) · [完整与分段返回对照](https://erick-huazi.github.io/cases/hyaloria/#chat-contract)

## HYALORIA Playground · 断线后找回视频任务

同一段五秒咖啡短片已经生成到哪一步？读者可以拿同一个示例编号，对照任务状态和查询失败时各自的下一步。评分衡量方法对本案例的适用程度，按任务匹配（40）、来源依据（30）、静态站适配（20）和复验成本（10）相加。

| GitHub 项目或 skill | 匹配 | 依据 | 适配 | 复验 | 得分 | 本案例采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [fal-workflow skill](https://github.com/fal-ai-community/skills/blob/e3419a0ee8942cdd178dcb3aebee9b24e5f34a3f/skills/fal-workflow/SKILL.md#L372-L377) | 39 | 28 | 19 | 10 | 96/100 | 异步生成后保留任务编号。读者从保存的编号找到查询路径，在完成分支看到带同一编号的文件路径。 |
| [Google API Core · PollingFuture](https://github.com/googleapis/google-cloud-python/blob/63a1cfcabb51fbd8f2008effe7010883262a8450/packages/google-api-core/google/api_core/future/polling.py#L175-L194) | 38 | 29 | 18 | 10 | 95/100 | 区分两种等待。读到 `in_progress` 表示生成仍在进行；查询遇到 HTTP 429 或 5xx 时，任务结果未知，退避后再读原编号。 |

案例中的状态名称、下载条件与抖动退避依据 HYALORIA 的公开约定。编号与断线情境用于演示，访客可离线阅读各条请求路径。[视频接口](https://api.hyaloria.cn/docs#video) · [错误与重试](https://api.hyaloria.cn/docs#errors) · [断线恢复示例](https://erick-huazi.github.io/cases/hyaloria-playground/#task-recovery)

## World Cup AI Forecast · 第一队获胜概率的分组核对

原表列了 104 场比赛，103 场有比分，其中 85 场同时具备胜、平、负三项概率。把预测胜率相近的比赛放在一起，就可以把这组的平均预测胜率与实际赢球比例作比较。以下适配分由任务匹配（40）、来源依据（30）、静态站适配（20）和复验成本（10）相加。

| GitHub 项目或 skill | 匹配 | 依据 | 适配 | 复验 | 得分 | 在本案例中的用途 |
|---|---:|---:|---:|---:|---:|---|
| [xskillscore · reliability](https://github.com/xarray-contrib/xskillscore/blob/b516f5cd972aa30e8beb5913da8601967a90ec72/xskillscore/core/np_probabilistic.py#L22-L41) | 40 | 29 | 19 | 10 | 98/100 | 按 20 个百分点划分区间，保留每档场数，计算第一队胜场占比。本站另从逐场数值算出每档平均预测概率，供读者与该档实胜率并排比较。 |
| [Anthropic · Explore Data skill](https://github.com/anthropics/knowledge-work-plugins/blob/93a4bd1e3f6d2fcdb8a826e036fe4a2c2fa006c6/data/skills/explore-data/SKILL.md#L60-L73) | 38 | 29 | 19 | 10 | 96/100 | 从全表行数开始检查比分与概率的完整性，标出 1 场缺比分、18 场有比分但缺概率。各档分母均可从公开快照重新计算。 |

例如，第一队预测胜率从 40% 到不足 60% 的一档有 21 场，表内比分显示第一队赢了 15 场，实胜率为 71.4%。点球晋级信息另有字段。本次比较使用原表快照。赛前锁定的预测版本仍待核实。[作品中的逐场核对](https://erick-huazi.github.io/cases/worldcup/#probability-check) · [产品预测表](https://worldcupaiforecast.com/predictions/game_predictions.csv)

## 在线简历 · 按面试主题查项目

准备一场技术面试时，招聘方可以先选想追问的能力，再打开对应的项目材料。三个主题各收录两个项目。以下评分衡量方法对这项阅读任务的适用程度，依据为岗位匹配（40）、证据质量（30）、静态页面适配（20）和复验成本（10）。

| GitHub 项目或 skill | 匹配 | 证据 | 适配 | 复验 | 得分 | 采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [SkillMedev · Interview Question Kit](https://github.com/SkillMedev/skills/blob/97a13607d669157a4a16d5ba79b77f208319f7b9/skills/interview-question-kit/SKILL.md#L16-L30) | 40 | 29 | 19 | 9 | 97/100 | 从要了解的能力挑选可以追问的材料。六个入口把个人职责和具体问题放在一起，分别说明 JMSAI 的协作设计推演、世界杯项目的赛后快照和 Astrrot 的演示记录。 |
| [W3C WCAG · G91](https://github.com/w3c/wcag/blob/2766fae25fc8286f60181d655115cba054b797e1/techniques/general/G91.html#L18-L35) | 37 | 28 | 20 | 10 | 95/100 | 逐个检查链接文字能否说明目的地。比如招聘方可在点开之前辨认要看的内容是 HYALORIA 网关怎样返回对话，还是 Playground 断线后怎样查回视频任务。 |

[模型接入与交付](https://erick-huazi.github.io/resume/#topic-model-delivery) · [智能体协作与评估](https://erick-huazi.github.io/resume/#topic-agent-evaluation) · [产品设计与增长](https://erick-huazi.github.io/resume/#topic-product-growth)

## SEARateGuide · 同一笔预算，两种到账结果

SEARateGuide 的原简历记录了路线页和比价流程的设计，以及三项事件埋点。本次作品演示选用虚构的 USD → MYR 报价，让读者可以复算到账金额，再看预计到账时间会怎样改变选择。适配度按任务匹配（40）、来源依据（30）、静态页适配（20）和复验成本（10）评分。[原简历的 SEARateGuide 记录](https://erick-zzz.github.io/zhangjianhua/#projects:~:text=SEARateGuide)

| GitHub 项目或 skill | 匹配 | 依据 | 适配 | 复验 | 得分 | 采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [Wise · Payouts Guide 报价字段](https://github.com/transferwise/api-docs/blob/4f9a383423603327841c160a38d181675694e421/source/includes/_payouts.md#L554-L565) | 40 | 29 | 19 | 10 | 98/100 | 固定汇出币种和总支出，先扣除以汇出币收取的费用，再将余款换算成收款币。两份报价并列展示到账金额和预计时效。该 GitHub 文档已归档，字段含义另与 Wise 现行报价指南交叉核对。 |
| [Marketing Skills · Analytics](https://github.com/coreyhaines31/marketingskills/blob/68882ca594fc09dccb6385118df4b06ded66a26e/skills/analytics/SKILL.md#L76-L92) | 37 | 28 | 20 | 10 | 95/100 | 沿用原简历的 `compare_start`、`compare_complete`、`provider_outbound_click`，为每个事件说明用户做了什么、何时可记录。第三步只能说明用户点击了前往服务商的链接。 |

在这组示例里，寄款人总共支出 1,000 USD。A 扣 5 USD 后按 4.50 MYR/USD 换汇，收款人可得 4,477.50 MYR。B 的汇率更高，但要先扣 12 USD，因此到账 4,465.76 MYR，比 A 少 11.74 MYR。B 的预计到账时间较早。只把预算改为 2,000 USD，B 的到账金额就比 A 多 8.26 MYR。在 1,587 USD 时，二者均为 7,119.00 MYR。读者可用案例里的换算表单复算这三个金额。[对照两份虚构报价](https://erick-huazi.github.io/archive/searateguide/#quotes) · [查看三个事件的触发条件](https://erick-huazi.github.io/archive/searateguide/#measurement) · [Wise 现行报价字段](https://docs.wise.com/guides/product/send-money/quotes)

## CouponMega · 用两期搜索数据安排编辑工作

原简历 PDF 第 3 页记载，CouponMega 从 2025 年 3 月建立持续内容生产机制，累计发布博客 1,313 篇。旧版在线简历记录了张建华负责的选题、英文内容生产与搜索复盘工作。作品集另设三组虚构的页面和查询词，让读者在前后两个 28 天窗口里核算点击率，再决定先检查什么。[旧版在线简历的项目记录](https://erick-zzz.github.io/zhangjianhua/#projects:~:text=CouponMega) · [查看搜索复盘样例](https://erick-huazi.github.io/archive/couponmega/#review)

本次适配分按任务匹配（40）、证据质量（30）、静态页面适配（20）与复验成本（10）相加。

| GitHub 项目或 skill | 匹配 | 证据 | 适配 | 复验 | 得分 | 采用的方法 |
|---|---:|---:|---:|---:|---:|---|
| [Marketing Skills · SEO Audit](https://github.com/coreyhaines31/marketingskills/blob/ef0de127404f4c8ad34ce6210e8cc6d0bc972ec1/skills/seo-audit/references/rankings-push.md#L5-L31) | 40 | 28 | 19 | 10 | 97/100 | 以一个查询词和对应页面为单位，对照相邻的 28 天。编辑先核实用户需求、搜索结果中可见的信息和优惠条款，再决定要改什么。上游还利用排名筛选机会，样例只有曝光和点击，因此保留排名问题供后续调查。 |
| [Google API Python Client · Search Analytics 示例](https://github.com/googleapis/google-api-python-client/blob/2f24061cb3bbb4ca1e986c28f9185983539ce36a/samples/searchconsole/search_analytics_api_sample.py#L189-L201) | 37 | 30 | 18 | 10 | 95/100 | 沿用按查询结果行展示点击、曝光和 CTR 的口径。本站给出原始计数，可用 CSV 独立计算两期 CTR 和百分点变化。官方示例查询已授权的站点，作品集使用可公开下载的演示数据。 |

品牌优惠词的曝光从 4,000 增至 6,000，点击却从 160 降至 150。CTR 从 4.0% 降至 2.5%，差 1.5 个百分点，值得优先检查查询意图与页面呈现。季节指南要结合活动周期判断；长尾词本期仅 30 次曝光，上期曝光为零，无法计算两期 CTR 差值。[三条编辑决策](https://erick-huazi.github.io/archive/couponmega/#decisions) · [演示 CSV](https://erick-huazi.github.io/archive/couponmega/search-review.csv)

## AIMEGApro · 同一张图的两倍放大评测

原简历 PDF 第 3 页记载，AIMEGApro 收录了 200 多个工具，发布了 73 篇 AI 工具测评。旧版网页记载了张建华参与工具分类、图片扩展与目录内容结构规划，并按搜索意图组织使用指南和对比内容。本次为作品集重新制作了一个「在原画幅内放大两倍」的评测，指标来自本次样本。[旧版简历的项目职责](https://erick-zzz.github.io/zhangjianhua/#projects:~:text=AIMEGApro) · [查看放大结果](https://erick-huazi.github.io/archive/aimegapro/#compare)

评分按评测任务匹配（40）、上游证据质量（30）、静态网页适配（20）和独立复验成本（10）相加。

| GitHub 项目或 skill | 匹配 | 证据 | 适配 | 复验 | 得分 | 在作品中的用途 |
|---|---:|---:|---:|---:|---:|---|
| [OpenCV Contrib · 超分辨率质量基准](https://github.com/opencv/opencv_contrib/blob/2f5266f0489c8d32f23ce6d564a67ea7b2278a35/modules/dnn_superres/samples/dnn_superres_benchmark_quality.cpp#L125-L161) | 40 | 30 | 19 | 9 | 98/100 | 从参考图得到较小的输入，让双三次插值与学习模型使用相同输入和放大倍数，再与同尺寸参考图计算误差。源码直接给出了配对方式和插值基线。重跑推理需要准备相同的模型文件。 |
| [NVIDIA Harmonizer · 输出验收 skill](https://github.com/NVIDIA/harmonizer/blob/0bca99b0b6536ae8e0293dd94ab59492e5e6cd25/skills/harmonizer/SKILL.md#L221-L225) | 36 | 29 | 19 | 10 | 94/100 | 借用逐帧抽查与参考图配对评估的方法。网站把输入、参考图和两种输出放在同一个案例中，读者既能检查边缘与纹理，也能查看逐像素误差。原 skill 用于渲染序列，本次取其中可以在单张图片上验证的步骤。 |

MAE 表示同位置 RGB 通道的平均绝对误差，数值越低表示与参考图的像素越接近。PSNR 由均方误差计算，以 dB 表示，数值越高表示像素偏差越小。对这个样本以外的人脸、文字和其他分辨率，需要另取有参考图的样本验证。[本次方法与样本范围](https://erick-huazi.github.io/archive/aimegapro/#method) · [NVIDIA 配对评估输出说明](https://github.com/NVIDIA/harmonizer/blob/0bca99b0b6536ae8e0293dd94ab59492e5e6cd25/skills/harmonizer/references/evaluation.md#L79-L87)
