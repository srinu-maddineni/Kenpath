CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE readings (
    id SERIAL PRIMARY KEY,

    user_id INTEGER NOT NULL REFERENCES users(id),

    reading_date DATE NOT NULL,

    slot VARCHAR(50) NOT NULL,

    value INTEGER NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (slot IN (
        'Morning',
        'After breakfast',
        'After lunch',
        'After dinner'
    )),

    CHECK (value BETWEEN 40 AND 600),

    CHECK (reading_date <= CURRENT_DATE),

    UNIQUE (user_id, reading_date, slot)
);
