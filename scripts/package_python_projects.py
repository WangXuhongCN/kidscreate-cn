from __future__ import annotations

from hashlib import sha256
from pathlib import Path, PurePosixPath
import os
import re
import sys
import zipfile


ROOT = Path(__file__).resolve().parents[1]
PUBLIC_PROJECTS = ROOT / "public" / "projects"
SAFE_PYTHON_FILE = re.compile(r"[a-z0-9][a-z0-9_-]*(/[a-z0-9][a-z0-9_-]*)*\.py")
SAFE_SLUG = re.compile(r"[a-z0-9-]+")
FIXED_ZIP_TIME = (1980, 1, 1, 0, 0, 0)
MIN_PYTHON = (3, 9)


def ensure_supported_python(version_info=None) -> None:
    current = sys.version_info if version_info is None else version_info
    if current < MIN_PYTHON:
        required = ".".join(str(part) for part in MIN_PYTHON)
        raise SystemExit(f"打包器需要 Python {required} 或更高版本；当前解释器版本过低。")


def python_files(source: Path) -> list[Path]:
    files = []
    for path in source.rglob("*"):
        if path.is_symlink():
            raise ValueError(f"Python 资源不能包含符号链接：{path.relative_to(ROOT)}")
        if path.is_dir():
            continue
        relative = path.relative_to(source).as_posix()
        if not SAFE_PYTHON_FILE.fullmatch(relative):
            raise ValueError(f"Python 资源只允许安全的 .py 相对路径：{path.relative_to(ROOT)}")
        files.append(path)
    return sorted(files, key=lambda path: path.relative_to(source).as_posix())


def package_variant(project: Path, variant: str) -> Path:
    if not SAFE_SLUG.fullmatch(project.name):
        raise ValueError(f"项目目录名不安全：{project.name}")

    source = project / variant
    files = python_files(source)
    entry = source / "main.py"
    if entry not in files:
        raise ValueError(f"缺少 Python 入口：{entry.relative_to(ROOT)}")
    for file in files:
        compile(file.read_text(encoding="utf-8"), str(file), "exec")

    output = project / f"{project.name}-{variant}.zip"
    temporary = output.with_suffix(".zip.tmp")
    archive_root = f"{project.name}-{variant}"
    try:
        with zipfile.ZipFile(temporary, "w", compression=zipfile.ZIP_STORED) as archive:
            for file in files:
                relative = PurePosixPath(file.relative_to(source).as_posix())
                info = zipfile.ZipInfo(f"{archive_root}/{relative}", FIXED_ZIP_TIME)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                info.compress_type = zipfile.ZIP_STORED
                archive.writestr(info, file.read_bytes())
        os.replace(temporary, output)
    finally:
        temporary.unlink(missing_ok=True)

    digest = sha256(output.read_bytes()).hexdigest()
    print(f"{output.relative_to(ROOT)}  {len(files)} 个 Python 文件  sha256={digest}")
    return output


def main() -> None:
    ensure_supported_python()
    packaged = []
    for project in sorted(PUBLIC_PROJECTS.iterdir()):
        if not project.is_dir():
            continue
        python_variants = [
            variant
            for variant in ("starter", "solution")
            if (project / variant / "main.py").is_file()
        ]
        if not python_variants:
            continue
        if python_variants != ["starter", "solution"]:
            raise ValueError(f"Python 项目必须同时提供起始包和参考包：{project.name}")
        for variant in python_variants:
            packaged.append(package_variant(project, variant))

    if not packaged:
        raise ValueError("没有发现可打包的 Python 项目")


if __name__ == "__main__":
    main()
