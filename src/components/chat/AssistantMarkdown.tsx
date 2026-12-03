import type { ComponentPropsWithoutRef } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/**
 * An assistant answer rendered as Markdown: headings, bold, lists and GFM tables, the way
 * the desktop widget shows it. Raw HTML from the model (e.g. `<br>` inside a table cell)
 * goes through rehype-sanitize's GitHub schema, so scripts, styles and event handlers
 * never reach the page. Every block sets dir="auto" so Arabic and English lines each
 * pick their own direction.
 */
const components: Components = {
  p: ({ node: _node, ...props }) => <p dir="auto" className="my-2 first:mt-0 last:mb-0" {...props} />,
  strong: ({ node: _node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
  h1: ({ node: _node, ...props }) => <h3 dir="auto" className={heading("text-base")} {...props} />,
  h2: ({ node: _node, ...props }) => <h3 dir="auto" className={heading("text-base")} {...props} />,
  h3: ({ node: _node, ...props }) => <h4 dir="auto" className={heading("text-sm")} {...props} />,
  h4: ({ node: _node, ...props }) => <h5 dir="auto" className={heading("text-sm")} {...props} />,
  h5: ({ node: _node, ...props }) => <h6 dir="auto" className={heading("text-sm")} {...props} />,
  h6: ({ node: _node, ...props }) => <h6 dir="auto" className={heading("text-sm")} {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="my-2 list-disc space-y-1 ps-5 first:mt-0 last:mb-0" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="my-2 list-decimal space-y-1 ps-5 first:mt-0 last:mb-0" {...props} />,
  li: ({ node: _node, ...props }) => <li dir="auto" className="ps-1 marker:text-muted-foreground" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a
      {...props}
      target="_blank"
      rel="noreferrer noopener"
      className="text-primary underline underline-offset-2 hover:text-primary-hover"
    />
  ),
  blockquote: ({ node: _node, ...props }) => (
    <blockquote className="my-2 border-s-2 border-border ps-3 text-muted-foreground" {...props} />
  ),
  hr: ({ node: _node, ...props }) => <hr className="my-3 border-border" {...props} />,
  code: ({ node: _node, className, ...props }) => (
    <code className={cn("rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]", className)} {...props} />
  ),
  pre: ({ node: _node, ...props }) => (
    <pre
      className="my-2 overflow-x-auto rounded-md border border-border bg-surface-muted p-3 font-mono text-xs [&_code]:bg-transparent [&_code]:p-0"
      {...props}
    />
  ),
  table: ({ node: _node, ...props }) => (
    <div className="my-3 overflow-x-auto rounded-md border border-border first:mt-0 last:mb-0">
      <table dir="auto" className="w-full border-collapse text-sm" {...props} />
    </div>
  ),
  thead: ({ node: _node, ...props }) => <thead className="bg-surface-muted" {...props} />,
  // Alignment from the Markdown (`---:`) arrives as an inline text-align style, which wins over text-start.
  th: ({ node: _node, ...props }) => (
    <th className="whitespace-nowrap px-3 py-2 text-start font-medium text-muted-foreground" {...props} />
  ),
  td: ({ node: _node, ...props }) => (
    <td dir="auto" className="border-t border-border px-3 py-2 align-top tabular-nums" {...props} />
  ),
};

function heading(size: string) {
  return cn("mb-1.5 mt-4 font-semibold text-foreground first:mt-0", size);
}

type Props = Omit<ComponentPropsWithoutRef<"div">, "children"> & { text: string };

export function AssistantMarkdown({ text, className, ...rest }: Props) {
  return (
    <div className={cn("[overflow-wrap:anywhere]", className)} {...rest}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSanitize]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
