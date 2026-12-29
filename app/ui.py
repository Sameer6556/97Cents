"""Shared helpers for the Streamlit pages: paths, cached loaders, chart styling, formatting."""

from __future__ import annotations

import html
import json
import sys
import textwrap
from pathlib import Path

import duckdb
import pandas as pd
import plotly.graph_objects as go
import plotly.io as pio
import streamlit as st

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))  # lets the app import couponroi without installing it

APP_DIR = ROOT / "artifacts" / "app"
FIG_DIR = ROOT / "reports" / "figures"

INK, INK_2, MUTED, GRID, AXIS = "#0b0b0b", "#52514e", "#898781", "#e1e0d9", "#c3c2b7"
BLUE, ORANGE, AQUA, YELLOW, MAGENTA, GREEN, VIOLET, RED = (
    "#2a78d6",
    "#eb6834",
    "#1baf7a",
    "#eda100",
    "#e87ba4",
    "#008300",
    "#6250d6",
    "#e34948",
)
NEUTRAL = "#c3c2b7"
SERIES = [BLUE, ORANGE, AQUA, YELLOW, MAGENTA, GREEN, VIOLET, RED]

pio.templates["coupon"] = go.layout.Template(
    layout={
        "font": {"family": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "color": INK, "size": 13},
        "colorway": SERIES,
        "paper_bgcolor": "rgba(0,0,0,0)",
        "plot_bgcolor": "rgba(0,0,0,0)",
        "xaxis": {
            "gridcolor": GRID,
            "linecolor": AXIS,
            "zeroline": False,
            "ticks": "",
            "tickfont": {"color": INK_2},
        },
        "yaxis": {
            "gridcolor": GRID,
            "linecolor": AXIS,
            "zeroline": False,
            "ticks": "",
            "tickfont": {"color": INK_2},
        },
        "margin": {"l": 10, "r": 10, "t": 24, "b": 10},
        "hoverlabel": {"bgcolor": "white", "font": {"color": INK}},
        "legend": {"orientation": "h", "yanchor": "bottom", "y": 1.02, "x": 0, "font": {"color": INK_2}},
    }
)
pio.templates.default = "coupon"


def page(title: str, icon: str = "🎯") -> None:
    st.set_page_config(page_title=f"{title} | 97 Cents", page_icon=icon, layout="wide")
    st.markdown(
        """<style>
        .block-container {padding-top: 2.2rem; max-width: 1200px;}
        [data-testid="stMetricValue"] {font-size: 1.7rem;}
        /* long notes wrap instead of ending in dots */
        [data-testid="stMetric"] * {white-space: normal !important; overflow: visible; text-overflow: clip;}
        [data-testid="stMetricDelta"] {height: auto; line-height: 1.35;}
        .chart-title {margin: 0.6rem 0 0; font-weight: 600; font-size: 1.05rem; line-height: 1.35;}
        .chart-note {margin: 0.15rem 0 0; color: #52514e; font-size: 0.875rem; line-height: 1.4;}
        .small-note {color: #52514e; font-size: 0.85rem;}
        </style>""",
        unsafe_allow_html=True,
    )


@st.cache_data(show_spinner=False)
def results(name: str) -> dict:
    path = APP_DIR / f"{name}.json"
    return json.loads(path.read_text()) if path.exists() else {}


@st.cache_resource(show_spinner=False)
def db() -> duckdb.DuckDBPyConnection:
    return duckdb.connect(
        str(APP_DIR / "app.duckdb"), read_only=True, config={"enable_external_access": False}
    )


@st.cache_data(show_spinner=False)
def query(sql: str, params: tuple | None = None) -> pd.DataFrame:
    con = db().cursor()
    return con.execute(sql, list(params) if params else None).df()


def money(x: float, decimals: int = 0) -> str:
    sign = "-" if x < 0 else ""
    x = abs(x)
    if x >= 1e6:
        return f"{sign}${x / 1e6:.1f}M"
    if x >= 1e4:
        return f"{sign}${x / 1e3:.1f}K"
    return f"{sign}${x:,.{decimals}f}"


def text(s: str) -> str:
    """Text with money amounts, ready for Streamlit: it would read the part between two dollar signs as maths."""
    return s.replace("$", r"\$")


def chart(fig: go.Figure, title: str, note: str = "") -> None:
    """A chart under its title. As page text the title wraps on a phone and can't run into the legend."""
    lines = f'<p class="chart-title">{html.escape(title)}</p>'
    if note:
        lines += f'<p class="chart-note">{html.escape(note)}</p>'
    lines = lines.replace("$", "&#36;")  # so Streamlit doesn't read two dollar signs as maths
    st.markdown(lines, unsafe_allow_html=True)
    st.plotly_chart(fig, width="stretch", config={"displayModeBar": False})


def wrap(label: str, width: int = 26) -> str:
    """A long axis label on two lines, so the chart keeps its width on a phone."""
    return "<br>".join(textwrap.wrap(label, width))


def bundle_ready() -> bool:
    if (APP_DIR / "app.duckdb").exists():
        return True
    st.error("The app bundle is missing. Run `couponroi all` (or `make all`) first, then refresh.")
    st.stop()
    return False


def footer() -> None:
    st.divider()
    st.markdown(
        '<p class="small-note">Data: 84.51° The Complete Journey 2.0 (2,469 households, 2017), via the CC0 '
        "completejourney package. Money figures marked simulated use assumed margins and costs; the data has neither.</p>",
        unsafe_allow_html=True,
    )
