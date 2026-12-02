# Erick 张建华 · FDE 个人主页

更新履历后运行 `npm run build`，再运行 `npm run build:resume`（使用本机 Chrome）从同一份首页内容生成招聘阅读页、公开 PDF 和适合粘贴到招聘表单的 UTF-8 纯文本简历。发布文件位于 `dist/resume/index.html` 和 `dist/assets/erick-zhang-resume.{pdf,txt}`。


同一构建还从 `src/engineering-cases.json` 与首页项目资料生成 `dist/cases/hyaloria/index.html` 和 `dist/cases/jmsai/index.html`，可从作品或简历进入。

导出后运行 `python scripts/check-resume-pdf.py`，核对两种文本顺序、A4 分页和链接。此项本地检查使用 PyMuPDF（`python -m pip install pymupdf`）。

公开访问：https://erick-huazi.github.io/  
参考库：https://erick-huazi.github.io/references.html

静态 HTML、CSS 和原生 JavaScript。包含个人作品、合作服务、联系方式，以及注明来源的 Datawhale / FDE 参考库。外部案例不代表本人经历或合作背书。

## 本地预览

```sh
python -m http.server 8642 --directory dist
```

打开 http://127.0.0.1:8642/ 。预览无需安装 Node 依赖。

## 修改与构建

需要 Node.js 22 或兼容版本。构建工具版本固定在 package-lock.json。

```sh
npm ci --ignore-scripts
npm run build
npm run check:search
python scripts/check-static.py
```

- `src/reference-library.json`：参考案例、分类与官方来源。
- `scripts/build-references.mjs`：生成参考页和项目模板。
- `dist/reference-library.*`：筛选与阅读界面。
- `dist/reference-teaser.css`：v27 首页参考书架，三条原生链接直达 Agent、RAG 与企业案例；组件样式集中于此，已移除 editorial.css 的旧覆盖。
- `dist/reference-compare.*`：双案例对照与本地笔记下载。
- `dist/index.html`、`main.js`：个人主页及业务交互。
- `dist/editorial.css`、`editorial-motion.css`、`motion.js`：v25 项目展板、作品编排与可关闭动效。
- `dist/reference-editorial.css`：v27 参考库案例目录：桌面按机构与正文分栏，手机沿 DOM 单列，v30 学习路径使用独立书册布局，资料性质持续可见，章节入口和原生阅读笔记分层展示。
- `dist/reference-reading.css`、`reference-reading.js`：v23 章节导航、阅读位置与案例定位入口。
- `dist/navigation-editorial.css`、`contact-editorial.css`：手机导航、搜索与 v28 联系区域、名片式微信弹窗。
- `dist/about-editorial.css`：v25 人物介绍、经验事实和签名的编辑式排版。
- `dist/project-viewer.css`、`main.js` 中作品查看器：站内实屏放大，原始图片链接作为无脚本退路。
- `scripts/build-assets.mjs`：生成 `site.css` 与优化图片，避免直接编辑生成文件。

v21 首屏展示真实作品界面，使用 700/1400 两档 WebP；旧抽象圆环资源保留归档，主页不再加载。分享卡使用同一姓名排版。动画尊重系统“减少动态效果”和站内暂停设置；关闭后文字、链接和项目保持可见。修改快速导航后，检查键盘选中项始终可见、关闭重开回到首项，以及跨页入口是否正确。参考库筛选会清除当前结果链接的旧锚点；需回归浏览器前进/后退的位置恢复、带筛选参数的首次访问和案例深链接。

v25 作品标题位于 `.case-heading`，画面与说明使用具名网格分区；手机按 DOM 顺序展示。真实画面首次进入视野时有短展开动效，暂停与键盘聚焦会立即恢复完整画面；筛选恢复不重播。

v26 合作区使用 `.service-layout`：大屏左侧说明、右侧服务手册，<=1100px 分为上下层；展开交付列表始终单列，覆盖历史平板三列规则。合作流程为大屏4列、平板2列、手机1列。`#inquiry-details` 使用 `tabindex=-1` 支持原生锚点聚焦，键盘可继续进入表单；不要改成自动聚焦输入框。

v29 过往项目使用 `.archive-identity` / `.archive-body` 两栏履历，<=760px按DOM单列。闭合展示简述与交付，展开保留参与范围、方法与原简历来源。选择“过往实践”时同时隐藏独立产品容器与重复目录，避免留下空白；返回独立产品/全部作品时恢复。保留项目ID、原生details和筛选历史。

v28 微信弹窗将身份、微信号与复制入口放在图片之前；桌面两列、手机单列，关闭栏在短屏滚动时保持可见。保留完整原二维码与原图下载。手动复制回退按短联系方式 / 长需求文本使用不同高度，仍保持只读、自动全选与关闭后焦点返回。弹窗入场动效遵循站内暂停与系统减少动态设置。

作品查看器修改后，检查打开/关闭、Esc、遮罩、返回焦点和窄屏滚动；Ctrl/Meta/Shift 点击必须继续使用原始链接。联系区改动需检查填写需求、生成内容、手机输入框及完整联系方式。

参考库章节导航保留原生锚点，无脚本时也可使用。修改后检查 320px 小屏、页头换行、筛选和详情展开后的当前章节；直达案例的标题不应被固定导航遮挡。案例链接指向已有稳定 ID，来源核验日期只在重新核验资料后更新。

首页响应式规则统一使用 `body.portfolio-v21` 作用域，包括逗号分隔选择器的每一项，避免桌面规则因优先级更高压住手机规则。移动端检查不仅看横向溢出，还要确认两个独立项目都为单列、按标题、画面、说明依次阅读、服务标题和交付内容有完整阅读宽度，并检查 760/761px 断点两侧。

v30 学习内容由独立 `learningCard()` 生成，保留原条目 ID、全部资料事实和来源，避免影响案例对照 DOM。阅读笔记使用原生 details；脚本不可用时仍可展开。直达学习链接定位卡片概览，不强制展开笔记。项目梳理四步及模板内容保持一致；下载入口与合作入口集中收尾。

v31 需求整理使用 `.inquiry-workspace`：桌面表单与来信并排，平板/手机依次展示。沟通偏好是原生可选折叠，字段继续保留在 form 内；生成结果动作在全文之前。`#summary-placeholder` 与结果交替显示，返回修改仅聚焦需求框，输入后才使旧结果失效。保持场景模板不覆盖手写需求、长邮件降级、复制回退与完整文本下载。

## v32 维护说明

快捷搜索覆盖13个真实入口，需求入口会先展开工具；面板固定顶部，避免结果数量变化时输入框上下跳动；结果区独立滚动，短屏压缩非必要说明。空结果时收起listbox并同步aria-expanded，清空后恢复。联系复制与主页复制按钮在监听绑定后显示；需求工具保留静态未就绪提示，成功初始化后隐藏。不要移除这些脚本缺失时的退路。

案例对照按问题、做法、借鉴、资料边界逐项配对，手机在每个维度内先后阅读A/B。弹窗内章节定位保持页面URL与浏览历史不变；关闭返回对照入口，重新打开滚动归零。核验700/701px、短屏、下载状态撑高粘性标题、筛选后保留选择和空结果时移除最后一项的返焦。目录编号保持nowrap并预留两位数字宽度。

样式剪裁只使用 `src/retired-style-symbols.json` 中明确列出的 43 个退役类：20 个旧雕塑首屏类、23 个旧项目示意类。既有 19 份源 CSS 及其顺序保留，v33 在末尾追加矿物色主题层，构建时交给 LightningCSS 的 `unusedSymbols` 处理，不自动猜测“未使用”样式。不要按版本号直接删除旧层或 body 类；它们仍承载弹窗、筛选、表单和动态状态的基础规则。

```sh
node scripts/check-retired-styles.mjs
```

这条命令只读核查运行来源，执行 HTML 与 `classList` 复用检测，并在内存中报告剪裁前后的 CSS / gzip 字节数。`npm run build` 也会先运行退役名单核查：首页内外脚本及按需搜索模块中的字面量复用会使构建失败；外部脚本和无法核验的计算式 `import()` 也不会静默跳过。恢复旧界面时先从名单移除对应类；新增脚本加载方式时同步检查覆盖范围。该检查不代替动态交互和响应式回归。

CSS 缓存指纹包含源样式、退役名单、检查器以及实际读取的运行来源，缓存命中还会核验生成文件 SHA-256。`build-report.json` 的 `css.retiredStyles` 记录本次名单和来源；`src/build-baseline.json` 保持发布版 v15 的冻结基线，不随优化重写。

参考库分享图使用 `src/reference-share-card.svg`，由 `src/reference-library.json` 的 `cases`、`learning`、`topics` 数组长度填充三个计数，输出 `dist/assets/reference-share-card.png`（1200×630）。SVG 模板和 JSON 都参与图片缓存指纹；构建报告使用独立的 `referenceShareCard` 字段，原主页 `shareCard` 与其基线含义不变。修改参考库数据后运行 `npm run build`，使页面、分享图和项目模板同步；单独运行 `npm run build:references` 不会重绘 PNG。分享元数据和结构化数据仍在 `scripts/build-references.mjs` 中维护。

`dist/404.html` 提供静态返回入口，不自动重定向未知地址。`dist/references/index.html` 是 `/references/` 兼容入口，脚本可用时跳转到规范地址 `/references.html` 并保留查询参数及锚点，无脚本时保留手动链接。两页直接维护，当前不由参考页生成器覆盖。回归包含 `/references/?topic=knowledge#cases`、无脚本入口及未命中地址；Python 本地服务器可直接预览 `/404.html` 的版式，但真正的 404 路由和 `/references` 到目录入口的行为应在部署后核验。若迁移到域名子路径，需同步调整这两页使用的根路径链接。

## v33 矿物色视觉

参考用户提供的东方视觉板，加入暖绢纸底、朱砂重点色、孔雀绿与细金边。`dist/mineral-editorial.css` 作为第20层首页样式构建，并在参考页最后加载；保留此前各层的交互与断点规则。中文大标题使用系统宋体退路，无在线字体依赖。

首页的 `.mineral-folio` 由原创飘带插画和两个独立产品入口组成；真实产品界面继续在作品区展示。插画源文件和内置 ImageGen 完整提示词位于 `src/art/dunhuang-ribbons-v33.*`，生成两档本地 WebP（640/1280px）；原参考图的品牌字样和产品图未用于页面。小屏和窄双栏隐藏装饰英文，避免压到飘带。参考库复用图案作为页边装饰，正文不叠在纹样上。

新增插画揭幕与悬停缩放接入已有动效开关，尊重系统减少动态效果；静态页面始终可读。变更后回归 320px、760/761px、1100/1101px，核对浅纸面文字对比度、搜索输入位置、书册变量、需求生成、案例对照及原二维码。公开版本号为33，主页样式与动效缓存标记33.0；参考数据核验日期保持原值。

## v34 联系与来信

需求工作区使用“01 / 描述问题”与“02 / 检查来信”的两步标签，标题、暖纸预览、边线和输入焦点与矿物色主题统一。手机卡片内边距缩小，320px结果按钮改成单列；1000/1001px继续作为工作区单列/双列边界。预览明确标注只读，通过“返回修改”回到表单。

复制全文后显示按钮成功态与就地live反馈；新复制、字段变化或重新生成会重置状态。异步回调同时检查正文与尝试序号，避免旧操作结果覆盖当前状态。复制失败仍使用手动复制弹窗，不保留旧的“已复制”样式。长邮件继续只打开空白草稿，由访客复制正文。工具不自动发送或持久保存。

UI改动集中在 `dist/mineral-editorial.css`，没有新增样式层；`dist/index.html` / `main.js` 保留稳定ID及脚本未就绪退路。微信与手动复制弹窗也使用暖纸色，原二维码字节未变。首页样式和主脚本缓存标记34.0，参考库共享主题CSS标记34.0，动效脚本仍33.0。

## v35 HYALORIA API

新增第三个上线项目 [HYALORIA API](https://api.hyaloria.cn/)，定位为多模型API网关；本人职责由用户确认为“负责核心开发，协作上线”。前两个项目仍保留独立开发说明。统一分类名改为“上线项目”，3个上线项目+3个过往实践，共6个；首页新增第三个入口，过往条目显示编号调整为04—06，稳定ID不变。

项目图来自2026-10-28公开首页实屏，原图 `src/project-captures/hyaloria.jpg`，实际1270×714。构建输出700px和1270px WebP；后一文件名仍为请求宽度1400，但srcset使用真实1270w，构建报告记录actualwidth，禁止放大伪造更高分辨率。新卡片按1270/714保持原比例；查看大图使用原生新窗口链接。项目介绍依据公开页面，未宣称上游接入数量、可用性或独立开发全部系统。

快速搜索新增HYALORIA/API/网关入口，共14项；结构化数据以contributor关联本人，避免将协作开发描述成唯一作者。修改项目时同步入口、筛选、搜索、职责和JSON-LD。首页样式缓存35.1、主脚本35.0；参考库共享主题CSS缓存35.1，参考资料与核验日期未变。

## v36 HYALORIA Playground

新增 [HYALORIA Playground](https://api.hyaloria.cn/playground) 作品卡片，展示登录后可见的图片、视频、音乐与智能创作模式，以及参考素材和生成参数入口。卡片明确标注需要登录，并链接同产品的 API 网关。它是 HYALORIA 的创作模块；当前共4个作品条目与3个过往实践，不代表4个独立产品。未补写未经确认的模块个人职责，也未将界面入口描述成已验证的模型服务或生成效果。

空白工作台实屏由用户登录后于2026-10-28查看并保存，原图 `src/project-captures/hyaloria-playground.jpg` 实际725×604，不含账户姓名、余额、历史创作或用户素材。构建输出700px与725px WebP；后一文件名仍为请求宽度1400，srcset使用实际725w，按725/604显示，不放大源图。仅查看界面，未上传素材或发起生成。

首页第四入口、筛选4/3/7、15项快捷搜索和结构化产品关系同步更新；搜索HYALORIA会同时返回API与Playground，API或网关定位父卡片，Playground或音乐等定位创作模块。JSON-LD使用hasPart/isPartOf关联两者，父项目原contributor保留。样式与主脚本缓存36.0，参考库共享主题缓存36.0，参考资料核验日期未变。

## v37 实屏画廊与开源方法融合

世界杯、HYALORIA API 和 Playground 的“查看实屏大图”统一使用原生画廊；Astrrot主题插画不加入实屏目录。标题、alt、日期、图片、产品链接与登录说明来自各卡片，每次切图均更新。保留原图链接、修饰键与脚本缺失退路；动态初始化成功后才添加弹窗语义。

画廊支持缩略目录、循环前后切换、非原尺寸状态左右键切图；原尺寸状态保留方向键滚动。尺寸以实际图片像素为准，移除了固定1400px放大。请求序号与独立图片节点防止旧回调覆盖当前选择；失败时保留原图/产品入口，关闭清理状态与返焦。Tab首尾显式循环，背景滚动锁在关闭时移除。

暖纸与深绿衬底、短入场过渡沿用当前主题和动效开关；没有新增运行时依赖。主样式与脚本缓存37.0，参考页主题缓存仍36.0，参考资料事实与核验日期未变。

本轮核实8项GitHub项目、Skill和Agent实践，按本项目适配度评分并明确采用范围；见 [评分与融合记录](docs/open-source-integration-v37.md)。轻量验收方法见 [验证流程](docs/quality-workflow.md)，两份研究JSON保留官方来源、许可与维护信息。方法借鉴不等同于已安装这些库或技能。

## v38 首屏与应用目录

首屏四个入口使用两列目录，调整插画比例并前移主按钮；作品画面移除与外侧重复的英文类别/编号，真实截图与示意图标签仍保留。Playground摘要缩短，职责与产品关系不变。

新增原生应用目录，仅覆盖4个live条目。>=1280px侧栏，以下横排；用阅读线维护目录内部aria-current、条目位置与浏览位置。滚动监听由IO限定在作品区附近，RAF合并测量，RO/resize/toggle/hash/pageshow/visibility负责刷新。被动滚动不修改URL/焦点或live播报。归档筛选隐藏目录并收回布局；搜索与历史可恢复。新目录点击保留自身焦点，其余旧入口不改。

锚点留白先计算导航和目录实际高度，再减去html当前computed scroll-padding，避免历史88/104px覆盖造成遮挡。无JS目录保持静态，链接仍可用；短屏减少目录装饰。改动仍在既有20层源CSS内，主样式/脚本缓存38.0，参考页共享主题缓存38.0，参考事实与日期未改。

新一轮5项GitHub项目、Skill与Agent方法评分见 [v38记录](docs/open-source-integration-v38.md)，官方来源和许可见研究JSON。未新增候选运行依赖，源码中的方法记录不等于安装了这些技能。

## v39 纸间行旅

首页增加原创纸页、金色边框与朱砂/孔雀绿/金色飘带组成的相机行旅，用“构想、打磨、落地”三个阶段衔接作品。沿用当前矿物色主题，几何体由本地代码生成，不复制 Purple Noggin 的场景代码、人物或素材。

Three.js 0.186.1 与 GSAP 3.15.0 随站点自托管；GSAP 使用 core、CSSPlugin、ScrollTrigger、Observer 四份纯 ESM，CSSPlugin 为 ScrollTrigger 提供必要的 DOM 工具。esbuild 0.28.2 只在构建时压缩 vendor ESM，并保留原文件名、相对导入与许可声明。构建来源守卫继续跟踪原始依赖，没有 vendor 豁免。

场景仅在满足桌面尺寸/指针、可见性和动效偏好等条件时按需加载。手机、系统减少动态效果、关闭动效、脚本或 WebGL 不可用时保留静态插画、文案与“直接看作品”入口。实现、固定资源、许可边界与当前验证范围见 [v39 动效说明](docs/spatial-motion-v39.md)；实际字节与哈希以本次 `build-report.json` 为准，不代表性能或发布结论。

## v40 星盘与轨道

首页 3D 场景升级为原创矿物核心、金色轨道、星盘刻度和星尘，保留朱砂、孔雀绿与金色飘带；镜头及轨道随滚动变化。作品实屏增加带透视的悬停反馈，保留原有访问、画廊与静态入口。场景源码、条件加载与资源释放见 [v40 动效说明](docs/spatial-motion-v40.md)。

## 部署

GitHub Pages 使用 GitHub Actions 发布已提交的 `dist/`。提交前执行构建并一并提交生成文件；推送 main 后自动部署。运行时不依赖 ChatGPT、外部 CDN、数据库或登录。

全部图片、字体退路、样式与脚本随站点提供。若更换域名，统一更新页面 canonical、分享地址、结构化数据、sitemap、VCF、参考模板及笔记回链。`references.html` 使用明确文件名以兼容静态托管。

GitHub Pages 的各地区网络可达性取决于访问者的网络环境。源码可部署到其他静态主机或自有域名。

## 归属

个人简介、品牌及素材属于各自权利人；外部案例仅保留本站摘要和来源链接。第三方图标、搜索、3D 与动画组件的许可见 `dist/third-party-notices.txt` 和 `dist/assets/` 中声明文件。


v41 作品区根据 [开源动效评分与接入记录](docs/open-source-motion-v41.md) 加入滚动 3D 姿态，保留原生作品链接、动效暂停和移动端静态回退。


v42 在首屏增加 FDE 与服务定位和直接联系入口，修复咨询内容复制的异步反馈竞态；候选技能与 Agent 的评分、来源和实际采用范围见 [v42 研究记录](docs/github-agent-evaluation-v42.md)。

## v70「Signal」首页设计语言

首页已整体换成深色、直角、单一强调色（#ff4a1a）的排版式设计，不再使用插画首屏和 Three.js / GSAP 场景。

- 样式源文件：`dist/v70-core.css`（变量、导航、首屏、页脚、动效基础）、`dist/v70-sections.css`（作品、合作、书架、关于、联系）、`dist/v70-overlays.css`（弹窗、查看器、提示）。`npm run build` 把这三份合并压缩成 `dist/site.css`，不要直接改 `site.css`。
- 各区块通过 `--bg / --fg / --rule / --dim / --label` 五个变量换配色：合作区为浅色，联系区为强调色，其余为深色。
- `dist/motion.js`：首屏可变字体随指针变化、滚动揭示、作品图擦入、合作路径进度、关于段落逐字点亮、跑马灯随滚动加速、指针跟随。全部受 `html.motion` 控制；“动态效果”开关与系统“减少动态效果”会移除它，内容保持完整可见。
- 字体：`dist/assets/fonts/` 内的 Archivo（含宽度轴）与 JetBrains Mono 拉丁子集，SIL OFL 1.1；中文使用系统字体。
- `dist/main.js` 未改动，所有交互沿用原有的 id、class 与 data 属性。
- 参考库：`dist/v70-reference.css` 在 `site.css` 之后加载，沿用同一组变量；模板在 `scripts/build-references.mjs`。原有的 `reference-*.css` 与 `mineral-editorial.css` 不再被引用。
- 分享卡：`src/share-card.svg` 与 `src/reference-share-card.svg` 已换成同一套深色样式，构建时生成 PNG。
- 已清理：v70 之前的首页与参考库样式、Three.js / GSAP 场景及其构建步骤、首屏与书架插画、未使用的示意图。本节之前的版本说明保留作历史记录，其中提到的旧文件已不在仓库中。

## v71「校样 / Proof」

v70 的深色+橙色+等宽小标签仍然像模板，这一版换成“纸、墨、一支荧光笔”：

- 页面为浅色纸面，文字为墨色，唯一的颜色是荧光黄，只用来划重点和整块铺底（联系区）。
- 标题与数字统一用开源字体「得意黑 Smiley Sans」。`scripts/build-fonts.mjs` 在构建末尾按页面里实际出现的标题文字生成子集（约 50 KB），改了标题后重新 `npm run build` 即可。
- 手绘划线与高亮来自 `rough-notation`，只在动效开启时加载；关闭动效或无脚本时，高亮退回普通的黄色底纹。给元素加 `data-note="highlight|underline|circle|box"` 即可标注。
- 首屏右侧是真实作品截图叠成的一摞“样张”，点击跳到对应作品；不再有跑马灯、描边大字、编号小标签、字符乱码效果和经纬度装饰。
- 样式分层：`v70-core / sections / overlays.css` 是组件，根变量已改为浅色取值（`--ink` 现在是纸色，`--bone` 是墨色，名称沿用）；`v71-proof.css` 负责字体、首屏、深色与黄色区域的局部变量和细节。参考库页面的对应覆盖在 `v70-reference.css` 末尾。
- 选型记录见 `docs/design-evaluation-v71.md`。

## v72「校样」加深：批注过的实屏

在 v71 的纸、墨、荧光笔基础上，把“校样”的意思做实：作品截图像打样一样摆在底板上，重点处有笔圈和荧光标签。

- 作品条目改为上下结构：标题 → 整幅实屏 → 说明与职责。实屏放在一块稍深的纸色底板（`.case-product-preview`）上，本身是一张带网址条的“样张”（`.case-sheet`）。给 `.case-sheet` 加 `style="--sheet:760px"` 可限制样张宽度；截图比底板高时给底板加 `is-bleed`，样张会从底边裁出去。
- 批注：`.proof-mark` 是盖在截图上的一个看不见的框，用 `--x --y --w --h`（相对整张截图的百分比）定位，脚本会沿着它画一个手绘圈；`data-note-color="hl"` 用黄色笔（深色截图用），不写则是墨色。`.proof-tag` 是旁边的荧光标签，用 `--x --y` 定位。关闭动效或没有脚本时，圈退回成一个规整的椭圆线框，标签照常显示。换截图后要重新量这几个百分比。
- “职责 / 体验路径 / 数据说明”不再折叠，直接列在实屏下方右栏（`dl.case-facts`）。看大图功能仍从 `.case-snapshot-note`、`.case-access-note` 读取说明文字，这两个类名现在在对应的 `dd` 上。
- 首屏：四张样张沿对角线排开，每张的手写名称都露在外面；左下角有一句手写提示和一支画出来的箭头。电脑上可以用鼠标把样张拖到别处，单击仍然跳到对应作品；滚动时样张会各自飘开一点。
- 导航：当前所在栏目下面是一道荧光笔，滚动后才出现底部细线。按钮里的箭头统一换成图标（`lucide-sprite.svg` 新增 `arrow-down`、`arrow-right`）。
- 联系区的三种联系方式改成黄纸上的白色卡片，二维码像一张斜放的小样张。
- 404 页换成同一套字体与标签样式。
- 样式文件：`v70-core.css` 已清掉 v70 首屏、跑马灯等不再使用的规则，首屏样式全部在 `v71-proof.css`；作品区样式在 `v70-sections.css` 的 work 段。文件名沿用，避免改动构建脚本。
- 手绘线的定位依赖最近的定位祖先：`.rv-in` 和 `.hero-lead` 都设了 `position:relative`，否则标题滑入结束时线会跳位。新增带 `data-note` 的元素时，如果它外层有位移动画，照此处理。

第二轮补充（2026-11-16）：

- 关于区的“过往背景”三行不再折叠，直接列在事实栏下面（`.background`）。
- 手机菜单改成导航栏下方的整屏面板，栏目用标题字体加序号，当前栏目带荧光笔底线，“微信联系”固定在底部；打开时页面不滚动。面板用 `position:absolute`，因为导航栏的毛玻璃背景会让 `fixed` 子元素相对导航栏定位。
- 所有带 `data-note` 的手绘标注在绘制前会把父元素设为 `position:relative`。原因：标注是相对最近的定位祖先摆放的，之前展开“合作”里的折叠项后，下方“可验收”的高亮会留在原处、离开文字。新增标注不需要再手动处理。
- 首屏相片上的手写名称、留白和作品截图上的荧光标签都按各自容器宽度缩放（容器查询单位 `cqw`），任何窗口宽度下都不会被下一张相片或截图边缘挡住。标签靠近截图右边缘时加 `data-edge="right"`，小屏上会改为贴右边缘排。
- 星萝塔罗用的是主题示意图而不是截图，所以它的样张不带网址条（`.case-sheet` 不写 `data-url` 即可）。拿到真实截图后：把图放进 `src/project-captures/`，在 `scripts/build-assets.mjs` 的 `captures` 里登记，再把这一条改回带 `data-url` 的写法并补上批注。
- 页脚标语“现实”下有一道黄色手绘线；参考库标题去掉了英文副题，改为“参考”二字带荧光笔底纹；各处“＋”展开后统一转成“×”。

星萝塔罗的访问入口（2026-11-16 暂时隐藏）：当天 astrrot.com 多次返回 522，无法打开，所以首页这一条不再把访客带过去。改了三处，站点恢复后照此改回：

- 底板从 `<a class="case-product-preview" href="https://astrrot.com/" target="_blank" rel="noopener noreferrer">` 改成了 `<div class="case-product-preview">`，并去掉了里面的 `<span class="sr-only">访问产品（新窗口）：</span>` 和 `<span class="case-preview-visit" aria-hidden="true">访问项目 <span>↗</span></span>`。
- 图注里的 `astrrot.com ↗` 去掉了箭头。
- `.case-footer` 里的“体验星萝塔罗”按钮（`<a class="btn" href="https://astrrot.com/" …>`，写法同其他作品）删除了，只留“聊聊类似需求”。

样式上只有 `a.case-product-preview` 才有悬停抬起和“访问”光标提示，所以没有可访问地址的作品用 `div` 即可。结构化数据里的产品网址没有动。
