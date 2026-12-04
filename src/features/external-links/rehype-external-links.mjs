import { visit } from "unist-util-visit";

// 외부 링크(http/https)는 새 탭으로 열고 ↗ 표시용 클래스를 붙인다.
export default function rehypeExternalLinks({ site } = {}) {
  const host = site ? new URL(site).host : "";
  return (tree) => {
    visit(tree, "element", (node) => {
      if (node.tagName !== "a") return;
      const href = String(node.properties?.href ?? "");
      if (!/^https?:\/\//.test(href)) return;
      if (host && new URL(href).host === host) return;
      node.properties.target = "_blank";
      node.properties.rel = ["noopener", "noreferrer"];
      const cls = node.properties.className ?? [];
      node.properties.className = [...(Array.isArray(cls) ? cls : [cls]), "external-link"];
    });
  };
}
