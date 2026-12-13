import { useState } from "react";
import CustomMarkdown from "../components/custom-markdown";
import Section, { DEEPSLATE } from "../components/sections/section";
import "./markdown-preview.css";

const example = `# Heading 1
## Heading 2
### Heading 3
#### Heading 4

A paragraph with **bold**, *italic*, ++underlined++, and ~~crossed-out~~ text. Here is a [link](https://example.com) and some \`inline code\`.

---

Player head: [head: Evtema3]

Icon: [icon: icons/dinocoin.png]

> This is a quote.

- First item
- Second item

1. First item
2. Second item

\`\`\`
Line one
Line two
\`\`\`
`;

export default function MarkdownPreview() {
  const [text, setText] = useState(example);
  return (
    <main className="markdown-preview">
      <Section id="markdown-preview" pool={DEEPSLATE}>
      <div className="markdown-preview__grid">
        <div>
          <textarea aria-label="Markdown source" value={text} onChange={(event) => setText(event.target.value)} spellCheck={false} />
        </div>
        <section aria-label="Markdown preview">
          <CustomMarkdown text={text} slug="fossil-frights" />
        </section>
      </div>
      </Section>
    </main>
  );
}
