import { expect, test } from "@playwright/test";
import type postgres from "postgres";

import { withLocalDb } from "./support/local-db";
import { createTestUser, deleteTestUser, type TestUser } from "./support/test-users";

// Invariants of the database itself, checked on the migrated local stack (no browser needed).

/** Every schema that holds app data: `core` and one per module (ADR 0001). */
const APP_SCHEMAS = ["core", "reading"];

test("every app table has RLS on and no policies, so the Data API cannot reach it", async () => {
  const tables = await withLocalDb(
    (sql) => sql<{ schema: string; name: string; rls: boolean; policies: number }[]>`
      select n.nspname as schema, c.relname as name, c.relrowsecurity as rls,
             (select count(*)::int from pg_policy p where p.polrelid = c.oid) as policies
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind = 'r' and n.nspname = any(${APP_SCHEMAS})
      order by 1, 2
    `,
  );
  expect(tables.map(({ schema, name }) => `${schema}.${name}`)).toEqual(
    expect.arrayContaining([
      "reading.books",
      "reading.readings",
      "reading.quotes",
      "reading.settings",
    ]),
  );
  for (const table of tables) {
    expect(table, `${table.schema}.${table.name}`).toMatchObject({ rls: true, policies: 0 });
  }
});

test.describe("reading schema", () => {
  let owner: TestUser;
  let other: TestUser;

  test.beforeAll(async () => {
    [owner, other] = await Promise.all([createTestUser(), createTestUser()]);
  });

  test.afterAll(async () => {
    await Promise.all([deleteTestUser(owner), deleteTestUser(other)]);
  });

  /** Runs `run` in a transaction that is always rolled back, so each check starts clean. */
  async function attempt(
    run: (sql: postgres.TransactionSql) => Promise<unknown>,
  ): Promise<string | null> {
    return withLocalDb(async (sql) => {
      try {
        await sql.begin(async (tx) => {
          await run(tx);
          throw new Error("rollback");
        });
        return null;
      } catch (error) {
        const message = (error as Error).message;
        return message === "rollback"
          ? null
          : ((error as { constraint_name?: string }).constraint_name ?? message);
      }
    });
  }

  async function addBook(
    tx: postgres.TransactionSql,
    userId: string,
    extra: Record<string, unknown> = {},
  ) {
    const [book] = await tx<{ id: string }[]>`
      insert into reading.books ${tx({ user_id: userId, title: "El bosque oscuro", authors: ["Cixin Liu"], source: "manual", ...extra })}
      returning id
    `;
    return book!.id;
  }

  test("accepts a book with an open reading, a finished re-read and a quote", async () => {
    const failure = await attempt(async (tx) => {
      const bookId = await addBook(tx, owner.id, { isbn13: "9788466659442", series_number: 2 });
      await tx`insert into reading.readings (user_id, book_id, started_on, ended_on, outcome, rating)
               values (${owner.id}, ${bookId}, '2026-01-02', '2026-01-20', 'finished', 5)`;
      await tx`insert into reading.readings (user_id, book_id, started_on) values (${owner.id}, ${bookId}, '2026-12-01')`;
      await tx`insert into reading.quotes (user_id, book_id, text_enc, page) values (${owner.id}, ${bookId}, 'v1:…', 487)`;
    });
    expect(failure).toBeNull();
  });

  test("refuses a reading or a quote attached to another user's book", async () => {
    expect(
      await attempt(async (tx) => {
        const bookId = await addBook(tx, owner.id);
        await tx`insert into reading.readings (user_id, book_id, started_on) values (${other.id}, ${bookId}, '2026-12-01')`;
      }),
    ).toBe("readings_book_fk");
    expect(
      await attempt(async (tx) => {
        const bookId = await addBook(tx, owner.id);
        await tx`insert into reading.quotes (user_id, book_id, text_enc) values (${other.id}, ${bookId}, 'v1:…')`;
      }),
    ).toBe("quotes_book_fk");
  });

  test("allows one open reading per book", async () => {
    expect(
      await attempt(async (tx) => {
        const bookId = await addBook(tx, owner.id);
        await tx`insert into reading.readings (user_id, book_id, started_on) values (${owner.id}, ${bookId}, '2026-12-01')`;
        await tx`insert into reading.readings (user_id, book_id, started_on) values (${owner.id}, ${bookId}, '2026-12-02')`;
      }),
    ).toBe("readings_one_open_per_book_uq");
  });

  for (const [name, values, constraint] of [
    [
      "an end without an outcome",
      { started_on: "2026-01-01", ended_on: "2026-01-02" },
      "readings_outcome_iff_ended",
    ],
    ["an open reading without a start", {}, "readings_open_has_start"],
    [
      "an end before the start",
      { started_on: "2026-02-01", ended_on: "2026-01-01", outcome: "finished" },
      "readings_dates_in_order",
    ],
    [
      "a rating of 6",
      { started_on: "2026-01-01", ended_on: "2026-01-02", outcome: "finished", rating: 6 },
      "readings_rating_range",
    ],
    [
      "a rating on an abandoned reading",
      { started_on: "2026-01-01", ended_on: "2026-01-02", outcome: "abandoned", rating: 3 },
      "readings_rating_when_finished",
    ],
  ] as const) {
    test(`refuses ${name}`, async () => {
      expect(
        await attempt(async (tx) => {
          const bookId = await addBook(tx, owner.id);
          await tx`insert into reading.readings ${tx({ user_id: owner.id, book_id: bookId, ...values })}`;
        }),
      ).toBe(constraint);
    });
  }

  for (const [name, extra, constraint] of [
    ["a blank title", { title: "  " }, "books_title_not_blank"],
    ["a book without authors", { authors: [] }, "books_has_author"],
    ["an ISBN that is not 13 digits", { isbn13: "84-666-5944-2" }, "books_isbn13_format"],
  ] as const) {
    test(`refuses ${name}`, async () => {
      expect(await attempt((tx) => addBook(tx, owner.id, extra))).toBe(constraint);
    });
  }

  test("refuses the same ISBN twice in one library, but not in two", async () => {
    expect(
      await attempt(async (tx) => {
        await addBook(tx, owner.id, { isbn13: "9788466659442" });
        await addBook(tx, other.id, { isbn13: "9788466659442" });
      }),
    ).toBeNull();
    expect(
      await attempt(async (tx) => {
        await addBook(tx, owner.id, { isbn13: "9788466659442" });
        await addBook(tx, owner.id, { isbn13: "9788466659442" });
      }),
    ).toBe("books_user_isbn13_uq");
  });

  test("keeps the abandoned threshold between 1 and 24 months, 6 by default", async () => {
    expect(
      await attempt(async (tx) => {
        const [row] = await tx<{ months: number }[]>`
          insert into reading.settings (user_id) values (${owner.id}) returning abandoned_after_months as months
        `;
        expect(row!.months).toBe(6);
      }),
    ).toBeNull();
    expect(
      await attempt(
        (tx) =>
          tx`insert into reading.settings (user_id, abandoned_after_months) values (${owner.id}, 25)`,
      ),
    ).toBe("settings_abandoned_after_months_range");
  });
});
