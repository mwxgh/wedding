import { ChevronDownIcon } from 'lucide-react';

/** `guestInfo` text as questions: blocks split by a blank line, first line = question. */
export function parseGuestInfo(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((block) => {
      const [question = '', ...answer] = block.trim().split('\n');
      return { question: question.trim(), answer: answer.join('\n').trim() };
    })
    .filter((qa) => qa.question);
}

/** Practical answers for guests (dress code, parking, children…), one fold each. */
export function GuestInfo({ text }: { text: string }) {
  const items = parseGuestInfo(text);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3">
      {items.map((qa, i) => (
        <details
          key={i}
          // the first answer is open, so guests see what the list is for
          open={i === 0}
          className={`group rounded-2xl border border-primary/15 bg-card
          shadow-[0_18px_40px_-30px_rgb(154_27_30/0.35)]`}
        >
          <summary
            className={`flex cursor-pointer list-none items-center gap-4
            rounded-2xl px-6 py-5 font-serif text-xl outline-offset-4
            sm:text-2xl [&::-webkit-details-marker]:hidden`}
          >
            <span className="flex-1">{qa.question}</span>
            <ChevronDownIcon
              aria-hidden
              className={`size-5 shrink-0 text-primary transition-transform
              group-open:rotate-180 motion-reduce:transition-none`}
            />
          </summary>
          {qa.answer && (
            <p className="px-6 pb-6 whitespace-pre-line text-muted-foreground">
              {qa.answer}
            </p>
          )}
        </details>
      ))}
    </div>
  );
}
