import { visit, SKIP } from "unist-util-visit";
import { HASHTAG_RE, tagSlug } from "./pattern.mjs";

// 본문의 #단어 를 /tags/<태그>/ 링크로 바꾼다. 링크·코드 안은 건드리지 않는다.
export default function remarkHashtag() {
  return (tree) => {
    visit(tree, "text", (node, index, parent) => {
      if (!parent || index === undefined) return;
      if (["link", "linkReference", "heading"].includes(parent.type)) return;
      const value = node.value;
      HASHTAG_RE.lastIndex = 0;
      if (!HASHTAG_RE.test(value)) return;
      HASHTAG_RE.lastIndex = 0;

      const out = [];
      let last = 0;
      for (const m of value.matchAll(HASHTAG_RE)) {
        const start = m.index + m[1].length;
        if (start > last) out.push({ type: "text", value: value.slice(last, start) });
        out.push({
          type: "link",
          url: `/tags/${tagSlug(m[2])}`,
          data: { hProperties: { className: ["hashtag"] } },
          children: [{ type: "text", value: `#${m[2]}` }],
        });
        last = start + m[2].length + 1;
      }
      if (last < value.length) out.push({ type: "text", value: value.slice(last) });
      parent.children.splice(index, 1, ...out);
      return [SKIP, index + out.length];
    });
  };
}
