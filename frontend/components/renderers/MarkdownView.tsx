import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import rehypeExternalLinks from "rehype-external-links";
import "katex/dist/katex.min.css";

interface Props {
  content: string;
  style?: React.CSSProperties;
  /**
   * Text that didn't come from the lecture's author, such as a model's answer.
   * Images are dropped: text planted in a lecture could get a model to write an
   * image whose URL carries data to another site, and an image loads unasked.
   */
  untrusted?: boolean;
}

const NO_IMAGES = ["img"];

const rehypePlugins = [
  rehypeKatex,
  [rehypeExternalLinks, { target: "_blank", rel: ["noopener", "noreferrer"] }],
] as any;

export function MarkdownView({ content, style, untrusted }: Props) {
  return (
    <div style={style} className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkGfm]}
        rehypePlugins={rehypePlugins}
        disallowedElements={untrusted ? NO_IMAGES : undefined}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

const inlineComponents = { p: ({ children }: { children?: React.ReactNode }) => <>{children}</> };

/** Markdown for a short run of text, without the wrapping paragraph. */
export function InlineMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath, remarkGfm]}
      rehypePlugins={rehypePlugins}
      components={inlineComponents}
    >
      {content}
    </ReactMarkdown>
  );
}
