---
name: meadow-lookdev
description: Tune and verify the painterly real-time look of Mole World's Secret Meadow. Use for lighting, color grading, non-plastic surfaces, garden silhouettes, camera composition, or dream effects without changing the established route.
---

# 神秘花海美术验收

**先同机位定位原因，再改单项。** 用固定视角分开看画面：看前景的石材和花瓣是否一团灰，看中景影子能不能成形，看远山能不能与树分层。不要把提高整体饱和度、加全屏辉光或增加粒子数当成修复。

1. 用 `scripts/capture.cjs` 记录当前版 `bridge:day`、`stream:dream`、`friend:day` 和 `manor:gold`；新版沿用相同视角和视口。若改过这些相机，先复用旧摄像机变换做光照对比，再另验构图。
2. 分开看光、材质和轮廓。用带颜色的阴影、受控高光和前中后景的明度层次定主光；在材质层压低石头、花瓣、衣料的同质高光。水与玻璃可以亮，但不能抢过画面主体。避免给所有材质套一样的硬阶梯或描边。
3. 梦境只在萤暮出现；优先把光放到有尺度和方向的位置。靠近藤门、溪桥、圆亭时特效增强，进入白天后退出，不干扰角色交互。
4. 实际跑 Three.js 入口，测走路、换时辰、角色互动、原声和手机触控。桌面与触屏分别截一帧；记录 WebGL 错误，不能把模拟器的帧率当真机数据。发布前核对线上内容与验收构建一致。

示例（工作区已安装 Playwright 和 Chromium）：

```sh
node .agents/skills/meadow-lookdev/scripts/capture.cjs index.html .lookdev bridge:day stream:dream friend:day manor:gold
W=390 H=735 node .agents/skills/meadow-lookdev/scripts/capture.cjs index.html .lookdev/mobile gate:dream friend:day
```

可选变量：`CHROMIUM_PATH` 选用本机 Chromium；`WEBGL_SOFTWARE=1` 使用软件 WebGL 做兼容性检查。脚本仅打开本地构建并保存 JPEG，不部署，也不访问第三方资源。

参考了 [OpenAI 的 Three.js 游戏技能](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/three-webgl-game/SKILL.md)里保持输入和渲染独立、效果逐项度量、精简 HUD 的做法，以及 [Arc System Works 的风格化 3D 演讲](https://www.gdcvault.com/play/1022031/Guilty-Gear-Xrd-s-Art)里用光和材质服务于画面设计的思路。项目没有安装第三方脚本、改变浏览器引擎或引入新运行时依赖。
