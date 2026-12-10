import { describe, expect, it } from "vitest";
import { formatPhone, telHref } from "@/common/utils/format";
import { changeValue } from "@/modules/inventory/shared/utils/format";
import { issueRefusal } from "@/modules/library/loans/utils/issueRefusal";
import { lostChargeOf } from "@/modules/library/loans/utils/lostCharge";
import type { BorrowerAccount } from "@/modules/library/shared/api/types";
import { stopTimeProblems } from "@/modules/transport/routes/utils/stopRows";

/* Client rules that mirror the server's in library, transport, hostel and inventory */

describe("inventory: value of a stock change", () => {
  it("is the stock value before minus after, so issued + remaining adds up (B16)", () => {
    /* 2.5 KG at 361 = 902.50; issuing 1.375 KG leaves 1.125 KG = 406.13 */
    expect(changeValue(2.5, -1.375, 361)).toBe(496.37);
    expect(changeValue(2.5, -1.375, 361) + 406.13).toBeCloseTo(902.5, 10);
    expect(changeValue(15, -2, 12.5)).toBe(25);
  });
});

describe("transport: stop times along the route (B20)", () => {
  const row = (pickupTime = "", dropTime = "") => ({ pickupTime, dropTime });

  it("flags a pickup before the stop ahead of it", () => {
    expect(stopTimeProblems([row("07:30"), row("07:00")])).toEqual({ "stops.1.pickupTime": expect.any(String) });
  });

  it("lets drops run back down the route or round it again, but in one direction", () => {
    expect(stopTimeProblems([row("07:00", "15:30"), row("07:10", "15:20"), row("07:20", "15:10")])).toEqual({});
    expect(stopTimeProblems([row("", "14:00"), row("", "14:10"), row("", "14:10")])).toEqual({});
    expect(Object.keys(stopTimeProblems([row("", "15:00"), row("", "15:10"), row("", "15:05")]))).toEqual([
      "stops.2.dropTime"
    ]);
  });

  it("skips stops without times", () => {
    expect(stopTimeProblems([row("07:00"), row(), row("07:30")])).toEqual({});
  });
});

describe("library: refusals before Issue (U19)", () => {
  const account = (over: Partial<BorrowerAccount> = {}) =>
    ({
      borrower: { id: "u1", name: "Asha Rao", role: "STUDENT", status: "ACTIVE" },
      canBorrow: true,
      blocks: [],
      refusals: [],
      ...over
    }) as unknown as BorrowerAccount;

  it("refuses a reference copy and an inactive account", () => {
    expect(issueRefusal(account(), "REFERENCE")).toMatch(/reference/i);
    expect(
      issueRefusal(account({ borrower: { id: "u1", name: "Asha Rao", role: "STUDENT", status: "SUSPENDED" } }), "BOOK")
    ).toBe("Asha Rao's account is suspended: it can't borrow");
  });

  it("refuses an item type the rules refuse, and an unknown copy only when every type is refused", () => {
    const atLimit = "Asha Rao already has 2 items on loan; the limit for students borrowing books is 2";
    const some = account({ refusals: [{ itemType: "BOOK", message: atLimit }] });
    expect(issueRefusal(some, "BOOK")).toBe(atLimit);
    expect(issueRefusal(some, "MEDIA")).toBeNull();
    expect(issueRefusal(some, null)).toBeNull();
    const all = account({
      refusals: (["BOOK", "PERIODICAL", "MEDIA"] as const).map(itemType => ({ itemType, message: atLimit }))
    });
    expect(issueRefusal(all, null)).toBe(atLimit);
  });

  it("leaves policy blocks to the override flow", () => {
    expect(issueRefusal(account({ canBorrow: false }), "BOOK")).toBeNull();
  });
});

describe("library: the lost charge shown before recording a loss (U20)", () => {
  const policy = { lostProcessingFee: 50, lostMinimumCharge: 250, lostIncludesLateFine: false };

  it("is price plus fee, never below the minimum", () => {
    expect(lostChargeOf(policy, 399.99, 0)).toEqual({ charge: 449.99, total: 449.99 });
    expect(lostChargeOf(policy, null, 30)).toEqual({ charge: 250, total: 250 });
  });

  it("adds the late fine when the policy does", () => {
    expect(lostChargeOf({ ...policy, lostIncludesLateFine: true }, 300, 12.5)).toEqual({ charge: 350, total: 362.5 });
  });
});

describe("phone numbers (U38)", () => {
  it("writes Indian mobiles one way, however they were typed", () => {
    expect(formatPhone("9886000068")).toBe("+91 98860 00068");
    expect(formatPhone("+91-98860 00068")).toBe("+91 98860 00068");
    expect(formatPhone("098860 00068")).toBe("+91 98860 00068");
    expect(formatPhone("9123456789")).toBe("+91 91234 56789");
  });

  it("leaves other numbers as typed, spacing tidied", () => {
    expect(formatPhone(" +91 80  1234 5678 ")).toBe("+91 80 1234 5678");
    expect(formatPhone(null)).toBe("");
    expect(telHref("+91 80 1234 5678")).toBe("tel:+918012345678");
  });

  it("dials every number in one international form", () => {
    expect(telHref("9123456780")).toBe("tel:+919123456780");
    expect(telHref("+91 98860 00003")).toBe("tel:+919886000003");
    expect(telHref("919886000003")).toBe("tel:+919886000003");
    expect(telHref("098860 00003")).toBe("tel:+919886000003");
    expect(telHref("080-4123 4568")).toBe("tel:+918041234568");
    expect(telHref("0044 20 7946 0000")).toBe("tel:+442079460000");
    expect(telHref("100")).toBe("tel:100");
  });
});
