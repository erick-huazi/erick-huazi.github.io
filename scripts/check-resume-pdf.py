"""Check the released two-page PDF against the plain-text résumé. Requires PyMuPDF."""

import argparse
import re
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

import pymupdf


ASSETS = Path(__file__).resolve().parents[1] / "dist" / "assets"


class PrintSource(HTMLParser):
    """Read the language, title and printable case labels from the generating HTML."""

    def __init__(self, path):
        super().__init__()
        self.language = ""
        self.title = ""
        self.labels = {}
        self.in_title = False
        self.case_url = None
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "html":
            self.language = attributes.get("lang", "")
        elif tag == "title":
            self.in_title = True
        elif tag == "a" and "resume-case-link" in attributes.get("class", "").split():
            self.case_url = attributes["href"]
            self.labels[self.case_url] = ""

    def handle_endtag(self, tag):
        if tag == "a":
            self.case_url = None
        elif tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.case_url:
            self.labels[self.case_url] += data


def compact(text):
    return "".join(unicodedata.normalize("NFKC", text).split())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def ordered(text, expected, label):
    """Match whole source phrases in reading order, allowing different line wraps."""
    cursor = 0
    for phrase in expected:
        needle = compact(phrase)
        pos = text.find(needle, cursor)
        require(pos >= 0, f"{label}: missing or out of order: {phrase}")
        cursor = pos + len(needle)
    return cursor


def read_reference(path):
    source = path.read_text(encoding="utf-8-sig")
    sections = re.split(r"^(工作经历|专业技能|教育背景|项目经历)$", source, flags=re.MULTILINE)
    require(sections[1::2] == ["工作经历", "专业技能", "教育背景", "项目经历"],
            "Unexpected section order in the public TXT")
    intro = sections[0].splitlines()
    contacts = dict(field.strip().split(" ", 1) for field in intro[2].split("|")[1:])
    cases = {}
    for heading, body in zip(sections[1::2], sections[2::2]):
        cases[heading] = [paragraph.splitlines() for paragraph in body.strip().split("\n\n")]
    sizes = [len(cases[h]) for h in sections[1::2]]
    require(sizes == [4, 3, 3, 6], f"Unexpected source section counts: {sizes}")
    return intro[0], contacts, intro[3].removeprefix("在线简历 "), cases


def check_career(text, groups, mode):
    cursor = ordered(text, ["工作经历"], mode)
    for header, *duties in groups["工作经历"]:
        dates, company, role = [field.strip() for field in header.split("|")]
        tail = text[cursor:]
        # The portfolio and the reader position date, company and role differently.
        header_end = tail.find(compact(duties[0]))
        require(header_end >= 0, f"{mode}: missing job responsibility for {company}")
        for field in (dates, company, role):
            require(compact(field) in tail[:header_end], f"{mode}: missing {company} field: {field}")
        cursor += ordered(tail, duties, f"{mode}, {company}")

    skills, separator, education = text[cursor:].partition(compact("教育背景"))
    require(separator, f"{mode}: missing education heading")
    skill_lines = [line for group in groups["专业技能"] for line in group]
    ordered(skills, ["专业技能", *skill_lines], f"{mode}, skills before education")

    for (header,) in groups["教育背景"]:
        dates, school, degree = [field.strip() for field in header.split("|")]
        end = 0
        for field in (school, degree, dates):
            needle = compact(field)
            pos = education.find(needle)
            require(pos >= 0, f"{mode}: missing {school} field: {field}")
            end = max(end, pos + len(needle))
        education = education[end:]


def check_projects(text, groups, mode):
    cursor = ordered(text, ["项目经历"], mode)
    projects = groups["项目经历"]
    for index, group in enumerate(projects):
        name, role = [field.strip() for field in group[0].split("|")]
        # Printed headings can place the role either immediately before or after the project name.
        tail = text[cursor:]
        title_pos = tail.find(compact(name))
        require(title_pos >= 0, f"{mode}: missing or out-of-order project: {name}")
        if index + 1 < len(projects):
            next_name = compact(projects[index + 1][0].split("|")[0])
            next_pos = tail.find(next_name, title_pos + len(compact(name)))
            require(next_pos >= 0, f"{mode}: missing next project: {next_name}")
            tail = tail[:next_pos]
        # The first prose line is the shorter reader introduction. PDF summaries may be longer.
        # A project's metric may come before its personal responsibilities in the printed layout.
        first_pos = len(tail)
        last_pos = 0
        for line in group[2:-1]:
            claim = compact(line.replace(" — ", " "))
            pos = tail.find(claim, title_pos)
            require(pos >= 0, f"{mode}: missing contribution or result for {name}: {line}")
            first_pos = min(first_pos, pos)
            last_pos = max(last_pos, pos + len(claim))
        require(compact(role) in tail[:first_pos], f"{mode}: missing role for {name}: {role}")
        cursor += last_pos


def check_pdf(path, reference, reader_print):
    name, contacts, canonical, groups = read_reference(reference)
    expected_cases = [group[-1].removeprefix("案例 ") for group in groups["项目经历"]]
    source = PrintSource(ASSETS.parent / ("resume/index.html" if reader_print else "index.html"))
    labels = ({url: group[0].split("|")[0].strip()
               for url, group in zip(expected_cases, groups["项目经历"])}
              if reader_print else source.labels)
    with pymupdf.open(path) as doc:
        require(len(doc) == 2, f"Expected 2 pages, found {len(doc)}")
        first, second = doc[0], doc[1]
        for page in (first, second):
            require(abs(page.rect.width - 595.28) < 1 and abs(page.rect.height - 841.89) < 1,
                    f"Page {page.number + 1} is not portrait A4")
        for sort in (True, False):
            mode = "position-sorted text" if sort else "content-stream text"
            career, projects = [compact(page.get_text("text", sort=sort)) for page in (first, second)]
            for i, content in enumerate((career, projects), 1):
                for part in name.split(maxsplit=1):
                    require(compact(part) in content, f"{mode}: missing name on page {i}: {part}")
            check_career(career, groups, mode)
            check_projects(projects, groups, mode)
            phone = contacts["电话"].removeprefix("+86")
            for field in (phone, contacts["邮箱"], canonical.split("://", 1)[-1]):
                require(compact(field) in career, f"{mode}: missing printed contact: {field}")

        catalog = doc.pdf_catalog()
        require(source.language.startswith("zh") and doc.xref_get_key(catalog, "Lang") == ("string", source.language),
                "Expected the HTML's Chinese language on the PDF catalog")
        require(bool(source.title) and doc.metadata["title"] == source.title, "PDF document title differs from HTML")
        kind, ref = doc.xref_get_key(catalog, "StructTreeRoot")
        require(kind == "xref", "Missing PDF structure tree")
        root = int(ref.split()[0])
        require(doc.xref_get_key(root, "Type")[1] == "/StructTreeRoot" and
                doc.xref_get_key(root, "K")[0] in {"xref", "array"}, "Structure tree has no children")
        require(set(labels) == set(expected_cases) and all(labels.values()) and
                len({compact(label) for label in labels.values()}) == len(expected_cases),
                "Expected six distinct case labels in the source")

        links = []
        printed_labels = {}
        for page in (first, second):
            annotations = sorted(page.get_links(), key=lambda link: (link["from"].y0, link["from"].x0))
            for link in annotations:
                rect = link["from"]
                require(not rect.is_empty and page.rect.contains(rect), f"Invalid link area: {rect}")
                uri = link.get("uri")
                if page.number == 1 and uri in labels:
                    printed_labels.setdefault(uri, []).append(page.get_textbox(rect))
            links.append([link["uri"] for link in annotations if link.get("uri")])
        require(canonical in links[0], "Missing clickable online résumé on page 1")
        require(any(urlsplit(url).scheme == "mailto" and urlsplit(url).path == contacts["邮箱"]
                    for url in links[0]), "Missing clickable email on page 1")
        require("tel:" + contacts["电话"] in links[0], "Missing clickable published phone number on page 1")
        # Chrome may split an individual link into multiple rectangles when it wraps.
        case_links = list(dict.fromkeys(url for url in links[1] if url in expected_cases))
        require(case_links == expected_cases, "The six clickable case destinations must follow project order")
        for uri in case_links:
            require(compact("".join(printed_labels[uri])) == compact(labels[uri]),
                    f"Clickable case text does not match {uri}: {printed_labels[uri]}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", nargs="?", type=Path, default=ASSETS / "erick-zhang-resume.pdf")
    parser.add_argument("--text", type=Path, default=ASSETS / "erick-zhang-resume.txt")
    parser.add_argument("--reader-print", action="store_true",
                        help="validate a print of /resume/ against the reader's title and case links")
    args = parser.parse_args()
    try:
        check_pdf(args.pdf, args.text, args.reader_print)
    except (ValueError, KeyError, OSError) as error:
        print(f"PDF check failed: {error}", file=sys.stderr)
        return 1
    print("Verified 2 A4 pages, title, language, tag tree, both reading orders, six projects and named links.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

