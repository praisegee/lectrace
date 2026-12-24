from lectrace import arxiv, link
from lectrace.reference import Reference
from lectrace.renderings import flush

URL = "https://arxiv.org/abs/1706.03762"


def _fake_fetch(monkeypatch):
    calls = []

    def fetch(url, **kwargs):
        calls.append(url)
        return Reference(title="Fetched", url=url, **kwargs)

    monkeypatch.setattr(arxiv, "fetch_reference", fetch)
    flush()
    return calls


def test_url_keyword_fetches_arxiv_like_a_plain_string(monkeypatch):
    calls = _fake_fetch(monkeypatch)
    link(url=URL)
    link(URL)
    by_keyword, by_string = flush()
    assert calls == [URL, URL]
    assert by_keyword.external_link.title == "Fetched"
    assert by_keyword == by_string


def test_url_keyword_with_title_is_not_fetched(monkeypatch):
    calls = _fake_fetch(monkeypatch)
    link(title="Mine", url=URL)
    link(title="No address")
    mine, bare = flush()
    assert calls == []
    assert mine.external_link == Reference(title="Mine", url=URL)
    assert bare.external_link == Reference(title="No address")


def test_url_keyword_survives_failed_fetch(monkeypatch):
    def fail(url, **kwargs):
        raise OSError("offline")

    monkeypatch.setattr(arxiv, "fetch_reference", fail)
    flush()
    link(url=URL)
    assert flush()[0].external_link == Reference(url=URL)
