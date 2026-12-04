import { visit } from "unist-util-visit";

// 한 줄에 이미지 하나만 있고 title 이 있으면 <figure> + <figcaption> 으로 감싼다.
// 예: ![대체 텍스트](/images/a.png "그림 1. 캡션")
export default function rehypeFigure() {
  return (tree) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "p" || !parent || index === undefined) return;
      const kids = node.children.filter(
        (c) => !(c.type === "text" && !c.value.trim()),
      );
      if (kids.length !== 1 || kids[0].tagName !== "img") return;
      const img = kids[0];
      const caption = img.properties?.title;
      if (!caption) return;
      delete img.properties.title;
      parent.children[index] = {
        type: "element",
        tagName: "figure",
        properties: { className: ["content-figure"] },
        children: [
          img,
          {
            type: "element",
            tagName: "figcaption",
            properties: {},
            children: [{ type: "text", value: String(caption) }],
          },
        ],
      };
    });
  };
}
