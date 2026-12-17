# WRMTHS 用的字

`fonts.css` 是 `scripts/fonts.py` 生成的：四套开源字体，裁到只留页面和卡上用得到的字，内嵌成 base64（小程序里不用联网也显示得出来）。
改了页面或卡上的字以后，跑一次 `python3 scripts/fonts.py` 重新生成；`python3 scripts/fonts.py --check` 检查有没有缺字。

| 名字 | 原来的字体 | 用在哪 | 授权 |
| --- | --- | --- | --- |
| WT | 思源宋体 Noto Serif SC Regular（Adobe / Google） | 卡上的话、标题、按钮 | SIL Open Font License 1.1 |
| WD | 思源宋体 Noto Serif SC Light | 最大的几行字（首页那句话、每一幕的名字、留念上的词） | SIL Open Font License 1.1 |
| WL | Playfair Display Regular / Italic（Claus Eggers Sørensen） | 英文、数字 | SIL Open Font License 1.1 |
| WS | Ms Madi（Robert Leuschke） | 每一幕英文名的签名体 | SIL Open Font License 1.1 |

OFL 允许把字体裁剪、改名后随应用分发；改过的字体不能再用原来的保留名，所以这里叫 WT / WD / WL / WS。每份字体里的版权和授权说明都原样留着。
名字、大家自己写的话用手机自带的黑体（苹方等），不内嵌。
