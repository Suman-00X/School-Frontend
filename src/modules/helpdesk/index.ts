/* The helpdesk module's public API: the raiser's pieces the portal's PO-16 reuses (its pages: ./routes.ts) */
export { PORTAL_BASE, raiserApi } from "./shared/api/helpdesk";
export type { RaiserApi, RaiserTicket } from "./shared/api/helpdesk";
export { MyTicketsList } from "./shared/components/MyTicketsList";
export { RaiseTicketDrawer } from "./shared/components/RaiseTicketDrawer";
export { FaqBrowser } from "./shared/components/FaqViews";
export { RaiserTicketView } from "./shared/components/RaiserTicketView";
