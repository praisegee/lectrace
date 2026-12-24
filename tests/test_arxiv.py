import pytest

from lectrace.arxiv import _parse_bs4, _parse_stdlib

URL = "https://arxiv.org/abs/1706.03762"
HTML = """
<meta name="citation_title" content="Attention Is All You Need" />
<meta name="citation_author" content="Vaswani, Ashish" />
<meta name="citation_author" content="van der Berg, Jan" />
<meta name="citation_author" content="Gemma Team" />
<meta name="citation_date" content="2017/06/12" />
"""


@pytest.mark.parametrize("parse", [_parse_stdlib, _parse_bs4])
def test_author_names_read_first_then_last(parse):
    if parse is _parse_bs4:
        pytest.importorskip("bs4")
    ref = parse(HTML, URL)
    assert ref.authors == ["Ashish Vaswani", "Jan van der Berg", "Gemma Team"]
    assert ref.label == "[Vaswani+ 2017]"


def test_single_author():
    html = '<meta name="citation_author" content="Vaswani, Ashish" />'
    assert _parse_stdlib(html, URL).authors == ["Ashish Vaswani"]
