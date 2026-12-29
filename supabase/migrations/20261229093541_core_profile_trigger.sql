-- Custom migration (not generated from the Drizzle schema).
-- Creates a core.profiles row for every new auth user. The very first user becomes the admin
-- (bootstraps a fresh environment); everyone else joins as a regular user through an invitation.

CREATE FUNCTION "core"."handle_new_user"()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO "core"."profiles" ("user_id", "role")
  VALUES (
    NEW.id,
    CASE WHEN EXISTS (SELECT 1 FROM "core"."profiles") THEN 'user' ELSE 'admin' END::"core"."role"
  );
  RETURN NEW;
END;
$$;
--> statement-breakpoint
-- Only the auth trigger may call it; nobody can call it through the Data API.
REVOKE ALL ON FUNCTION "core"."handle_new_user"() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER "on_auth_user_created"
AFTER INSERT ON "auth"."users"
FOR EACH ROW EXECUTE FUNCTION "core"."handle_new_user"();
