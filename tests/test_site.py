"""The website: its texts say what the pipeline's results say, and its links lead somewhere."""

import html
import json
import re
from pathlib import Path

import pytest

SITE = Path(__file__).resolve().parents[1] / "site"
PAGES = sorted(p.name for p in SITE.glob("*.html"))
D = json.loads((SITE / "data.json").read_text(encoding="utf-8"))


def words(page):
    body = (SITE / page).read_text(encoding="utf-8").split("<body>")[1]
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", body)))


def money(v, plus=False):
    return f"{'−' if v < 0 else '+' if plus else ''}${abs(v):,.2f}"


def percent(v):
    return f"{-int(-(v * 100 - 0.5) // 1)}%"  # 36.5% reads as 36%, like everywhere else in the project


def shelves():
    """what every page says, with the numbers of the results"""
    gap, even, who, quiet = D["gap"], D["even"], D["who"], percent(D["quiet"]["found"])
    ratios = [w["recipients"] / w["others"] for w in D["before"]]
    others = [c["est"] for c in D["choices"][1:] if not c["name"].startswith(("placebo", "unmatched"))]
    fake = next(c["est"] for c in D["choices"] if c["name"].startswith("placebo"))
    households = f"{round(D['test'], -2):,}"
    added = (
        f"What a booklet added per household, a week {money(gap['all']['est'])} {money(gap['alike']['est'])}"
    )
    so_far = f"could be {money(even['lo'])}, could be {money(even['hi'])} {money(even['est'])}"
    top = f"Profit if the top 30% get one per booklet, on two new mailings {money(who['top'])}"
    return {
        "index.html": [
            f"Spent more than the rest {money(gap['all']['est'])}",
            f"Bigger shoppers were picked {money(gap['alike']['est'] - gap['all']['est'])}",
            f"Best estimate {money(gap['alike']['est'])}",
            f"95% range: {money(gap['alike']['lo'])} to {money(gap['alike']['hi'], plus=True)}",
            added,
            f"Households a real test needs on each side {households}",
            so_far,
            top,
            f"found in the riskiest 10% {quiet}",
        ],
        "happened.html": [
            added,
            f"next to everyone else {min(ratios):.1f} to {max(ratios):.1f}×",
            f"a fair test should find almost nothing {money(fake)}",
            f"used at least once {100 * D['used']:.0f} in 100",
            f"Sales from the top 20% of all households {percent(D['few'])}",
            f"spent {money(gap['all']['est'])} a week more than the rest",
            f"between {money(min(others), plus=True)} and {money(max(others), plus=True)}",
            f"{min(ratios):.1f} to {max(ratios):.1f} times as much as everyone else",
            f"The other {100 - 100 * D['used']:.0f} never did",
        ],
        "fair-test.html": [
            f"{money(fake)} a week, on a made-up start date",
            f"Across {gap['pairs']:,} pairs",
            f"about {households} households on each side",
        ],
        "worth-it.html": [
            f"Extra shopping that pays for one per household, a week {money(even['needed'])}",
            so_far,
            f"Profit if everyone gets one per booklet, on two new mailings {money(who['all'])}",
            top,
            f"costs {money(even['cost'])} and the store keeps {even['margin']:.0%} of every dollar",
            f"a profit of {100 * even['est']:.0f} cents per booklet",
            f"a loss of {money(-even['lo'])} to a gain of {money(even['hi'])}",
        ],
        "who.html": [
            f"its top 30% made {money(who['top'])} per booklet, while mailing everyone lost {money(-who['all'])}"
        ],
        "leaving.html": [
            f"{quiet} of those who go quiet are in the riskiest 10%",
            f"include {quiet} of those who go quiet",
        ],
        "questions.html": [
            f"from {money(gap['alike']['lo'])} to {money(gap['alike']['hi'], plus=True)} a week",
            f"There are {gap['pairs']:,} such pairs",
            f"about {households} households on each side",
        ],
    }


@pytest.mark.parametrize("page", shelves())
def test_numbers(page):
    text = words(page)
    for expected in shelves()[page]:
        assert expected in text, expected


def test_method_page_numbers():
    page = words("method.html")
    gap, who = D["gap"]["alike"], D["who"]
    fake = next(c["est"] for c in D["choices"] if c["name"].startswith("placebo"))
    for text in (
        f"{D['gap']['pairs']:,} pairs and a best estimate of {money(gap['est'])} a week",
        f"{money(gap['lo'])} to {money(gap['hi'], plus=True)}",
        f"gave {money(fake, plus=True)} a week",
        f"its top 30% made {money(who['top'])} per booklet, while mailing everyone lost {money(-who['all'])}",
        f"ROC AUC of {D['quiet']['auc']}",
    ):
        assert text in page, text


def drawers(page):
    return set(re.findall(r'<dialog class="drawer" id="([^"]+)"', (SITE / page).read_text(encoding="utf-8")))


def leads(link, page):
    """every link opens a page, or a drawer on one"""
    file, _, anchor = link.partition("#")
    target = "index.html" if file == "./" else file or page
    return (SITE / target).exists() and (not anchor or link == "#main" or anchor in drawers(target))


@pytest.mark.parametrize("page", PAGES)
def test_links(page):
    text = (SITE / page).read_text(encoding="utf-8")
    for link in re.findall(r'(?:href|src)="([^"]+)"', re.sub(r"<use [^>]+>", "", text)):
        assert link.startswith("https://") or leads(link, page), link
    drawn = set(re.findall(r'<use href="#([^"]+)"', text))
    assert drawn == set(re.findall(r'<symbol id="([^"]+)"', text))


def test_search_leads_somewhere():
    links = re.findall(r"'([\w-]+\.html(?:#\w+)?)'\]", (SITE / "shop.js").read_text(encoding="utf-8"))
    assert len(links) > 14
    for link in links:
        assert leads(link, "index.html"), link


def test_no_green():
    """Only the leaves of the tomatoes and the apple are green."""
    for file in (*SITE.glob("*.html"), *SITE.glob("*.css"), *SITE.glob("*.js"), SITE / "favicon.svg"):
        text = re.sub(r"<symbol.*?</symbol>", "", file.read_text(encoding="utf-8"), flags=re.S)
        for code in re.findall(r"#([0-9a-fA-F]{6})\b", text):
            r, g, b = (int(code[i : i + 2], 16) for i in (0, 2, 4))
            assert g <= max(r, b) + 8, f"{file.name}: #{code}"
