import type { BookCandidate, BookProvider, BookSearch } from "./book-provider";
import { preferLanguage } from "./candidates";

const book = (
  fields: Partial<BookCandidate> & Pick<BookCandidate, "externalId" | "title" | "authors">,
) => ({
  source: "google_books" as const,
  subtitle: null,
  isbn13: null,
  pageCount: null,
  publishedYear: null,
  language: "es",
  publisher: null,
  genres: [],
  synopsis: null,
  coverUrl: null,
  ...fields,
});

/** A small, fixed catalogue: enough for tests, E2E and the demo, with no network and no quota. */
export const FAKE_CATALOGUE: readonly BookCandidate[] = [
  book({
    externalId: "fake-three-body-1",
    title: "El problema de los tres cuerpos",
    authors: ["Cixin Liu"],
    isbn13: "9788466659734",
    pageCount: 416,
    publishedYear: 2016,
    publisher: "Nova",
    genres: ["Ciencia ficción"],
    synopsis:
      "Durante la Revolución Cultural, un proyecto militar secreto envía señales al espacio.",
  }),
  book({
    externalId: "fake-three-body-2",
    title: "El bosque oscuro",
    authors: ["Cixin Liu"],
    isbn13: "9788490697993",
    pageCount: 709,
    publishedYear: 2017,
    publisher: "Nova",
    genres: ["Ciencia ficción"],
    synopsis: "La humanidad sabe que una flota alienígena llegará dentro de cuatro siglos.",
  }),
  book({
    externalId: "fake-blackwater-1",
    title: "Blackwater I. La riada",
    authors: ["Michael McDowell"],
    pageCount: 256,
    publishedYear: 2024,
    publisher: "Blackie Books",
    genres: ["Terror", "Novela gótica"],
  }),
  book({
    externalId: "fake-blackwater-2",
    title: "Blackwater II. El dique",
    authors: ["Michael McDowell"],
    pageCount: 256,
    publishedYear: 2024,
    publisher: "Blackie Books",
    genres: ["Terror", "Novela gótica"],
  }),
  book({
    externalId: "fake-cronica",
    title: "Crónica de una muerte anunciada",
    authors: ["Gabriel García Márquez"],
    pageCount: 144,
    publishedYear: 1981,
    genres: ["Novela"],
  }),
  book({
    externalId: "fake-frankenstein-en",
    title: "Frankenstein",
    authors: ["Mary Shelley"],
    language: "en",
    pageCount: 280,
    publishedYear: 1818,
    genres: ["Gothic fiction"],
  }),
  book({
    externalId: "fake-frankenstein-es",
    title: "Frankenstein o el moderno Prometeo",
    authors: ["Mary Shelley"],
    pageCount: 320,
    publishedYear: 1818,
    genres: ["Novela gótica"],
  }),
];

/** Lowercase, without accents, for matching what the user typed. */
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Searches `FAKE_CATALOGUE`: by ISBN, or by every word appearing in the title or the authors. */
export class FakeBookProvider implements BookProvider {
  readonly id = "fake";

  constructor(private readonly catalogue: readonly BookCandidate[] = FAKE_CATALOGUE) {}

  async search({ query, locale }: BookSearch): Promise<BookCandidate[]> {
    if (query.kind === "isbn") {
      return this.catalogue.filter((candidate) => candidate.isbn13 === query.isbn13);
    }
    const words = fold(query.text).split(" ");
    const matches = this.catalogue.filter((candidate) => {
      const haystack = fold(`${candidate.title} ${candidate.authors.join(" ")}`);
      return words.every((word) => haystack.includes(word));
    });
    return preferLanguage(matches, locale);
  }
}
