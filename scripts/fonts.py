#!/usr/bin/env python3
"""把字体裁成只留用得到的字，内嵌进 src/styles/fonts.css（小程序里也能直接显示，不用联网）。

  python3 scripts/fonts.py            重新生成 fonts.css（改了卡上的字、页面上的字以后要跑一次）
  python3 scripts/fonts.py --check    只检查：页面和卡上用到的每个汉字，fonts.css 里是不是都有（测试会跑这个）

四套字，全部是 SIL Open Font License 1.1 的开源字体（说明见 src/styles/FONTS.md）：
  WT  思源宋体 Regular：卡上的字、标题、按钮（和 FOUNDHER 物料上的中文是同一种宋体）
  WD  思源宋体 Light：最大的那几行字（首页那句话、每一幕的名字、留念卡上的词），只留这些字
  WL  Playfair Display Regular / Italic：英文、数字
  WS  Ms Madi：每一幕英文名的签名体，只留字母

字体原件不放进仓库（太大）。重新生成前，从 npm 取回原件放到 FONT_SRC 指的文件夹（默认 .fonts-src）：
  npm pack @expo-google-fonts/noto-serif-sc @expo-google-fonts/playfair-display @expo-google-fonts/ms-madi
  解开以后把这五个文件放进去：NotoSerifSC_400Regular.ttf NotoSerifSC_300Light.ttf
  PlayfairDisplay_400Regular.ttf PlayfairDisplay_400Regular_Italic.ttf MsMadi_400Regular.ttf
需要 pip install fonttools brotli，还有 node（读 src/store/deck.js 里的名字和词）。
"""
import base64
import glob
import io
import json
import os
import re
import subprocess
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get('FONT_SRC') or os.path.join(ROOT, '.fonts-src')
OUT = os.path.join(ROOT, 'src', 'styles', 'fonts.css')

# 最大的那几行字里，不在 deck.js 的名字和词里的（「山海来信」是那款游戏门厅上的大字；它每张牌的名字在 display_chars 里另外取）
DISPLAY_EXTRA = '今晚她们眼里的你轮到大家一起写给入席暗号山海来信'
# 中文里跟着中文字体走的标点（英文句子里的引号、破折号用 Playfair 的）
CJK_PUNCT = '—‘’“”…·'
LATIN = ''.join(chr(c) for c in range(0x20, 0x7f)) + ''.join(chr(c) for c in range(0xa0, 0x100)) + '‘’“”–—…·'
SCRIPT = ''.join(chr(c) for c in range(0x41, 0x5b)) + ''.join(chr(c) for c in range(0x61, 0x7b)) + " '’.,&-"


def strip_comments(text):
    text = re.sub(r'/\*[\s\S]*?\*/', ' ', text)
    text = re.sub(r'<!--[\s\S]*?-->', ' ', text)
    # 行尾的 // 注释。前面要是空白或行首，免得把网址里的 // 也当成注释
    text = re.sub(r'(^|\s)//[^\n]*', ' ', text, flags=re.M)
    return text


def is_cjk(ch):
    return ord(ch) >= 0x2e80 or ch in CJK_PUNCT


def used_chars():
    chars = set()
    files = glob.glob(os.path.join(ROOT, 'src', '**', '*.vue'), recursive=True) + glob.glob(os.path.join(ROOT, 'src', '**', '*.js'), recursive=True)
    for f in sorted(files):
        with open(f, encoding='utf8') as fh:
            chars.update(ch for ch in strip_comments(fh.read()) if is_cjk(ch))
    return chars


def display_chars():
    at = lambda name: os.path.join(ROOT, 'src', 'store', name).replace('\\', '/')
    # 破冰：每一幕的名字、留念上的词；山海来信：每张牌的名字（牌面上最大的那一行）
    js = ("Promise.all([import('" + at('deck.js') + "'),import('" + at('oracle-deck.js') + "')]).then(([d,o])=>console.log(JSON.stringify("
          "[...d.ACTS,d.FINALE].map(a=>a.name).join('')+d.WORDS.map(w=>w.t).join('')+o.ORACLE.map(c=>c.zh).join(''))))")
    out = subprocess.run(['node', '--no-warnings', '-e', js], capture_output=True, text=True, check=True).stdout
    return set(ch for ch in json.loads(out) + DISPLAY_EXTRA + '·，。' if is_cjk(ch))


def cut(src_name, text, family, features=None):
    """裁一份，返回 (woff2 的字节, 字体里有的字)。名字改成我们自己的（OFL 的保留名不能留在改过的字体上），版权和授权说明留着。"""
    path = os.path.join(SRC, src_name)
    if not os.path.exists(path):
        sys.exit('找不到字体原件 ' + path + '\n' + __doc__)
    opt = subset.Options()
    opt.flavor = 'woff2'
    opt.hinting = False
    opt.notdef_outline = True
    opt.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]
    opt.name_languages = ['*']
    opt.layout_features = features if features is not None else ['kern', 'liga']
    font = TTFont(path)
    sub = subset.Subsetter(opt)
    sub.populate(text=text)
    sub.subset(font)
    for rec in font['name'].names:
        if rec.nameID in (1, 3, 4, 6):
            rec.string = family.replace(' ', '') if rec.nameID == 6 else family
        elif rec.nameID == 2:
            rec.string = 'Regular'
    buf = io.BytesIO()
    font.flavor = 'woff2'
    font.save(buf)
    have = set(chr(c) for c in font.getBestCmap().keys())
    return buf.getvalue(), have


def face(family, data, style='normal'):
    b64 = base64.b64encode(data).decode('ascii')
    return "@font-face { font-family: '%s'; font-weight: 400; font-style: %s; font-display: swap; src: url(data:font/woff2;base64,%s) format('woff2'); }" % (family, style, b64)


def faces_in_css():
    """fonts.css 里每套字有哪些字。"""
    have = {}
    if not os.path.exists(OUT):
        return have
    with open(OUT, encoding='utf8') as fh:
        css = fh.read()
    for m in re.finditer(r"font-family: '([^']+)';[^}]*?base64,([A-Za-z0-9+/=]+)\)", css):
        font = TTFont(io.BytesIO(base64.b64decode(m.group(2))))
        have.setdefault(m.group(1), set()).update(chr(c) for c in font.getBestCmap().keys())
    return have


def main():
    need = used_chars()
    disp = display_chars()
    if '--check' in sys.argv:
        have = faces_in_css()
        miss = sorted(need - have.get('WT', set()))
        miss_d = sorted(disp - have.get('WD', set()))
        miss_l = sorted(ch for ch in LATIN[:95] if ch not in have.get('WL', set()))
        if miss or miss_d or miss_l:
            print('fonts.css 里缺字：WT', ''.join(miss), '| WD', ''.join(miss_d), '| WL', ''.join(miss_l))
            print('跑一次 python3 scripts/fonts.py 重新生成')
            sys.exit(1)
        print('FONTS OK', 'WT', len(have.get('WT', ())), 'WD', len(have.get('WD', ())), 'WL', len(have.get('WL', ())), 'WS', len(have.get('WS', ())), '| 用到的汉字和标点', len(need))
        return
    text = ''.join(sorted(need | disp))
    wt, have = cut('NotoSerifSC_400Regular.ttf', text, 'WT', [])
    lost = sorted(set(text) - have)
    if lost:
        sys.exit('思源宋体里没有这些字，换个写法：' + ''.join(lost))
    wd, _ = cut('NotoSerifSC_300Light.ttf', ''.join(sorted(disp)), 'WD', [])
    wl, _ = cut('PlayfairDisplay_400Regular.ttf', LATIN, 'WL', ['kern', 'liga', 'lnum', 'pnum'])
    wli, _ = cut('PlayfairDisplay_400Regular_Italic.ttf', LATIN, 'WL', ['kern', 'liga', 'lnum', 'pnum'])
    ws, _ = cut('MsMadi_400Regular.ttf', SCRIPT, 'WS', ['kern', 'liga', 'calt'])
    head = (
        '/* WRMTHS 的字：全部是 SIL OFL 1.1 的开源字体，裁到只留用得到的字，内嵌在这里（小程序里不用联网也显示得出来）。\n'
        '   这个文件是 scripts/fonts.py 生成的，不要手改；改了页面或卡上的字以后重新生成。来源和授权见 FONTS.md。\n'
        '   WT = 思源宋体 Regular（%d 个字） WD = 思源宋体 Light（%d 个字） WL = Playfair Display WS = Ms Madi */\n' % (len(need | disp), len(disp))
    )
    css = head + '\n'.join([face('WT', wt), face('WD', wd), face('WL', wl), face('WL', wli, 'italic'), face('WS', ws)]) + '\n'
    with open(OUT, 'w', encoding='utf8') as fh:
        fh.write(css)
    print('fonts.css', len(css) // 1024, 'KB | WT', len(wt) // 1024, 'KB', len(need | disp), '字 | WD', len(wd) // 1024, 'KB | WL', len(wl) // 1024, '+', len(wli) // 1024, 'KB | WS', len(ws) // 1024, 'KB')


if __name__ == '__main__':
    main()
