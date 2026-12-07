import * as d3 from "d3";
import Flavour, { BoardMeta } from "./interfaces";
import { radius } from "./constants";

// Export file name: RelatioDex-Sunburst-board-for-<board name>-<MM-DD-YY>
export const buildExportFilename = (boardMeta: BoardMeta, extension: string) : string => {
  const safeName = (boardMeta.name || "").replace(/[\\/:*?"<>|]/g, "").trim() || "Untitled";
  const date = boardMeta.startDate ? new Date(`${boardMeta.startDate}T00:00:00`) : new Date();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const yy = String(date.getFullYear()).slice(-2);
  return `RelatioDex-Sunburst-board-for-${safeName}-${mm}-${dd}-${yy}.${extension}`;
}

export const findAllDescendants = (flavours, flavourUuid) : Flavour[] => {
  let children = flavours
    .filter(flavour => flavour.parentUuid === flavourUuid)
    .map(flavour => flavour.uuid);

  let descendants = children.flatMap(uuid => findAllDescendants(flavours, uuid));

  return children.concat(descendants);
}

// Cycles the clicked flavour NO -> YES -> MAYBE -> NO and propagates the new
// state through the tree, so a flavour's state never exceeds its parent's.
export const cycleFlavourState = (flavours: Flavour[], hierarchicalFlavours: d3.HierarchyNode<Flavour>, uuid: string) : Flavour[] => {
  // find the target flavour
  let targetFlavour = flavours.find(flavour => flavour.uuid === uuid);
  let targetHierarchicalFlavour = hierarchicalFlavours.find(hierarchicalFlavour => hierarchicalFlavour.data.uuid === targetFlavour.uuid);

  // ignore root click
  if (targetHierarchicalFlavour.ancestors().length === 1) {
    return flavours;
  }

  let oldState = targetFlavour.state;
  let newState = oldState === "NO" ? "YES"
    : oldState === "YES" ? "MAYBE"
      : "NO";

  return flavours.map((flavour): Flavour => {
    if (flavour.uuid === uuid) {
      return {
        ...flavour,
        state: newState
      }
    } else {
      let hierarchicalFlavour = hierarchicalFlavours.find(hierarchicalFlavour => hierarchicalFlavour.data.uuid === flavour.uuid);
      if (
        (
          newState === "NO" // 'NO'? Update all children to that
          && hierarchicalFlavour.ancestors().some(ancestor => ancestor.data.uuid === targetFlavour.uuid)
        ) ||
        (
          newState === "YES" // 'YES'? Update the parents to that
          && hierarchicalFlavour.descendants().some(child => child.data.uuid === targetFlavour.uuid)
        ) ||
        (
          newState === "MAYBE" // 'MAYBE'? Update the children that have 'YES' to that
          && hierarchicalFlavour.ancestors().some(ancestor => ancestor.data.uuid === targetFlavour.uuid && hierarchicalFlavour.data.state === "YES")
        )) {
        return {
          ...flavour,
          state: newState
        }
      }
    }

    return flavour;
  });
}

// Builds the partition layout (angles, radii, colours) for a set of flavours.
// The Recoil selector uses this for the live board; the invitee's compare
// view calls it directly to render the owner's board as a static sunburst.
export const buildHierarchicalNodes = (flavours: Flavour[]) : d3.HierarchyRectangularNode<Flavour>[] => {
  if (!flavours || flavours.length === 0) {
    return [];
  }

  const flavoursWithValues = flavours.map(flavour => {
    return {
      ...flavour,
      value: findAllDescendants(flavours, flavour.uuid).length === 0 ? 1000 : 0
    }
  });

  let hierarchicalFlavours = d3.stratify<Flavour>()
    .id(d => d.uuid)
    .parentId(d => d.parentUuid)(flavoursWithValues);

  hierarchicalFlavours.sum(d => Math.max(0, d.value));
  hierarchicalFlavours.sort((a, b) => d3.descending(a.value, b.value));

  const partition = d3.partition<Flavour>().size([2 * Math.PI, radius])(hierarchicalFlavours);

  hierarchicalFlavours.children.forEach((child: any, i: number) => {
    child.index = i;
  });

  let colorScale = d3.scaleSequential([0, hierarchicalFlavours.children.length], d3.interpolateRainbow).unknown("#1b1b1b");
  hierarchicalFlavours.descendants().forEach((child: any) => {
    child.color = d3.color(colorScale(child.ancestors().reverse()[1]?.index));
  });

  return partition.descendants();
}

// Loads the full flavour tree from flavours.json with every state reset to NO.
export const fetchDefaultFlavours = () : Promise<Flavour[]> => {
  return fetch("flavours.json")
    .then((response) => response.json())
    .then((flavours) => flavours.map((flavour: Flavour) => {
      flavour.state = "NO";
      return flavour;
    }));
}
