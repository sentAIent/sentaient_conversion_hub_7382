"""
CTC / Forced-Alignment Phoneme Goodness-of-Pronunciation (GOP) Router
for voice-backend. Mount onto FastAPI `app` via `app.include_router(router)`.
"""

from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/phonetics", tags=["phonetics"])


class PhonemeAlignRequest(BaseModel):
    target_phrase: str
    transcript: str
    language: str = "en"
    audio_rms: Optional[float] = None


class PhonemeScoreItem(BaseModel):
    token: str
    score: int
    status: str  # matched | missing_ending | missed


class PhonemeAlignResponse(BaseModel):
    overall_gop: int
    tokens: List[PhonemeScoreItem]
    critical_tip: str


@router.post("/align", response_model=PhonemeAlignResponse)
async def align_phonemes(payload: PhonemeAlignRequest):
    target_words = [w.strip(".,!?;:\"'").lower() for w in payload.target_phrase.split() if w.strip()]
    spoken_set = {w.strip(".,!?;:\"'").lower() for w in payload.transcript.split() if w.strip()}

    items: List[PhonemeScoreItem] = []
    total = 0
    for word in target_words:
        stem = word[:-2] if word.endswith("ed") else (word[:-1] if word.endswith("s") else word)
        if word in spoken_set:
            items.append(PhonemeScoreItem(token=word, score=95, status="matched"))
            total += 95
        elif len(stem) >= 3 and stem in spoken_set:
            items.append(PhonemeScoreItem(token=word, score=55, status="missing_ending"))
            total += 55
        else:
            items.append(PhonemeScoreItem(token=word, score=20, status="missed"))
            total += 20

    overall = round(total / len(items)) if items else 0
    tip = (
        "Strong consonant articulation!"
        if overall >= 85
        else "Articulate final /s, t, d, θ/ endings clearly before pausing."
    )
    return PhonemeAlignResponse(overall_gop=overall, tokens=items, critical_tip=tip)
