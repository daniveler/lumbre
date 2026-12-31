import { describe, expect, it, vi } from "vitest";

import { COVER_MAX_BYTES } from "../domain/covers";
import { coverDownloadUrl, downloadCover } from "./cover-download";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

type Reply = {
  status?: number;
  body?: Uint8Array<ArrayBuffer> | string;
  headers?: Record<string, string>;
};

/** A `fetch` that answers each URL from `replies` and records the calls. */
function fetchFrom(replies: Record<string, Reply>) {
  return vi.fn(async (input: URL | RequestInfo, init?: RequestInit) => {
    const reply = replies[String(input)];
    if (!reply) {
      throw new Error(`unexpected request to ${String(input)}`);
    }
    expect(init?.redirect).toBe("manual");
    return new Response(reply.body ?? null, {
      status: reply.status ?? 200,
      headers: reply.headers,
    });
  });
}

describe("coverDownloadUrl", () => {
  it("asks Google for a larger image than the search results use", () => {
    expect(
      coverDownloadUrl(
        "https://books.google.com/books/content?id=x&printsec=frontcover&img=1&zoom=1&fife=w300-h450",
      ),
    ).toBe(
      "https://books.google.com/books/content?id=x&printsec=frontcover&img=1&zoom=1&fife=w600-h900",
    );
  });

  it("leaves other covers alone", () => {
    expect(coverDownloadUrl("https://covers.openlibrary.org/b/id/1-L.jpg")).toBe(
      "https://covers.openlibrary.org/b/id/1-L.jpg",
    );
  });
});

describe("downloadCover", () => {
  it("downloads a cover from a known host and reads its type from the bytes", async () => {
    const url = "https://covers.openlibrary.org/b/id/1-L.jpg";
    const fetch = fetchFrom({ [url]: { body: JPEG, headers: { "Content-Type": "text/plain" } } });
    expect(await downloadCover(url, { fetch })).toEqual({ bytes: JPEG, type: "image/jpeg" });
  });

  it("follows redirects only to known hosts", async () => {
    const start = "https://covers.openlibrary.org/b/id/1-L.jpg";
    const archive = "https://archive.org/download/x/1.jpg";
    const mirror = "https://ia800703.us.archive.org/x/1.jpg";
    const fetch = fetchFrom({
      [start]: { status: 302, headers: { Location: archive } },
      [archive]: { status: 302, headers: { Location: mirror } },
      [mirror]: { body: JPEG },
    });
    expect(await downloadCover(start, { fetch })).toMatchObject({ type: "image/jpeg" });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["http://books.google.com/books/content?id=x", "not HTTPS"],
    ["https://evil.example/cover.jpg", "unknown host"],
    ["https://books.google.com.evil.example/x.jpg", "a lookalike host"],
    ["https://127.0.0.1/x.jpg", "an IP address"],
    ["https://user:pw@books.google.com/x", "credentials"],
    ["https://books.google.com:8443/x", "another port"],
    ["not a url", "not a URL"],
  ])("refuses %s (%s) without fetching it", async (url) => {
    const fetch = fetchFrom({});
    expect(await downloadCover(url, { fetch })).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("refuses a redirect to an unknown host", async () => {
    const start = "https://covers.openlibrary.org/b/id/1-L.jpg";
    const fetch = fetchFrom({
      [start]: { status: 302, headers: { Location: "http://169.254.169.254/latest" } },
    });
    expect(await downloadCover(start, { fetch })).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("gives up after too many redirects", async () => {
    const a = "https://archive.org/a";
    const b = "https://archive.org/b";
    const fetch = fetchFrom({
      [a]: { status: 302, headers: { Location: b } },
      [b]: { status: 302, headers: { Location: a } },
    });
    expect(await downloadCover(a, { fetch })).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("refuses errors, non-images and covers over 2 MB", async () => {
    const url = "https://covers.openlibrary.org/b/id/1-L.jpg";
    expect(await downloadCover(url, { fetch: fetchFrom({ [url]: { status: 404 } }) })).toBeNull();
    expect(
      await downloadCover(url, { fetch: fetchFrom({ [url]: { body: "<html>" } }) }),
    ).toBeNull();
    const declaredHuge = { body: JPEG, headers: { "Content-Length": String(COVER_MAX_BYTES + 1) } };
    expect(await downloadCover(url, { fetch: fetchFrom({ [url]: declaredHuge }) })).toBeNull();
    const huge = new Uint8Array(COVER_MAX_BYTES + 1);
    huge.set(JPEG);
    expect(await downloadCover(url, { fetch: fetchFrom({ [url]: { body: huge } }) })).toBeNull();
  });

  it("answers null when the network fails", async () => {
    const fetch = vi.fn(async () => Promise.reject(new TypeError("fetch failed")));
    expect(
      await downloadCover("https://covers.openlibrary.org/b/id/1-L.jpg", { fetch }),
    ).toBeNull();
  });
});
