// Renders a Skill's Markdown body with GFM inside Tone's prose styles.
// Body headings shift one level down so the page keeps the single h1
// rendered for the Skill name. Raw HTML stays inert (no rehype-raw) and
// react-markdown's default urlTransform strips unsafe hrefs; links open
// externally like the other outbound links in this UI.
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

const components: Components = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h3>{children}</h3>,
  h3: ({ children }) => <h4>{children}</h4>,
  h4: ({ children }) => <h5>{children}</h5>,
  h5: ({ children }) => <h6>{children}</h6>,
  h6: ({ children }) => <h6>{children}</h6>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  ),
  // Keep Skill Markdown strictly offline: remote images are blocked by CSP (img-src 'self' data:),
  // so render their alt text instead of triggering blocked network requests.
  img: ({ src, alt }) => {
    if (!src || /^(?:https?:)?\/\//i.test(src)) {
      return alt ? <span className="text-[var(--tone-ink-muted)]">{alt}</span> : null
    }
    return <img src={src} alt={alt ?? ''} />
  },
}

export default function SkillMarkdown({ body }: { body: string }) {
  return (
    <div className="tone-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {body}
      </ReactMarkdown>
    </div>
  )
}
