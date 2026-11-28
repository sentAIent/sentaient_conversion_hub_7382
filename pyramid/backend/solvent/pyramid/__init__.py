"""
Alias package pointing `solvent.pyramid` to the canonical `pyramid/` package.
"""
from pathlib import Path

_CANONICAL_PYRAMID_DIR = Path(__file__).resolve().parent.parent.parent / "pyramid"
__path__ = [str(_CANONICAL_PYRAMID_DIR)]

from pyramid import *  # noqa: F401, F403
from pyramid import __all__  # noqa: F401
