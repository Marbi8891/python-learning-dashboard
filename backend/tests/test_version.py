"""La versión publicada es la misma en la API, la web y el CHANGELOG."""

import json
from pathlib import Path

from app.main import app

ROOT = Path(__file__).resolve().parents[2]


def test_every_file_has_the_same_version():
    version = json.loads((ROOT / "package.json").read_text("utf-8"))["version"]
    lock = json.loads((ROOT / "package-lock.json").read_text("utf-8"))
    pyproject = (ROOT / "backend" / "pyproject.toml").read_text("utf-8")
    assert app.version == version
    assert lock["version"] == lock["packages"][""]["version"] == version
    python_version = version.replace("-beta.", "b")  # 1.1.0-beta.1 en PEP 440 es 1.1.0b1
    assert f'version = "{python_version}"' in pyproject
    assert f"## [{version}]" in (ROOT / "CHANGELOG.md").read_text("utf-8")
