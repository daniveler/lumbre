import { afterEach, describe, expect, it, vi } from "vitest";

import { type BookProvider, BookProviderError } from "./book-provider";
import { FallbackBookProvider } from "./fallback";
import { candidate } from "./test-helpers";

const request = { query: { kind: "text" as const, text: "bosque" }, locale: "es" as const };

function provider(id: string, answer: () => Promise<ReturnType<typeof candidate>[]>): BookProvider {
  return { id, search: vi.fn(answer) };
}

afterEach(() => vi.restoreAllMocks());

describe("FallbackBookProvider", () => {
  it("answers with the first provider that finds something, without asking the rest", async () => {
    const google = provider("google_books", async () => [candidate()]);
    const openLibrary = provider("open_library", async () => []);
    expect(await new FallbackBookProvider([google, openLibrary]).search(request)).toEqual([
      candidate(),
    ]);
    expect(openLibrary.search).not.toHaveBeenCalled();
  });

  it("asks the next provider when one finds nothing or fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const found = [candidate({ source: "open_library" })];
    const empty = provider("google_books", async () => []);
    const failing = provider("google_books", async () => {
      throw new BookProviderError("google_books", "HTTP 429");
    });
    const openLibrary = provider("open_library", async () => found);
    expect(await new FallbackBookProvider([empty, openLibrary]).search(request)).toEqual(found);
    expect(await new FallbackBookProvider([failing, openLibrary]).search(request)).toEqual(found);
    expect(console.error).toHaveBeenCalledWith(
      "Book search failed with google_books",
      expect.any(BookProviderError),
    );
  });

  it("answers no results when every provider answered with none", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = provider("google_books", async () => {
      throw new Error("down");
    });
    expect(
      await new FallbackBookProvider([failing, provider("open_library", async () => [])]).search(
        request,
      ),
    ).toEqual([]);
  });

  it("fails when every provider failed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = (id: string) =>
      provider(id, async () => {
        throw new Error("down");
      });
    await expect(
      new FallbackBookProvider([failing("google_books"), failing("open_library")]).search(request),
    ).rejects.toThrow(new BookProviderError("google_books+open_library", "every provider failed"));
  });
});
