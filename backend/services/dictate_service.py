import os
from sarvamai import SarvamAI


def dictate_railway_query(
    file_path: str,
    language_code: str = "hi-IN",
    vocabulary: list[str] | None = None,
) -> dict:
    api_key = os.getenv("SARVAM_API_KEY")
    if not api_key:
        raise RuntimeError("SARVAM_API_KEY is not configured.")

    client = SarvamAI(api_subscription_key=api_key)
    default_vocab = [
        "Udaipur", "Bhopal", "Mandasor", "Ratlam", "Nizamuddin",
        "Mewar Express", "Rajdhani", "Vande Bharat", "Bandel", "Tribeni",
    ]
    kwargs = {
        "language_code": language_code,
        "model": "dictate-v1",
    }
    if vocabulary or default_vocab:
        kwargs["vocabulary"] = vocabulary or default_vocab

    with open(file_path, "rb") as f:
        try:
            res = client.dictate.transcribe(file=f, **kwargs)
        except TypeError:
            f.seek(0)
            res = client.dictate.transcribe(
                file=f,
                language_code=language_code,
                model="dictate-v1",
            )

    return {
        "text": getattr(res, "text", str(res)),
        "model": getattr(res, "model", "dictate-v1"),
        "language_code": language_code,
    }