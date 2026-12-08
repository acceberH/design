# 交接说明：首页布料轮播（Cloth carousel）

> 给 VS Code 里的 Claude 看的上下文。这份文件来自 claude.ai 上的一次会话（2026-12-07），用来接着做，不是项目文档，用完可以删掉或不提交。

## 背景与目标
- 用户：Qiongran（作品集 qrhuang.com，Next.js 15 + React 19 + three 0.185 + Tailwind 4）。
- 当前工作树：`/Users/qiongran.h/.codex/worktrees/landing-v2/design`，分支 `redesign/landing-v2`。主仓库在 `~/design`（另一个分支，首页不同，别在那里跑 dev）。
- 目标：首页 "Selected work" 用「布料海报轮播」展示 5 个 case study 的封面，点击进入 case study。
- 灵感来源：twotwentytwo studio 的 domgl-cloth（https://github.com/twotwentytwo-studio/domgl-cloth ）和 Codrops 文章 "Cloth Posters with WebGPU"（https://tympanus.net/codrops/2026/11/17/cloth-posters-webgpu/ ）。原作用闭源的 domgl + WebGPU；我们是自己用 three.js/WebGL 重写的，没有复制原仓库代码。建议在页脚/colophon 加一句 "Cloth effect inspired by twotwentytwo studio"（还没加）。
- 早期独立 demo（用户很喜欢它的效果）：claude.ai 上的 artifact "Cloth Carousel"。

## 用户明确说过的偏好（重要）
- **不要框**：不要背景盒子、边框、圆圈/竖线装饰，不要像幻灯片。要无边界的画布，布直接漂在页面上、左右铺满。
- **一个 case = 一块布**，布的尺寸跟封面图**原比例**走，不要统一裁成 3:4。
- 喜欢布料"往三维里倾斜"的感觉——不是在屏幕平面里转角度，而是布面本身在 3D 里侧过去。
- 交流用中文。

## 当前实现（已在本地 localhost:3000 验证可用，无控制台报错）
文件：
- `src/components/ProjectCarousel.tsx` —— 组件本体，props 不变：`projects: {title,type,description,image,href}[]`，在 `src/app/page.tsx` 里使用（page.tsx 没改）。
- `src/components/ProjectCarousel.css` —— **新文件**（未被 git 追踪，提交时要加上）。无边框样式：stage 100vw 全宽出血、透明、overflow visible，canvas 上下各超出 16%，隐藏旧装饰。
- `src/app/globals.css` —— 只改了一行：`.project-carousel__stage { touch-action: pan-y; }`（原来是 none，会挡住手机竖向滚动）。

物理（照 Codrops 文章思路，PBD 简化版，单位是 CSS px）：
- 每张封面一块布，网格长边 24 格，按比例算短边；固定点在正中心（5 个粒子）。
- **没有重力**；只有沿法线的空气阻力 `AIR` + 拉回平整形状的弱弹簧 `SPRING`。
- 拉力封顶：`CARRY = 2200/60` px/帧、`JOLT = 16000/3600` px/帧²，超出部分整块平移（滚太快不会扯飞）。
- 每块布绕竖轴偏转 `YAW = 0.42`（迎着运动方向），整条轨道 `STRIP_TILT = {x:-0.2, z:0.05}`，透视相机 `FOV = 30`。
- 其它常量：`DAMP 0.985`、`SUBSTEPS 3`、`ITERATIONS 6`。
- 尺寸：`sizeSheets()` 让每块布面积相同（以 16:9 宽 `min(30vw, 460px)` 为基准，手机 `min(66vw,340px)`），间距 `min(110px, 6vw)`；位置是沿轨道的 px，循环无限。
- 阴影：模糊矩形 CanvasTexture，复用每块布的几何体，偏移 (18,-30,-90)。
- 静止时停止渲染；`prefers-reduced-motion` 时布保持平整。
- 封面全部加载后按真实宽高比重建布；加载失败的用 16:9 灰色占位。

交互：
- 拖拽移动，松手吸附到最近的 case；点击（未拖动）用 raycast 打开对应 case；悬停封面显示手指光标。
- 触控板**横向**滑动移动轮播，**竖向**滚动交给页面（不劫持滚轮）。
- 左右方向键切换，Enter 打开当前 case；下方 details 区和 01/05 计数随当前 case 更新；有隐藏的 sr-only 链接列表。

## 已知问题 / 待办
- 快速拖动时褶皱偏多、显得皱巴巴；想更挺可以把 `AIR` 调到 ~0.06，或调大 `SPRING`。
- stage 用 100vw，有滚动条的浏览器会左偏约 7px（被 section 的 overflow-x: clip 盖住，基本看不出）。
- 开发服务器（Turbopack）对 `globals.css` 的修改出现过不重新编译的情况，所以样式放到了单独的 `ProjectCarousel.css`。改了样式没生效时，先重启 `npm run dev`。
- 还没做：手机端性能实测（5 块布 × 每帧 3 子步）、不支持 WebGL 时的退化展示（目前只给 host 打了 `data-fallback`，没有对应样式）、页脚致谢。
- 改动还没提交 git。

## 调参入口
`ProjectCarousel.tsx` 顶部常量：`YAW`（侧转角）、`AIR`（鼓起程度）、`SPRING`（回弹）、`STRIP_TILT`（轨道倾斜）、`SEGMENTS`（网格密度/性能）；尺寸在 `sizeSheets()`。
