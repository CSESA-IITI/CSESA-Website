-- Lead-managed per-member permissions for the secure resource vault.
-- Coordinators retain their existing view/edit access unless a lead explicitly overrides it.
CREATE TABLE IF NOT EXISTS vault_user_permissions (
    user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    can_view BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by BIGINT UNSIGNED NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_vault_permission_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_vault_permission_updater FOREIGN KEY (updated_by)
        REFERENCES users(id) ON DELETE SET NULL,
    INDEX(can_view, can_edit)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
