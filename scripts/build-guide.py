#!/usr/bin/env python3
"""Build structured JSON lesson files and docs/data/manifest.json from lessons/.

Uses only the Python 3 standard library. Emits structured JSON AST blocks (never
raw HTML) so docs/app.js can render every lesson safely with DOM APIs.

Usage:
    python3 scripts/build-guide.py          # write/update docs/ outputs
    python3 scripts/build-guide.py --check  # exit non-zero if docs/ is stale
"""

from __future__ import annotations

import argparse
import json
import pathlib
import re
import sys
from typing import Any

ROOT = pathlib.Path(__file__).resolve().parent.parent
LESSONS_DIR = ROOT / "lessons"
DOCS_DIR = ROOT / "docs"
OUT_LESSONS_DIR = DOCS_DIR / "lessons"
DATA_DIR = DOCS_DIR / "data"
COURSE_FILE = LESSONS_DIR / "course.json"

ALLOWED_QUESTION_TYPES = {
    "multiple_choice",
    "true_false",
    "code_reading",
    "multiple_answers",
}


def is_safe_href(href: str) -> bool:
    """Allow only https, http, fragment, or clean relative URLs."""
    trimmed = href.strip()
    if not trimmed:
        return False
    lower = trimmed.lower()
    if lower.startswith(("https://", "http://", "#")):
        return True
    if trimmed.startswith("//"):
        return False
    # Reject schemes like javascript:, data:, vbscript:
    first_segment = trimmed.split("/", 1)[0].split("?", 1)[0].split("#", 1)[0]
    return ":" not in first_segment


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "section"


def _find_closing_delim(text: str, start: int, delim: str) -> int:
    """Find closing * or ** starting at start, skipping over inline `code` spans."""
    i = start
    n = len(text)
    dlen = len(delim)
    while i <= n - dlen:
        ch = text[i]
        if ch == "`":
            end_code = text.find("`", i + 1)
            if end_code != -1:
                i = end_code + 1
                continue
        if text.startswith(delim, i):
            if dlen == 1 and i + 1 < n and text[i + 1] == "*":
                i += 2
                continue
            if i > start and not text[i - 1].isspace():
                return i
        i += 1
    return -1


def parse_inline(text: str) -> list[dict[str, Any]]:
    """Parse inline code, **bold**, *italic*, and [label](href) safely."""
    runs: list[dict[str, Any]] = []
    buf: list[str] = []
    i = 0
    n = len(text)

    def flush() -> None:
        if buf:
            runs.append({"t": "text", "v": "".join(buf)})
            buf.clear()

    while i < n:
        ch = text[i]

        if ch == "`":
            end = text.find("`", i + 1)
            if end != -1:
                flush()
                runs.append({"t": "code", "v": text[i + 1 : end]})
                i = end + 1
                continue

        if text.startswith("**", i) and i + 2 < n and not text[i + 2].isspace():
            end = _find_closing_delim(text, i + 2, "**")
            if end != -1:
                flush()
                runs.append({"t": "strong", "children": parse_inline(text[i + 2 : end])})
                i = end + 2
                continue

        if ch == "*" and (i + 1 < n and text[i + 1] != "*" and not text[i + 1].isspace()):
            end = _find_closing_delim(text, i + 1, "*")
            if end != -1:
                flush()
                runs.append({"t": "em", "children": parse_inline(text[i + 1 : end])})
                i = end + 1
                continue

        if ch == "[":
            close_bracket = text.find("]", i + 1)
            if close_bracket != -1 and close_bracket + 1 < n and text[close_bracket + 1] == "(":
                close_paren = text.find(")", close_bracket + 2)
                if close_paren != -1:
                    label = text[i + 1 : close_bracket]
                    href = text[close_bracket + 2 : close_paren].strip()
                    if is_safe_href(href):
                        flush()
                        runs.append({"t": "link", "href": href, "children": parse_inline(label)})
                        i = close_paren + 1
                        continue

        buf.append(ch)
        i += 1

    flush()
    return runs


def parse_frontmatter(raw: str, path: pathlib.Path) -> tuple[dict[str, Any], str]:
    lines = raw.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError(f"{path}: missing YAML frontmatter opening '---'")
    end_idx = None
    for i in range(1, len(lines)):
        if lines[i].strip() == "---":
            end_idx = i
            break
    if end_idx is None:
        raise ValueError(f"{path}: missing YAML frontmatter closing '---'")

    meta: dict[str, Any] = {}
    for line in lines[1:end_idx]:
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if ":" not in stripped:
            raise ValueError(f"{path}: invalid frontmatter line: {line!r}")
        key, val = stripped.split(":", 1)
        key = key.strip()
        val = val.strip()
        if val.startswith("[") and val.endswith("]"):
            inner = val[1:-1].strip()
            meta[key] = [item.strip().strip("\"'") for item in inner.split(",") if item.strip()] if inner else []
        elif val.lower() == "true":
            meta[key] = True
        elif val.lower() == "false":
            meta[key] = False
        elif re.fullmatch(r"-?\d+", val):
            meta[key] = int(val)
        elif (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            meta[key] = val[1:-1]
        else:
            meta[key] = val

    body = "\n".join(lines[end_idx + 1 :])
    return meta, body


def split_table_row(line: str) -> list[str]:
    trimmed = line.strip()
    if trimmed.startswith("|"):
        trimmed = trimmed[1:]
    if trimmed.endswith("|"):
        trimmed = trimmed[:-1]
    return [cell.strip() for cell in trimmed.split("|")]


def is_table_separator(line: str) -> bool:
    cells = split_table_row(line)
    return bool(cells) and all(re.fullmatch(r":?-{3,}:?", c) for c in cells)


def parse_markdown(body: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    lines = body.splitlines()
    blocks: list[dict[str, Any]] = []
    toc: list[dict[str, Any]] = []
    seen_slugs: dict[str, int] = {}
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        # Horizontal rule
        if re.fullmatch(r"(-{3,}|\*{3,})", stripped):
            blocks.append({"type": "hr"})
            i += 1
            continue

        # Fenced code block
        fence_match = re.match(r"^```([a-zA-Z0-9_-]*)\s*$", stripped)
        if fence_match:
            lang = fence_match.group(1).lower() or "text"
            code_lines: list[str] = []
            i += 1
            while i < n and lines[i].strip() != "```":
                code_lines.append(lines[i])
                i += 1
            if i < n:
                i += 1
            blocks.append({"type": "code", "lang": lang, "code": "\n".join(code_lines)})
            continue

        # Heading
        h_match = re.match(r"^(#{1,4})\s+(.+)$", stripped)
        if h_match:
            level = len(h_match.group(1))
            text = h_match.group(2).strip()
            plain = re.sub(r"[`*]", "", text)
            base_slug = slugify(plain)
            count = seen_slugs.get(base_slug, 0)
            seen_slugs[base_slug] = count + 1
            hid = base_slug if count == 0 else f"{base_slug}-{count + 1}"
            blocks.append({"type": "heading", "level": level, "id": hid, "runs": parse_inline(text)})
            if level in (2, 3):
                toc.append({"id": hid, "level": level, "text": plain})
            i += 1
            continue

        # Blockquote
        if stripped.startswith(">"):
            quote_lines: list[str] = []
            while i < n and lines[i].strip().startswith(">"):
                quote_lines.append(lines[i].strip().lstrip(">").strip())
                i += 1
            blocks.append({"type": "blockquote", "runs": parse_inline(" ".join(quote_lines))})
            continue

        # GFM table
        if "|" in stripped and i + 1 < n and is_table_separator(lines[i + 1]):
            headers = [parse_inline(c) for c in split_table_row(line)]
            i += 2
            rows: list[list[list[dict[str, str]]]] = []
            while i < n and lines[i].strip() and "|" in lines[i]:
                cells = split_table_row(lines[i])
                while len(cells) < len(headers):
                    cells.append("")
                rows.append([parse_inline(c) for c in cells[: len(headers)]])
                i += 1
            blocks.append({"type": "table", "headers": headers, "rows": rows})
            continue

        # Unordered or ordered list (with optional indented fenced code / continuation lines)
        ul_match = re.match(r"^[-*+]\s+(.*)$", line)
        ol_match = re.match(r"^\d+\.\s+(.*)$", line)
        if ul_match or ol_match:
            ordered = bool(ol_match)
            item_re = re.compile(r"^\d+\.\s+(.*)$") if ordered else re.compile(r"^[-*+]\s+(.*)$")
            items: list[dict[str, Any]] = []
            while i < n:
                cur = lines[i]
                m = item_re.match(cur)
                if not m:
                    break
                parts: list[dict[str, Any]] = [{"type": "text", "text": m.group(1).strip()}]
                i += 1
                while i < n:
                    nxt = lines[i]
                    if not nxt.strip():
                        # Peek ahead to see if another indented block belongs to this item
                        if i + 1 < n and lines[i + 1].startswith("  ") and not item_re.match(lines[i + 1]):
                            i += 1
                            continue
                        break
                    if item_re.match(nxt) or not nxt.startswith("  "):
                        break
                    nxt_stripped = nxt.strip()
                    sub_fence = re.match(r"^```([a-zA-Z0-9_-]*)\s*$", nxt_stripped)
                    if sub_fence:
                        indent = len(nxt) - len(nxt.lstrip(" "))
                        lang = sub_fence.group(1).lower() or "text"
                        sub_code: list[str] = []
                        i += 1
                        while i < n and lines[i].strip() != "```":
                            cl = lines[i]
                            if len(cl) >= indent and cl[:indent] == " " * indent:
                                cl = cl[indent:]
                            sub_code.append(cl)
                            i += 1
                        if i < n:
                            i += 1
                        parts.append({"type": "code", "lang": lang, "code": "\n".join(sub_code)})
                    else:
                        if parts and parts[-1]["type"] == "text":
                            parts[-1]["text"] += " " + nxt_stripped
                        else:
                            parts.append({"type": "text", "text": nxt_stripped})
                        i += 1

                rendered_parts: list[dict[str, Any]] = []
                for p in parts:
                    if p["type"] == "text":
                        rendered_parts.append({"type": "runs", "runs": parse_inline(p["text"])})
                    else:
                        rendered_parts.append(p)
                items.append({"parts": rendered_parts})

            blocks.append({"type": "list", "ordered": ordered, "items": items})
            continue

        # Paragraph
        para_lines: list[str] = [stripped]
        i += 1
        while i < n:
            nxt = lines[i]
            ns = nxt.strip()
            if (
                not ns
                or ns.startswith("#")
                or ns.startswith("```")
                or ns.startswith(">")
                or re.match(r"^[-*+]\s+", nxt)
                or re.match(r"^\d+\.\s+", nxt)
                or re.fullmatch(r"(-{3,}|\*{3,})", ns)
            ):
                break
            para_lines.append(ns)
            i += 1
        blocks.append({"type": "paragraph", "runs": parse_inline(" ".join(para_lines))})

    return blocks, toc


def validate_quiz(path: pathlib.Path, seen_ids: set[str]) -> tuple[int, dict[str, int]]:
    questions = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(questions, list):
        raise ValueError(f"{path}: expected a JSON array of questions")

    type_counts: dict[str, int] = {}
    for idx, q in enumerate(questions):
        qid = q.get("id")
        if not qid or not isinstance(qid, str):
            raise ValueError(f"{path}[{idx}]: missing string 'id'")
        if qid in seen_ids:
            raise ValueError(f"{path}[{idx}]: duplicate question id {qid!r}")
        seen_ids.add(qid)

        qtype = q.get("type")
        if qtype not in ALLOWED_QUESTION_TYPES:
            raise ValueError(f"{path}[{idx}] ({qid}): invalid type {qtype!r}")
        type_counts[qtype] = type_counts.get(qtype, 0) + 1

        if not q.get("prompt") or not q.get("solution"):
            raise ValueError(f"{path}[{idx}] ({qid}): missing prompt or solution")

        options = q.get("options")
        if not isinstance(options, list) or len(options) < 2:
            raise ValueError(f"{path}[{idx}] ({qid}): expected at least 2 options")
        opt_ids = {o.get("id") for o in options}
        if qtype == "multiple_answers":
            correct = q.get("correct_option_ids")
            if not isinstance(correct, list) or not correct or not set(correct).issubset(opt_ids):
                raise ValueError(f"{path}[{idx}] ({qid}): invalid correct_option_ids")
        else:
            if q.get("correct_option_id") not in opt_ids:
                raise ValueError(f"{path}[{idx}] ({qid}): invalid correct_option_id")

    return len(questions), type_counts


def write_or_check(path: pathlib.Path, payload: Any, check: bool, stale: list[pathlib.Path]) -> None:
    encoded = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    if check:
        if not path.exists() or path.read_text(encoding="utf-8") != encoded:
            stale.append(path)
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(encoded, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build static JSON study guide outputs.")
    parser.add_argument("--check", action="store_true", help="Exit 1 if generated files are out of date.")
    args = parser.parse_args()

    course = json.loads(COURSE_FILE.read_text(encoding="utf-8"))
    stale: list[pathlib.Path] = []
    seen_q_ids: set[str] = set()

    lessons_index: list[dict[str, Any]] = []
    cheat_sheet_entry: dict[str, Any] | None = None
    expected_outputs: set[str] = set()

    for md_path in sorted(LESSONS_DIR.glob("*.md")):
        meta, body = parse_frontmatter(md_path.read_text(encoding="utf-8"), md_path)
        required = ("id", "title", "subtitle", "group", "exercise")
        missing = [k for k in required if k not in meta]
        if missing:
            raise ValueError(f"{md_path}: missing frontmatter fields: {missing}")

        blocks, toc = parse_markdown(body)
        lid = str(meta["id"])
        meta["source_md"] = f"lessons/{md_path.name}"
        out_rel = f"lessons/{lid}.json"
        expected_outputs.add(f"{lid}.json")

        write_or_check(OUT_LESSONS_DIR / f"{lid}.json", {"meta": meta, "toc": toc, "blocks": blocks}, args.check, stale)

        status = str(meta.get("status", "ready")).strip().lower()
        if status not in ("ready", "todo"):
            raise ValueError(f"{md_path}: invalid status {status!r} (expected 'ready' or 'todo')")

        entry = {
            "id": lid,
            "concept_id": str(meta.get("concept_id", "")),
            "number": int(meta.get("number", 0)),
            "title": meta["title"],
            "subtitle": meta["subtitle"],
            "group": meta["group"],
            "exercise": meta["exercise"],
            "run": meta.get("run", ""),
            "test": meta.get("test", ""),
            "source_md": meta["source_md"],
            "lesson_file": out_rel,
            "estimated_minutes": int(meta.get("estimated_minutes", 10)),
            "tags": meta.get("tags", []),
            "optional": bool(meta.get("optional", False)),
            "status": status,
            "quiz_file": None,
            "question_count": 0,
            "type_counts": {},
        }

        quiz_path = DATA_DIR / f"questions_{lid}.json"
        if quiz_path.exists():
            count, type_counts = validate_quiz(quiz_path, seen_q_ids)
            entry["quiz_file"] = f"data/{quiz_path.name}"
            entry["question_count"] = count
            entry["type_counts"] = type_counts

        if lid == "cheat-sheet":
            cheat_sheet_entry = entry
        else:
            lessons_index.append(entry)

    lessons_index.sort(key=lambda item: (item["number"], item["id"]))

    # Remove or flag stale compiled lesson JSON files.
    if OUT_LESSONS_DIR.exists():
        for existing in sorted(OUT_LESSONS_DIR.glob("*.json")):
            if existing.name not in expected_outputs:
                if args.check:
                    stale.append(existing)
                else:
                    existing.unlink()

    total_questions = sum(item["question_count"] for item in lessons_index)
    ready_lessons = sum(1 for item in lessons_index if item["status"] != "todo")
    todo_lessons = len(lessons_index) - ready_lessons
    manifest = {
        "version": "1.1.0",
        "course": course,
        "total_lessons": len(lessons_index),
        "ready_lessons": ready_lessons,
        "todo_lessons": todo_lessons,
        "total_questions": total_questions,
        "cheat_sheet": cheat_sheet_entry,
        "lessons": lessons_index,
    }
    write_or_check(DATA_DIR / "manifest.json", manifest, args.check, stale)

    if args.check:
        if stale:
            print("Stale or extra generated files:", file=sys.stderr)
            for p in stale:
                print(f"  - {p.relative_to(ROOT)}", file=sys.stderr)
            return 1
        print(f"OK: {len(lessons_index)} lessons, {total_questions} quiz questions up to date.")
        return 0

    print(f"Built {len(lessons_index)} lessons (+ cheat sheet) and indexed {total_questions} quiz questions.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
