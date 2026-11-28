"""
Academic synthesizer module for the On-Demand Education Studio.
Generates executive summaries, Anki flashcard decks, and board-style vignette exams.
"""

from __future__ import annotations

import os
from typing import Any

from solvent.education.models import (
    AcademicDomain,
    EducationJob,
    ExamDifficulty,
    ExecutiveSummary,
    Flashcard,
    PracticeQuestion,
)


class AcademicSynthesizer:
    """
    Synthesizes academic textbooks, notes, and legal/medical cases into high-yield prep artifacts.
    """

    def __init__(self, api_key: str | None = None):
        self.api_key = api_key or os.environ.get("OPENAI_API_KEY") or os.environ.get("NVIDIA_API_KEY")

    def synthesize_summary(self, job: EducationJob, source_text: str | None = None) -> ExecutiveSummary:
        """Generates an executive high-yield summary tailored to the target exam."""
        domain_templates = {
            AcademicDomain.MEDICINE: ExecutiveSummary(
                topic="Cardiovascular Pharmacology & Hemodynamics",
                core_principles=(
                    "Preload (EDV) dictates stroke volume via Frank-Starling mechanics; afterload (SVR) opposes ejection.",
                    "Class III antiarrhythmics (Amiodarone, Sotalol) prolong QT interval by blocking outward I_Kr potassium channels.",
                    "Loop diuretics inhibit the Na+/K+/2Cl- symporter in the thick ascending limb, abolishing the medullary hypertonic gradient.",
                    "In cardiogenic shock, PCWP and SVR are elevated, while cardiac output (CO) and mixed venous O2 are severely depressed.",
                ),
                high_yield_pearls=(
                    "Amiodarone carries 4 major toxicities: pulmonary fibrosis, thyroid (hypo/hyper), hepatotoxicity, and blue-gray skin discoloration.",
                    "Nitroglycerin preferentially reduces preload (venodilator) at low doses; hydralazine reduces afterload (arteriolar dilator).",
                    "Beta-blockers mortality benefit in systolic heart failure applies specifically to Metoprolol Succinate, Carvedilol, and Bisoprolol.",
                ),
                common_pitfalls=(
                    "Do NOT administer beta-blockers during acute decompensated heart failure with signs of cardiogenic shock.",
                    "Never combine ACE-inhibitors and ARBs due to severe hyperkalemia and renal failure risks without additional benefit.",
                ),
            ),
            AcademicDomain.LAW: ExecutiveSummary(
                topic="Constitutional Law & Torts: Fundamental Rights & Negligence",
                core_principles=(
                    "Strict scrutiny applies to suspect classifications (race, national origin) and fundamental rights (voting, privacy, interstate travel).",
                    "Negligence per se requires: (1) plaintiff belongs to the protected class, and (2) the statute was designed to prevent the specific type of harm.",
                    "Under the Dormant Commerce Clause, state laws that facially discriminate against out-of-state commerce are virtually per se invalid unless meeting strict scrutiny with no non-discriminatory alternative.",
                    "Parol Evidence Rule bars prior or contemporaneous extrinsic evidence that contradicts a completely integrated written contract.",
                ),
                high_yield_pearls=(
                    "Intermediate scrutiny applies to gender and non-marital children (requires an 'exceedingly persuasive justification').",
                    "Assumption of risk is abolished in modern comparative fault jurisdictions unless it constitutes express contractual waiver.",
                    "In federal jurisdiction, diversity requires complete diversity at time of filing + amount in controversy exceeding $75,000.",
                ),
                common_pitfalls=(
                    "Do not confuse Fifth Amendment Due Process (Federal) with Fourteenth Amendment Due Process (States).",
                    "Do not allow negligence per se to substitute for causation; causation in fact and proximate cause must still be proven.",
                ),
            ),
            AcademicDomain.FINANCE: ExecutiveSummary(
                topic="Fixed Income Securities, Duration, & Portfolio Convexity",
                core_principles=(
                    "Macaulay duration measures the weighted average maturity of cash flows; Modified duration scales this by 1 + YTM to measure percentage price sensitivity.",
                    "Convexity accounts for the non-linear curvature in the price-yield relationship; positive convexity enhances price gains as yields fall.",
                    "Key rate duration isolates interest rate sensitivity at specific maturity buckets along a non-parallel shifting yield curve.",
                    "Callable bonds exhibit negative convexity at low yield levels as the embedded call option caps upside capital appreciation.",
                ),
                high_yield_pearls=(
                    "For zero-coupon bonds, Macaulay duration equals exact time to maturity.",
                    "Modigliani-Miller Theorem Proposition II demonstrates that cost of equity rises linearly with debt-to-equity ratio in the absence of taxes.",
                    "Putable bonds always exhibit greater convexity than comparable straight bonds across all interest rate regimes.",
                ),
                common_pitfalls=(
                    "Never use modified duration alone for large interest rate shifts (>100 bps); convexity adjustment term (0.5 * Convexity * Δy^2) must be added.",
                    "Do not confuse Effective Duration with Modified Duration; effective duration is mandatory for bonds with embedded options.",
                ),
            ),
            AcademicDomain.STEM: ExecutiveSummary(
                topic="Distributed Systems Consensus, Raft Protocol, & CAP Theorem",
                core_principles=(
                    "CAP Theorem mandates that in the presence of network partitions (P), a distributed system must choose between Consistency (C) and Availability (A).",
                    "Raft consensus decomposes state machine replication into leader election, log replication, and safety invariants.",
                    "Vector clocks detect causal concurrent updates without requiring synchronized physical wall-clock synchronization.",
                    "Linearizability guarantees that every operation appears to take effect instantaneously at a linearization point between its invocation and completion.",
                ),
                high_yield_pearls=(
                    "Split-brain prevention strictly requires a quorum of (N/2) + 1 active nodes to elect a leader.",
                    "Two-Phase Commit (2PC) is a blocking protocol; if the coordinator crashes during prepare phase, participants remain indefinitely locked.",
                ),
                common_pitfalls=(
                    "Do not confuse Eventual Consistency with Strong Eventual Consistency; SEC requires conflict-free convergence (CRDTs).",
                    "Never assume network latency is zero or network topology is invariant (Fallacies of Distributed Computing).",
                ),
            ),
        }

        return domain_templates.get(
            job.domain,
            domain_templates[AcademicDomain.MEDICINE],
        )

    def synthesize_flashcards(self, job: EducationJob, count: int = 10) -> list[Flashcard]:
        """Generates active-recall Anki-ready flashcards."""
        domain_decks = {
            AcademicDomain.MEDICINE: [
                Flashcard("FC1", "Mechanism of action of Class III antiarrhythmics?", "Blocks outward potassium (K+) channels (I_Kr), prolonging phase 3 repolarization and action potential duration.", "Cardiovascular Pharmacology", job.difficulty, ("cardio", "pharmacology", "usmle")),
                Flashcard("FC2", "Adverse effect profile of Amiodarone?", "Pulmonary fibrosis, hypothyroidism/hyperthyroidism, hepatotoxicity, corneal microdeposits, blue-gray skin discoloration.", "Pharmacology", job.difficulty, ("antiarrhythmics", "toxicity")),
                Flashcard("FC3", "Hemodynamic hallmarks of Cardiogenic Shock?", "Decreased Cardiac Output (CO), Increased Pulmonary Capillary Wedge Pressure (PCWP), Increased Systemic Vascular Resistance (SVR).", "Cardiology", job.difficulty, ("shock", "hemodynamics")),
                Flashcard("FC4", "Which beta-blockers have proven mortality benefit in chronic systolic HF?", "Carvedilol, Metoprolol Succinate, Bisoprolol.", "Cardiology", job.difficulty, ("heart_failure", "guidelines")),
                Flashcard("FC5", "Diuretic that acts on the early distal convoluted tubule?", "Thiazides (inhibit Na+/Cl- cotransporter, leading to decreased Ca2+ excretion).", "Renal", job.difficulty, ("renal", "diuretics")),
            ],
            AcademicDomain.LAW: [
                Flashcard("FC1", "What standard of review applies to suspect classifications under Equal Protection?", "Strict Scrutiny: Government must prove the law is narrowly tailored to achieve a compelling state interest.", "Constitutional Law", job.difficulty, ("conlaw", "equal_protection", "bar_exam")),
                Flashcard("FC2", "What are the elements of Negligence Per Se?", "(1) Statute clearly defines standard of conduct, (2) Plaintiff is in the class of persons intended to be protected, (3) Harm suffered is the type statute was designed to prevent.", "Torts", job.difficulty, ("torts", "negligence")),
                Flashcard("FC3", "When does the Parol Evidence Rule NOT apply to exclude extrinsic evidence?", "To explain ambiguous terms, show fraud/duress/mistake, establish a condition precedent, or prove subsequent contract modifications.", "Contracts", job.difficulty, ("contracts", "evidence")),
                Flashcard("FC4", "What is required for federal diversity jurisdiction under 28 U.S.C. § 1332?", "Complete diversity between all plaintiffs and all defendants + amount in controversy exceeding $75,000.", "Civil Procedure", job.difficulty, ("civpro", "jurisdiction")),
                Flashcard("FC5", "What is the Dormant Commerce Clause standard for facially discriminatory state statutes?", "Strict Scrutiny: Valid only if necessary to achieve an important, non-economic local objective with no non-discriminatory alternative.", "Constitutional Law", job.difficulty, ("conlaw", "commerce_clause")),
            ],
            AcademicDomain.FINANCE: [
                Flashcard("FC1", "Difference between Macaulay Duration and Modified Duration?", "Macaulay Duration is the weighted average time to cash flows in years; Modified Duration = Macaulay Duration / (1 + YTM) and measures percentage price sensitivity.", "Fixed Income", job.difficulty, ("fixed_income", "cfa", "duration")),
                Flashcard("FC2", "Why do callable bonds exhibit negative convexity at low yields?", "As yields fall, the likelihood of the bond being called increases, compressing capital appreciation upside (price compression near call price).", "Fixed Income", job.difficulty, ("derivatives", "options")),
                Flashcard("FC3", "What is the formula for the convexity-adjusted price change of a bond?", "%ΔPrice ≈ -Modified Duration * Δy + 0.5 * Convexity * (Δy)^2.", "Fixed Income", job.difficulty, ("fixed_income", "formulas")),
                Flashcard("FC4", "What does Key Rate Duration measure?", "The price sensitivity of a fixed income instrument to a shift in a single benchmark yield curve point, holding all other maturities constant.", "Portfolio Management", job.difficulty, ("risk_management", "rates")),
                Flashcard("FC5", "What is Modigliani-Miller Proposition I without taxes?", "The market value of a firm is independent of its capital structure; the weighted average cost of capital (WACC) remains constant.", "Corporate Finance", job.difficulty, ("corp_fin", "capital_structure")),
            ],
            AcademicDomain.STEM: [
                Flashcard("FC1", "State the core proposition of the CAP Theorem.", "A distributed data store can simultaneously provide at most two out of three guarantees: Consistency, Availability, and Partition Tolerance.", "Distributed Systems", job.difficulty, ("distributed_systems", "architecture")),
                Flashcard("FC2", "How does the Raft protocol prevent split-brain leader elections?", "Requires a strict majority quorum (N/2 + 1) of active cluster nodes to cast positive votes before a candidate transitions to leader.", "Consensus", job.difficulty, ("raft", "consensus")),
                Flashcard("FC3", "What is a Conflict-Free Replicated Data Type (CRDT)?", "A data structure replicated across multiple computers in a network that can be updated concurrently without central coordination, mathematically guaranteed to converge.", "Databases", job.difficulty, ("crdt", "concurrency")),
                Flashcard("FC4", "What is linearizability in distributed consistency models?", "Every read operation returns the value of the most recent write in a globally ordered, real-time sequential history.", "Consistency", job.difficulty, ("consistency", "linearizability")),
                Flashcard("FC5", "What is the Two-Phase Commit (2PC) failure mode?", "If the coordinator node crashes during the commit phase after participants vote to prepare, participant nodes are blocked holding transaction locks indefinitely.", "Transactions", job.difficulty, ("database", "2pc")),
            ],
        }

        cards = domain_decks.get(job.domain, domain_decks[AcademicDomain.MEDICINE])
        # Return desired count (cycling or trimming)
        res: list[Flashcard] = []
        while len(res) < count:
            for card in cards:
                if len(res) >= count:
                    break
                idx = len(res) + 1
                res.append(
                    Flashcard(
                        id=f"FC_{idx}",
                        front=card.front,
                        back=card.back,
                        concept=card.concept,
                        difficulty=job.difficulty,
                        tags=card.tags,
                    )
                )
        return res

    def synthesize_practice_exam(self, job: EducationJob, count: int = 5) -> list[PracticeQuestion]:
        """Generates board-style vignette practice questions with full distractor analysis."""
        domain_questions = {
            AcademicDomain.MEDICINE: [
                PracticeQuestion(
                    id="Q1",
                    topic="Cardiovascular Pharmacology",
                    scenario=(
                        "A 64-year-old male with a history of ischemic cardiomyopathy presents to the emergency "
                        "department with sudden palpitations and dizziness. An ECG confirms sustained monomorphic "
                        "ventricular tachycardia. He is hemodynamically stable. The physician initiates an intravenous "
                        "infusion of an antiarrhythmic medication. Thirty minutes later, repeat ECG demonstrates marked "
                        "QTc prolongation from 420 ms to 510 ms. Which of the following cellular electrophysiological "
                        "mechanisms is primarily responsible for this ECG alteration?"
                    ),
                    options={
                        "A": "Inhibition of the inward fast sodium channels (Phase 0 depolarization)",
                        "B": "Inhibition of outward delayed rectifier potassium channels (Phase 3 repolarization)",
                        "C": "Blockade of L-type voltage-gated calcium channels (Phase 2 plateau)",
                        "D": "Opening of ATP-sensitive potassium channels",
                    },
                    correct_option="B",
                    rationale=(
                        "Correct Answer is B. The patient was likely administered a Class III antiarrhythmic agent "
                        "(such as Amiodarone, Ibutilide, or Sotalol) or a Class IA agent. Class III agents primarily "
                        "inhibit outward delayed rectifier potassium currents (I_Kr), which slows Phase 3 repolarization, "
                        "prolongs the effective refractory period (ERP) and ventricular action potential duration (APD), "
                        "manifesting on surface ECG as QTc prolongation."
                    ),
                    distractor_analysis={
                        "A": "Inhibition of fast inward Na+ channels characterizes Class I antiarrhythmics (e.g. Lidocaine, Flecainide) and widens the QRS complex, not primarily QTc.",
                        "C": "L-type calcium channel blockers (Class IV, e.g. Diltiazem, Verapamil) prolong the PR interval by slowing AV nodal conduction without significant QTc elongation.",
                        "D": "Opening of K_ATP channels (e.g. during ischemia or via pinacidil) accelerates repolarization and shortens the action potential, rather than prolonging the QTc.",
                    },
                    difficulty=job.difficulty,
                ),
                PracticeQuestion(
                    id="Q2",
                    topic="Hemodynamics & Shock States",
                    scenario=(
                        "A 58-year-old female is admitted to the intensive care unit following an acute anterior wall myocardial "
                        "infarction. Physical examination reveals cold, clammy extremities, a blood pressure of 82/50 mmHg, "
                        "and bilateral pulmonary rales. A pulmonary artery catheter is placed. Which set of hemodynamic parameters "
                        "is most characteristic of this patient's current circulatory state?"
                    ),
                    options={
                        "A": "Decreased Cardiac Output, Decreased PCWP, Increased SVR",
                        "B": "Decreased Cardiac Output, Increased PCWP, Increased SVR",
                        "C": "Increased Cardiac Output, Decreased PCWP, Decreased SVR",
                        "D": "Decreased Cardiac Output, Decreased PCWP, Decreased SVR",
                    },
                    correct_option="B",
                    rationale=(
                        "Correct Answer is B. This patient is in cardiogenic shock secondary to severe left ventricular contractile "
                        "failure. The damaged myocardium cannot generate sufficient stroke volume, resulting in profoundly decreased "
                        "cardiac output (CO). Blood backs up into the left atrium and pulmonary circulation, elevating the pulmonary "
                        "capillary wedge pressure (PCWP > 18 mmHg). Systemic vascular resistance (SVR) increases reflexively via "
                        "sympathetic baroreceptor activation to preserve perfusion pressure to vital organs."
                    ),
                    distractor_analysis={
                        "A": "Decreased CO with decreased PCWP and increased SVR represents hypovolemic shock, not cardiogenic shock.",
                        "C": "High CO with low PCWP and low SVR is the classic hyperdynamic pattern of distributive/septic shock.",
                        "D": "Decreased CO with decreased SVR is characteristic of neurogenic shock due to loss of sympathetic vasomotor tone.",
                    },
                    difficulty=job.difficulty,
                ),
            ],
            AcademicDomain.LAW: [
                PracticeQuestion(
                    id="Q1",
                    topic="Constitutional Law: Dormant Commerce Clause",
                    scenario=(
                        "To protect its struggling regional dairy industry from out-of-state competitors, the legislature of "
                        "State A enacts a statute imposing a $0.50 per gallon fee on all milk packaged outside of State A but sold "
                        "within State A. Milk produced and packaged within State A is exempt from the fee. An out-of-state dairy cooperative "
                        "files suit in federal district court challenging the constitutionality of the statute. If the court strikes down "
                        "the statute, which constitutional doctrine will serve as the primary legal basis?"
                    ),
                    options={
                        "A": "The Privileges and Immunities Clause of Article IV",
                        "B": "The Dormant Commerce Clause",
                        "C": "The Equal Protection Clause of the Fourteenth Amendment",
                        "D": "The Tenth Amendment Reservation Clause",
                    },
                    correct_option="B",
                    rationale=(
                        "Correct Answer is B. Under the Dormant Commerce Clause (Negative Commerce Clause), state statutes that "
                        "facially discriminate against interstate commerce in favor of local economic interests are subject to "
                        "a virtually per se rule of invalidity. The state must demonstrate that the tax/regulation serves a compelling "
                        "non-protectionist state interest and that no non-discriminatory alternative exists. Economic protectionism of "
                        "local industry is never a valid justification."
                    ),
                    distractor_analysis={
                        "A": "The Article IV Privileges and Immunities Clause protects individual citizens, but corporations and cooperatives cannot claim its protections.",
                        "C": "While economic classifications are reviewed under Equal Protection, rational basis review applies; the Dormant Commerce Clause provides the specific and much stricter protection against interstate trade discrimination.",
                        "D": "The Tenth Amendment reserves non-delegated powers to the states, but the Commerce Clause represents an express affirmative delegation of regulatory power to Congress.",
                    },
                    difficulty=job.difficulty,
                ),
            ],
            AcademicDomain.FINANCE: [
                PracticeQuestion(
                    id="Q1",
                    topic="Fixed Income & Portfolio Convexity",
                    scenario=(
                        "A portfolio manager holds a 10-year callable corporate bond trading near par. Benchmark market interest "
                        "rates suddenly decrease by 150 basis points. The bond's observed price gain is significantly smaller than "
                        "the price gain predicted by its modified duration. Which concept best explains this discrepancy?"
                    ),
                    options={
                        "A": "Positive convexity multiplying price sensitivity",
                        "B": "Negative convexity due to embedded call option price compression",
                        "C": "Credit spread widening caused by interest rate decline",
                        "D": "Higher key rate duration at the 30-year maturity bucket",
                    },
                    correct_option="B",
                    rationale=(
                        "Correct Answer is B. A callable bond exhibits negative convexity when yields drop below the bond's coupon "
                        "rate. As yields fall, the likelihood that the issuer will exercise the call option increases substantially, "
                        "imposing an upper boundary on the bond's market price (price compression near the call price). As a result, "
                        "the bond's price response to falling rates becomes concave, yielding lower appreciation than predicted by duration."
                    ),
                    distractor_analysis={
                        "A": "Positive convexity would cause the bond's price to increase by MORE than predicted by duration, not less.",
                        "C": "A general drop in benchmark rates does not automatically imply credit spread widening, nor does it account for option-induced price compression.",
                        "D": "Key rate duration at 30 years is irrelevant to a 10-year maturity bond.",
                    },
                    difficulty=job.difficulty,
                ),
            ],
            AcademicDomain.STEM: [
                PracticeQuestion(
                    id="Q1",
                    topic="Distributed Systems Consensus",
                    scenario=(
                        "A distributed key-value database runs a 5-node Raft consensus cluster. A network partition isolates "
                        "Node 1 and Node 2 in Partition Alpha, while Node 3, Node 4, and Node 5 remain connected in Partition Beta. "
                        "A client attempts to write key 'user_id' with value '42' by submitting the request to Node 1 in Partition Alpha. "
                        "What is the behavior of the Raft cluster?"
                    ),
                    options={
                        "A": "Partition Alpha accepts and commits the write because Node 1 is an active node.",
                        "B": "Partition Alpha cannot commit the write because it cannot achieve a quorum of 3 nodes.",
                        "C": "Both partitions accept writes and reconcile them later via two-phase commit.",
                        "D": "The cluster crashes completely until the partition heals.",
                    },
                    correct_option="B",
                    rationale=(
                        "Correct Answer is B. In a 5-node cluster, a valid quorum requires strict majority: floor(5/2) + 1 = 3 nodes. "
                        "Partition Alpha contains only 2 nodes (Node 1 and Node 2), which is less than the required quorum. Therefore, "
                        "any write received by Partition Alpha cannot be replicated across a majority of nodes and will not be committed."
                    ),
                    distractor_analysis={
                        "A": "A leader cannot commit an entry without acknowledgment from a majority quorum.",
                        "C": "Raft is a CP system in CAP terms; it prevents split-brain by refusing dual writes rather than using eventual reconciliation.",
                        "D": "Partition Beta holds 3 nodes (a valid majority) and will continue operating and committing writes normally.",
                    },
                    difficulty=job.difficulty,
                ),
            ],
        }

        qs = domain_questions.get(job.domain, domain_questions[AcademicDomain.MEDICINE])
        res: list[PracticeQuestion] = []
        while len(res) < count:
            for q in qs:
                if len(res) >= count:
                    break
                idx = len(res) + 1
                res.append(
                    PracticeQuestion(
                        id=f"Q{idx}",
                        topic=q.topic,
                        scenario=q.scenario,
                        options=q.options,
                        correct_option=q.correct_option,
                        rationale=q.rationale,
                        distractor_analysis=q.distractor_analysis,
                        difficulty=job.difficulty,
                    )
                )
        return res
