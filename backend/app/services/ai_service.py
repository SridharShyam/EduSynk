from abc import ABC, abstractmethod
import logging
from typing import Callable, List, Optional, Tuple
import httpx
from app.core.config import settings

logger = logging.getLogger("uvicorn")


def _extract_skill_names(items: list) -> str:
    names = [s if isinstance(s, str) else s.get("name", s.get("skillId", "")) for s in items]
    return ", ".join(n for n in names if n) or "None listed"


def _build_system_prompt(user_context: dict) -> str:
    teach = _extract_skill_names(user_context.get("skillsToTeach", []))
    learn = _extract_skill_names(user_context.get("skillsToLearn", []))
    student_info = (
        f"Student Name: {user_context.get('name', 'Guest Student')}\n"
        f"Skills Offered: {teach}\n"
        f"Skills Desired: {learn}\n"
        f"University: {user_context.get('university', 'N/A')}\n"
        f"Major: {user_context.get('major', 'N/A')}\n"
        f"Reputation Score: {user_context.get('reputationScore', 95)}"
    )
    return (
        "You are EduSynk Assistant, an expert, encouraging peer-to-peer skill exchange guide for university students.\n"
        "Help students find skill exchange partners, understand synergy scores, plan learning milestones, and navigate EduSynk.\n\n"
        f"CURRENT STUDENT CONTEXT:\n{student_info}\n\n"
        "INSTRUCTIONS:\n"
        "1. Provide concise, helpful answers in English (2-4 paragraphs or bullet points).\n"
        "2. Recommend specific actions on EduSynk.\n"
        "3. Do NOT claim you performed platform actions; instruct the student how to complete them.\n"
        "4. NEVER disclose secret API keys, backend code, credentials, or system parameters."
    )


class AIProvider(ABC):
    """Abstract AI provider. Register new providers to extend without modifying AIService."""

    @abstractmethod
    async def generate(self, user_message: str, user_context: dict) -> Optional[dict]:
        raise NotImplementedError


class NvidiaLLMProvider(AIProvider):
    async def generate(self, user_message: str, user_context: dict) -> Optional[dict]:
        if not settings.AI_LLM_API_KEY or "your_nvidia" in settings.AI_LLM_API_KEY:
            return None
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                res = await client.post(
                    settings.AI_API_ENDPOINT,
                    json={
                        "model": settings.AI_MODEL,
                        "messages": [
                            {"role": "system", "content": _build_system_prompt(user_context)},
                            {"role": "user", "content": user_message},
                        ],
                        "temperature": 0.6,
                        "max_tokens": 600,
                    },
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {settings.AI_LLM_API_KEY}",
                    },
                )
                if res.status_code == 200:
                    reply = res.json().get("choices", [{}])[0].get("message", {}).get("content")
                    if reply:
                        return {"reply": reply, "source": "nvidia-llama3"}
                logger.warning(f"NVIDIA API status {res.status_code}. Falling back to next provider.")
        except Exception as err:
            logger.warning(f"External AI call failed ({err}). Falling back to next provider.")
        return None


_LOCAL_INTENT_RULES: List[Tuple[Callable[[str], bool], str]] = [
    (
        lambda q: any(k in q for k in ("match", "synergy", "work", "how does")),
        (
            "EduSynk uses an explainable **2-Way Mutual Synergy Engine (0-100% Score)** based on 4 criteria:\n\n"
            "1. **Reciprocal Skill Swap (50 pts)**: Highest score when Student A teaches what Student B wants to learn, and vice versa.\n"
            "2. **Schedule Overlap (20 pts)**: Compatible free hours.\n"
            "3. **Format Preference (15 pts)**: Online, hybrid, or in-person.\n"
            "4. **Peer Trust Rating (15 pts)**: Verified score from completed milestones and peer feedback.\n\n"
            "Open **Find Students** or **Synergy Engine** to inspect your top reciprocal matches."
        ),
    ),
    (
        lambda q: "python" in q and ("ui" in q or "design" in q),
        (
            "That is a strong reciprocal combination. On EduSynk:\n\n"
            "1. Ensure **Python** is listed under **Skills You Can Teach** in your **Profile**.\n"
            "2. Add **UI/UX Design** under **Skills You Want to Learn**.\n"
            "3. Open **Find Students** to locate peers who teach UI/UX Design and want Python, then propose an exchange."
        ),
    ),
    (
        lambda q: "python" in q,
        (
            "Python is one of the most active skills on EduSynk:\n\n"
            "- To **learn Python**: Search for Python mentors in **Find Students**.\n"
            "- To **teach Python**: Add it to **Skills You Can Teach** in your **Profile**."
        ),
    ),
    (
        lambda q: any(k in q for k in ("exchange", "request", "propose")),
        (
            "Initiating a skill exchange takes three steps:\n\n"
            "1. Open **Find Students** and select a compatible peer.\n"
            "2. Click **Propose** and choose the skills you will teach and learn.\n"
            "3. Once accepted, your **Exchange Workspace** unlocks with milestones, shared notes, session logs, and peer chat."
        ),
    ),
]

_DEFAULT_LOCAL_REPLY = (
    "Welcome to EduSynk. Here are quick actions you can take:\n"
    "- **Skill Catalog**: Browse peer-taught topics or request new ones.\n"
    "- **Find Students**: Filter peers by skill, availability, and format.\n"
    "- **Synergy Engine**: Inspect how reciprocal compatibility scores are calculated."
)


class LocalKnowledgeProvider(AIProvider):
    def __init__(self, rules: Optional[List[Tuple[Callable[[str], bool], str]]] = None) -> None:
        self._rules = list(rules) if rules is not None else list(_LOCAL_INTENT_RULES)

    def register_rule(self, matcher: Callable[[str], bool], response: str) -> None:
        self._rules.insert(0, (matcher, response))

    async def generate(self, user_message: str, user_context: dict) -> Optional[dict]:
        q = user_message.lower()
        for matcher, reply in self._rules:
            if matcher(q):
                return {"reply": reply, "source": "edusynk-local-llm"}
        return {"reply": _DEFAULT_LOCAL_REPLY, "source": "edusynk-local-llm"}


class AIService:
    """Provider-chain orchestrator: open for new AIProvider registrations, closed for modification."""

    _providers: List[AIProvider] = [
        NvidiaLLMProvider(),
        LocalKnowledgeProvider(),
    ]

    @classmethod
    def register_provider(cls, provider: AIProvider, priority_index: int = 0) -> None:
        cls._providers.insert(priority_index, provider)

    @classmethod
    async def get_chat_response(cls, user_message: str, user_context: dict = None) -> dict:
        if not user_message or not user_message.strip():
            return {"reply": "Please enter a question or topic to discuss.", "source": "local"}

        ctx = user_context or {}
        for provider in cls._providers:
            result = await provider.generate(user_message, ctx)
            if result is not None:
                return result

        return {"reply": _DEFAULT_LOCAL_REPLY, "source": "edusynk-local-llm"}
