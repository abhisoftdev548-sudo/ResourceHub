import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** New page, new scroll position. Same-page hash links keep native smooth scrolling. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, hash]);
  return null;
}
