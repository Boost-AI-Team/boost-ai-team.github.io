"""字体子集化：把 HarmonyOS Sans SC Bold 裁到只含页面实际用字的小文件。

用法：py -3 tools/subset-font.py <源woff2> <输出woff2> <文本文件>
源文件与许可请从 tools/fetch-font.mjs 获取；本仓库只保留子集产物与许可声明。
"""
import sys
from fontTools import subset

src, out, text_file = sys.argv[1], sys.argv[2], sys.argv[3]
text = open(text_file, encoding="utf-8").read()

options = subset.Options()
options.flavor = "woff2"
options.layout_features = ["*"]
options.name_IDs = ["*"]
options.name_legacy = True
options.name_languages = ["*"]
options.notdef_outline = True
options.recommended_glyphs = True
options.drop_tables += ["DSIG"]

font = subset.load_font(src, options)
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
subset.save_font(font, out, options)

import os
print(f"subset -> {out}  {os.path.getsize(out)}B  (源 {os.path.getsize(src)}B)")
