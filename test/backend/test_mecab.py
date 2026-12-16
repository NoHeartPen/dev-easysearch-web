from unittest.mock import Mock

import pytest

from utils.langs.mecab_utls import get_full_jishokei, get_word_jishokei


@pytest.mark.parametrize("text", ["", "  ", "123", "hello!"])
def test_skip_non_japanese(text):
    tagger = Mock()
    assert get_word_jishokei(tagger, text) == []
    assert get_full_jishokei(tagger, text) == []
    tagger.parse.assert_not_called()


def test_filter_by_pos_not_surface():
    tagger = Mock()
    tagger.parse.return_value = (
        "助詞\t名詞,一般,*,*,*,*,助詞\n"
        "を\t助詞,格助詞,一般,*,*,*,を\n"
        "未知語\t名詞,一般,*,*,*,*,*\nEOS\n"
    )
    assert get_word_jishokei(tagger, "助詞") == ["助詞"]
    assert get_full_jishokei(tagger, "助詞を未知語") == ["助詞", "未知語"]
