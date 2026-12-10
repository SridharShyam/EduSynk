from abc import ABC, abstractmethod
from dataclasses import dataclass
import math
from typing import Dict, List, Optional, Set
from app.core.config import settings


def extract_skill_names(skill_list: list) -> List[str]:
    return [
        item if isinstance(item, str) else item.get("name", item.get("skillId", ""))
        for item in skill_list
    ]


def expand_skills(skill_names: List[str]) -> Set[str]:
    synonyms_map = settings.SYNERGY_SKILL_SYNONYMS
    expanded: Set[str] = set()
    for raw in skill_names:
        name = raw.lower().strip()
        if not name:
            continue
        expanded.add(name)
        for key, syns in synonyms_map.items():
            if name in syns or key in name:
                expanded.update(syns)
    return expanded


def cosine_similarity(set1: Set[str], set2: Set[str]) -> float:
    if not set1 or not set2:
        return 0.0
    intersection = len(set1 & set2)
    denominator = math.sqrt(len(set1)) * math.sqrt(len(set2))
    return intersection / denominator if denominator > 0 else 0.0


@dataclass(frozen=True)
class CriterionResult:
    key: str
    points: int
    reason: Optional[str] = None
    metadata: Optional[dict] = None


class SynergyCriterion(ABC):
    """Abstract scoring criterion. Subclass and register to extend synergy scoring without modifying SynergyEngine."""

    key: str

    @abstractmethod
    def evaluate(self, student_a: dict, student_b: dict) -> CriterionResult:
        raise NotImplementedError


class SemanticSwapCriterion(SynergyCriterion):
    key = "semanticVectorSwap"

    def evaluate(self, student_a: dict, student_b: dict) -> CriterionResult:
        a_teach = extract_skill_names(student_a.get("skillsToTeach", []))
        a_learn = extract_skill_names(student_a.get("skillsToLearn", []))
        b_teach = extract_skill_names(student_b.get("skillsToTeach", []))
        b_learn = extract_skill_names(student_b.get("skillsToLearn", []))

        sim_a_to_b = cosine_similarity(expand_skills(a_teach), expand_skills(b_learn))
        sim_b_to_a = cosine_similarity(expand_skills(b_teach), expand_skills(a_learn))

        recip_thresh = settings.SYNERGY_COSINE_RECIPROCAL_THRESHOLD
        part_thresh = settings.SYNERGY_COSINE_PARTIAL_THRESHOLD

        if sim_a_to_b > recip_thresh and sim_b_to_a > recip_thresh:
            points = settings.SYNERGY_SEMANTIC_RECIPROCAL_POINTS
            reason = "High semantic reciprocal skill match (Bi-directional synergy detected!)"
        elif sim_a_to_b > part_thresh or sim_b_to_a > part_thresh:
            points = settings.SYNERGY_SEMANTIC_PARTIAL_POINTS
            reason = "Complementary skill domain similarity identified"
        else:
            points = settings.SYNERGY_SEMANTIC_BASE_POINTS
            reason = "General peer learning opportunity"

        direct_a = [s for s in a_teach if any(l.lower() in s.lower() or s.lower() in l.lower() for l in b_learn)]
        direct_b = [s for s in b_teach if any(l.lower() in s.lower() or s.lower() in l.lower() for l in a_learn)]

        return CriterionResult(
            key=self.key,
            points=points,
            reason=reason,
            metadata={
                "isReciprocal": sim_a_to_b > part_thresh and sim_b_to_a > part_thresh,
                "matchedSkills": {
                    "userTeachesPeer": direct_a or a_teach[:1],
                    "peerTeachesUser": direct_b or b_teach[:1],
                },
            },
        )


class ScheduleOverlapCriterion(SynergyCriterion):
    key = "scheduleOverlap"

    def evaluate(self, student_a: dict, student_b: dict) -> CriterionResult:
        a_sched = student_a.get("availability", "Flexible")
        b_sched = student_b.get("availability", "Flexible")
        is_match = a_sched == b_sched or "Flexible" in (a_sched, b_sched)
        return CriterionResult(
            key=self.key,
            points=settings.SYNERGY_SCHEDULE_MATCH_POINTS if is_match else settings.SYNERGY_SCHEDULE_PARTIAL_POINTS,
            reason="Compatible study availability" if is_match else None,
        )


class LearningFormatCriterion(SynergyCriterion):
    key = "learningFormat"

    def evaluate(self, student_a: dict, student_b: dict) -> CriterionResult:
        a_fmt = student_a.get("learningFormat", "Online")
        b_fmt = student_b.get("learningFormat", "Online")
        is_match = a_fmt == b_fmt or "Hybrid" in (a_fmt, b_fmt)
        return CriterionResult(
            key=self.key,
            points=settings.SYNERGY_FORMAT_MATCH_POINTS if is_match else settings.SYNERGY_FORMAT_PARTIAL_POINTS,
            reason=f"Matching learning style ({a_fmt})" if is_match else None,
        )


class PeerTrustCriterion(SynergyCriterion):
    key = "peerTrustRating"

    def evaluate(self, student_a: dict, student_b: dict) -> CriterionResult:
        b_rep = student_b.get("reputationScore", settings.REPUTATION_INITIAL_SCORE)
        max_pts = settings.SYNERGY_TRUST_MAX_POINTS
        points = min(max_pts, round((b_rep / 100) * max_pts))
        return CriterionResult(
            key=self.key,
            points=points,
            reason=f"High peer reputation score ({b_rep}/100)" if points >= settings.SYNERGY_TRUST_HIGH_THRESHOLD else None,
        )


class SynergyEngine:
    """Open for extension (register new SynergyCriterion), closed for modification."""

    def __init__(self, criteria: Optional[List[SynergyCriterion]] = None) -> None:
        self._criteria: List[SynergyCriterion] = list(criteria) if criteria is not None else [
            SemanticSwapCriterion(),
            ScheduleOverlapCriterion(),
            LearningFormatCriterion(),
            PeerTrustCriterion(),
        ]

    def register(self, criterion: SynergyCriterion) -> None:
        self._criteria.append(criterion)

    def calculate(self, student_a: dict, student_b: dict) -> dict:
        breakdown: Dict[str, int] = {}
        reasons: List[str] = []
        is_reciprocal = False
        matched_skills = {"userTeachesPeer": [], "peerTeachesUser": []}

        for criterion in self._criteria:
            res = criterion.evaluate(student_a, student_b)
            breakdown[res.key] = res.points
            if res.reason:
                reasons.append(res.reason)
            if res.metadata:
                if "isReciprocal" in res.metadata:
                    is_reciprocal = res.metadata["isReciprocal"]
                if "matchedSkills" in res.metadata:
                    matched_skills = res.metadata["matchedSkills"]

        total_score = min(100, sum(breakdown.values()))
        return {
            "score": total_score,
            "isReciprocal": is_reciprocal,
            "matchedSkills": matched_skills,
            "breakdown": breakdown,
            "reasons": reasons,
        }


class SynergyService:
    """Backward-compatible facade delegating to SynergyEngine."""

    _engine = SynergyEngine()

    @classmethod
    def register_criterion(cls, criterion: SynergyCriterion) -> None:
        cls._engine.register(criterion)

    @classmethod
    def calculate_match_synergy(cls, student_a: dict, student_b: dict) -> dict:
        return cls._engine.calculate(student_a, student_b)
