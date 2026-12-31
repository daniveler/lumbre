"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { SearchBooksResult } from "../../actions/state";
import type { BookCandidate } from "../../integrations/book-provider";
import { parseBookQuery } from "../../integrations/query";

export type BookSearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; results: BookCandidate[] }
  | { status: "unavailable" };

const DEBOUNCE_MS = 400;

/**
 * Searches as the user types, once they pause. Only the latest search's answer is shown, however the answers
 * arrive. A failed request (offline, server error) reads as "unavailable", with a retry.
 */
export function useBookSearch(
  query: string,
  search: (input: string) => Promise<SearchBooksResult>,
): { state: BookSearchState; retry: () => void } {
  const [state, setState] = useState<BookSearchState>({ status: "idle" });
  const latest = useRef(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const id = ++latest.current;
    if (!parseBookQuery(query)) {
      return;
    }
    const timer = setTimeout(async () => {
      setState({ status: "loading" });
      let next: BookSearchState;
      try {
        const answer = await search(query);
        next =
          answer.status === "ok"
            ? { status: "done", results: answer.results }
            : answer.status === "invalid"
              ? { status: "idle" }
              : { status: "unavailable" };
      } catch {
        next = { status: "unavailable" };
      }
      if (id === latest.current) {
        setState(next);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, search, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  // Nothing to search (empty or too short): idle, whatever the last search answered.
  return { state: parseBookQuery(query) ? state : { status: "idle" }, retry };
}
