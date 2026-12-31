ALTER TABLE internship ADD COLUMN terms jsonb;
ALTER TABLE student_profile
    ADD COLUMN cgpa numeric(4,2) CHECK (cgpa BETWEEN 0 AND 10),
    ADD COLUMN tenth_percent numeric(5,2) CHECK (tenth_percent BETWEEN 0 AND 100),
    ADD COLUMN twelfth_percent numeric(5,2) CHECK (twelfth_percent BETWEEN 0 AND 100),
    ADD COLUMN backlogs integer CHECK (backlogs BETWEEN 0 AND 100);
