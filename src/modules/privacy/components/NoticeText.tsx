import { Fragment } from "react";
import "../privacy.css";

/* A notice as the school wrote it: plain text, blank lines between paragraphs; a line on its
   own before a paragraph reads as its heading */
export function NoticeText({ body }: { body: string }) {
  const blocks = body
    .split(/\n\s*\n/)
    .map(block => block.trim())
    .filter(Boolean);
  return (
    <div className="privacy-notice-text">
      {blocks.map((block, i) => {
        const [first, ...rest] = block.split("\n");
        const heading = rest.length > 0 && first.length < 60 && !/[.:]$/.test(first);
        return (
          <Fragment key={i}>
            {heading && <h3>{first}</h3>}
            {(heading ? rest : [first, ...rest]).map((line, j) => (
              <p key={j}>{line}</p>
            ))}
          </Fragment>
        );
      })}
    </div>
  );
}
