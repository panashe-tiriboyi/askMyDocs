import io
from types import SimpleNamespace
from unittest.mock import MagicMock

import numpy as np
import pytest
from fastapi.testclient import TestClient
from pypdf import PdfWriter

from app import main

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def isolate(monkeypatch):
    main.chunks.clear()
    main.index = None
    monkeypatch.setattr(main, "embed", lambda texts: np.array(
        [[1, 0] if "leave" in t else [0, 1] for t in texts], dtype="float32"))
    for name in ("ENDPOINT", "API_KEY", "DEPLOYMENT"):
        monkeypatch.delenv("AZURE_OPENAI_" + name, raising=False)


def upload(name, text):
    return client.post("/upload", files={"file": (name, text)})


def ask(question="annual leave"):
    return client.post("/query", json={"query": question})


def test_validation():
    assert client.get("/health").json() == {"status": "ok"}
    assert ask().status_code == 400
    assert ask(" ").status_code == 422
    for name, content in [("a.txt", " "), ("a.pdf", "broken"), ("a.exe", "test")]:
        assert upload(name, content).status_code == 400
    assert upload("a.md", b"a" * (main.LIMIT + 1)).status_code == 413
    assert not main.chunks


def test_pdf():
    stream = io.BytesIO()
    writer = PdfWriter()
    writer.add_blank_page(width=100, height=100)
    writer.write(stream)
    assert upload("empty.pdf", stream.getvalue()).status_code == 400


def test_retrieval(monkeypatch):
    assert upload("a.txt", "studio hours").json()["num_chunks"] == 1
    assert upload("b.md", "annual leave is 22 days").status_code == 200
    assert ask().status_code == 503
    for name, value in [("ENDPOINT", "https://example.invalid"), ("API_KEY", "fake"),
                        ("DEPLOYMENT", "demo")]:
        monkeypatch.setenv("AZURE_OPENAI_" + name, value)
    mock = MagicMock()
    monkeypatch.setattr(main, "OpenAI", mock)
    create = mock.return_value.__enter__.return_value.chat.completions.create
    create.return_value.choices = [SimpleNamespace(message=SimpleNamespace(content="22 days"))]
    assert ask().json() == {"answer": "22 days", "context": ["annual leave is 22 days", "studio hours"]}
    assert "22 days" in create.call_args.kwargs["messages"][1]["content"]
    create.side_effect = main.OpenAIError("private detail")
    response = ask()
    assert response.status_code == 502 and "private detail" not in response.text
