import { useState } from "react";
import { BookOpen, ChevronDown, ThumbsDown, ThumbsUp } from "lucide-react";
import { useApiGet, useApiMutation, useDebounce } from "@/common/hooks";
import { Button, Card, EmptyState, ErrorState, SearchInput, SkeletonBlock, useToast } from "@/common/ui";
import type { RaiserApi, ReaderFaq } from "../api/helpdesk";
import "./helpdesk.css";

/* The FAQs a person reads (HD-08, PO-16) and the raise drawer's "check these articles first":
   published FAQs for their group, from {base}/faqs. Answers are plain text, shown as written. */

/* One article: the question opens its answer, with "Was this helpful?" (the person's answer
   shows; they can change it) */
export function FaqArticle({
  faq,
  rapi,
  open,
  onToggle
}: {
  faq: ReaderFaq;
  rapi: RaiserApi;
  open: boolean;
  onToggle: () => void;
}) {
  const toast = useToast();
  const vote = useApiMutation(rapi.vote, { invalidate: [rapi.faqsPath] });
  const answer = (helpful: boolean) =>
    vote.mutate(
      { id: faq.id, helpful },
      { onSuccess: res => toast.success(res.message), onError: e => toast.error(e) }
    );
  const mine = vote.isPending ? vote.variables?.helpful : faq.myVote;

  return (
    <div className={`hd-faq${open ? " is-open" : ""}`}>
      <button type="button" className="hd-faq-q" aria-expanded={open} onClick={onToggle}>
        <span>{faq.question}</span>
        <ChevronDown aria-hidden />
      </button>
      {open && (
        <div className="hd-faq-a">
          <p className="hd-faq-text">{faq.answer}</p>
          <div className="row" style={{ gap: 8 }}>
            <span className="small muted">Was this helpful?</span>
            <Button
              size="sm"
              variant={mine === true ? "primary" : "ghost"}
              icon={<ThumbsUp />}
              aria-pressed={mine === true}
              disabled={vote.isPending}
              onClick={() => answer(true)}
            >
              Yes
            </Button>
            <Button
              size="sm"
              variant={mine === false ? "primary" : "ghost"}
              icon={<ThumbsDown />}
              aria-pressed={mine === false}
              disabled={vote.isPending}
              onClick={() => answer(false)}
            >
              No
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* Articles grouped by their category ("General" for those without one), in the school's order */
const groupsOf = (faqs: ReaderFaq[]) => {
  const groups = new Map<string, { name: string; faqs: ReaderFaq[] }>();
  for (const faq of faqs) {
    const key = faq.category?.id ?? "";
    if (!groups.has(key)) groups.set(key, { name: faq.category?.name ?? "General", faqs: [] });
    groups.get(key)!.faqs.push(faq);
  }
  return [...groups.values()];
};

/* HD-08 / PO-16 · The FAQs: a search, then the articles by category; a search lists the best
   matches first instead */
export function FaqBrowser({ rapi, emptyAction }: { rapi: RaiserApi; emptyAction?: React.ReactNode }) {
  const [search, setSearch] = useState("");
  const q = useDebounce(search.trim());
  const list = useApiGet<ReaderFaq[]>(rapi.faqsPath, { q: q || undefined });
  const [openId, setOpenId] = useState<string | null>(null);
  const toggle = (id: string) => setOpenId(openId === id ? null : id);
  const faqs = list.data ?? [];

  return (
    <div className="stack">
      <div style={{ maxWidth: 420 }}>
        <SearchInput
          placeholder="Search the FAQs"
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Search the FAQs"
        />
      </div>
      {list.error ? (
        <Card>
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        </Card>
      ) : !list.data ? (
        <Card>
          <SkeletonBlock lines={6} />
        </Card>
      ) : !faqs.length ? (
        <Card>
          <EmptyState
            icon={<BookOpen />}
            title={q ? "No FAQ matches your search" : "No FAQs yet"}
            message={
              q
                ? "Try other words, or raise a ticket and the school will answer."
                : "Raise a ticket and the school will answer."
            }
            actions={emptyAction}
          />
        </Card>
      ) : q ? (
        <Card title={`${faqs.length} article${faqs.length === 1 ? "" : "s"} match`}>
          <div className="hd-faqs">
            {faqs.map(f => (
              <FaqArticle key={f.id} faq={f} rapi={rapi} open={openId === f.id} onToggle={() => toggle(f.id)} />
            ))}
          </div>
        </Card>
      ) : (
        groupsOf(faqs).map(group => (
          <Card key={group.name} title={group.name}>
            <div className="hd-faqs">
              {group.faqs.map(f => (
                <FaqArticle key={f.id} faq={f} rapi={rapi} open={openId === f.id} onToggle={() => toggle(f.id)} />
              ))}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

/* The raise drawer's suggestions (the usual helpdesk "check these articles first", see useFaqSuggestions).
   Placed last in the form, so it grows without moving the fields. */
export function FaqSuggestions({ rapi, faqs }: { rapi: RaiserApi; faqs: ReaderFaq[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (!faqs.length) return null;
  return (
    <div className="hd-suggest">
      <div className="stack-sm">
        <strong>Check these articles first</strong>
        <span className="small muted">Found your answer? You don't need to raise a ticket.</span>
      </div>
      <div className="hd-faqs">
        {faqs.map(f => (
          <FaqArticle
            key={f.id}
            faq={f}
            rapi={rapi}
            open={openId === f.id}
            onToggle={() => setOpenId(openId === f.id ? null : f.id)}
          />
        ))}
      </div>
    </div>
  );
}
