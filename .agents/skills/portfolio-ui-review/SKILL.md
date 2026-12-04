---
name: portfolio-ui-review
description: Review the Erick Zhang portfolio’s standalone résumé evidence and plain-text downloads, homepage motion and first paint, project directory, reference library, shared links, browser history, contact and clipboard flows, WeChat QR card, quick search, inquiry form and screenshot viewer. Replay visitor workflows after changes.
---

# 作品站交互验收

在含 `package.json` 和 `dist/` 的仓库根目录操作。复现时记录视口、输入方式、操作入口、预期结果和实际焦点。

| 操作 | 审查重点 | 维护位置 |
|---|---|---|
| 查看首页作品图 | 检查首帧标题与入口、触屏点击、站内暂停和系统减弱动画，核对首屏取图与真实案例详情。 | `dist/motion.js`、`dist/index.html`、`scripts/check-home-motion.mjs` |
| 浏览与分享作品 | 对照筛选、目录和可见作品。在新标签打开分享地址，检查项目、视图和浏览器往返。 | `dist/main.js`、`scripts/check-catalog.mjs` |
| 联系张建华 | 手机可直接复制微信号；二维码显示完整、能解码、能保存原图。复制被拒后检查选区和键盘返回路径。 | `dist/index.html`、`dist/main.js`、`scripts/check-contact.mjs` |
| 快速前往 | 输入框持有焦点，活动选项可见且与 ARIA 状态一致。验证混合中英文、无结果、模糊搜索不可用、输入法确认和普通回车。 | `dist/main.js`、`dist/v70-overlays.css` |
| 整理咨询需求 | 空白提交后逐项纠错。比对实际填写内容、来信与邮件草稿，检查编辑后旧预览是否失效。 | `dist/index.html`、`dist/main.js`、`dist/v70-sections.css` |
| 查看作品实屏 | 适应模式应显示完整长图，原尺寸可平移；横屏能切换，关闭后回到原入口。 | `dist/v70-overlays.css`、`dist/main.js` |
| 查找与分享 FDE 参考 | 对照关键词、主题计数和可见案例，在新标签打开筛选链接或一组案例，检查结果及对照顺序。 | `dist/reference-library.js`、`dist/reference-compare.js`、`scripts/check-reference-discovery.mjs` |
| 对照公开案例 | 键盘选满两项后进入对照。检查移除选项后的焦点和章节标题与固定栏的位置。 | `dist/reference-compare.js`、`dist/v70-reference.css`、`scripts/build-references.mjs` |

安装开发依赖后执行 `npm run build`。在一个终端运行 `python -m http.server 8000 --bind 127.0.0.1 --directory dist`，在另一个终端运行 `npm run check:interactions`。复用已有本地预览时可传地址。默认启动本机 Chrome，`PORTFOLIO_BROWSER_CHANNEL=msedge` 可选择已安装的 Edge。

规则审查参考 [Vercel Web Design Guidelines](https://github.com/vercel-labs/agent-skills/blob/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines/references/command.md)。测试步骤结合 [Anthropic Webapp Testing](https://github.com/anthropics/skills/blob/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/skills/webapp-testing/SKILL.md) 与 [Accessibility Runtime Tester](https://github.com/github/awesome-copilot/blob/93fc8b9ee3ef56b9b5e7261e6ce92d314cb2c1cf/agents/accessibility-runtime-tester.agent.md)。搜索的焦点和选中状态参考 [W3C 组合框测试](https://github.com/w3c/aria-practices/blob/f14b2490a6728cda85fd7feafbd148b3c3eaf038/test/tests/combobox_autocomplete-list.js)。

脚本在本地测试页面加载 axe-core，检查搜索弹窗和咨询出错、生成状态。报告区分自动规则、直接操作和模拟输入事件。输入法、读屏及触屏的实体设备体验要以对应设备实测为准。

## 微信与其他联系方式

1. 从首页打开微信卡片。在手机竖屏和短横屏确认首屏能看到完整码图，关闭、复制微信号和保存原图都能直接点到。保存目标应是 `assets/wechat-qr.jpg`。用开发依赖 jsQR 分别解码实际视口截图与原图，两边应返回相同的非空内容。另查图像边界，确保码区、留白和说明完整可见。
2. 检查自动复制成功和权限被拒两条路径。前者核对实际写入值，后者核对手动复制框内的完整选区。微信号应为 `ErickX1024`。用 Tab 和 Shift+Tab 检查当前弹窗，按 Escape 关闭手动复制框后应回到「复制微信号」，再关闭微信卡片应回到最初打开它的入口。从电话或邮箱直接进入手动复制时，关闭后应回到相应按钮。
3. 用可控的剪贴板 Promise 连续触发两次复制，先拒绝后发请求，再拒绝先发请求。确认选区内容、可见弹窗和焦点仍属于最后一次操作。另测从电话或邮箱发起复制，在结果返回前打开微信卡片；旧请求结束后，微信卡片和焦点应保持在当前步骤。

将评分、上游版本及方法边界记录在[项目选型](../../../docs/portfolio-ui-skills.md)。截图解码覆盖该次浏览器渲染；手机微信的相机识别和系统长按菜单需在实体设备验证。

## 作品目录、分享与返回

1. 从「作品」依次浏览应用、过往实践和全部。逐次核对选中控件、目录和可见卡片，预期分别为 5、3、8 项。用浏览器后退、前进，检查对应历史项的视图；刷新后核对 URL 对应的筛选。
2. 带一个跟踪参数打开目录，进入某个具体案例后复制该案例链接。核对链接的片段是案例 ID，查询只保留该目录视图需要的参数。复制链接本身应保留当前阅读位置。
3. 在独立新标签粘贴链接，检查对应卡片和选中的目录视图。分别覆盖默认应用、归档实践以及从「全部」分享的案例。这样能发现依赖上一页内存或滚动状态的链接。
4. 打开 `/?view=archive#work`，在目录用键盘进入 AIMEGApro。后退应回到启动导航的目录项，前进应回到项目标题。再折叠实践列表后切换分类并后退，检查恢复的展开状态。

## 查找与分享公开参考案例

1. 在全部案例中输入 `ＡＷＳ维修`，核对 Cox 案例和每个场景的可用数量。再选择场景，核对结果卡片和总数。换成没有匹配的词，在手机上通过空结果区恢复浏览。
2. 在同一次输入中连续修改关键词，按一次后退应回到输入前的筛选，前进应恢复最终输入。中文输入法组词时检查候选阶段的结果和地址，确认上屏后再更新。模拟输入事件及实机输入法应分别记录。
3. 从带跟踪参数的页面分享当前筛选，在新标签核对主题、关键词和可见案例。结果链接只保留有效的 `topic`、`q` 和 `#cases`。
4. 按 B、A 的顺序选择两个不同案例并分享对照，在新标签直接打开，核对两列的名称及顺序。再分别打开含重复 ID、未知 ID 或仅一个 ID 的 `compare` 参数，确认页面仍可浏览，并且不会显示错误的案例组合。

## 首页动效与首屏资源

1. 首次打开首页，在动画的第一帧与结束时分别检查姓名、定位、主要操作和作品链接。窄屏及短横屏用实际命中点检查触控入口。按正常速度观察作品图入场，再用系统减弱动态和站内暂停检查对应的静态排版。
2. 在两个同源标签之间切换站内开关，确认偏好同步。打开与收起系统减弱动画设置，复核开关显示、实际动画及作品入口。检查预览光标离开作品图、页面转入后台和返回前台时的帧调度；分别记录真实切换和模拟的可见性事件。
3. 测量加载时固定视口、像素比、CPU 与网络条件，使用冷缓存。用 PerformanceObserver 记录 LCP 的元素与时刻，从网络记录核对首页 JMSAI 图片的实际地址与字节数，再打开作品详情核对原图。记录本地采样次数和条件；访客现场数据单独标注来源。

## 从作品或公开案例发起咨询

1. 从作品打开咨询，核对选中的作品及服务。先只修改服务，再走另一个作品入口，核对手选服务得以保留、作品随新入口更新。反向操作一次，并特意手动清空作品，再走入口。填写昵称、需求、沟通方式及时间后切换入口，核对每一项原值。
2. 从参考库按不同于列表的顺序选两个公开案例，再进入咨询。在新标签核对两个案例及原文地址，返回原标签核对对照顺序。已有的本站作品和附上的外部案例应各自标明来源。取消附上后再生成需求单，核对外部案例已移除。
3. 编辑一项已预览的内容，重新生成预览。逐行比对预览正文、邮件草稿解码后的正文与实际下载的 UTF-8 文本，重点核对作品锚点、原文地址和访客换行。用独立标签打开咨询链接，核对公开入口的预选值，同时检查地址中不会出现访客填写的需求或联系方式。

## 查看作品实屏细节

按正常阅读、边缘操作和请求失败分别创建新的浏览器上下文。每次记录入口作品、视口与输入方式，使后续测试可以换序运行。[Playwright Test Planner agent 的用例结构](https://github.com/microsoft/playwright/blob/d73823e63502a6386a408a25d74ebcbeb4a58f1c/packages/playwright/src/agents/playwright-test-planner.agent.md#L47-L71)

1. 在手机竖屏、短横屏和桌面进入 JMSAI 实屏。记录完整图像在框内的实际宽高、留白，以及上一张、下一张、关闭、原尺寸按钮的命中位置。可用 `elementFromPoint` 检查按钮中心，分别留存适应窗口和放大后的截图。
2. 在实际显示的图像内选一个偏离中心的细节。以图片绘制边缘为起点，按原图尺寸换算该点的图像坐标。点图放大后，用实际滚动偏移重算同一图像坐标的屏幕位置，检查它靠近阅图区中心。在靠边的位置应按滚动上限调整预期。另用键盘启动「原尺寸」，检查中心细节仍可见。点在图外留白时，应保持原有阅读位置。
3. 在放大状态用鼠标按下、移动、抬起。记录前后滚动值、作品标题和缩放状态，确认图像随拖动移动，松手后仍停在当前作品的原尺寸。用触屏单独测试原尺寸下的平移和适应窗口下的左右切图，注明使用实体设备还是浏览器触摸模拟。
4. 打开干净的浏览器上下文，在发出原图请求前给该图片设置一次失败响应。观察错误提示、当前标题及可点击的重试按钮。恢复该请求后用键盘重试，等待图片加载完成，核对原图地址、`naturalWidth`、作品标题及活动元素。错误按钮收起后键盘焦点应留在查看器内的可见位置。再在请求尚未结束时切换作品，验证迟到的响应不会覆盖新图。按 Escape 应返回最初打开大图的链接。
5. 手机端用作品选择框，桌面用缩略图，按作品顺序依次选中所有实屏。核对标题链接与当前作品一致。另开标签阅读时原图册应停在当前作品。同页打开后检查标题焦点，再后退到最初的查看入口。

## 归档职责的精确链接与咨询

1. 依次选 CouponMega、AIMEGApro 和 SEARateGuide。记录项目卡标题、简历所述的参与环节及一项交付。从手机窄屏扫读卡片，再用键盘展开职责，核对标题和操作的可访问名称。检查长项目名和操作在窄屏是否可见、是否出现横向溢出。[Impeccable Clarify 的复核方法](https://github.com/pbakaus/impeccable/blob/2b1f36c43e51bb7ce12972b0fa7b25527457b773/plugin/skills/impeccable/reference/clarify.md#L79-L91)
2. 从职责区取得可分享地址，在无浏览记录的新标签直接打开。核对项目筛选、外层归档和该项目职责的展开状态，并读取屏幕上的职责文字。检查目标是否落在固定导航下方。再刷新一次，核对同一项目和目标仍可阅读。WPT 的原生参考用例把片段设在折叠正文内部，并分别断言展开与滚动。[WPT 片段导航用例](https://github.com/web-platform-tests/wpt/blob/7430f58d8a3e091f2b152f13b2828078efb5b128/html/semantics/interactive-elements/the-details-element/auto-expand-details-element-fragment.html#L14-L27)
3. 从一个过往实践进入咨询，观察预选项和草稿中的来源，逐字核对项目名称。复制正文或下载来信，在独立标签打开其中的职责链接，核对与步骤 2 的项目及段落一致。手动切换到另一个来源后重新生成，检查名称和链接同步更新。只有标明为本人独立开发或核心开发的产品才应使用相应职责描述。[AnchorJS 的稳定片段实现](https://github.com/bryanbraun/anchorjs/blob/8ae6db23ef4f8e3e3fde1c2d1be1bbba0d054a40/anchor.js#L97-L142)

## 按业务词查找服务

1. 从手机的合作入口扫读三个折叠摘要。分别考虑「同事想查产品文档」「初稿需要经过人工审核」「要整理 SEO 内容」三个问题，记录最符合的服务名称及其承诺的交付物。展开对应说明核对一次，留意前后名称、交付范围和预约入口是否一致。[UX Writing & Content Design 的任务审查方法](https://github.com/hueyexe/frontend-agent-skills/blob/2841c079dd8a9c634882227194dc42e25227710d/ux-writing-content-design/SKILL.md#L142-L153)
2. 打开快速搜索。分别用「文档问答」「人工审核」「SEO」和这三项服务的名称查询，核对具体服务结果的目标片段。阻断可选的模糊搜索模块后重试精确业务词。清空输入，核对产品在结果顶部的顺序与作品目录一致。[cmdk 的别名示例](https://github.com/pacocoursey/cmdk/blob/dd2250ed608443e8f32bafc5fa2d1d07a3746aa3/README.md#L119-L129)
3. 用键盘选中一个服务并确认，检查详情已展开、焦点落在目标服务内、下一次 Tab 可继续操作。按浏览器后退，观察原入口能否继续使用。再打开一次搜索并按 Escape，核对取消操作返回的焦点。用独立标签打开同一个服务片段并刷新，确认不用重新搜索即可阅读。[W3C APG 的阅读焦点示例](https://github.com/w3c/aria-practices/blob/8b055382087cf39d55fffa275d94b30112471d89/content/patterns/treeview/examples/treeview-navigation.html#L318-L330)
4. 从每项服务说明进入咨询，核对预选方向和来信中的服务名称。在空白表单和已手动选择方向的表单中分别验证，后者应保留访客的选择。用手机窄屏检查展开操作和咨询入口能否直接点中。

## 查验公开作品资料

1. 从 Amiweave 卡片读取各链接的名称，依次用 Tab 和 Enter 打开。对应材料应能从名称区分，打开新标签的行为应有提示。核对教学指南标题，以及下载帮助链接指向的具体段落。[Link Checker 的卡片与外链检查](https://github.com/Community-Access/accessibility-agents/blob/a538edc9edfb98cdd8bae96d6b79542874b478f7/skills/link-checker/references/validation-checklist.md#L19-L27)
2. 对照实际月饼活动 PDF 和卡片缩略图，核对纸张规格、页数和显示的文件大小。用键盘停在样张链接，检查可访问名称中包含文件信息。缩略图和标题共同指向这一份文件，应只有一个 Tab 停靠点。[GOV.UK 附件的键盘与文件信息检查](https://github.com/alphagov/govuk-design-guide/blob/feebf0eb0cecd44848056829f5fdb23497844925/docs/components/attachment.md#L168-L198)
3. 在咨询中选择一个作品并填写需求，再打开所选案例。检查新标签的作品标题，返回后核对原始输入与所选作品。换成一个过往实践，核对新标签定位到该实践的职责段落。[Playwright CLI 多标签示例](https://github.com/microsoft/playwright/blob/80290e838ba588b841e49c0945dc5ac2f2dbc82f/packages/playwright-core/src/tools/skills/playwright-cli/SKILL.md#L441-L450)


## 招聘简历与投递文本

1. 从简历的岗位或技能进入一项精选项目，读出个人职责。用键盘返回，再把项目地址直接粘贴到新标签。主动访问产品时，核对链接标签、原站地址与登录提示。归档项目的链接仍应定位到完整职责。
2. 检查实例与其支持的说法。Amiweave 的 SEO 证据应对应主题页和教材交付；世界杯回测应同时报出历史样本和命中率。个人职责、团队交付和产品本身的能力分开核对。
3. 下载 TXT，按中文标题依次读取工作、技能、教育和项目。与公开网页比对每个条目的归属、日期、技术词和项目链接。分别检查手机窄屏和键盘路径。按坐标抽取多列 PDF 时，检查是否出现左右栏混行。[来源与适配评分](../../../docs/portfolio-ui-skills.md)


## 转发或打印招聘简历

1. 打开指定项目的分享栏。比对公开项目片段、复制出的地址和草稿邮件正文。拒绝剪贴板操作后应能在只读输入框选中完整网址；关闭 JavaScript 后仍可取得地址并打开邮件草稿。
2. 生成公开简历后运行 `python scripts/check-resume-pdf.py`。对比文档流与按坐标提取的文字，检查工作、技能和教育的边界，以及六个项目的职责与链接。检查是在下载文件上执行，源 HTML 通过静态检查只能证明源页面正确。
3. 分别渲染两页公开 PDF 和阅读页的两页 A4 打印稿，查看中文字形、项目断行、姓名、公开联系方式和页码。检查分享栏即使展开也不会进入纸面。[上游来源及评分](../../../docs/portfolio-ui-skills.md)


## 核对技术项目的个人贡献

1. 在首页和独立简历分别通过键盘进入工程案例。检查项目身份、任职公司、参与范围，以及返回简历后停留的片段。新标签直接打开案例应能独立阅读。
2. 从原始项目记录核对职责和实屏，读取截图的拍摄日期并打开原图。以 HYALORIA 公开文档核对统一网关、模型类别和端点的关系。JMSAI 的历史策略页截图用于呈现当日界面。
3. 读 JMSAI 的六 Agent 方案，分别核对输入快照、结论证据和超时重试。举例检查「四份有效、一份过期、一份超时」的总数、保留意见与重试范围。文案应明确哪些是个人实际开发，哪些是建议设计和验收样例。
4. 在 320px 至桌面宽度检查系统关系行、处理方案、原图和链接。禁用 JavaScript 后用键盘从首页及简历进入，并返回同一项目。[选型与来源](../../../docs/portfolio-ui-skills.md)

## 六 Agent 设计推演的验收

1. 从首页项目、在线简历、站内搜索分别进入同一推演。关闭 JavaScript 后，从深链接仍应能阅读示例及其假设。
2. 读首轮六份结果，定位过期和超时的两个位置。逐步操作，检查只有这两项改变尝试编号。接收旧响应或重复响应前后，有效计数、已经接受的结果及分歧应一致。
3. 用键盘往返和重置，再次回放同一组事件，比较每个位置的状态、尝试编号与结果。核对窄屏、辅助技术状态通知和打印稿，并保留“设计推演”的来源说明。[选型与评分](../../../docs/portfolio-ui-skills.md)

## 核对数字教材的产品与交付案例

1. 从首页第三个作品、在线简历分别进入 Amiweave 工程页，核对产品开发、内容与 SEO、支付交付、部署四项职责与原始记录，再返回简历中的同一项目。在站内搜索「找回下载」应直接到教材材料区。
2. 沿中秋备课指南找到对应商品和同一份 A4 月饼样张，核对文件页数、尺寸与内容。用买家帮助页核对领取步骤，用商品与指南的规范网址、结构化数据和商店站点地图核对页面实现。检查证据支持的范围。
3. 项目履历中涉及回调、订单权限与版本时，对照支付实现和本地模拟订单的结果。检查重复确认后的权限数量，以及目录更新后下载得到的版本。[来源与评分](../../../docs/portfolio-ui-skills.md)

## 足球预测回测的证据核对

1. 从原项目中、英文已完赛复盘索引按同一对阵核对最终比分、方向标签和比分误差。更新源记录时保留核对日期及原站单场地址。检查预测表的完赛条件和缺失概率行，分别记录两个来源支持的统计。
2. 从下载的 CSV 以方向标签和比分误差是否为零做交叉统计。与案例表、简历摘要和 PDF 逐项比对。任选比分准确但方向未中的比赛和方向命中但比分有误的比赛，回到原站核对比分、倾向与赛果记录。
3. 禁用 JavaScript 后从首页、简历进入工程页，用键盘跳转到评估段并下载 CSV。说明方向命中率、概率校准和赛前冻结各自需要什么证据。[选型与评分](../../../docs/portfolio-ui-skills.md)

## 核对 Astrrot 的历史版本与阅读示例

1. 从首页第六个作品和在线简历分别进入工程页。核对独立开发与上线的职责，对照历史版本材料检查功能描述。检查插画图注、实屏出处及原站入口的可用状态；原站若无法打开，记录核对日期和结果，再从站内继续阅读。
2. 在窄屏关闭 JavaScript，用 Tab 找到示例，用 Enter 或空格展开和收起。按顺序读出同一虚构场景里能观察到的事实、当事人的想法和可以执行的一步行动。重新直接打开案例也应能读到完整示例。
3. 检查示例的 HTML 与浏览器交互。三个步骤使用原生折叠元素和预写文本，读者无需填写个人经历。展开前后检查是否发送回答、写入浏览器存储或触发外站请求。将验证结论限定在本站示例。[方法来源与评分](../../../docs/portfolio-ui-skills.md)

## 核对 Playground 的参数与交付方式

1. 从第二个作品和简历进入 Playground 案例，核对个人职责、带日期的工作台实屏、原站登录提示及同一产品的网关案例。接口示例应明确取自发版时的公开文档，实屏保留实际截图日期。
2. 打开参数对照，以同一只咖啡杯为主体，分别读取两种模式的请求 JSON。图片应能找到提示词、模型、画幅和分辨率，并说明按 URL 格式读取结果的位置。视频应能找到独立的时长数值、画幅和分辨率字段。按原站文档核对提交、按编号查询状态、完成后下载的顺序。[图片文档](https://api.hyaloria.cn/docs#image) · [视频文档](https://api.hyaloria.cn/docs#video)
3. 在手机宽度关闭 JavaScript，从可见选项开始用方向键往返切换。每次核对选中值、可见的请求、结果说明和文档链接。切换仅在本页比较示例；打印时两份请求与交付方式都应完整呈现。[评分记录](../../../docs/portfolio-ui-skills.md) · [案例源数据](../../../src/engineering-cases.json)

## 复验 Amiweave 中秋短答的出处

1. 以 2027 年中秋日期为题，打开指南中的回答段落，再读 Markdown 中对应小节。逐项比对问题、段落地址、答复日期与来源顺序。检查第一条来源支持农历节日规则，第二条来源支持当年的公历日期。[原站回答](https://amiweave.com/guides/mid-autumn-festival-activities#mid-autumn-2027-date) · [原站 Markdown](https://amiweave.com/guides/mid-autumn-festival-activities.md)
2. 在页面的 JSON-LD 中按同一段落地址找到 `Article.hasPart` 条目，核对问题名及 `citation` 顺序。分别记录每种格式实际提供的字段。若另一个小节引用了相同来源，复核时仍需检查本题范围内的链接。
3. 从在线案例切换 HTML、Markdown 与 JSON-LD 三个视图，再取其 JSON 核验记录，将记录日期、证据网址及各格式字段与页面逐项对齐。源站变化时先重新抓取并复核，离线回归使用随站记录。单题三格式核对、原项目首批 12 条的 Readability 对照和第三方平台实际引用各有独立口径。[选型评分](../../../docs/portfolio-ui-skills.md) · [案例数据](../../../src/engineering-cases.json)

## 核对网关完整回复与流式回复

1. 从案例的公开文档链接核对路径与请求参数。解析页面展示的两份请求，确认两者发往同一端点，模型与消息相同，`stream` 分别为 `false` 和 `true`。读者能找到示例的来源和适用范围。[产品对话文档](https://api.hyaloria.cn/docs#chat)
2. 取完整示例的 `choices[0].message.content`。按顺序阅读流式示例的 `data:` 事件，拼接 `choices[0].delta.content` 中的文字，再逐字对照完整答复。检查角色事件、结束原因和 `[DONE]` 各自的位置，并验证截断或乱序的示例能被发现。复验使用案例内的样例，可离线执行。[案例](https://erick-huazi.github.io/cases/hyaloria/#chat-contract) · [选型评分](../../../docs/portfolio-ui-skills.md)

## 核对断线后的视频任务

1. 从已保存的示例任务编号开始。对照 `queued`、`in_progress` 与 `completed` 三种状态，核对状态查询与文件路径沿用同一编号，下载操作仅出现在完成分支。[视频接口](https://api.hyaloria.cn/docs#video)
2. 展开 `failed` 和 HTTP 429 / 5xx 两项。前者应停止轮询，后者应延后重查原任务。核对反馈问题用的 `X-Oneapi-Request-Id` 没有被写进视频文件路径。检查未收到任务编号时的核对说明。[错误与重试](https://api.hyaloria.cn/docs#errors) · [案例](https://erick-huazi.github.io/cases/hyaloria-playground/#task-recovery)

## 核对世界杯概率分组

1. 从案例下载本次快照，依次统计总场数、有双方比分的场数，以及同时具备完整三项概率的场数。检查各档场数之和等于最后一项，并保留未纳入场次的原因。
2. 用第一队的预测胜率分档。核对区间左端点属于本档，100% 归末档。按快照中双方进球数比较计算第一队胜场，平局计入分母，点球晋级字段单独处理。逐档复算平均预测概率与胜场占比。空档只显示场数，两项比率应标为无数据。
3. 从 40% 至不足 60% 档进入逐场记录。按行重算数量和胜场，检查窄屏、键盘和打印版均能读到指标的含义与快照口径。[概率分组案例](https://erick-huazi.github.io/cases/worldcup/#probability-check) · [选型依据](../../../docs/portfolio-ui-skills.md)

## 核对面试主题与六个案例

1. 从[面试主题目录](https://erick-huazi.github.io/resume/#case-guide)分别进入模型接入与交付、智能体协作与评估、产品设计与增长。只读各组两个链接的文字，记录项目名、个人职责与要核对的问题；再打开链接，按页内标题检查实际落点。
2. 对照案例正文，检查入口对证据的描述。JMSAI 六个智能体的示例用于协作设计推演，世界杯概率分组来自赛后快照，Astrrot 用虚构记录演示交互。重新核对六项个人职责和完整项目清单的顺序。
3. 在关闭 JavaScript 时，用键盘从简历目录走到证据段落。将某一主题地址在新标签直接打开，刷新并检查阅读位置，从案例后退时能接着阅读该主题。[GitHub 选型依据](../../../docs/portfolio-ui-skills.md)
