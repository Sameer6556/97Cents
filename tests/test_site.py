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


def test_front_page_numbers():
    page = words("index.html")
    gap, even, who = D["gap"], D["even"], D["who"]
    ratios = [w["recipients"] / w["others"] for w in D["before"]]
    others = [c["est"] for c in D["choices"][1:] if not c["name"].startswith(("placebo", "unmatched"))]
    for text in (
        f"Spent more than the rest {money(gap['all']['est'])}",
        f"Bigger shoppers were picked {money(gap['alike']['est'] - gap['all']['est'])}",
        f"Best estimate {money(gap['alike']['est'])}",
        f"95% range: {money(gap['alike']['lo'])} to {money(gap['alike']['hi'], plus=True)}",
        f"{min(ratios):.1f} to {max(ratios):.1f} times",
        f"{gap['pairs']:,} pairs",
        f"{100 * D['used']:.0f} in 100",
        f"{percent(D['few'])} of all sales",
        f"{money(even['needed'])} a week pays for a booklet, at a {even['margin']:.0%} margin and {money(even['cost'])} each",
        f"a profit of {100 * even['est']:.0f} cents per booklet",
        f"a loss of {money(-even['lo'])} to a gain of {money(even['hi'])}",
        f"{money(who['all'])} per booklet when everyone gets one",
        f"{money(who['top'])} per booklet when only the model's top 30% do",
        f"include {percent(D['quiet']['found'])} of those who go quiet",
        f"between {money(min(others), plus=True)} and {money(max(others), plus=True)}",
        f"about {round(D['test'], -2):,} households on each side",
    ):
        assert text in page, text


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


@pytest.mark.parametrize("page", PAGES)
def test_links(page):
    text = (SITE / page).read_text(encoding="utf-8")
    ids = {p: set(re.findall(r'\bid="([^"]+)"', (SITE / p).read_text(encoding="utf-8"))) for p in PAGES}
    for link in re.findall(r'(?:href|src)="([^"]+)"', text):
        if link.startswith("https://"):
            continue
        file, _, anchor = link.partition("#")
        target = "index.html" if file == "./" else file or page
        assert (SITE / target).exists(), link
        assert not anchor or anchor in ids[target], link
