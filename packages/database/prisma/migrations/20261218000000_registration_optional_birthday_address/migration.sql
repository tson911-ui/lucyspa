-- Registration no longer asks for a date of birth or an address (Owner, 2026-10-30, fourth message of the day: "Bỏ trường ngày/tháng/năm sinh và địa chỉ khỏi bước đăng ký ... Điều chỉnh schema/API đăng ký ở mức tối thiểu").
-- This is the only schema change of that order and it only relaxes two things; no data is changed (every existing row keeps its birthday and address):
--   1. registration_intents.date_of_birth and .address may be NULL (an intent that did not carry them). The existing CHECKs still hold: a NULL term makes a CHECK unknown, which passes, and a value that is given is still checked.
--   2. customer_profiles: NULL used to mean exactly one thing, "erased with the account" (20261216000000). It now also means "never given". The guard therefore keys on users.deleted_at, not on NULL:
--        * a profile is never created for a deleted account; for a live one the birthday and address may be absent (INSERT);
--        * a deleted account's profile may be erased once (both NULL, by the deletion) and an erased profile is never written again (unchanged behaviour);
--        * a live account's value is never erased: a present birthday or address cannot be set to NULL except by the account's deletion (unchanged message), but an absent one may be filled in later.
--      `customer_profiles_erased_together` (both NULL or both set) stays: registration stores both absent, and a value is added or erased as a pair.
-- No path of the customer's own profile writes them (the profile service writes the name only; the birthday protects the birthday gift): adding them later is a separate decision, not built here.

ALTER TABLE "registration_intents"
  ALTER COLUMN "date_of_birth" DROP NOT NULL,
  ALTER COLUMN "address" DROP NOT NULL;

CREATE OR REPLACE FUNCTION lucy_guard_customer_profile_erasure() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  account_deleted boolean;
BEGIN
  SELECT (u.deleted_at IS NOT NULL) INTO account_deleted FROM users u WHERE u.id = NEW.user_id;
  IF TG_OP = 'INSERT' THEN
    IF COALESCE(account_deleted, false) THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'A deleted account has no profile to write';
    END IF;
  ELSIF COALESCE(account_deleted, false) THEN
    IF OLD.date_of_birth IS NULL AND (NEW.date_of_birth IS NOT NULL OR NEW.address IS NOT NULL) THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'An erased profile is never written again';
    END IF;
  ELSIF (NEW.date_of_birth IS NULL AND OLD.date_of_birth IS NOT NULL)
     OR (NEW.address IS NULL AND OLD.address IS NOT NULL) THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Only the profile of a deleted account is erased';
  END IF;
  RETURN NEW;
END;
$$;
