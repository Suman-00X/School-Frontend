/* AUD-141: an anonymous ticket stores no raiser; the device keeps its follow-up code and sends
   it on the raiser's ticket calls only */
import { describe, expect, it } from "vitest";
import { api, sessionStore } from "@/common/api";
import { raiserApi, PORTAL_BASE } from "@/modules/helpdesk/shared/api/helpdesk";
import { followUpCodeOf } from "@/modules/helpdesk/shared/api/followUp";
import { http, list, ok, server, url } from "../setup/server";
import { person, signInAs } from "../setup/render";

const CODE = "A".repeat(20) + "b".repeat(20) + "_-9";
const rapi = raiserApi(PORTAL_BASE);

describe("helpdesk follow-up codes", () => {
  it("keeps the code of an anonymous raise and sends it on the raiser's ticket calls", async () => {
    signInAs(person("PARENT"));
    server.use(
      http.post(url("/me/helpdesk/tickets"), () => ok({ id: "ticket-1", ticketNumber: "HD-0001", reporterToken: CODE }))
    );
    await rapi.raise({ categoryId: "c1", type: "COMPLAINT", subject: "S", description: "D", isAnonymous: true });
    expect(followUpCodeOf("ticket-1")).toBe(CODE);

    /* Stored under a key that is not the person's id, and kept at sign-out */
    const keys = Object.keys(localStorage).filter(k => k.startsWith("school.helpdeskFollowUp."));
    expect(keys).toHaveLength(1);
    expect(keys[0]).not.toContain("user-parent");

    const seen: Record<string, string | null> = {};
    server.use(
      http.get(url("/me/helpdesk/tickets"), ({ request }) => {
        seen.list = request.headers.get("x-helpdesk-follow-up");
        return list([]);
      }),
      http.get(url("/me/helpdesk/categories"), ({ request }) => {
        seen.categories = request.headers.get("x-helpdesk-follow-up");
        return ok([]);
      })
    );
    await api.get(rapi.ticketsPath);
    await api.get(rapi.categoriesPath);
    expect(seen.list).toBe(CODE);
    expect(seen.categories).toBeNull();

    sessionStore.forgetDevice();
    expect(Object.keys(localStorage).filter(k => k.startsWith("school.helpdeskFollowUp."))).toHaveLength(1);
    /* Another person on this device holds none of them */
    signInAs(person("STUDENT"));
    expect(followUpCodeOf("ticket-1")).toBeNull();
  });
});
