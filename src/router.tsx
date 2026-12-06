import { useEffect, useState } from "react";

// Hash-based routing: every route lives after the "#", so the app works on
// static hosting (GitHub Pages included) with no server-side rewrite rules.

export type Route =
  | { page: "home" }
  | { page: "relationship", id: string }
  | { page: "board", id: string }
  | { page: "invite", token: string, data: string | null };

export const navigate = (hash: string) : void => {
  window.location.hash = hash;
}

const parseHash = () : Route => {
  const hash = window.location.hash.replace(/^#/, "");

  if (hash.startsWith("/relationship/")) {
    return { page: "relationship", id: hash.slice("/relationship/".length) };
  }
  if (hash.startsWith("/board/")) {
    return { page: "board", id: hash.slice("/board/".length) };
  }
  if (hash.startsWith("/invite/")) {
    const rest = hash.slice("/invite/".length);
    const [token, query] = rest.split("?");
    const data = query ? new URLSearchParams(query).get("b") : null;
    return { page: "invite", token, data };
  }

  return { page: "home" };
}

export const useHashRoute = () : Route => {
  const [route, setRoute] = useState<Route>(parseHash);

  useEffect(() => {
    const onChange = () : void => { setRoute(parseHash()); };
    window.addEventListener("hashchange", onChange);
    return () : void => { window.removeEventListener("hashchange", onChange); };
  }, []);

  return route;
}
