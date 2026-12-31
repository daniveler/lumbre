import { useTranslations } from "next-intl";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * The notes' Markdown. Safe by construction: raw HTML in the text is not rendered (react-markdown leaves it
 * out without `rehype-raw`), dangerous link protocols are dropped (its default URL transform), and images load
 * only from this app (Storage, via its own routes), never from a third party that could track who reads them.
 */
export function Markdown({ children }: { children: string }) {
  const t = useTranslations("reading.book.notes");
  const components: Components = {
    a: (props) => <a {...domProps(props)} target="_blank" rel="noopener noreferrer" />,
    img: ({ src, alt }) =>
      typeof src === "string" && src.startsWith("/") && !src.startsWith("//") ? (
        // eslint-disable-next-line @next/next/no-img-element -- user content of unknown size
        <img src={src} alt={alt ?? ""} loading="lazy" />
      ) : (
        <span className="text-muted-foreground">
          {t("image", { alt: alt || (typeof src === "string" ? src : "") })}
        </span>
      ),
    // The page has the h1 and the section's h2: the notes' own headings start below them.
    h1: (props) => <h3 {...domProps(props)} />,
    h2: (props) => <h4 {...domProps(props)} />,
    h3: (props) => <h5 {...domProps(props)} />,
  };
  return (
    <div className="markdown flex flex-col gap-3 text-[15px] leading-relaxed [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_h3]:mt-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:mt-1 [&_h4]:font-semibold [&_h5]:font-medium [&_hr]:border-border [&_img]:max-h-96 [&_img]:rounded-lg [&_li]:my-1 [&_li.task-list-item]:-ml-6 [&_li.task-list-item]:list-none [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-6">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** react-markdown passes its syntax tree node along with the element's props; it is not a DOM attribute. */
function domProps<Props extends object>(props: Props): Omit<Props, "node"> {
  const rest: Props & { node?: unknown } = { ...props };
  delete rest.node;
  return rest;
}
