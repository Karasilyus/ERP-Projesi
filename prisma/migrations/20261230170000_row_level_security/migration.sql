-- Application role. No password here: assign it with psql "\password erp_app".
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'erp_app') THEN
        CREATE ROLE erp_app LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE NOINHERIT;
    ELSIF EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'erp_app' AND (rolsuper OR rolbypassrls)
    ) THEN
        RAISE EXCEPTION 'erp_app must not be SUPERUSER or BYPASSRLS';
    END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO erp_app;
GRANT SELECT, INSERT ON users, companies, memberships, roles, role_permissions, audit_logs TO erp_app;
GRANT SELECT, INSERT, UPDATE ON auth_sessions, company_modules TO erp_app;
GRANT SELECT ON permissions TO erp_app;

-- An unset setting is NULL, or '' once the connection has used it; both match no row.
CREATE FUNCTION app_current_tenant() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$ SELECT NULLIF(current_setting('app.current_tenant', true), '')::uuid $$;

CREATE FUNCTION app_current_user() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$ SELECT NULLIF(current_setting('app.current_user', true), '')::uuid $$;

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies FORCE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles FORCE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions FORCE ROW LEVEL SECURITY;
ALTER TABLE company_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_modules FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;

-- Tenant policies: the only way for the app role to write.
CREATE POLICY companies_tenant ON companies
    USING (id = app_current_tenant())
    WITH CHECK (id = app_current_tenant());
CREATE POLICY memberships_tenant ON memberships
    USING (company_id = app_current_tenant())
    WITH CHECK (company_id = app_current_tenant());
CREATE POLICY roles_tenant ON roles
    USING (company_id = app_current_tenant())
    WITH CHECK (company_id = app_current_tenant());
CREATE POLICY role_permissions_tenant ON role_permissions
    USING (EXISTS (
        SELECT 1 FROM roles r
        WHERE r.id = role_id AND r.company_id = app_current_tenant()
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM roles r
        WHERE r.id = role_id AND r.company_id = app_current_tenant()
    ));
CREATE POLICY company_modules_tenant ON company_modules
    USING (company_id = app_current_tenant())
    WITH CHECK (company_id = app_current_tenant());
CREATE POLICY audit_logs_tenant ON audit_logs
    USING (company_id = app_current_tenant())
    WITH CHECK (company_id = app_current_tenant());

-- Read-only policies needed before a tenant context exists.
CREATE POLICY memberships_own ON memberships FOR SELECT
    USING (user_id = app_current_user());
CREATE POLICY companies_member ON companies FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM memberships m
        WHERE m.company_id = companies.id
          AND m.user_id = app_current_user()
          AND m.status = 'ACTIVE'
    ));
CREATE POLICY roles_member ON roles FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM memberships m
        WHERE m.role_id = roles.id
          AND m.user_id = app_current_user()
          AND m.status = 'ACTIVE'
    ));
CREATE POLICY roles_system_read ON roles FOR SELECT
    USING (company_id IS NULL);
CREATE POLICY role_permissions_visible_role ON role_permissions FOR SELECT
    USING (EXISTS (SELECT 1 FROM roles r WHERE r.id = role_id));

-- The migration owner seeds system roles even when it is not a superuser.
CREATE POLICY roles_system_owner ON roles TO CURRENT_USER
    USING (company_id IS NULL)
    WITH CHECK (company_id IS NULL);
CREATE POLICY role_permissions_system_owner ON role_permissions TO CURRENT_USER
    USING (EXISTS (SELECT 1 FROM roles r WHERE r.id = role_id AND r.company_id IS NULL))
    WITH CHECK (EXISTS (SELECT 1 FROM roles r WHERE r.id = role_id AND r.company_id IS NULL));
