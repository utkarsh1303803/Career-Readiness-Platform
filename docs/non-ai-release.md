# Local non-AI release

## Walkthrough

Open http://localhost:5173 in a different tab per account. Each tab keeps access and refresh tokens in memory. Reloading signs you out locally. The dev-only command below prints the demo credentials in your own terminal. Do not share the output.

```powershell
.\local-demo.ps1
```

On Windows the demo script uses user-bound credential encryption. The files and local seed marker are ignored by Git. Each identity is a separate local account. The script only seeds new demo students. On first use it adds two departments, a training program and one deliberately low practice attempt so the college report includes a measured gap. The existing recruiter uses local-recruiter.ps1. The live workspace contains a fictional practice posting. For a fresh database create a company and publish a posting through the recruiter account.

| Account | Path after login | What to check |
| --- | --- | --- |
| Student | Dashboard, Assessments, Skill gaps | Complete a quiz and compare the role targets. Select an open internship for its requirements. |
| Student | Internships, Applications | Review the weighted explanation, submit an application and follow changes. |
| Recruiter | Manage internships | Save the company, publish a draft, review applicants and send feedback. |
| College | College analytics | Compare departments, change the role, register training participation, download CSV reports. |
| Admin | Management | Manage users, skills, roles, practice resources and department assignments. The Assessments link opens the question bank. |

## Model

```mermaid
erDiagram
    USERS ||--o| STUDENT_PROFILE : maintains
    USERS ||--o{ STUDENT_SKILL : records
    SKILLS ||--o{ STUDENT_SKILL : identifies
    SKILLS ||--o{ ASSESSMENT : tests
    ASSESSMENT ||--o{ ATTEMPT : grades
    USERS ||--o{ ATTEMPT : submits
    ROLE_PROFILE ||--o{ ROLE_SKILL : requires
    SKILLS ||--o{ ROLE_SKILL : defines
    SKILLS ||--o{ LEARNING_RESOURCE : teaches
    LEARNING_RESOURCE ||--o{ RECOMMENDATION : tracks
    USERS ||--o| COMPANY : manages
    COMPANY ||--o{ INTERNSHIP : offers
    INTERNSHIP ||--o{ INTERNSHIP_SKILL : requires
    INTERNSHIP ||--o{ APPLICATION : receives
    USERS ||--o{ APPLICATION : submits
    USERS ||--o{ DEPARTMENT : administers
    DEPARTMENT ||--o{ ROSTER : includes
    USERS ||--o| ROSTER : joins
    DEPARTMENT ||--o{ TRAINING_PROGRAM : organizes
    TRAINING_PROGRAM ||--o{ TRAINING_ENROLLMENT : tracks
```

```mermaid
sequenceDiagram
    participant UI as Student
    participant API as Spring Boot
    participant DB as PostgreSQL
    participant C as College
    UI->>API: Start assessment and save choices
    API->>DB: Persist answers and server deadline
    UI->>API: Submit or wait for expiry
    API->>DB: Lock attempt, grade, update skill in one transaction
    UI->>API: Request role or internship gap report
    API->>DB: Read requirements and assessed evidence
    API-->>UI: Ranked gaps and missing evidence
    C->>API: Request readiness for target role
    API->>DB: Aggregate by assigned department and skill
    API-->>C: Targets, assessed count and met count
```

## Reporting rules

An administrator assigns each college account its departments and each student one roster entry. Free text in a student profile has no effect on access. College accounts see assigned active student names, IDs, departments and training participation. No student email, resume, individual quiz score or recruiter note is exposed by the college routes. Removing a roster entry deletes its training enrollments. Deactivating a user preserves their records.

Readiness is the percentage of all student and target-skill pairs with an assessed level meeting the requirement. The heatmap reports below-target counts over assessed counts. An unassessed skill is counted separately. Small groups can still reveal information by inference. The local demo has no small-group suppression.

Role plans use a practice exercise for each missing level. Internship comparisons show required levels and assessment links. Learning completion never overwrites an assessment. Since V8 an earlier declaration is retained when a skill is assessed. V8 cannot restore data overwritten before the migration.

## Verify

```powershell
docker compose up -d --build
.\verify.ps1
.\local-demo.ps1 -VerifyOnly
mvn -B -f backend/pom.xml verify
Set-Location frontend
npm.cmd ci
npm.cmd run lint
npm.cmd run unit
npm.cmd run build
npm.cmd test
```

Maven requires JDK 17 and access to Docker for disposable PostgreSQL Testcontainers. Playwright uses installed Microsoft Edge on Windows and Chromium on CI. API documentation is at http://localhost:8080/swagger-ui.html and the machine-readable contract is at http://localhost:8080/v3/api-docs. Request IDs are returned in X-Request-Id. JSON logs are available via docker compose logs backend.

## Scope and deployment

This setup binds host ports to loopback. Keep real hiring or student data out of the demo. Before hosting, provision independent secrets and a new database, disable API_DOCS_ENABLED, use a non-dev profile, set FRONTEND_ORIGIN, terminate HTTPS at a trusted reverse proxy, and review data retention and small cohorts. The dev scripts are for a local Windows machine. Do not deploy their encrypted credential files. The CI workflow verifies builds on pull requests and main pushes. Repository approval rules and external deployment are outside this local run.

AI parsing, AI job extraction, AI guidance and new project-verification rules are excluded. Matching remains explainable and recruiters decide manually. Quiz answers are graded on the server but quizzes are unproctored. No automated cheating detection is claimed.

## Student profile and resume

1. In My profile, edit Personal Information and Education Details. Your registered name and email come from the account. Your introduction, college, degree, department, study year and graduation year appear in the resume. Roll number is private and can be enabled for a personal printout.
2. In Career Preferences choose a target role and optionally a work mode. Sign out and back in. Check readiness, suggested assessments, Skill gaps and Learning plan. A role selected on Skill gaps also updates your profile. Selecting an internship is temporary. Previously typed goals that matched the role catalog were linked by V10. For other goals, choose a role from the dropdown.
3. Check Internships. Preferred work mode filters the initial list and dashboard recommendations. Show all restores every mode. Skill overlap with the target role appears on each listing. Preferences do not change match percentages.
4. Add technical skills, projects and certifications. Open Resume and choose Preview resume. Use Print / Save PDF for a local copy. This is generated from saved data without uploading a file or using AI.
5. To share a resume, check Attach profile resume on that internship before applying. An application with a resume freezes the submitted contact, education, role, skills, projects and certificates. Recruiters only see the resume in an owned application detail. Without the checkbox, the original application flow still shares name, score, skill evidence and current projects. Withdrawing removes the attached copy from the portal.

The private preview uses GET /api/v1/students/me/cv. PATCH /api/v1/students/me/profile/target updates just the selected role. POST /api/v1/internships/{id}/applications?attachResume=true captures the resume on the server.
