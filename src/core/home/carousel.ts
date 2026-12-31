/** State of a preview carousel: which slide shows, which one is leaving and from which side (T-036). */
export type CarouselState = {
  index: number;
  /** The slide that is sliding out, until its animation ends. */
  previous: number | null;
  /** `next`: the new slide comes in from the end side (right in a left-to-right page); `previous`: the other. */
  direction: "next" | "previous";
  /** Whether the user picked the slide (announced to screen readers), or it rotated by itself (not announced). */
  byUser: boolean;
};

export type CarouselAction =
  | { type: "advance"; count: number }
  | { type: "go"; to: number; count: number }
  | { type: "settled" };

export const initialCarouselState: CarouselState = {
  index: 0,
  previous: null,
  direction: "next",
  byUser: false,
};

export function carouselReducer(state: CarouselState, action: CarouselAction): CarouselState {
  switch (action.type) {
    case "advance":
      if (action.count < 2) {
        return state;
      }
      return {
        index: (state.index + 1) % action.count,
        previous: state.index,
        direction: "next",
        byUser: false,
      };
    case "go":
      if (action.to === state.index || action.to < 0 || action.to >= action.count) {
        return state;
      }
      return {
        index: action.to,
        previous: state.index,
        direction: action.to > state.index ? "next" : "previous",
        byUser: true,
      };
    case "settled":
      return { ...state, previous: null };
  }
}
