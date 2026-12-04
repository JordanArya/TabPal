import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const SAFE_MARKDOWN_COMPONENTS: Components = {
  img: ({ alt }) => (
    <span className="italic text-slate-400">
      {alt ? `[Image blocked: ${alt}]` : '[Image blocked]'}
    </span>
  ),
  a: ({ href, children }) => {
    let isSafeUrl = false;
    if (href) {
      try {
        const protocol = new URL(href).protocol;
        isSafeUrl = protocol === 'https:' || protocol === 'http:';
      } catch {
        isSafeUrl = false;
      }
    }
    if (!isSafeUrl) {
      return <span>{children}</span>;
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sky-400 underline hover:text-sky-300"
      >
        {children}
      </a>
    );
  },
};

interface SafeMarkdownProps {
  content: string;
}

export function SafeMarkdown({ content }: SafeMarkdownProps) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={SAFE_MARKDOWN_COMPONENTS}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
