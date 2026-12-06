import { selector } from "recoil";
import flavoursState from "./flavours.atom";
import { buildHierarchicalNodes } from "../helpers";

const hierarchicalNodesState = selector({
  key: "hierarchicalNodesState",
  get: ({get}) => {
    return buildHierarchicalNodes(get(flavoursState));
  }
});

export default hierarchicalNodesState;
