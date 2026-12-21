interface ArticleBodyProps {
  content: string;
}

type Block =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'p'; text: string };

function parseArticleBlocks(raw: string): Block[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'ul', items: listItems });
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith('### ')) {
      flushList();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
    } else if (line.startsWith('## ')) {
      flushList();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
    } else if (line.startsWith('# ')) {
      flushList();
      blocks.push({ type: 'h2', text: line.slice(2).trim() });
    } else if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
      listItems.push(line.slice(2).trim());
    } else {
      flushList();
      blocks.push({ type: 'p', text: line });
    }
  }
  flushList();
  return blocks;
}

export function ArticleBody({ content }: ArticleBodyProps) {
  const blocks = parseArticleBlocks(content);
  return (
    <div className="space-y-5 text-sm leading-8 text-[#3B2E23] md:text-[0.98rem] md:leading-9">
      {blocks.map((block, idx) => {
        if (block.type === 'h2') {
          return (
            <h2
              key={idx}
              className="mt-8 border-r-[3px] border-[#B89B62] pr-3 text-lg font-extrabold text-[#3B2E23] md:text-xl"
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === 'h3') {
          return (
            <h3 key={idx} className="mt-6 text-base font-bold text-[#3B2E23]">
              {block.text}
            </h3>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx} className="space-y-2 rounded-2xl border border-[#E8DCC8]/75 bg-[#FFFFFF] px-6 py-4 text-[#6D5844]">
              {block.items.map((item, i) => (
                <li key={i} className="list-disc pr-1 marker:text-[#B89B62]">
                  {item}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="text-[#4F4032]">
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
