import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

import {
  DEFAULT_PREVIEW_INTERVAL_S,
  PREVIEW_INTERVAL_MAX_S,
  PREVIEW_INTERVAL_MIN_S,
  type Role,
  roles,
  type Theme,
  themes,
} from "./constants";

/**
 * `core` schema: data shared by the whole dashboard (users' profiles, which apps they use, invitations).
 * Modules never import these tables directly; they receive the user id from the session (ADR 0006).
 *
 * RLS is enabled on every table with no policies, so the Supabase Data API cannot read or write them.
 * The app reaches them only from the server through Drizzle (ADR 0003, ADR 0004).
 */
export const core = pgSchema("core");

export {
  DEFAULT_PREVIEW_INTERVAL_S,
  PREVIEW_INTERVAL_MAX_S,
  PREVIEW_INTERVAL_MIN_S,
  type Role,
  roles,
  type Theme,
  themes,
};

export const roleEnum = core.enum("role", roles);
export const themeEnum = core.enum("theme", themes);

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** One row per auth user, created by a trigger on `auth.users` (see the custom migration). */
export const profiles = core
  .table(
    "profiles",
    {
      userId: uuid()
        .primaryKey()
        .references(() => authUsers.id, { onDelete: "cascade" }),
      role: roleEnum().notNull().default("user"),
      locale: text().notNull().default("es"),
      theme: themeEnum().notNull().default("system"),
      /** Visual style (design-token set), e.g. "amber". See ADR 0009. */
      style: text().notNull().default("amber"),
      previewIntervalS: integer().notNull().default(DEFAULT_PREVIEW_INTERVAL_S),
      /** Home (T-038): feature the last app opened ("Destacar la última app que has abierto"). */
      featureLastOpened: boolean().notNull().default(true),
      /** Home (T-038): the app to feature when the switch is off or the last app cannot be used. */
      featuredModuleId: text(),
      /** The last app whose pages the user opened, on any device. */
      lastOpenedModuleId: text(),
      ...timestamps,
    },
    (t) => [
      check(
        "profiles_preview_interval_s_range",
        sql`${t.previewIntervalS} between ${sql.raw(String(PREVIEW_INTERVAL_MIN_S))} and ${sql.raw(String(PREVIEW_INTERVAL_MAX_S))}`,
      ),
    ],
  )
  .enableRLS();

/** Apps a user has enabled, and their order on the home page and in the sidebar. */
export const userModules = core
  .table(
    "user_modules",
    {
      userId: uuid()
        .notNull()
        .references(() => authUsers.id, { onDelete: "cascade" }),
      moduleId: text().notNull(),
      enabled: boolean().notNull().default(true),
      position: integer().notNull().default(0),
      ...timestamps,
    },
    (t) => [primaryKey({ columns: [t.userId, t.moduleId] })],
  )
  .enableRLS();

/** Invitations sent by an admin. Public sign-up is disabled (ADR 0007). */
export const invitations = core
  .table(
    "invitations",
    {
      id: uuid().primaryKey().defaultRandom(),
      email: text().notNull(),
      invitedBy: uuid().references(() => authUsers.id, { onDelete: "set null" }),
      createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
      expiresAt: timestamp({ withTimezone: true }).notNull(),
      usedAt: timestamp({ withTimezone: true }),
    },
    (t) => [
      index("invitations_email_idx").on(sql`lower(${t.email})`),
      // At most one pending invitation per email address.
      uniqueIndex("invitations_pending_email_uq")
        .on(sql`lower(${t.email})`)
        .where(sql`${t.usedAt} is null`),
    ],
  )
  .enableRLS();
