// frontend/src/components/class/shared/MarkdownView.tsx
//
// Shows a Markdown (.md) text as normal formatted text: headings, lists,
// tables, bold, code and links. Raw HTML inside the file is never drawn,
// pictures are not loaded from outside (shown as their description), and
// links open in a new tab.

'use client';

import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const components: Components = {
  h1: ({ children }) => <h1 className="mb-3 mt-6 text-2xl font-extrabold text-[#263D55] first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-2 mt-6 border-b border-slate-100 pb-1 text-xl font-bold text-[#263D55] first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-5 text-lg font-bold text-[#263D55]">{children}</h3>,
  h4: ({ children }) => <h4 className="mb-1 mt-4 font-bold text-slate-800">{children}</h4>,
  p: ({ children }) => <p className="my-3 leading-7 text-slate-800">{children}</p>,
  ul: ({ children }) => <ul className="my-3 list-disc space-y-1 pl-6 text-slate-800">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-1 pl-6 text-slate-800">{children}</ol>,
  li: ({ children }) => <li className="leading-7">{children}</li>,
  strong: ({ children }) => <strong className="font-bold text-slate-900">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  hr: () => <hr className="my-6 border-slate-200" />,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-4 border-[#D79A89] bg-[#F5F8FB] px-4 py-2 text-slate-700">{children}</blockquote>
  ),
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-[#3A5A78] underline underline-offset-2">
      {children}
    </a>
  ),
  // No picture is fetched from an outside address.
  img: ({ alt }) => <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">[image{alt ? `: ${alt}` : ''}]</span>,
  code: ({ className, children }) =>
    className ? (
      <code className={`${className} font-mono text-[13px]`}>{children}</code>
    ) : (
      <code className="rounded-sm bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-[#263D55]">{children}</code>
    ),
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-xl bg-[#263D55] p-4 text-[13px] leading-6 text-slate-100 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-slate-100">{children}</pre>
  ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-slate-200 bg-[#F5F8FB] px-3 py-2 text-left font-bold text-slate-800">{children}</th>,
  td: ({ children }) => <td className="border border-slate-200 px-3 py-2 align-top text-slate-700">{children}</td>,
};

export default function MarkdownView({ text }: { text: string }) {
  return (
    <div data-testid="preview-markdown" className="mx-auto max-w-3xl wrap-break-word p-5 text-[15px] sm:p-8">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {text}
      </ReactMarkdown>
    </div>
  );
}