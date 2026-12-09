/* U2: which header tabs fit in the row; the rest go under More, the active one always stays */
import { describe, expect, it } from "vitest";
import { fitTabs } from "@/common/layout/fitTabs";

const w = (n: number, width = 100) => Array.from({ length: n }, () => width);

describe("fitTabs", () => {
  it("shows every tab when they fit, or when nothing was measured", () => {
    expect(fitTabs(w(4), 4, 80, 412, 0)).toEqual([0, 1, 2, 3]);
    expect(fitTabs(w(9), 4, 80, 0, 5)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("keeps the first tabs that fit beside More", () => {
    /* 1000 px for 12 tabs: 100 + 4 each, More 80 -> 8 tabs */
    expect(fitTabs(w(12), 4, 80, 1000, 0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the active tab in the row when it is past the ones that fit", () => {
    expect(fitTabs(w(12), 4, 80, 1000, 10)).toEqual([0, 1, 2, 3, 4, 5, 6, 10]);
  });

  it("shows at least the active tab, however narrow the row", () => {
    expect(fitTabs(w(5, 300), 4, 80, 200, 3)).toEqual([3]);
  });

  it("stops at the first tab that doesn't fit, so the order stays as it is", () => {
    expect(fitTabs([100, 400, 50, 50], 0, 80, 400, 0)).toEqual([0]);
  });
});
