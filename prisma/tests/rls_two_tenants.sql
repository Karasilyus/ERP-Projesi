-- Two-tenant RLS test. Run ONLY on a temporary empty database, after all
-- migrations, as the superuser owner with ON_ERROR_STOP=1.
-- Any failure raises an error; success ends with "RLS TESTS PASSED".

CREATE FUNCTION assert_eq(label text, actual bigint, expected bigint) RETURNS void
    LANGUAGE plpgsql AS $$
BEGIN
    IF actual IS DISTINCT FROM expected THEN
        RAISE EXCEPTION 'FAILED %: expected %, got %', label, expected, actual;
    END IF;
END
$$;

CREATE FUNCTION assert_denied(label text, statement text) RETURNS void
    LANGUAGE plpgsql AS $$
BEGIN
    EXECUTE statement;
    RAISE EXCEPTION 'FAILED %: statement was allowed', label;
EXCEPTION WHEN insufficient_privilege THEN
    NULL;
END
$$;

CREATE FUNCTION affected(statement text) RETURNS bigint
    LANGUAGE plpgsql AS $$
DECLARE
    changed bigint;
BEGIN
    EXECUTE statement;
    GET DIAGNOSTICS changed = ROW_COUNT;
    RETURN changed;
END
$$;

-- users: ...a1 / ...b1, companies: ...a0 / ...b0
INSERT INTO users (id, email, password_hash, full_name, updated_at) VALUES
    ('00000000-0000-0000-0000-0000000000a1', 'a@test.invalid', 'x', 'A', now()),
    ('00000000-0000-0000-0000-0000000000b1', 'b@test.invalid', 'x', 'B', now());
INSERT INTO companies (id, name, slug, updated_at) VALUES
    ('00000000-0000-0000-0000-0000000000a0', 'A', 'a', now()),
    ('00000000-0000-0000-0000-0000000000b0', 'B', 'b', now());
INSERT INTO permissions (id, code, description)
    VALUES ('00000000-0000-0000-0000-0000000000f0', 'company.read', 'read');
INSERT INTO roles (id, company_id, code, name, updated_at) VALUES
    ('00000000-0000-0000-0000-0000000000c0', NULL, 'system-owner', 'Owner', now()),
    ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a0', 'owner-a', 'Owner', now()),
    ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b0', 'owner-b', 'Owner', now());
INSERT INTO role_permissions (role_id, permission_id)
    SELECT id, '00000000-0000-0000-0000-0000000000f0' FROM roles;
INSERT INTO memberships (id, user_id, company_id, role_id, updated_at) VALUES
    (gen_random_uuid(), '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a0', '00000000-0000-0000-0000-0000000000a2', now()),
    (gen_random_uuid(), '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b0', '00000000-0000-0000-0000-0000000000b2', now());
INSERT INTO company_modules (id, company_id, module_code, updated_at) VALUES
    (gen_random_uuid(), '00000000-0000-0000-0000-0000000000a0', 'crm', now()),
    (gen_random_uuid(), '00000000-0000-0000-0000-0000000000b0', 'crm', now());
INSERT INTO audit_logs (id, company_id, action, entity_type) VALUES
    (gen_random_uuid(), '00000000-0000-0000-0000-0000000000a0', 'x', 'x'),
    (gen_random_uuid(), '00000000-0000-0000-0000-0000000000b0', 'x', 'x');

SELECT assert_eq('app role is unprivileged', count(*), 1) FROM pg_roles
    WHERE rolname = 'erp_app' AND NOT rolsuper AND NOT rolbypassrls;
SELECT assert_eq('RLS enabled and forced', count(*), 6) FROM pg_class
    WHERE relname IN ('companies', 'memberships', 'roles', 'role_permissions', 'company_modules', 'audit_logs')
      AND relrowsecurity AND relforcerowsecurity;

SET ROLE erp_app;

-- No context: only system role templates are visible.
SELECT assert_eq('none/companies', count(*), 0) FROM companies;
SELECT assert_eq('none/memberships', count(*), 0) FROM memberships;
SELECT assert_eq('none/roles', count(*), 1) FROM roles;
SELECT assert_eq('none/role_permissions', count(*), 1) FROM role_permissions;
SELECT assert_eq('none/company_modules', count(*), 0) FROM company_modules;
SELECT assert_eq('none/audit_logs', count(*), 0) FROM audit_logs;
SELECT assert_denied('none/insert company',
    $q$INSERT INTO companies (id, name, slug, updated_at) VALUES (gen_random_uuid(), 'n', 'n', now())$q$);

-- User context: own data, read only.
BEGIN;
SELECT set_config('app.current_user', '00000000-0000-0000-0000-0000000000a1', true);
SELECT assert_eq('user/own company', count(*), 1) FROM companies WHERE slug = 'a';
SELECT assert_eq('user/all companies', count(*), 1) FROM companies;
SELECT assert_eq('user/memberships', count(*), 1) FROM memberships;
SELECT assert_eq('user/roles', count(*), 2) FROM roles;
SELECT assert_eq('user/role_permissions', count(*), 2) FROM role_permissions;
SELECT assert_eq('user/company_modules', count(*), 0) FROM company_modules;
SELECT assert_eq('user/audit_logs', count(*), 0) FROM audit_logs;
SELECT assert_denied('user/self-join other tenant',
    $q$INSERT INTO memberships (id, user_id, company_id, role_id, updated_at) VALUES (gen_random_uuid(), '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b0', '00000000-0000-0000-0000-0000000000b2', now())$q$);
COMMIT;

SELECT assert_eq('context is gone after commit', count(*), 0) FROM companies;

-- Tenant A context.
BEGIN;
SELECT set_config('app.current_tenant', '00000000-0000-0000-0000-0000000000a0', true);
SELECT assert_eq('tenant/companies', count(*), 1) FROM companies;
SELECT assert_eq('tenant/memberships', count(*), 1) FROM memberships;
SELECT assert_eq('tenant/roles', count(*), 2) FROM roles;
SELECT assert_eq('tenant/company_modules', count(*), 1) FROM company_modules;
SELECT assert_eq('tenant/audit_logs', count(*), 1) FROM audit_logs;
SELECT assert_eq('tenant/update own', affected('UPDATE company_modules SET enabled = false'), 1);
SELECT assert_eq('tenant/update other',
    affected($q$UPDATE company_modules SET enabled = true WHERE company_id = '00000000-0000-0000-0000-0000000000b0'$q$), 0);
SELECT assert_denied('tenant/insert for other',
    $q$INSERT INTO audit_logs (id, company_id, action, entity_type) VALUES (gen_random_uuid(), '00000000-0000-0000-0000-0000000000b0', 'x', 'x')$q$);
SELECT assert_denied('tenant/move row to other',
    $q$UPDATE company_modules SET company_id = '00000000-0000-0000-0000-0000000000b0', module_code = 'moved'$q$);
SELECT assert_denied('tenant/create system role',
    $q$INSERT INTO roles (id, code, name, updated_at) VALUES (gen_random_uuid(), 'evil', 'evil', now())$q$);
SELECT assert_denied('tenant/extend system role',
    $q$INSERT INTO role_permissions (role_id, permission_id) VALUES ('00000000-0000-0000-0000-0000000000c0', '00000000-0000-0000-0000-0000000000f0')$q$);
SELECT assert_denied('tenant/rewrite audit log', 'UPDATE audit_logs SET action = ''y''');
ROLLBACK;

-- Company creation flow: the new id is the tenant of the creating transaction.
BEGIN;
SELECT set_config('app.current_tenant', '00000000-0000-0000-0000-0000000000d0', true);
INSERT INTO companies (id, name, slug, updated_at)
    VALUES ('00000000-0000-0000-0000-0000000000d0', 'D', 'd', now()) RETURNING id;
INSERT INTO roles (id, company_id, code, name, updated_at)
    VALUES ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d0', 'owner-d', 'Owner', now()) RETURNING id;
INSERT INTO role_permissions (role_id, permission_id)
    VALUES ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000f0') RETURNING role_id;
INSERT INTO memberships (id, user_id, company_id, role_id, updated_at)
    VALUES (gen_random_uuid(), '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000d0', '00000000-0000-0000-0000-0000000000d2', now()) RETURNING id;
COMMIT;

BEGIN;
SELECT set_config('app.current_user', '00000000-0000-0000-0000-0000000000a1', true);
SELECT assert_eq('creator sees both companies', count(*), 2) FROM companies;
COMMIT;
BEGIN;
SELECT set_config('app.current_user', '00000000-0000-0000-0000-0000000000b1', true);
SELECT assert_eq('other user does not', count(*), 1) FROM companies;
COMMIT;

RESET ROLE;
SELECT 'RLS TESTS PASSED' AS result;
