
CREATE TABLE vault_files (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    category ENUM(
        'INTERNSHIP',
        'INTERVIEW',
        'INTERNAL',
        'OTHER'
    ) NOT NULL DEFAULT 'OTHER',
    original_name VARCHAR(255) NOT NULL,
    storage_name CHAR(36) NOT NULL UNIQUE,
    mime_type VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    file_size BIGINT UNSIGNED NOT NULL,
    uploaded_by BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX(category),
    INDEX(created_at),
    FOREIGN KEY (uploaded_by)
        REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vault_audit_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    file_id BIGINT UNSIGNED NULL,
    file_title VARCHAR(200) NOT NULL,
    actor_id BIGINT UNSIGNED NOT NULL,
    action ENUM('VIEW', 'UPLOAD', 'DELETE') NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX(actor_id, created_at),
    INDEX(file_id, created_at),
    FOREIGN KEY (file_id)
        REFERENCES vault_files(id) ON DELETE SET NULL,
    FOREIGN KEY (actor_id)
        REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
