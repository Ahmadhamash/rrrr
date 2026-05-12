import json
from typing import Any

from openai import OpenAI
from pydantic import ValidationError

from .config import get_settings
from .schemas import AIExplanation, RiskSignal


def _fallback_explanation(risk_result: dict[str, Any]) -> AIExplanation:
    signals: list[RiskSignal] = risk_result["signals"]
    score = risk_result["risk_score"]
    level = risk_result["risk_level"]
    if signals:
        evidence = [signal.details for signal in signals[:4]]
        recommendation = (
            "Use protected funds and wait for both delivery confirmation and risk monitor clearance before release."
            if level == "red"
            else "Proceed with Thiqa protection and keep the deal inside the documented handover flow."
        )
    else:
        evidence = ["No report or graph risk signals were found in the available demo data."]
        recommendation = "Proceed, but keep payment protected until both sides confirm delivery."

    return AIExplanation(
        summary=f"Thiqa computed a {score}/100 {level} risk result from available data signals.",
        ai_evidence=evidence,
        recommendation=recommendation,
        confidence=min(95, 60 + len(signals) * 10),
    )


def explain_risk_with_ai(risk_result: dict[str, Any]) -> AIExplanation:
    settings = get_settings()
    if not settings.openai_api_key:
        return _fallback_explanation(risk_result)

    client = OpenAI(api_key=settings.openai_api_key)
    payload = {
        "risk_score": risk_result["risk_score"],
        "risk_level": risk_result["risk_level"],
        "signals": [signal.model_dump() for signal in risk_result["signals"]],
        "graph_summary": risk_result["graph_summary"],
        "rules": [
            "Do not call anyone a scammer.",
            "Say risk signals, not criminal proof.",
            "Explain that the result is based on available data.",
            "Be neutral and professional.",
            "Do not invent facts beyond the provided JSON.",
        ],
    }
    try:
        completion = client.chat.completions.create(
            model=settings.openai_model,
            temperature=0.2,
            response_format={"type": "json_object"},
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You write concise fintech risk explanations for Thiqa, an AI trust layer for Jordan car "
                        "transactions. Use only the supplied computed signals. Return valid JSON with keys: "
                        "summary, ai_evidence, recommendation, confidence."
                    ),
                },
                {"role": "user", "content": json.dumps(payload, ensure_ascii=True)},
            ],
        )
        content = completion.choices[0].message.content or "{}"
        parsed = json.loads(content)
        return AIExplanation.model_validate(parsed)
    except (json.JSONDecodeError, ValidationError, Exception):
        return _fallback_explanation(risk_result)
