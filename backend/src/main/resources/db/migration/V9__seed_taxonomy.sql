UPDATE skills SET category='Backend' WHERE name='Spring Boot';
INSERT INTO skills(name,category) VALUES
('Python','Programming'),
('JavaScript','Programming'),
('TypeScript','Programming'),
('C','Programming'),
('C++','Programming'),
('C#','Programming'),
('Go','Programming'),
('Kotlin','Programming'),
('Rust','Programming'),
('OOP','Programming'),
('Data structures','Programming'),
('Algorithms','Programming'),
('HTML','Frontend'),
('CSS','Frontend'),
('React','Frontend'),
('Angular','Frontend'),
('Vue','Frontend'),
('Accessibility','Frontend'),
('Responsive design','Frontend'),
('Tailwind CSS','Frontend'),
('SQL','Database'),
('MySQL','Database'),
('MongoDB','Database'),
('Redis','Database'),
('Database design','Database'),
('Indexing','Database'),
('Data analysis','Database'),
('Git','DevOps'),
('Docker','DevOps'),
('Kubernetes','DevOps'),
('CI/CD','DevOps'),
('Linux','DevOps'),
('Bash','DevOps'),
('Terraform','DevOps'),
('Monitoring','DevOps'),
('AWS','Cloud'),
('Azure','Cloud'),
('Google Cloud','Cloud'),
('Cloud security','Cloud'),
('Serverless','Cloud'),
('JUnit','Testing'),
('Mockito','Testing'),
('Postman','Testing'),
('Playwright','Testing'),
('Unit testing','Testing'),
('Integration testing','Testing'),
('Communication','Soft skills'),
('Teamwork','Soft skills'),
('Problem solving','Soft skills'),
('Time management','Soft skills'),
('REST APIs','Backend'),
('Node.js','Backend'),
('Express','Backend'),
('Django','Backend'),
('FastAPI','Backend'),
('Hibernate','Backend'),
('Microservices','Backend'),
('GraphQL','Backend')
ON CONFLICT (name) DO NOTHING;

INSERT INTO role_profile(name) VALUES ('Frontend Developer'),('Data Analyst'),('Full Stack Developer');
INSERT INTO role_skill(role_id,skill_id,min_level,requirement_type)
SELECT r.id,s.id,v.level,v.kind FROM (VALUES
 ('Frontend Developer','JavaScript',4,'REQUIRED'),('Frontend Developer','React',4,'REQUIRED'),
 ('Frontend Developer','HTML',3,'REQUIRED'),('Frontend Developer','Git',2,'PREFERRED'),
 ('Data Analyst','SQL',4,'REQUIRED'),('Data Analyst','Python',4,'REQUIRED'),
 ('Data Analyst','PostgreSQL',3,'PREFERRED'),
 ('Full Stack Developer','JavaScript',4,'REQUIRED'),('Full Stack Developer','React',3,'REQUIRED'),
 ('Full Stack Developer','Spring Boot',3,'REQUIRED'),('Full Stack Developer','Docker',3,'PREFERRED'),
 ('Full Stack Developer','Git',3,'REQUIRED')
) AS v(role_name,skill_name,level,kind)
JOIN role_profile r ON r.name=v.role_name JOIN skills s ON s.name=v.skill_name;

INSERT INTO learning_resource(skill_id,level,title,instructions,duration_minutes)
SELECT s.id,l.level,s.name||' / '||l.label,
 CASE s.category
 WHEN 'Database' THEN 'Use a sample order dataset to practice '
 WHEN 'Frontend' THEN 'Build a keyboard-accessible search and filter panel using '
 WHEN 'Backend' THEN 'Design a small order service and demonstrate '
 WHEN 'Testing' THEN 'Test a shopping cart with empty, valid and invalid orders using '
 WHEN 'DevOps' THEN 'Create a repeatable local release workflow using '
 WHEN 'Cloud' THEN 'Draw an architecture for a file upload service using '
 WHEN 'Soft skills' THEN 'Run a mock team retrospective focused on '
 ELSE 'Solve a duplicate-record detection problem using ' END || s.name || '. ' || l.instructions,l.minutes
FROM skills s CROSS JOIN (VALUES
 (2,'First example','Document your inputs, steps and expected outcome. Reproduce the example twice.',15),
 (3,'Handle exceptions','Introduce two failure cases. Show how you detect each problem and recover.',25),
 (4,'Compare approaches','Compare two designs against a measurable goal. Record the trade-offs and justify your choice.',35),
 (5,'Independent review','Have a peer review the solution. Address one finding, repeat the evaluation and provide before-and-after evidence.',45)
) l(level,label,instructions,minutes)
ON CONFLICT (skill_id,level) DO NOTHING;
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT id,'Python essentials',10,$questions$[{"text":"Which type stores unique values?","options":["set","list","tuple"],"correctIndex":0,"level":1,"marks":1},
{"text":"What is the result of 5 // 2?","options":["2.5","3","2"],"correctIndex":2,"level":1,"marks":1},
{"text":"Which keyword creates a generator when used inside a function?","options":["return","yield","async"],"correctIndex":1,"level":2,"marks":1},
{"text":"Which type is immutable?","options":["tuple","list","dict"],"correctIndex":0,"level":2,"marks":1},
{"text":"What is len(range(2,8,2))?","options":["4","6","3"],"correctIndex":2,"level":3,"marks":1},
{"text":"Which expression tests identity?","options":["x == y","x is y","x in y"],"correctIndex":1,"level":3,"marks":1},
{"text":"Which method adds a single list element?","options":["append","extend","join"],"correctIndex":0,"level":4,"marks":1},
{"text":"Which statement manages a context manager?","options":["for","match","with"],"correctIndex":2,"level":4,"marks":1},
{"text":"Which error is raised for a missing key in a plain dict using indexing?","options":["IndexError","KeyError","AttributeError"],"correctIndex":1,"level":5,"marks":1},
{"text":"What does zip do by default for unequal length inputs?","options":["Stops at the shortest","Pads with None","Raises an error"],"correctIndex":0,"level":5,"marks":1}]$questions$::jsonb FROM skills WHERE name='Python';
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT id,'JavaScript essentials',10,$questions$[{"text":"Which comparison avoids type coercion?","options":["==","===","="],"correctIndex":1,"level":1,"marks":1},
{"text":"What is typeof null?","options":["object","null","undefined"],"correctIndex":0,"level":1,"marks":1},
{"text":"Which method builds a new array of transformed values?","options":["forEach","find","map"],"correctIndex":2,"level":2,"marks":1},
{"text":"Which declaration creates a block scoped reassignable binding?","options":["const","let","var"],"correctIndex":1,"level":2,"marks":1},
{"text":"What does an async function return?","options":["Promise","Iterator","String"],"correctIndex":0,"level":3,"marks":1},
{"text":"Which method parses JSON text?","options":["JSON.stringify","JSON.read","JSON.parse"],"correctIndex":2,"level":3,"marks":1},
{"text":"What does Array.isArray([]) return?","options":["false","true","undefined"],"correctIndex":1,"level":4,"marks":1},
{"text":"Which operator provides a fallback only for null or undefined?","options":["??","&&","=="],"correctIndex":0,"level":4,"marks":1},
{"text":"Where do Promise handlers run relative to synchronous code in the same task?","options":["Before it","They interrupt it","After it"],"correctIndex":2,"level":5,"marks":1},
{"text":"Which method returns the first matching array element?","options":["filter","find","some"],"correctIndex":1,"level":5,"marks":1}]$questions$::jsonb FROM skills WHERE name='JavaScript';
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT id,'React essentials',10,$questions$[{"text":"Which hook manages local state?","options":["useEffect","useContext","useState"],"correctIndex":2,"level":1,"marks":1},
{"text":"Which prop helps identify siblings in a list?","options":["name","key","className"],"correctIndex":1,"level":1,"marks":1},
{"text":"Which hook synchronizes with an external system?","options":["useEffect","useId","useMemo"],"correctIndex":0,"level":2,"marks":1},
{"text":"Which object retains a mutable value without triggering re-render?","options":["props","state setter","ref"],"correctIndex":2,"level":2,"marks":1},
{"text":"Which JSX prop associates a label with an input?","options":["className","htmlFor","ref"],"correctIndex":1,"level":3,"marks":1},
{"text":"Which component groups children without an extra DOM node?","options":["Fragment","Suspense","StrictMode"],"correctIndex":0,"level":3,"marks":1},
{"text":"Which update uses the previous state safely?","options":["count++","count = 1","setCount(c => c+1)"],"correctIndex":2,"level":4,"marks":1},
{"text":"Which hook reads a provider value?","options":["useReducer","useContext","useLayoutEffect"],"correctIndex":1,"level":4,"marks":1},
{"text":"Where should useState be called?","options":["Top level of a component or custom hook","Inside a click handler","Inside a conditional loop"],"correctIndex":0,"level":5,"marks":1},
{"text":"When should a subscription effect unsubscribe?","options":["Render function","State initializer","Cleanup function"],"correctIndex":2,"level":5,"marks":1}]$questions$::jsonb FROM skills WHERE name='React';
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT id,'HTML essentials',10,$questions$[{"text":"Which element describes navigation links?","options":["aside","nav","span"],"correctIndex":1,"level":1,"marks":1},
{"text":"Which attribute gives alternative image text?","options":["alt","src","href"],"correctIndex":0,"level":1,"marks":1},
{"text":"Which element represents the main content?","options":["footer","header","main"],"correctIndex":2,"level":2,"marks":1},
{"text":"Which element creates a hyperlink with href?","options":["link","a","p"],"correctIndex":1,"level":2,"marks":1},
{"text":"Which form method normally places fields in the query string?","options":["GET","POST","PATCH"],"correctIndex":0,"level":3,"marks":1},
{"text":"Which element represents a table header cell?","options":["td","tr","th"],"correctIndex":2,"level":3,"marks":1},
{"text":"Which input type masks text?","options":["hidden","password","text"],"correctIndex":1,"level":4,"marks":1},
{"text":"What does the label for attribute reference?","options":["Control id","Control value","Control type"],"correctIndex":0,"level":4,"marks":1},
{"text":"Which button type avoids submitting its parent form?","options":["submit","image","button"],"correctIndex":2,"level":5,"marks":1},
{"text":"Which element groups related form controls?","options":["caption","fieldset","article"],"correctIndex":1,"level":5,"marks":1}]$questions$::jsonb FROM skills WHERE name='HTML';
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT id,'SQL essentials',10,$questions$[{"text":"Which clause orders result rows?","options":["ORDER BY","GROUP BY","HAVING"],"correctIndex":0,"level":1,"marks":1},
{"text":"Which predicate tests a missing value?","options":["= NULL","IN NULL","IS NULL"],"correctIndex":2,"level":1,"marks":1},
{"text":"Which operator keeps duplicates when combining results?","options":["UNION","UNION ALL","INTERSECT"],"correctIndex":1,"level":2,"marks":1},
{"text":"Which aggregate computes a mean?","options":["AVG","SUM","COUNT"],"correctIndex":0,"level":2,"marks":1},
{"text":"Which statement changes existing rows?","options":["ALTER TABLE","CREATE","UPDATE"],"correctIndex":2,"level":3,"marks":1},
{"text":"Which keyword removes duplicate result rows?","options":["UNIQUE INDEX","DISTINCT","ALL"],"correctIndex":1,"level":3,"marks":1},
{"text":"Which clause groups rows before aggregation?","options":["GROUP BY","ORDER BY","LIMIT"],"correctIndex":0,"level":4,"marks":1},
{"text":"Which join returns every combination of rows?","options":["LEFT JOIN","INNER JOIN ON FALSE","CROSS JOIN"],"correctIndex":2,"level":4,"marks":1},
{"text":"Which construct returns the first non-null argument?","options":["NULLIF","COALESCE","COUNT"],"correctIndex":1,"level":5,"marks":1},
{"text":"Which function assigns consecutive numbers within an ordered partition?","options":["ROW_NUMBER","SUM","DENSE_RANK with ties"],"correctIndex":0,"level":5,"marks":1}]$questions$::jsonb FROM skills WHERE name='SQL';
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT id,'Git essentials',10,$questions$[{"text":"Which command shows the working tree state?","options":["git status","git tag","git init"],"correctIndex":0,"level":1,"marks":1},
{"text":"Which command stages file changes?","options":["git show","git log","git add"],"correctIndex":2,"level":1,"marks":1},
{"text":"Which command records staged changes?","options":["git fetch","git commit","git diff"],"correctIndex":1,"level":2,"marks":1},
{"text":"Which command copies a repository?","options":["git clone","git remote","git branch"],"correctIndex":0,"level":2,"marks":1},
{"text":"Which command lists commit history?","options":["git add","git status","git log"],"correctIndex":2,"level":3,"marks":1},
{"text":"Which command downloads remote refs without integrating them?","options":["git pull","git fetch","git merge"],"correctIndex":1,"level":3,"marks":1},
{"text":"Which command creates a new commit undoing a previous one?","options":["git revert","git tag","git stash"],"correctIndex":0,"level":4,"marks":1},
{"text":"Which command compares staged changes to HEAD?","options":["git log --oneline","git remote -v","git diff --cached"],"correctIndex":2,"level":4,"marks":1},
{"text":"Which file defines patterns for untracked files to ignore?","options":[".gitmodules",".gitignore",".gitkeep"],"correctIndex":1,"level":5,"marks":1},
{"text":"Which operation replays commits onto a new base?","options":["rebase","fetch","clone"],"correctIndex":0,"level":5,"marks":1}]$questions$::jsonb FROM skills WHERE name='Git';
INSERT INTO assessment(skill_id,title,duration_minutes,questions)
SELECT id,'Docker essentials',10,$questions$[{"text":"Which file normally defines image build steps?","options":["Dockerfile","package.json","pom.xml"],"correctIndex":0,"level":1,"marks":1},
{"text":"Which instruction chooses a base image?","options":["CMD","RUN","FROM"],"correctIndex":2,"level":1,"marks":1},
{"text":"Which command lists running containers?","options":["docker images","docker ps","docker build"],"correctIndex":1,"level":2,"marks":1},
{"text":"Which mechanism preserves data across container replacement?","options":["Named volume","Writable layer only","Environment variable"],"correctIndex":0,"level":2,"marks":1},
{"text":"Which instruction copies files into an image?","options":["WORKDIR","USER","COPY"],"correctIndex":2,"level":3,"marks":1},
{"text":"Which command builds an image from a Dockerfile?","options":["docker start","docker build","docker pull"],"correctIndex":1,"level":3,"marks":1},
{"text":"Which instruction sets the working directory?","options":["WORKDIR","ENV","ENTRYPOINT"],"correctIndex":0,"level":4,"marks":1},
{"text":"How do services usually reach each other on a Compose network?","options":["Host browser history","Container file names","Service DNS names"],"correctIndex":2,"level":4,"marks":1},
{"text":"Which option publishes a port with docker run?","options":["-e","-p","-v"],"correctIndex":1,"level":5,"marks":1},
{"text":"Which Compose command prints service output?","options":["docker compose logs","docker compose config","docker compose ps"],"correctIndex":0,"level":5,"marks":1}]$questions$::jsonb FROM skills WHERE name='Docker';

