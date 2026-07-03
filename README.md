# 宠物健康管家 🐾

帮一个宠主把自己猫咪的健康管明白的工具。纯本地、无账号、离线可用的 PWA。

**在线体验:https://pepperrrrr.github.io/pet-health-keeper/** (push 到 main 分支后由 GitHub Actions 自动构建部署)

**v1 核心闭环:疫苗 / 驱虫 / 用药的智能提醒 + 宠物健康档案。**

## 技术栈

- Vue 3 + TypeScript + Vite(组合式 API,`<script setup>`)
- Pinia 状态管理,写穿透到 IndexedDB(Dexie.js)
- vue-router / day.js / vite-plugin-pwa

## 启动

```bash
npm install
npm run dev        # 开发
npm run build      # 类型检查 + 构建(PWA 需构建产物才能完整体验)
npm run preview    # 预览构建产物,验证 PWA 安装与离线
```

## 设计:Lusion 式沉浸交互 × 暖色极简

- **动效栈**:GSAP + ScrollTrigger(分幕钉住/滚动进度驱动)、Lenis(惯性平滑滚动)、Three.js(WebGL)
- **首页滚动叙事**:每一幕钉住(pin)后动画随滚动进度播放完才释放 —— 品牌陈述 → 档案影像(小方框放大至全幅)→ 巨型倒计时 → **折叠卡片堆叠清单**(sticky 停驻,下一张滑入覆盖时下层收缩折叠)
- **WebGL 主体**(`src/components/HeroScene.vue`):暖色液态玻璃体 —— 物理材质(清漆/透射/环境反射)+ 逐顶点多层噪声位移,鼠标靠近产生凸起涟漪,滚动驱动其在四幕间位移变形;外围稀薄粒子雾
- 折叠卡片(`CardStack.vue`)同时用于首页第四幕与「记录」页;内页统一级联入场
- 全局暖色氛围背景(`AmbientBackground.vue`),全部文案简约专业
- 降级与自愈:`prefers-reduced-motion` / 关闭动态效果 / 低内存 → 不挂载 WebGL、还原原生滚动与静态版式;WebGL 失败或上下文丢失自动回退,不会崩溃

## 主角影像(用户可更换)

**设置 → 主角影像 → 更换图片/视频**:支持常见图片与 mp4/webm 视频(≤80MB),以 Blob 存进本机 IndexedDB;「恢复默认」一键还原。首页第二幕的大幅影像即此媒体。

`public/assets/` 下是内置默认资源,也可直接替换文件:

| 文件 | 用途 | 建议 |
| --- | --- | --- |
| `hero-cat.mp4` | 首屏动态背景 | 10–20s 无缝循环、1080p、温馨居家空镜(打盹/窗边/伸懒腰),压缩到 1–3MB(`ffmpeg -crf 26 -preset slow -an`);建议同时提供 webm(VP9)双格式 |
| `hero-cat-poster.jpg` | 视频加载前 / 降级时的静态占位 | 从视频抽帧即可:`ffmpeg -ss 0.5 -i in.mp4 -frames:v 1 poster.jpg` |
| `empty-cat.jpg` | 空状态照片 | 任意一张真实猫咪照片 |
| `pwa-192.png` / `pwa-512.png` | PWA 图标 | 正方形真实照片裁切 |

若提供 webm:在 `src/components/HeroBackground.vue` 中把单一 `src` 换成 `<source>` 双格式,并同步 `vite.config.ts` 的 runtimeCaching 匹配规则(已按 `mp4|webm` 预留)。

## 设计语言

暖色系(奶油白 / 暖米 / 浅焦糖 / 陶土橘 / 蜂蜜琥珀)、大圆角、暖色柔和阴影、全真实猫咪影像(无卡通插画)。交互光影:暖光跟随指针(lerp 缓动)+ 滚动视差 + 漂浮光斑。

## 降级与可访问性

- `prefers-reduced-motion: reduce` → 静态 poster,停用视频与全部光影动画
- 低内存设备(`navigator.deviceMemory < 4`)→ 静态图
- 触屏设备不启用指针跟光(无意义的监听不注册)
- 设置页提供「关闭动态背景」开关,存本地
- 视频空闲时懒加载(`requestIdleCallback`),不阻塞首屏;muted + playsinline

## 数据

全部存本地 IndexedDB(`pets` / `records` / `settings` 三张表),设置页支持导出 / 导入 JSON 备份。内置周期规则(猫三联、狂犬、体内外驱虫等)仅供参考、可自定义,请遵医嘱。
