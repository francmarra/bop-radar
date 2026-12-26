import io
from http.client import IncompleteRead
from urllib.error import HTTPError, URLError

import pytest

from gt7bop import fetch

URL = "https://gt-engine.com/gt7/cars/gr1/gr1-01-specs.html"


@pytest.fixture
def site(monkeypatch):
    """The site gives these answers in turn (an exception is raised); returns the requests made and the waits between them."""
    def use(*answers):
        calls, waits, left = [], [], list(answers)

        def urlopen(req, timeout):
            calls.append(req.full_url)
            answer = left.pop(0)
            if isinstance(answer, Exception):
                raise answer
            return io.BytesIO(answer)

        monkeypatch.setattr(fetch.urllib.request, "urlopen", urlopen)
        monkeypatch.setattr(fetch.time, "sleep", waits.append)
        return calls, waits
    return use


def _http(code):
    return HTTPError(URL, code, "no", {}, None)


def test_a_slow_site_gets_two_more_attempts(site):
    calls, waits = site(URLError("timed out"), _http(503), b"<html>")
    logs = []
    assert fetch._get(URL, logs.append) == "<html>"
    assert calls == [URL] * 3 and waits == [10, 30]
    assert len(logs) == 2 and "timed out" in logs[0]


@pytest.mark.parametrize("error", [TimeoutError("timed out"), ConnectionResetError(), IncompleteRead(b"")])
def test_an_answer_cut_off_is_tried_again(site, error):
    calls, _ = site(error, b"ok")
    assert fetch._get(URL, lambda _: None) == "ok" and len(calls) == 2


def test_the_third_failure_is_final(site):
    calls, waits = site(*[URLError("timed out")] * 3)
    with pytest.raises(URLError):
        fetch._get(URL, lambda _: None)
    assert len(calls) == 3 and waits == [10, 30]


def test_a_missing_or_forbidden_page_fails_at_once(site):
    for code in (403, 404):
        calls, waits = site(_http(code))
        with pytest.raises(HTTPError):
            fetch._get(URL, lambda _: None)
        assert len(calls) == 1 and waits == []


def test_a_failed_page_keeps_the_cached_one(site, tmp_path):
    page = tmp_path / "gr1-01-specs.html"
    page.write_text("old", encoding="utf-8")
    site(*[URLError("timed out")] * 3)
    with pytest.raises(URLError):
        fetch.fetch_group("gr1", tmp_path, refresh=True, log=lambda _: None)
    assert page.read_text(encoding="utf-8") == "old"
