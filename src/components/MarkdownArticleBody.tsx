import {
  parseArticleBlocks,
  parseInlineMarkdown,
  type InlineSegment,
} from '../shared/markdown';

interface MarkdownArticleBodyProps {
  content: string;
}

function InlineText({ text }: { text: string }) {
  const segments: InlineSegment[] = parseInlineMarkdown(text);
  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.type === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-[#090C14]">
              {seg.text}
            </strong>
          );
        }
        if (seg.type === 'italic') {
          return (
            <em key={idx} className="italic">
              {seg.text}
            </em>
          );
        }
        if (seg.type === 'code') {
          return (
            <code
              key={idx}
              className="border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[0.85em] text-[#090C14]"
            >
              {seg.text}
            </code>
          );
        }
        if (seg.type === 'link') {
          const isExternal = seg.href.startsWith('http');
          return (
            <a
              key={idx}
              href={seg.href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="font-medium text-[#074FA9] underline decoration-[#074FA9]/40 underline-offset-4 hover:decoration-[#074FA9]"
            >
              {seg.text}
            </a>
          );
        }
        return <span key={idx}>{seg.text}</span>;
      })}
    </>
  );
}

export function MarkdownArticleBody({ content }: MarkdownArticleBodyProps) {
  const blocks = parseArticleBlocks(content);
  let firstParagraphRendered = false;

  return (
    <div className="space-y-6 text-[16.5px] leading-[1.78] text-[#1E2430]">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h2
                key={index}
                id={block.id}
                className="pt-6 font-serif text-[1.75rem] sm:text-3xl font-semibold leading-tight tracking-tight text-[#090C14] scroll-mt-24 border-b border-slate-200 pb-2.5"
              >
                <InlineText text={block.text} />
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h2
                key={index}
                id={block.id}
                className="pt-4 font-serif text-2xl font-semibold tracking-tight text-[#090C14] scroll-mt-24"
              >
                <InlineText text={block.text} />
              </h2>
            );
          }
          if (block.level === 3) {
            return (
              <h3
                key={index}
                id={block.id}
                className="pt-2 font-serif text-xl font-semibold text-[#090C14] scroll-mt-24"
              >
                <InlineText text={block.text} />
              </h3>
            );
          }
          return (
            <h4
              key={index}
              id={block.id}
              className="pt-2 font-sans text-sm font-semibold uppercase tracking-[0.12em] text-[#074FA9] scroll-mt-24"
            >
              <InlineText text={block.text} />
            </h4>
          );
        }

        if (block.type === 'image') {
          return (
            <figure
              key={index}
              className="my-8 overflow-hidden border border-slate-200 bg-[#F7F8FA]"
            >
              <img
                src={block.url}
                alt={block.alt}
                referrerPolicy="no-referrer"
                className="w-full max-h-[540px] object-cover"
              />
              {(block.caption || block.alt) && (
                <figcaption className="border-t border-slate-200 bg-white px-4 py-2.5 text-xs leading-relaxed text-[#4A5060]">
                  {block.caption || block.alt}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={index}
              className="my-8 border-y border-slate-200 py-5 font-serif text-xl italic leading-relaxed text-[#090C14]"
            >
              <InlineText text={block.text} />
            </blockquote>
          );
        }

        if (block.type === 'callout') {
          return (
            <aside
              key={index}
              className="my-7 border-l-4 border-[#074FA9] bg-[#F7F8FA] p-5"
            >
              {block.title && (
                <p className="text-xs font-semibold uppercase tracking-widest text-[#074FA9]">
                  {block.title}
                </p>
              )}
              {block.text && (
                <p className={`${block.title ? 'mt-2' : ''} text-sm leading-relaxed text-[#1E2430]`}>
                  <InlineText text={block.text} />
                </p>
              )}
            </aside>
          );
        }

        if (block.type === 'list') {
          if (block.ordered) {
            return (
              <ol
                key={index}
                className="list-decimal space-y-2 pl-6 text-[#1E2430]"
              >
                {block.items.map((item, i) => (
                  <li key={i}>
                    <InlineText text={item} />
                  </li>
                ))}
              </ol>
            );
          }
          return (
            <ul
              key={index}
              className="list-disc space-y-2 pl-5 text-[#1E2430]"
            >
              {block.items.map((item, i) => (
                <li key={i}>
                  <InlineText text={item} />
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'divider') {
          return <hr key={index} className="my-8 border-slate-200" />;
        }

        const useDropCap = !firstParagraphRendered;
        firstParagraphRendered = true;

        return (
          <p
            key={index}
            className={
              useDropCap
                ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#074FA9]'
                : ''
            }
          >
            <InlineText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}
