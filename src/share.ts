import Flavour, { BoardMeta } from "./interfaces";

// Sharing works without accounts and without giving the invitee any API
// access: the owner's board state rides in the share link's URL fragment,
// encoded so it is compact and not casually readable. The link also carries
// the board's share token, which identifies the board (and would let a small
// serverless function save the invitee's board back later).

export interface SharedBoard {
  meta: BoardMeta,
  // Only flavours whose state is not the default "NO", keyed by uuid.
  states: { uuid: string, state: string }[]
}

const base64UrlEncode = (text: string) : string => {
  return btoa(unescape(encodeURIComponent(text)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

const base64UrlDecode = (encoded: string) : string => {
  let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) {
    base64 += "=";
  }
  return decodeURIComponent(escape(atob(base64)));
}

export const encodeBoard = (flavours: Flavour[], meta: BoardMeta) : string => {
  const shared : SharedBoard = {
    meta: meta,
    states: flavours
      .filter(flavour => flavour.state && flavour.state !== "NO")
      .map(flavour => ({ uuid: flavour.uuid, state: flavour.state as string }))
  };
  return base64UrlEncode(JSON.stringify(shared));
}

export const decodeBoard = (encoded: string) : SharedBoard => {
  const shared = JSON.parse(base64UrlDecode(encoded)) as SharedBoard;
  if (!shared || !Array.isArray(shared.states)) {
    throw new Error("Malformed share data");
  }
  return shared;
}

// Applies the shared states onto a fresh default board (everything "NO").
export const applySharedStates = (flavours: Flavour[], shared: SharedBoard) : Flavour[] => {
  const stateByUuid = new Map(shared.states.map(state => [state.uuid, state.state]));
  return flavours.map(flavour => stateByUuid.has(flavour.uuid)
    ? { ...flavour, state: stateByUuid.get(flavour.uuid) }
    : flavour);
}
