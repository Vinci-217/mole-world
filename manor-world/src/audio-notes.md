# 三处风声 · 场景声音说明

音符和音效在浏览器 Web Audio 中实时生成。没有采样其他游戏、音乐录音或演出者的声音；只包括三句为本项目撰写、用合成嗓音朗读的中文短句。配乐和台词是本次设计，不是原版配乐或真人配音。声音默认关闭，第一次点击右上角喇叭后启用。每个地点在本次游览中只自动问候一次，声音面板可以重听、静音、调整总音量。切换地点停掉旧旁白，背景交叉淡化；页面进入后台时暂停。

* 城庭：钟楼的铜泛音、晨鸟和弓弦，四拍慢摇。
* 河湾：低处有流动的水声、木轮轻轻敲击和上升的水滴，六拍。
* 集市：轻拨弦乐的三拍短句、木屐节奏和锅边的噼啪声。

## 语音来源

- sherpa-onnx 2.0.4，CPU 本地推理 [VITS 模型说明](https://k2-fsa.github.io/sherpa/onnx/tts/pretrained_models/vits.html)，[MeloTTS 上游](https://github.com/myshell-ai/MeloTTS)。
- [vits-melo-tts-zh_en.tar.bz2](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-melo-tts-zh_en.tar.bz2) SHA-256 e58351ed7149f290a54534538badd4077cdbe6fddc964b24d0bee870415d1514。模型内置普通话单人声 sid=0；没有自定义说话人、声音参考或克隆。本仓库不包含引擎和模型权重。
- 三句独立生成，noise_scale=0.57、noise_scale_w=0.57。去首尾冗余静音，FFmpeg 高通 90 Hz、低通 10.5 kHz、轻压缩，编码为单声道 MP3 / 24 kHz / 64 kbps，通过 audio-voice.js 内嵌，构建和播放无需外网。每次合成的音色可能略有差异。
- 录音是预合成音轨，既不请求麦克风，也不调用系统/网络朗读。

- court: 你来啦，正好赶上第一声晨钟。 (speed 0.89, SHA-256 4193b3f412f58d88adb4272ebc08f5dbf9637dcbf0089b017a67f1cc49af815b)
- river: 听，水车又唱起歌来了。 (speed 0.86, SHA-256 6d2c93926ea67df2e75471e79b614116351b06258333662d8dfe424b1886986b)
- market: 来尝尝吧，面包刚出炉呢。 (speed 0.91, SHA-256 a7e645c61027be6c41ca3c30b1070f4d34761690d0e6450c07c796a2d5c1218d)

## 语音模型内附许可（仅列明来源）

Copyright (c) 2024 MyShell.ai

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.