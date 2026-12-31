import {
  type BookCandidate,
  type BookProvider,
  BookProviderError,
  type BookSearch,
} from "./book-provider";

/**
 * Tries each provider in order and answers with the first one that finds something. A provider that fails is
 * logged and skipped; if every provider fails, the search fails.
 */
export class FallbackBookProvider implements BookProvider {
  readonly id: string;

  constructor(private readonly providers: readonly BookProvider[]) {
    if (providers.length === 0) {
      throw new Error("FallbackBookProvider needs at least one provider");
    }
    this.id = providers.map(({ id }) => id).join("+");
  }

  async search(request: BookSearch): Promise<BookCandidate[]> {
    let answered = false;
    for (const provider of this.providers) {
      try {
        const results = await provider.search(request);
        answered = true;
        if (results.length > 0) {
          return results;
        }
      } catch (cause) {
        // No query text in logs: it is user input.
        console.error(`Book search failed with ${provider.id}`, cause);
      }
    }
    if (!answered) {
      throw new BookProviderError(this.id, "every provider failed");
    }
    return [];
  }
}
