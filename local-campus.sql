-- Local synthetic data only. Keep regular accounts and existing decisions intact.
BEGIN;
SET LOCAL TIME ZONE 'Asia/Kolkata';
SELECT pg_advisory_xact_lock(802739);
CREATE TEMP TABLE cohort ON COMMIT DROP AS
 SELECT id uid, name, email, split_part(split_part(email,'@',1),'-',3)::int n
 FROM users WHERE email ~ ('^campus-'||:'batch'||'-[0-9]+@example[.]invalid$');
DO $$ BEGIN
 IF (SELECT count(*) FROM cohort)<>124 THEN RAISE EXCEPTION 'Incomplete account set'; END IF;
END $$;
SELECT EXISTS(SELECT 1 FROM student_profile p JOIN cohort c ON p.user_id=c.uid) AS seeded \gset
\if :seeded
\echo Campus fixtures already installed. No changes made.
\else
CREATE TEMP TABLE branches ON COMMIT DROP AS
 SELECT d.*,u.id college FROM (VALUES (1,'Computer Science','CSE'),(2,'Information Technology','IT'),
 (3,'Artificial Intelligence','AIML'),(4,'Data Science','DS'),(5,'Electronics and Communication','ECE'),(6,'Computer Science and IT','CSIT')) d(k,label,code)
 CROSS JOIN users u WHERE u.email=:'college' AND u.role='COLLEGE';
INSERT INTO department(college_id,name,programme)
 SELECT college,label,'BTech' FROM branches ON CONFLICT DO NOTHING;
CREATE TEMP TABLE students ON COMMIT DROP AS
 SELECT c.*,b.code,d.id dept,b.k,r.id rid,r.name target
 FROM cohort c JOIN branches b ON b.k=1+(c.n-1)/20
 JOIN department d ON d.college_id=b.college AND d.name=b.label AND d.programme='BTech'
 JOIN role_profile r ON r.id=1+(c.n-1)%6;
DO $$ BEGIN IF (SELECT count(*) FROM students)<>120 THEN RAISE EXCEPTION 'Missing department or role'; END IF; END $$;
UPDATE users u SET created_at=now()-interval '310 days',updated_at=now()-interval '300 days',
 role=CASE WHEN c.n>120 THEN 'RECRUITER' ELSE 'STUDENT' END
 FROM cohort c WHERE u.id=c.uid AND u.role='STUDENT';
INSERT INTO roster(department_id,student_id) SELECT dept,uid FROM students;
INSERT INTO student_profile(user_id,department,roll_no,year,headline,career_goal,bio,institution,degree,graduation_year,target_role_id,work_mode,cgpa,tenth_percent,twelfth_percent,backlogs,created_at,updated_at)
 SELECT uid,code,'SAMPLE-'||n,4,target||' | '||code,target,
 'Sample student interested in '||lower(target)||' work and practical team projects.',
 'Sample Institute of Technology','BTech',2027,rid,(ARRAY['HYBRID','REMOTE','ONSITE'])[1+(n+k)%3],
 6.5+(n*47%336)/100.0,65+n*7%33,65+n*17%34,n%2,now()-interval '290 days',now()-interval '190 days' FROM students;
INSERT INTO project(user_id,title,description,created_at,updated_at)
 SELECT uid,(ARRAY['Campus transit','Library lending','Clinic scheduling','Student housing','Food delivery','Course planning','Lab booking','Event ticketing','Inventory','Travel planning','Scholarship','Volunteer coordination'])[1+(n*7+j*3)%12]||
 (ARRAY[' API',' dashboard',' automation'])[j],
 (ARRAY['Built a paginated service with role checks and validation for duplicate requests.',
 'Designed interactive search, date filters and accessible weekly reports.',
 'Automated data checks and built repeatable tests for missing or invalid records.'])[j]||' Focus: '||target||'.',
 now()-(270-j*15)*interval '1 day',now()-(265-j*15)*interval '1 day'
 FROM students CROSS JOIN generate_series(1,3) j;
INSERT INTO certification(user_id,title,issuer,issued_on,created_at,updated_at)
 SELECT uid,CASE j WHEN 1 THEN target||' Foundations' ELSE 'Git and collaborative development' END,
 (ARRAY['Sample Campus Academy','Sample Code Lab'])[j],current_date-235+j*12,
 now()-(235-j*12)*interval '1 day',now()-(235-j*12)*interval '1 day'
 FROM students CROSS JOIN generate_series(1,2) j;

-- Two submitted attempts per measured skill. Use actual question weights and option counts.
CREATE TEMP TABLE exams ON COMMIT DROP AS
 SELECT s.uid,s.n,s.k,a.id aid,a.skill_id sid,a.questions,a.duration_minutes mins,
 row_number() over(partition by s.uid order by (rs.skill_id is not null) desc,md5(s.n||':'||a.skill_id)) pos
 FROM students s CROSS JOIN (SELECT DISTINCT ON (skill_id) * FROM assessment
 WHERE active AND skill_id IN(1,2,3,4,5,16,18,24,31,32) ORDER BY skill_id,id DESC) a
 LEFT JOIN role_skill rs ON rs.role_id=s.rid AND rs.skill_id=a.skill_id;
CREATE TEMP TABLE grades ON COMMIT DROP AS
 WITH runs AS (
 SELECT e.*,j,now()-(268-45*j+pos+n%10)*interval '1 day' AS started,
 greatest(1,least(10,3+((n*17+k*3)%7)+((n+sid*3)%3)-1-2*(1-j))) AS correct
 FROM exams e CROSS JOIN generate_series(0,1) j WHERE pos<=8
 ), scored AS (
 SELECT r.uid,r.sid,r.aid,r.started,r.mins,r.j,
 jsonb_agg(CASE WHEN x.idx<=r.correct THEN (q->>'correctIndex')::int ELSE
 ((q->>'correctIndex')::int+1)%jsonb_array_length(q->'options') END ORDER BY x.idx) answers,
 100.0*sum(CASE WHEN x.idx<=r.correct THEN (q->>'marks')::int ELSE 0 END)/sum((q->>'marks')::int) pct
 FROM runs r CROSS JOIN LATERAL jsonb_array_elements(questions) WITH ORDINALITY x(q,idx)
 GROUP BY r.uid,r.sid,r.aid,r.started,r.mins,r.j)
 SELECT *,CASE WHEN pct<40 THEN 1 WHEN pct<60 THEN 2 WHEN pct<75 THEN 3 WHEN pct<90 THEN 4 ELSE 5 END lvl FROM scored;
INSERT INTO attempt(user_id,assessment_id,skill_id,answers,started_at,deadline,submitted_at,score,level_awarded,created_at,updated_at)
 SELECT uid,aid,sid,answers,started,started+mins*interval '1 minute',started+mins*interval '40 seconds',pct,lvl,started,started+mins*interval '40 seconds' FROM grades ORDER BY started;
INSERT INTO student_skill(user_id,skill_id,level,evidence_type,assessed_on,created_at,updated_at)
 SELECT uid,sid,lvl,'ASSESSED',started::date,started,started FROM grades WHERE j=1;
INSERT INTO student_skill(user_id,skill_id,level,evidence_type,declared_level,created_at,updated_at)
 SELECT uid,sid,2+n%4,'SELF_DECLARED',2+n%4,now()-interval '200 days',now()-interval '200 days' FROM exams WHERE pos=9;
INSERT INTO recommendation(user_id,role_id,resource_id,status)
 SELECT s.uid,s.rid,l.id,(ARRAY['TODO','IN_PROGRESS','DONE'])[1+(s.n+l.level+l.skill_id::int)%3]
 FROM students s JOIN role_skill r ON r.role_id=s.rid JOIN student_skill ss ON ss.user_id=s.uid AND ss.skill_id=r.skill_id
 JOIN learning_resource l ON l.skill_id=r.skill_id AND l.level>ss.level AND l.level<=r.min_level WHERE ss.evidence_type='ASSESSED';

CREATE TEMP TABLE labs ON COMMIT DROP AS
 SELECT DISTINCT dept,j,(ARRAY[1,24,18,4,2,31])[(k+j-1)%6+1] skill,code
 FROM students CROSS JOIN generate_series(1,3) j;
INSERT INTO training_program(department_id,skill_id,title,starts,ends)
 SELECT dept,skill,'Sample '||code||' - '||s.name||' workshop',current_date-(ARRAY[285,115,12])[j],current_date-(ARRAY[245,80,-18])[j]
 FROM labs JOIN skills s ON s.id=skill;
INSERT INTO training_enrollment(program_id,department_id,student_id,status)
 SELECT p.id,l.dept,s.uid,CASE WHEN (s.n+l.j)%7=0 THEN 'DROPPED' WHEN l.j=3 THEN 'ENROLLED' ELSE 'COMPLETED' END
 FROM labs l JOIN skills sk ON sk.id=l.skill JOIN students s ON s.dept=l.dept
 JOIN training_program p ON p.department_id=l.dept AND p.title='Sample '||l.code||' - '||sk.name||' workshop'
 WHERE (s.n+l.j)%5<>0;

INSERT INTO company(recruiter_id,name,domain,description,headquarters,company_size,created_at)
 SELECT uid,brand||' (Sample)',sector,'Sample employer for the campus hiring simulation. We build '||product||'.',city,'51-200',now()-interval '240 days'
 FROM cohort JOIN (VALUES
 (121,'Riverbyte','Cloud services','deployment tools for distributed teams','Pune'),
 (122,'Maple Metrics','Data analytics','analytics for independent retailers','Bengaluru'),
 (123,'Cedar Studio','Web development','accessible learning products','Indore'),
 (124,'Orbit Ledger','Financial software','payment reconciliation software','Hyderabad')
 ) f(idx,brand,sector,product,city) ON n=idx;
CREATE TEMP TABLE employers ON COMMIT DROP AS
 SELECT c.id cid,coalesce(f.n-120,0) firm,coalesce(c.headquarters,'Indore') city
 FROM company c JOIN users u ON u.id=c.recruiter_id LEFT JOIN cohort f ON f.uid=u.id
 WHERE u.email=:'recruiter' OR f.n>120;
CREATE TEMP TABLE jobs ON COMMIT DROP AS
 SELECT e.*,slot,1+(e.firm+slot-1)%5 track FROM employers e CROSS JOIN generate_series(1,5) slot;
ALTER TABLE jobs ADD COLUMN title text;
UPDATE jobs SET title=(ARRAY['Java API','React UI','Data Analytics','Database Engineering','Full Stack'])[track]||' Intern - '||
 (ARRAY['Product','Platform','Engineering','Past intake','Draft intake'])[slot]||' (Sample)';
INSERT INTO internship(company_id,title,description,location,mode,deadline,status,terms,created_at,updated_at)
 SELECT cid,title,E'About the role\nSample campus placement opening. Join a mentored delivery team.\nKey responsibilities\n- '||
 (ARRAY['Implement and test REST endpoints in Java','Build accessible React components','Prepare Python reports and validate SQL metrics','Model relational data and tune queries','Connect a React portal to Spring Boot services'])[track]||
 E'\n- Review pull requests and document your changes\nBenefits\nWeekly mentoring and a portfolio project.',
 left(city,120),(ARRAY['REMOTE','HYBRID','ONSITE'])[1+(firm+slot)%3],
 current_date+(ARRAY[2+firm,14+firm,30+firm,-20,60])[slot],
 CASE slot WHEN 4 THEN 'CLOSED' WHEN 5 THEN 'DRAFT' ELSE 'OPEN' END,
 jsonb_build_object('minCgpa',6.5,'maxBacklogs',1,'graduationYear',2027,'durationMonths',3+slot%2*3,'vacancies',4+slot,'monthlyStipend',12000+firm*2000+slot*1000),
 now()-(CASE slot WHEN 4 THEN 200 WHEN 5 THEN 1 ELSE 80 END)*interval '1 day',
 now()-(CASE slot WHEN 4 THEN 20 WHEN 5 THEN 1 ELSE 80 END)*interval '1 day' FROM jobs;
ALTER TABLE jobs ADD COLUMN jid bigint;
UPDATE jobs j SET jid=i.id FROM internship i WHERE i.company_id=j.cid AND i.title=j.title;
INSERT INTO internship_skill(internship_id,skill_id,requirement_type,min_level)
 SELECT j.jid,v.skill,CASE WHEN v.ord<=3 THEN 'REQUIRED' ELSE 'PREFERRED' END,(ARRAY[4,3,3,2])[v.ord]
 FROM jobs j CROSS JOIN LATERAL unnest(CASE track
 WHEN 1 THEN ARRAY[1,2,24,31] WHEN 2 THEN ARRAY[18,5,16,31] WHEN 3 THEN ARRAY[4,24,3,31]
 WHEN 4 THEN ARRAY[3,24,1,4] ELSE ARRAY[5,2,18,32] END) WITH ORDINALITY v(skill,ord);

-- Each student applies to the practice recruiter and three other employers, with a subset also in the practice recruiter's past intake.
CREATE TEMP TABLE pool ON COMMIT DROP AS
 WITH choices AS (
 SELECT s.*,j.jid,j.slot,j.firm,g,
 CASE WHEN j.slot=4 THEN 25+(s.n*37%153)
 WHEN g=0 THEN (s.n*13)%30 ELSE (s.n*7+g*17)%70 END age
 FROM students s CROSS JOIN generate_series(0,4) g JOIN jobs j
 ON j.firm=CASE WHEN g IN (0,4) THEN 0 ELSE 1+(s.n+g-1)%4 END
 AND j.slot=CASE WHEN g>=3 THEN 4 ELSE 1+(s.n+(s.n/4)+g)%3 END WHERE g<4 OR s.n%4=1)
 SELECT *,now()-age*interval '1 day'-(n*3+g)*interval '1 minute' applied,
 CASE WHEN age<4 THEN 'APPLIED'
 WHEN (n+g*3)%13=0 THEN 'WITHDRAWN'
 WHEN slot=4 THEN CASE WHEN n%3=0 THEN 'SHORTLISTED' ELSE 'REJECTED' END
 WHEN (n+g*7)%10<6 THEN 'APPLIED' WHEN (n+g*7)%10<9 THEN 'SHORTLISTED' ELSE 'REJECTED' END stage
 FROM choices;

CREATE TEMP TABLE snapshots ON COMMIT DROP AS
 SELECT s.uid,jsonb_build_object('name',s.name,'email',s.email,'headline',p.headline,'bio',p.bio,
 'institution',p.institution,'degree',p.degree,'department',p.department,'year',p.year,'graduationYear',p.graduation_year,
 'careerGoal',p.career_goal,'workMode',p.work_mode,
 'skills',(SELECT jsonb_agg(jsonb_build_object('name',sk.name,'level',a.level,'evidenceType',a.evidence_type,'declaredLevel',a.declared_level) ORDER BY sk.name)
 FROM student_skill a JOIN skills sk ON sk.id=a.skill_id WHERE a.user_id=s.uid),
 'projects',(SELECT jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'description',a.description,'link',a.link)) FROM project a WHERE a.user_id=s.uid),
 'certifications',(SELECT jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'issuer',a.issuer,'issuedOn',a.issued_on,'link',a.link)) FROM certification a WHERE a.user_id=s.uid)) snapshot
 FROM students s JOIN student_profile p ON s.uid=p.user_id;

-- Match the dev scoring configuration, including the evidence breakdown.
WITH evidence AS (
 SELECT a.uid,a.jid,r.skill_id,sk.name,r.requirement_type,r.min_level,ss.level,coalesce(ss.evidence_type,'MISSING') evidence,
 CASE r.requirement_type WHEN 'REQUIRED' THEN 3 ELSE 1 END weight,
 CASE ss.evidence_type WHEN 'ASSESSED' THEN 1.0 WHEN 'SELF_DECLARED' THEN 0.4 ELSE 0 END factor
 FROM pool a JOIN internship_skill r ON r.internship_id=a.jid JOIN skills sk ON sk.id=r.skill_id
 LEFT JOIN student_skill ss ON ss.skill_id=r.skill_id AND ss.user_id=a.uid
), coverage AS (
 SELECT *,factor*least(1.0,coalesce(level,0)::numeric/min_level) covered FROM evidence
), matches AS (
 SELECT uid,jid, round(100*sum(covered*weight)/sum(weight),1) score,
 jsonb_agg(jsonb_build_object('skillId',skill_id,'skill',name,'requirementType',requirement_type,'requiredLevel',min_level,
 'studentLevel',level,'evidenceType',evidence,'factor',factor,'coverage',covered,'weight',weight,
 'status',CASE WHEN level IS NULL THEN 'MISSING' WHEN evidence='SELF_DECLARED' THEN 'UNVERIFIED' WHEN covered>=1 THEN 'MET' ELSE 'PARTIAL' END,
 'reason',CASE WHEN level IS NULL THEN 'No skill recorded. Add or assess this skill.'
 WHEN evidence='SELF_DECLARED' THEN 'Self-declared level. Take an assessment for full evidence credit.'
 WHEN covered>=1 THEN 'Assessed level meets or exceeds the target.' ELSE 'Recorded level is below the target.' END) ORDER BY skill_id) items
 FROM coverage GROUP BY uid,jid
)
INSERT INTO application(internship_id,student_id,student_name,match_score,explanation,status,recruiter_note,applied_on,changed_on,resume_snapshot,created_at,updated_at)
 SELECT p.jid,p.uid,p.name,m.score,jsonb_build_object('score',m.score,'band',CASE WHEN m.score>=75 THEN 'STRONG' WHEN m.score>=50 THEN 'MODERATE' ELSE 'DEVELOPING' END,'items',m.items),
 stage,CASE stage WHEN 'SHORTLISTED' THEN 'Sample feedback: Prepare a walkthrough of your project.' WHEN 'REJECTED' THEN 'Sample feedback: Add more test coverage to your portfolio.' END,
 applied,changed,CASE WHEN stage<>'WITHDRAWN' AND (p.n/4+p.g)%4<>0 THEN sn.snapshot END,applied,changed
 FROM pool p JOIN matches m USING(uid,jid) JOIN snapshots sn USING(uid)
 CROSS JOIN LATERAL (SELECT applied+CASE WHEN stage='APPLIED' THEN interval '0' ELSE interval '2 days' END changed) t
 ORDER BY applied;
DO $$ BEGIN
 IF (SELECT count(*) FROM grades)<>1920 OR (SELECT count(*) FROM jobs)<>25
 OR (SELECT count(*) FROM application a JOIN students s ON a.student_id=s.uid)<>510
 OR (SELECT count(*) FROM training_enrollment e JOIN students s ON e.student_id=s.uid)<>288
 THEN RAISE EXCEPTION 'Unexpected fixture counts'; END IF;
END $$;
\endif
COMMIT;

