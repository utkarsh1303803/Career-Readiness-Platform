# Candidate evidence scoring

Open Manage internships, choose View candidates and select Highest evidence score under Sort by. The existing skill match remains the default. Minimum evidence score and Minimum match apply together. Select two applicants to compare the five components. Review the work before choosing Shortlist.

## Integration

1. HiringServiceImpl.apply checks eligibility and records the existing match. If the student selected a file, it attaches a private copy first.
2. CandidateEvidence uses the application skill levels, submitted resume, profile projects and certification titles. It computes the score locally. No candidate data is sent to Groq for scoring.
3. Migration V17 adds application.evidence_snapshot and application.project_snapshot. These JSON values are stored in the application transaction. Withdrawal clears both.
4. The recruiter candidate list and review APIs return evidence.total, evidence.factors, evidence.resumeState, evidence.keywordCount and evidence.legacy. The browser uses these for comparison, sorting, filtering and Excel export.
5. Shortlisting remains an explicit recruiter action. A score never changes application status.

## Reading the score

| Factor | Maximum | Calculation |
| --- | ---: | --- |
| Assessments | 25 | Weighted coverage from assessed skill levels only, capped at each target |
| Projects | 30 | Weighted share of posting skills mentioned in project titles or descriptions |
| Resume | 25 | Share of distinct posting skills and locally recognised JD terms found in the submitted resume |
| Certifications | 10 | Weighted share of posting skills mentioned in certification titles |
| Skill evidence | 10 | Weighted skill coverage using the existing matching engine evidence factors |

For weighted rows, divide earned weight by the weight of all listed requirements, then multiply by the maximum points. Each contribution is rounded to one decimal. A skill contributes once per factor, even if mentioned repeatedly. An assessed skill can contribute to both assessment and skill evidence. Missing inputs earn zero. An unreadable file is labelled Text unavailable.

Keyword matches can come from self-reported material and can be influenced by tailoring. Inspect projects, certificates and assessments independently. The score does not verify authorship, detect cheating or predict hiring success.

Retrospective scores use the stored skill match, available submitted documents and projects from the profile resume or current project list. Only certification titles in a submitted profile snapshot count for those older applications. Compare these with care because evidence availability can differ.

## Regression checks

Run mvn "-Dtest=CandidateEvidenceTest,MatchingEngineTest,KeywordClassifierTest" test from backend. With the application running locally, run npm test -- tests/hiring.spec.js tests/upload.spec.js --workers=1 from frontend.

## Project evaluation

Select Review application, then Evaluate projects. This optional review has its own score, timestamp, sort option, comparison rows and Excel columns. It never changes the original evidence score or hiring status. The review can reuse a result for 60 seconds. Successful public repository scans are cached for 10 minutes.

The recruiter endpoint POST /api/v1/company/applications/{id}/evaluate checks the recruiter through HiringService.candidate. It merges saved projects with recognised project sections in the submitted PDF or DOCX, limits review to 12 projects and checks up to three public GitHub links. The reviewer sees which repositories could be read. Source sampling reads one eligible file per repository and does not execute code. Public files may change after submission.

| Factor | Points | Evidence |
| --- | ---: | --- |
| Project technical quality | 25 | Five points per distinct implementation, architecture, data, testing or deployment indicator across projects with implementation signals |
| Project relevance | 20 | Weighted job skills found in those projects |
| Assessments | 20 | Rescaled assessment component |
| Resume | 15 | Rescaled resume component |
| GitHub | 15 | Five each for a source sample, test files and build or CI configuration across the portfolio |
| Certifications | 5 | Rescaled certification component |

Groq receives filtered excerpts, job skills and repository indicators. Filtering removes common contacts but cannot guarantee anonymity. No raw GitHub code is sent to Groq. Only source-grounded excerpts and allowlisted follow-up areas are displayed. If AI fails, local scoring remains available. Scores measure the evidence seen by this heuristic. They cannot verify code correctness, test results, authorship or cheating. Missing evidence and inaccessible repositories can lower scores.

Migration V18 stores the latest evaluation separately. Withdrawal clears it. To exercise the optional public GitHub smoke test, set LIVE_PUBLIC_REPOSITORY=true and run the ProjectEvaluationTest suite.
