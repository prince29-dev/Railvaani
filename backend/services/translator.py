import os
from functools import lru_cache
from sarvamai import SarvamAI


def _get_client() -> SarvamAI:
    api_key = os.getenv("SARVAM_API_KEY")
    if not api_key:
        raise RuntimeError("SARVAM_API_KEY is not configured.")
    return SarvamAI(api_subscription_key=api_key)


@lru_cache(maxsize=256)
def _cached_translate(text: str, source_lang: str, target_lang: str, model: str) -> str:
    client = _get_client()
    kwargs = {
        "input": text,
        "source_language_code": source_lang,
        "target_language_code": target_lang,
        "model": model,
    }
    if model == "mayura:v1":
        kwargs["mode"] = "modern-colloquial"
    response = client.text.translate(**kwargs)
    return getattr(response, "translated_text", str(response))


def translate_text(
    text: str,
    target_language_code: str,
    source_language_code: str = "en-IN",
    colloquial: bool = True,
) -> dict:
    clean = (text or "").strip()
    if not clean:
        return {"translated_text": "", "model": "none", "cached": False}

    if source_language_code == target_language_code:
        return {"translated_text": clean, "model": "passthrough", "cached": True}

    use_mayura = colloquial and len(clean) <= 1000
    model = "mayura:v1" if use_mayura else "sarvam-translate:v1"
    trimmed = clean[:1000] if use_mayura else clean[:2000]

    before = _cached_translate.cache_info().hits
    translated = _cached_translate(trimmed, source_language_code, target_language_code, model)
    after = _cached_translate.cache_info().hits

    return {
        "translated_text": translated,
        "source_language_code": source_language_code,
        "target_language_code": target_language_code,
        "model": model,
        "cached": after > before,
    }
