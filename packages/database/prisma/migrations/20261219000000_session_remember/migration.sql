-- "Ghi nhớ đăng nhập" (Owner, 2026-10-30): a customer sign-in may be remembered. A remembered session has its own, longer idle and absolute
-- lifetimes (AUTH_REMEMBER_IDLE_TTL_SECONDS / AUTH_REMEMBER_ABSOLUTE_TTL_SECONDS, validated by the API at startup); the flag is stored on the row so every
-- idle check and every rotation reads the session's own policy. Additive: the new column defaults to false, no existing row changes meaning.

ALTER TABLE "sessions" ADD COLUMN "remembered" BOOLEAN NOT NULL DEFAULT false;

-- Only a signed-in session can be remembered (an anonymous bootstrap session never is).
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_remembered_authenticated" CHECK (NOT "remembered" OR "kind" = 'AUTHENTICATED');

-- The flag is part of the session's authority: like the expiry it is immutable, a change needs a new row (the guard of the phase 1 migration, with one more column).
CREATE OR REPLACE FUNCTION lucy_guard_session() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.id, NEW.token_hash, NEW.kind, NEW.user_id, NEW.credential_version, NEW.authz_version,
      NEW.csrf_key_version, NEW.created_at, NEW.absolute_expires_at, NEW.reauthenticated_at, NEW.remembered)
    IS DISTINCT FROM (OLD.id, OLD.token_hash, OLD.kind, OLD.user_id, OLD.credential_version, OLD.authz_version,
      OLD.csrf_key_version, OLD.created_at, OLD.absolute_expires_at, OLD.reauthenticated_at, OLD.remembered)
    OR NEW.last_activity_at < OLD.last_activity_at
    OR (OLD.revoked_at IS NOT NULL AND NEW.revoked_at IS DISTINCT FROM OLD.revoked_at) THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Session rotation requires a new row; session authority and revocation are immutable';
  END IF;
  RETURN NEW;
END;
$$;
