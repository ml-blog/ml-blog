// 검색 결과 페이지 (/search). 검색어는 주소(?q=)에 남아서 결과를 공유·북마크할 수 있다.
// 글 목록은 빌드 때 만든 .json/search.json 을 브라우저에서 바로 거른다.
import searchData from "../../../.json/search.json";
import React, { useEffect, useRef, useState } from "react";
import SearchResult, { escapeRegExp, type ISearchItem } from "./SearchResult";

// 제목·소개·분야·태그·본문 중 하나라도 검색어가 들어 있으면 결과에 넣는다
const search = (items: ISearchItem[], term: string) => {
  const re = new RegExp(escapeRegExp(term), "i");
  return items.filter((item) => {
    const f = item.frontmatter;
    return [f.title, f.description, f.categories?.join(" "), f.tags?.join(" "), item.content].some((v) => v && re.test(v));
  });
};

const SearchPage = () => {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  // 처음 열 때 주소의 ?q= 를 검색 칸에 넣는다
  useEffect(() => {
    setQuery(new URLSearchParams(location.search).get("q") ?? "");
    input.current?.focus();
  }, []);

  // 칠 때마다 주소를 바꿔 둔다 (뒤로 가기 기록은 늘리지 않는다)
  useEffect(() => {
    const url = new URL(location.href);
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    history.replaceState(history.state, "", url);
  }, [query]);

  const term = query.trim().toLowerCase();
  const results = term ? search(searchData as ISearchItem[], term) : [];

  return (
    <div className="search-page">
      <form role="search" action="/search" className="search-page-form" onSubmit={(e) => e.preventDefault()}>
        <svg viewBox="0 0 512 512" width="18" height="18" aria-hidden="true" className="shrink-0">
          <path
            fill="currentColor"
            d="M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8.0 45.3s-32.8 12.5-45.3.0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9.0 208S93.1.0 208 0 416 93.1 416 208zM208 352a144 144 0 100-288 144 144 0 100 288z"
          />
        </svg>
        <input
          ref={input}
          id="searchPageInput"
          name="q"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          placeholder="논문, 분야, 태그 검색"
          aria-label="검색어"
          autoComplete="off"
          className="search-page-input"
        />
        {query && (
          <button
            type="button"
            className="search-page-clear"
            aria-label="검색어 지우기"
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
          >
            ✕
          </button>
        )}
      </form>
      {term && (
        <p className="search-page-count">
          <strong>“{query.trim()}”</strong> 검색 결과 {results.length}편
        </p>
      )}
      <SearchResult searchResult={results} searchString={term} />
    </div>
  );
};

export default SearchPage;
