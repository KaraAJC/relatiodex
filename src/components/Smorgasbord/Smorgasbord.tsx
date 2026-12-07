import React, { useState } from "react";
import { useTranslation } from "react-i18next";

import * as d3 from "d3";
import "./Smorgasbord.css";
import Flavour from "../../interfaces";
import hierarchicalNodesState from "../../states/hierarchicalNodes.selector";
import { useRecoilValue } from "recoil";
import { padding, diameter, radius } from "../../constants";

// Pointer movement (in px) below which a press-and-release still counts as a click.
const DRAG_THRESHOLD_PX = 10;

interface SmorgasbordProps {
  onElementClick: (uuid: string) => void,
  // When given, renders these pre-built nodes instead of the live Recoil
  // board; used to show a second, static board in the compare view.
  nodes?: d3.HierarchyRectangularNode<Flavour>[]
}

const Smorgasbord = ({ onElementClick, nodes: nodesProp } : SmorgasbordProps) : JSX.Element => {
  const { t } = useTranslation();

  const svgRef = React.useRef<SVGSVGElement>(null);

  const recoilNodes = useRecoilValue(hierarchicalNodesState);
  const nodes = nodesProp ?? recoilNodes;
  
  const [ dragSubject, setDragSubject ] = useState<d3.HierarchyRectangularNode<Flavour>>(null);
  const [ globalRotation, setGlobalRotation ] = useState(0.0);
  const [ previousRotation, setPreviousRotation ] = useState(0.0);
  const [ dragStart, setDragStart ] = useState({x: null, y: null});
  // Key of the top-level category currently under the pointer, whose
  // description is shown below the board.
  const [ describedKey, setDescribedKey ] = useState<string | null>(null);
  // Key pinned by activating a category button; it stays until another
  // button is activated, or the same one is activated again.
  const [ activeKey, setActiveKey ] = useState<string | null>(null);
  
  // Construct an arc generator.
  const getArc = d3.arc<d3.HierarchyRectangularNode<Flavour>>()
    .startAngle(d => d.x0)
    .endAngle(d => d.x1)
    .padAngle(d => Math.min((d.x1 - d.x0) / 2, 2 * padding / radius))
    .padRadius(radius / 2)
    .innerRadius(d => d.y0)
    .outerRadius(d => d.y1 - padding);

  const getTextTransform = (d: d3.HierarchyRectangularNode<Flavour>) : string => {
    if (!d.depth) return;

    const x = (d.x0 + d.x1) / 2 * 180 / Math.PI;
    const y = (d.y0 + d.y1) / 2;
    let flip = ((x + globalRotation + 360) % 360) < 180;
    return `rotate(${x - 90}) translate(${y}, 0) rotate(${flip ? 0 : 180})`;
  }

  const getGTransform = (d: d3.HierarchyRectangularNode<Flavour>) : string => {
    if (!d.depth) return;

    return `rotate(${globalRotation})`;
  }

  const getColor = (d: any) : string => {
    if (!d.depth) { // root node is not clickable & has a distinct colour
      return "#1F1F1F";
    } else if (d.data.state === "NO") {
      return "#000";
    } else if (d.data.state === "MAYBE") {
      return d.color.darker(3).toString();
    } else {
      return d.color.darker(1).toString();
    }
  }

  // WCAG: wedge labels are 12px, so they need 4.5:1 against the wedge
  // colour. YES wedges keep their vibrant rainbow colour, which white
  // text fails on the yellow-to-green hues, so pick whichever of white
  // and black contrasts more with this wedge's colour.
  const getTextFill = (d: any) : string => {
    if (!d.depth || d.data.state !== "YES") {
      return "#fff";
    }
    const c = d3.rgb(d.color.darker(1));
    const lin = (v: number) : number => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const luminance = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    // 0.1791 is where the white and black contrasts cross over.
    return luminance > 0.1791 ? "#000000" : "#ffffff";
  }

  const calculateRotationFor = (clickX, clickY) : number => {
    let rootClientRect = document.getElementsByClassName("flavour-root-node")[0].getBoundingClientRect();
    let rootCenterX = rootClientRect.left + ((rootClientRect.right - rootClientRect.left) / 2);
    let rootCenterY = rootClientRect.top + ((rootClientRect.bottom - rootClientRect.top) / 2);

    let x = clickX - rootCenterX;
    let y = clickY - rootCenterY;

    let currentAngle = Math.atan2(y, x);
    let currentRotation = (180 / Math.PI * currentAngle) + 90;

    return currentRotation;
  }

  const distanceFromDragStart = (e) : number => {
    if (dragStart.x === null || dragStart.y === null) return Infinity;
    return Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
  }

  const startDrag = (e, d: d3.HierarchyRectangularNode<Flavour>) : void => {
    let currentRotation = calculateRotationFor(e.clientX, e.clientY);

    setDragSubject(d);
    setDragStart({x: e.clientX, y: e.clientY});
    setPreviousRotation(currentRotation);
  }

  const updateDrag = (e) : void => {
    if (dragSubject) {
      let currentRotation = calculateRotationFor(e.clientX, e.clientY);

      // Sub-threshold jitter: a slightly drifting click must not rotate the
      // board. Keep tracking the angle so the first real rotation step is small.
      if (distanceFromDragStart(e) <= DRAG_THRESHOLD_PX) {
        setPreviousRotation(currentRotation);
        return;
      }

      let diff = currentRotation - previousRotation;
      setPreviousRotation(currentRotation);
      setGlobalRotation(globalRotation + diff);
    }
  }

  const endDrag = (e, d: d3.HierarchyRectangularNode<Flavour>) : void => {
    // A click is a release within the jitter threshold of the press point;
    // past it, the pointer was rotating the board.
    if (d && d.depth && distanceFromDragStart(e) <= DRAG_THRESHOLD_PX) {
      onElementClick(d.data.uuid);
    }

    setDragSubject(null);
  }

  // The largest categories, in board order: one simple button each.
  const categoryKeys = nodes.filter(d => d.depth === 1).map(d => d.data.key);
  // Hovering (pointer or keyboard focus) wins over the pinned choice.
  const shownKey = describedKey ?? activeKey;

  return <>
    <svg
      xmlns="http://www.w3.org/2000/svg"
      ref={svgRef}
      width={diameter}
      height={diameter}
      viewBox="-576 -576 1152 1152"
      id='smorgasbordImage'
      // only listen to mouse move event; touch screen moves get confused between scrolling and rotating
      // TODO should implement a different gesture for mobile
      onMouseMove={(e) : void => { updateDrag(e) }} 
      onPointerUp={(e) : void => { endDrag(e, null) }}
      onPointerLeave={(e) : void => { endDrag(e, null); setDescribedKey(null); }}>
      <defs>
        {/* "Maybe, let's talk" is drawn as the flavour colour striped with the
          NO colour, so it reads as something between a yes and a no. */}
        <pattern id="maybeStripes" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="10" fill="#000"></rect>
        </pattern>
      </defs>
      {nodes
        .map((d) : JSX.Element => (
          <g key={d.data.uuid}
            onPointerDown={(e) : void => { startDrag(e, d) }}
            onPointerUp={(e) : void => { endDrag(e, d) }}
            className={d.parent === null ? "flavour-root-node" : ""}
            transform={getGTransform(d)}>
            <path
              d={getArc(d)}
              fill={getColor(d)}
              fillOpacity="1.0">
            </path>
            {d.data.state === "MAYBE" &&
            <path
              d={getArc(d)}
              fill="url(#maybeStripes)"
              fillOpacity="1.0"
              pointerEvents="none">
            </path>}
            <text
              transform={getTextTransform(d)}
              fill={getTextFill(d)}
              fillOpacity="1.0"
              dy="0.32em"
              style={{fontFamily: "sans-serif", fontSize: "12px", textAnchor: "middle"}}>
              { d.data.key ? t("flavours." + d.data.key) : d.data.name }
            </text>
          </g>
        ))}
    </svg>
    <div className="smorgasbord-categories" role="group" aria-label={t("descriptions.categories_label")}>
      {categoryKeys.map((key) : JSX.Element => (
        <button
          key={key}
          type="button"
          className="smorgasbord-category-button"
          aria-pressed={activeKey === key}
          onPointerEnter={() : void => { setDescribedKey(key); }}
          onPointerLeave={() : void => { setDescribedKey(null); }}
          onFocus={() : void => { setDescribedKey(key); }}
          onBlur={() : void => { setDescribedKey(null); }}
          onClick={() : void => { setActiveKey(activeKey === key ? null : key); }}>
          {t("flavours." + key)}
        </button>
      ))}
    </div>
    <div className="smorgasbord-description" aria-live="polite">
      {shownKey
        ? <>
          <strong>{t("flavours." + shownKey)}</strong>
          <span>{t("descriptions." + shownKey)}</span>
        </>
        : <span>{t("descriptions.hint")}</span>}
    </div>
  </>;
}

export default Smorgasbord;