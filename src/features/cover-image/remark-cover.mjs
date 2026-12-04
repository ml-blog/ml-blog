import { visit, SKIP } from "unist-util-visit";

// 글 머리에 frontmatter image 가 없으면 본문 첫 이미지를 대표 이미지로 쓰므로,
// 같은 이미지가 두 번 보이지 않게 본문에서는 그 이미지를 뺀다.
export default function remarkCover() {
  return (tree, file) => {
    const fm = file.data.astro?.frontmatter ?? {};
    if (fm.image) return;
    let done = false;
    visit(tree, "image", (node, index, parent) => {
      if (done || !parent || index === undefined) return;
      done = true;
      parent.children.splice(index, 1);
      return [SKIP, index];
    });
    // 이미지만 있던 문단이 비면 함께 지운다
    visit(tree, "paragraph", (node, index, parent) => {
      const empty = node.children.every(
        (c) => c.type === "text" && !c.value.trim(),
      );
      if (empty && parent && index !== undefined) {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }
    });
  };
}
