import { describe, expect, it } from "vitest";

import { type CarouselState, carouselReducer, initialCarouselState } from "./carousel";

const at = (index: number): CarouselState => ({ ...initialCarouselState, index });

describe("carouselReducer", () => {
  it("advances to the next slide, leaving from the start side, and wraps around", () => {
    expect(carouselReducer(at(0), { type: "advance", count: 3 })).toEqual({
      index: 1,
      previous: 0,
      direction: "next",
      byUser: false,
    });
    expect(carouselReducer(at(2), { type: "advance", count: 3 })).toMatchObject({
      index: 0,
      previous: 2,
      direction: "next",
    });
  });

  it("goes to the slide the user picks, sliding in from the side it lies on", () => {
    expect(carouselReducer(at(0), { type: "go", to: 2, count: 3 })).toEqual({
      index: 2,
      previous: 0,
      direction: "next",
      byUser: true,
    });
    expect(carouselReducer(at(2), { type: "go", to: 0, count: 3 })).toMatchObject({
      index: 0,
      direction: "previous",
      byUser: true,
    });
  });

  it("ignores going to the current slide or to one that does not exist", () => {
    const state = at(1);
    expect(carouselReducer(state, { type: "go", to: 1, count: 3 })).toBe(state);
    expect(carouselReducer(state, { type: "go", to: 3, count: 3 })).toBe(state);
    expect(carouselReducer(state, { type: "go", to: -1, count: 3 })).toBe(state);
  });

  it("does not move with a single slide", () => {
    const state = at(0);
    expect(carouselReducer(state, { type: "advance", count: 1 })).toBe(state);
  });

  it("forgets the leaving slide once its animation ends", () => {
    const moving = carouselReducer(at(0), { type: "advance", count: 3 });
    expect(carouselReducer(moving, { type: "settled" })).toEqual({ ...moving, previous: null });
  });
});
