import { RATING_MAX, RATING_MIN, type ReadingOutcome } from "../db/constants";
import { collector, date, FieldError, longText, type Parsed, wholeNumber } from "./form-fields";

/**
 * What the reading forms on the book page (T-046) ask for:
 * - `start`: "Empezar a leer" / "Volver a leer", a start date.
 * - `finish`: "Terminar" the open reading: end date, stars, review.
 * - `abandon`: "Abandonar" the open reading: end date and review (an abandoned reading has no stars).
 * - `past`: "Añadir una lectura anterior", finished: optional start, end, stars, review.
 * - `editOpen`: the open reading's start and review (it is ended with "Terminar", not here).
 * - `editEnded`: an ended reading's dates, review, and stars when it was finished.
 */
export type ReadingFormKind = "start" | "finish" | "abandon" | "past" | "editOpen" | "editEnded";

export type ReadingInput = {
  startedOn: string | null;
  endedOn: string | null;
  rating: number | null;
  /** Markdown, encrypted when saved. */
  review: string | null;
};

export type ReadingField = keyof ReadingInput;

export const REVIEW_MAX = 20_000;

export function parseReadingForm(
  data: FormData,
  today: string,
  kind: ReadingFormKind,
  current: { startedOn?: string | null; outcome?: ReadingOutcome | null } = {},
): Parsed<ReadingInput, ReadingField> {
  const { errors, field, failed } = collector<ReadingField>();
  const endsOpen = kind === "finish" || kind === "abandon";
  const hasEnd = endsOpen || kind === "past" || kind === "editEnded";
  const takesStars = kind === "finish" || kind === "past" || current.outcome === "finished";

  const startedOn = endsOpen
    ? (current.startedOn ?? null)
    : field("startedOn", () => {
        const value = date(data, "startedOn", today);
        if (value === null && (kind === "start" || kind === "editOpen")) {
          throw new FieldError("required");
        }
        return value;
      });
  const endedOn = hasEnd
    ? field("endedOn", () => {
        const value = date(data, "endedOn", today);
        if (value === null) {
          throw new FieldError("required");
        }
        if (startedOn && value < startedOn) {
          throw new FieldError("beforeStart");
        }
        return value;
      })
    : null;
  const rating = takesStars
    ? field("rating", () => wholeNumber(data, "rating", RATING_MIN, RATING_MAX))
    : null;
  const review =
    kind === "start" ? null : field("review", () => longText(data, "review", REVIEW_MAX));

  if (failed()) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      startedOn: startedOn ?? null,
      endedOn: endedOn ?? null,
      rating: rating ?? null,
      review: review ?? null,
    },
  };
}
