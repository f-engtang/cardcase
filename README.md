# 卡匣 · Account Cardcase

一个**离线优先**的账号收纳 PWA：把邮箱、手机号做成 Wallet 风格卡片，网站账号挂在身份下面，关系一目了然。
纯静态前端（原生 HTML / CSS / JS，零依赖、零构建），数据只存在你自己的浏览器里。

> 这是一个独立实现：功能思路参考了「账号卡包 / Account Atlas」这类工具，代码与界面均为从零编写。

**在线体验**：https://f-engtang.github.io/cardcase/ （手机浏览器打开后可「添加到主屏幕」当 App 用）
**仓库地址**：https://github.com/f-engtang/cardcase

## 功能

| 模块 | 说明 |
| --- | --- |
| 卡包 | 每个邮箱 / 手机号是一张 Wallet 风格卡片，纵向堆叠成彩虹叠卡：下拉弹性展开成扇形、点击卡片抬起并露出号码与账号数，选中后下方升起详情列出关联账号；手机号渲染成 SIM 卡样式；小圆点或 `←` `→` 也能切换。弹簧、240Hz 半隐式 Euler 子步进、错峰刚度与展开时序均移植自 [stringers.io 的 Wallet Stacked Cards Fan 参考实现](https://stringers.io/motion/code/expo/wallet-stacked-cards-fan.tsx)，零依赖实现，见 `assets/js/walletfan.js` |
| 点选添加 | 内置 **356** 个常用网站 / App（官方品牌色 + 字母徽标，离线可用），支持搜索、分类、多选；选完站点再选身份，最后逐个确认账号名；同一站点可添加多条账号记录；也可以手动添加自定义站点 |
| 关系图 | 左列身份、右列站点，自动用贝塞尔曲线连线（线色跟随身份卡颜色）；点任意节点只高亮它连着的部分，点空白恢复 |
| 深浅色 | 深色 / 浅色两套主题，切换时用 View Transitions 从按钮位置做圆形扩散（不支持时自动降级） |
| 隐私模式 | 一键把邮箱、手机号、账号名全部打码（`zh•••@example.com` / `138 **** 8000` / `z••••`），截图分享不泄露 |
| 加密同步（可选） | 用同步密码在本地 `PBKDF2-SHA256(210k) → AES-256-GCM` 加密，再存进你自己的 GitHub 私密 Gist / Gitee 仓库 / 本地加密文件 |
| 液态玻璃底栏 | 悬浮玻璃底栏 + 可拖拽的透明玻璃镜片：镜片会吸住当前标签、随速度拉长/挤压并折射下方内容，选中标签显示文字与填充态图标；点右侧加号，玻璃底栏会向上展开成快捷抽屉（新建身份、添加账号、同步、导入导出、隐私、主题、撤销等 11 个动作逐个错峰入场）。弹簧、240Hz 定步长、形变与切页时序均移植自 [stringers.io 的 Liquid Glass Floating Tab Bar 参考实现](https://stringers.io/motion/code/swiftui/liquid-glass-floating-tabbar.swift)，零依赖实现，见 `assets/js/glassbar.js`；镜片的配色、尺寸与折射强度按本项目深浅主题做了本地化调校，保持无色透明质感 |
| 网格 ↔ 列表丝滑重排 | 账号页右上角的胶囊开关可在两列网格卡片与单列列表间切换：每张卡片沿 `sin(πt)` 弧线飞行（平移 + 3.2° 倾转 + 5% 呼吸缩放）、圆角 17px↔13px 连续插值、文字中途"呼吸"发光、逐卡 55ms 错峰；FLIGHT(102.7/15.0)、CONTROL(246.7/25.1)、PRESS(584/33.8) 三组弹簧与飞行、错峰时序均移植自 [stringers.io 的 Grid-to-List Layout Morph 参考实现](https://stringers.io/motion/code/expo/grid-to-list-layout-morph.tsx)，零依赖实现，见 `assets/js/layoutmorph.js`。拖动排序在列表模式下照常可用 |
| 其他 | 拖动排序（账号列表左侧手柄）、删除可撤销（Toast 里点撤销）、JSON 导入导出、离线可用、可添加到主屏幕 |

## 快速开始

**方式一：本地起个静态服务器（推荐，Service Worker 可用）**

```bash
cd cardcase
python -m http.server 8765
# 打开 http://localhost:8765
```

**方式二：直接双击 `index.html`**

所有功能都能用（数据存 localStorage），只是 `file://` 下 Service Worker 不注册，不能离线缓存、也没有「安装到桌面」的提示。

**方式三：部署到任意 HTTPS 静态托管**（GitHub Pages / Gitee Pages / Vercel / Netlify / 自己的服务器）

把 `cardcase/` 整个目录传上去即可。HTTPS 下手机浏览器会提示「添加到主屏幕」，打开后就是全屏 App 的感觉。

> 首次打开会带一份示例数据（3 张身份卡 + 15 个账号），点顶部横幅的「清除示例」或右上角菜单里的清除按钮即可清空，然后开始录入自己的。

## 加密同步怎么用

1. **GitHub Gist（推荐）**：在 GitHub → Settings → Developer settings → Personal access tokens 创建一个带 `gist` 权限的 Token，填进同步面板 → 输入同步密码 → 点「加密上传」。首次会自动创建一个私密 Gist 并把 Gist ID 填回；换设备时填同一个 Token + Gist ID + 同步密码，点「下载并恢复」。
2. **Gitee**：填私人令牌（`projects` 权限）、用户名、仓库名、文件路径。**注意**：Gitee 的开放 API 目前未对浏览器开放 CORS，浏览器直连大概率会被拦截；如果失败，请用 GitHub Gist，或者用「本地文件」导出加密备份后手动传到 Gitee 仓库。
3. **本地文件**：导出 `cardcase-backup-YYYYMMDD.enc.json`，可放网盘 / U 盘 / 私有仓库；换设备时导入并输入同一个同步密码即可解密恢复。

说明：

- 同步密码**只保存在当前页面内存**里，刷新后需要重新输入；密码丢了数据就解不开，请自己记牢。
- Token 只存在本机 `localStorage`，不会发送给除对应平台 API 以外的任何地方。
- 恢复云端数据会覆盖本地数据，但可以立即点 Toast 里的「撤销」回滚。

## 数据与隐私

- 所有身份、账号存在浏览器 `localStorage` 的 `cardcase.v1` 键下，不经过任何服务器。
- 清除浏览器站点数据 / 卸载 PWA 会丢失本地记录，请定期导出 JSON 或做一次加密同步。
- 导出的明文 JSON 备份请自己妥善保管。

## 目录结构

```
cardcase/
├─ index.html                 # 单页骨架
├─ manifest.webmanifest       # PWA 清单（可安装）
├─ sw.js                      # Service Worker：静态资源离线缓存
├─ assets/
│  ├─ css/app.css             # 全部样式（主题变量、组件、响应式）
│  └─ js/
│     ├─ sites.js             # 356 个内置站点（id/名称/域名/品牌色/徽标/分类）
│     ├─ crypto.js            # PBKDF2 + AES-256-GCM 加解密
│     ├─ store.js             # 状态、localStorage、撤销栈、示例数据、脱敏
│     ├─ sync.js              # GitHub Gist / Gitee / 本地文件
│     └─ app.js               # 界面渲染与交互（卡包/账号/关系图/设置/各面板）
├─ icons/                     # 图标（svg + 192/512 png）
└─ tools/gen-icons.js         # 图标生成脚本（node tools/gen-icons.js）
```

## 想加自己的常用站点？

编辑 `assets/js/sites.js` 里的 `RAW` 数组，一行一个：

```js
["notion", "Notion", "notion.so", "#000000", "N", "办公"],
// [id, 名称, 域名, 品牌色, 徽标字符, 分类(社交/购物/金融/办公/影音/游戏/工具/学习/生活/出行), 文字颜色(可选)]
```

也可以直接在界面里用「自定义站点」临时添加。

## 已知限制

- 内置图标是「品牌色 + 字母徽标」以保证离线可用；设置里可开启「联网加载真实图标」（走 DuckDuckGo favicon 服务，失败自动回退）。
- Gitee 直连受 CORS 限制（见上）。
- 数据是单机存储，没有账号体系；多设备请用同步或导入导出。
- 仅记录「哪个邮箱/手机号注册了哪个站点的哪个账号名」，**不保存密码**（密码请交给 Bitwarden / 1Password 等密码管理器）。

## 参与贡献

欢迎 Issue / PR：

- 补充站点：改 `assets/js/sites.js` 的 `RAW` 数组即可，一行一个站点。
- 新功能或样式调整：直接改 `assets/css/app.css`、`assets/js/app.js`，没有构建步骤；底栏动效在 `assets/js/glassbar.js`、卡包叠卡动效在 `assets/js/walletfan.js`、账号页网格↔列表重排在 `assets/js/layoutmorph.js`（舞台坐标、弹簧与时序参数都在文件头部有注释）。
- 提交前建议手动过一遍主要流程（添加账号、翻卡、关系图、隐私模式、导出导入），或参考 `tools/gen-icons.js` 的方式写脚本自测。

## 开源协议

[MIT](./LICENSE) © 2026 f-engtang

