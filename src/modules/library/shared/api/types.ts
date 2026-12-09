import type { ApiBody, Schemas } from "@/common/api/contract";

/* Shapes returned by /api/v1/library (typed from the backend's services and checked against the demo API) */

export type ItemType = "BOOK" | "REFERENCE" | "PERIODICAL" | "MEDIA";
export type LoanableItemType = Exclude<ItemType, "REFERENCE">;
export type CopyStatus = "AVAILABLE" | "ISSUED" | "ON_HOLD" | "LOST" | "DAMAGED" | "WITHDRAWN" | "MISSING";
export type ManualCopyStatus = "AVAILABLE" | "LOST" | "DAMAGED" | "WITHDRAWN" | "MISSING";
export type LoanStatus = "ISSUED" | "RETURNED" | "LOST";
export type ReturnCondition = "OK" | "DAMAGED" | "LOST";
export type FineMethod = "CASH" | "UPI" | "CARD" | "LIBRARY_CREDIT";
export type HoldStatus = "WAITING" | "READY" | "FULFILLED" | "CANCELLED" | "EXPIRED";
export type FineDayBasis = "ACADEMIC_DAYS" | "CALENDAR_DAYS";
export type StockCheckStatus = "OPEN" | "CLOSED";
export type ScanResult = "FOUND" | "UNEXPECTED" | "UNKNOWN";

/* GET /library/policy */
export type LibraryPolicy = Schemas["LibraryPolicy"];

/* GET /library/circulation-rules */
export type CirculationRule = Schemas["CirculationRule"];

/* GET /library/closures */
export type Closure = Schemas["LibraryClosure"];

export type CopyCounts = Schemas["LibraryCopyCounts"];

/* GET /library/books (staff view) */
export type Book = Schemas["LibraryBook"];

/* POST /library/books; BookChanges is the PATCH body */
export type BookInput = ApiBody<"/library/books", "post">;
export type BookChanges = ApiBody<"/library/books/{bookId}", "patch">;

export type Availability = Schemas["CatalogueEntry"]["availability"];

/* GET /library/catalogue (browse view: no prices, sources or notes) */
export type CatalogueEntry = Schemas["CatalogueEntry"] & { copies?: Schemas["CatalogueEntryDetail"]["copies"] };

/* GET /library/copies, /library/books/:bookId/copies */
export type Copy = Schemas["LibraryCopy"] & { book?: Schemas["LibraryCopyWithBook"]["book"] };

/* Loans, fines and borrower accounts: types generated from the API's OpenAPI document */

/* GET /library/loans rows */
export type Loan = Schemas["LibraryLoan"];
/* GET /library/loans/:loanId and every circulation action: with its payments and waivers */
export type LoanDetail = Schemas["LibraryLoanDetail"];
/* POST …/recovery: the loan and what finding the copy changed */
export type LoanRecovery = Schemas["LibraryLoanRecovery"];
export type BorrowerRef = Loan["borrower"];
export type FinePayment = Schemas["LibraryFinePayment"];
export type FineWaiver = Schemas["LibraryFineWaiver"];
export type Block = Schemas["LibraryBorrowerBlock"];
/* GET /library/borrowers/:userId/account (and /library/my-fines, one per borrower) */
export type BorrowerAccount = Schemas["LibraryAccount"];

/* GET /library/holds */
export type Hold = Schemas["LibraryHold"];

export type StockCheckSummary = Schemas["StockCheckSummary"];

/* GET /library/stock-checks */
export type StockCheck = Schemas["StockCheck"] & { summary?: Schemas["StockCheckSummary"] };

export type ScanOutcome = Schemas["StockCheckScanResult"]["results"][number];

/* GET …/missing */
export type MissingCopy = Schemas["StockCheckMissingCopy"];

/* GET …/unexpected */
export type UnexpectedScan = Schemas["StockCheckScan"];
