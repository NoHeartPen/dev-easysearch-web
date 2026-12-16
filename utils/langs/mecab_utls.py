import re
from collections.abc import Iterator

import MeCab  # type: ignore

# 包含假名、半角片假名和汉字，保留仅由汉字组成的日语查询。
JAPANESE_TEXT = re.compile(r"[\u3041-\u3096\u30a1-\u30fa\uff66-\uff9d\u3400-\u9fff]")
EXCLUDED_POS = {"助詞", "助動詞", "接続詞", "記号"}


def _tokens(tagger: MeCab.Tagger, text: str) -> Iterator[tuple[str, str, str]]:
    """按 IPADIC 格式返回词性、细分类和辞书形。"""
    if not text or not JAPANESE_TEXT.search(text):
        return
    for line in tagger.parse(text).splitlines():
        if line == "EOS":
            break
        surface, _, features = line.partition("\t")
        fields = features.split(",")
        if len(fields) < 7:
            raise RuntimeError("MeCab 返回的词条缺少辞书形字段")
        base = surface if fields[6] == "*" else fields[6]
        yield fields[0], fields[1], base


def get_word_jishokei(tagger: MeCab.Tagger, nonjishokei_text: str) -> list[str]:
    """返回第一个词的辞书形。"""
    first = next(_tokens(tagger, nonjishokei_text), None)
    return [first[2]] if first else []


def get_full_jishokei(tagger: MeCab.Tagger, full_text: str) -> list[str]:
    """提取辞书形，排除助词、助动词、接续词、符号及接尾词。"""
    return [
        base
        for pos, subtype, base in _tokens(tagger, full_text)
        if pos not in EXCLUDED_POS and subtype != "接尾"
    ]
