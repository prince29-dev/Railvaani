import os
from sarvamai import SarvamAI


def clone_and_speak(
    file_path: str,
    text: str,
    language_code: str = "hi-IN",
    voice_name: str = "railvaani_user",
) -> dict:
    api_key = os.getenv("SARVAM_API_KEY")
    if not api_key:
        raise RuntimeError("SARVAM_API_KEY is not configured.")

    clean_text = (text or "").strip()
    if not clean_text:
        raise ValueError("Text to speak is required.")

    client = SarvamAI(api_subscription_key=api_key)
    try:
        with open(file_path, "rb") as f:
            created = client.voice_cloning.create_voice(
                file=f,
                name=voice_name,
                language=language_code,
            )
        voice_id = created.data.voice_id
        spoken = client.voice_cloning.convert(
            voice_id=voice_id,
            text=clean_text,
        )
        return {
            "ok": True,
            "voice_id": voice_id,
            "audio_base64": spoken.audio_b64,
            "language_code": language_code,
        }
    except Exception as exc:
        return {
            "ok": False,
            "error": (
                "Instant Voice Cloning beta capability is not enabled on this API key "
                f"or request failed ({type(exc).__name__})."
            ),
        }
