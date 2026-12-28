# 品味审判庭

你给了五星，豆瓣只给了六分。今天这案子，谁该坐被告席？

**[在线开庭](https://taste-court.ornatebison5.chatgpt.site/)** · 不用登录

**输入豆瓣 ID → 读取近期公开标记 → 生成一份品味判词**

**叛逆度试算（免安装）**：[下载 HTML](https://raw.githubusercontent.com/hauer2002/taste-court/main/rebellion/index.html)（右键另存为 `index.html`），用浏览器打开。可以先玩虚构示例，或手动填写自己的评分和豆瓣均分。这个单文件版不能按豆瓣 ID 导入。

**想按豆瓣 ID 导入？** [下载完整项目 ZIP](https://github.com/hauer2002/taste-court/archive/refs/heads/main.zip)，解压后按[本地运行指南](docs/运行和部署.md)启动。它只导入近期公开影视标记里的个人评分，豆瓣均分和评分人数仍需手填。

<details>
<summary>在线开庭会读哪些记录？</summary>

只读近期公开 RSS，不读私密记录，也不抓取完整历史。在线判词和叛逆度试算是两个入口。

</details>

<details>
<summary>叛逆度怎么算？哪些电影不计入？</summary>

把你的星级乘以 2，再减去同一部电影的豆瓣均分。正数是你比大众更喜欢，负数是你比大众更不买账。把各部电影的分差取绝对值再平均，就是叛逆度。

没有个人评分、没有可用大众评分，或大众评分人数不足 500 的电影不计入；符合条件的电影至少有 3 部才显示总分。


</details>

[本地运行与部署](docs/运行和部署.md)
