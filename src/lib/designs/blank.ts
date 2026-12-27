import type { Look } from "./kit";

/** No design at all: people place everything by hand, on slides or on a profile grid. */
export const blank: Look = {
  id: "blank",
  name: "From scratch",
  mood: "Empty slides. You place everything.",
  palette: "newsstand",
  backdrop: "plain",
  film: "kodak_portra_400",
  fonts: ["tight", "tight-medium"],
  frame: "none",
  titles: [""],
  remarks: [],
};
/** Enough to see that a picture can go on from slide to slide. */
export const BLANK_SLIDES = 3;
