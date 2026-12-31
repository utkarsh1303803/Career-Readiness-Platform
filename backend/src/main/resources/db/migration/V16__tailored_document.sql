CREATE TABLE tailored_document (
    version_id bigint PRIMARY KEY REFERENCES resume_version(id) ON DELETE CASCADE,
    filename text NOT NULL,
    docx bytea NOT NULL,
    pdf bytea NOT NULL
);
