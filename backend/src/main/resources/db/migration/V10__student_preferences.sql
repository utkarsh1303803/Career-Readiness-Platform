ALTER TABLE student_profile
    ADD COLUMN institution varchar(150),
    ADD COLUMN degree varchar(100),
    ADD COLUMN graduation_year integer CHECK (graduation_year BETWEEN 1950 AND 2150),
    ADD COLUMN target_role_id bigint REFERENCES role_profile(id) ON DELETE SET NULL,
    ADD COLUMN work_mode varchar(12) CHECK (work_mode IN ('REMOTE','HYBRID','ONSITE'));
CREATE INDEX student_target_role ON student_profile(target_role_id);

UPDATE student_profile p SET target_role_id=r.id
FROM role_profile r WHERE lower(trim(p.career_goal))=lower(r.name);
ALTER TABLE application ADD COLUMN resume_snapshot jsonb;
