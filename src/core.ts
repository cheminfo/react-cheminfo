export * from './about/core/index.ts';
export * from './axis/core/index.ts';
export * from './build/core/index.ts';
// The addresses of an answer's card, which a tool server writes in Node.
export * from './card/core/index.ts';
export * from './chart/core/index.ts';
export * from './citation/core/index.ts';
export * from './clipboard/core/index.ts';
export * from './color/core/index.ts';
export * from './contact/core/index.ts';
export * from './credits/core/index.ts';
export * from './delimited/core/index.ts';
export * from './download/core/index.ts';
export * from './dropzone/core/index.ts';
// The framework-free geometry of the drawing plane, so a worker can turn,
// bound, hit and measure points without loading the editor that
// `react-cheminfo/drawing` exports.
export {
  boundsOf,
  boxContains,
  boxCorners,
  boxDiagonal,
  boxEdges,
  boxFromCorners,
  clampToBox,
  distanceToSegment,
  edgesOverlap,
  polygonContains,
  roundBox,
  roundCoordinate,
  signedArea,
} from './drawing/core/geometry.ts';
export type { Corner, RectSize } from './drawing/core/overlap.ts';
export { edgesOverlapArea, keepInside } from './drawing/core/overlap.ts';
// The halo a mark is drawn over, for a picture painted where no SVG is.
export { HALO, haloStrokeWidth, haloText } from './drawing/core/halo.ts';
export type { PixelSize } from './drawing/core/pixels.ts';
export { coveredPixels } from './drawing/core/pixels.ts';
export type { Edges } from './drawing/core/types.ts';
export { pictureCorners } from './drawing/core/pictures.ts';
export { turnAbout } from './drawing/core/vectors.ts';
export type {
  InterfaceTextKind,
  InterfaceTextOptions,
} from './drawing/render/interfaceText.ts';
export {
  INTERFACE_FACE_SLACK,
  interfaceTextWidth,
} from './drawing/render/interfaceText.ts';
export { textWidth } from './drawing/render/metrics.ts';
// An XML text read into a tree — the OME-XML a TIFF carries —, so a worker can
// read one without loading the editor either.
export type { XmlElement } from './drawing/core/xmlTree.ts';
export {
  attributeOf,
  childrenNamed,
  childrenOf,
  descendantsOf,
  readXmlTree,
  startsWithRoot,
  withoutByteOrderMark,
} from './drawing/core/xmlTree.ts';
export * from './ecosystem/core/index.ts';
export * from './error/core/index.ts';
export * from './fetch/core/index.ts';
export * from './format/core/index.ts';
export * from './highlight/core/index.ts';
export * from './i18n/core/index.ts';
export * from './language/core/index.ts';
export * from './latex/core/index.ts';
export * from './log/core/index.ts';
export * from './moleculesClient/core/index.ts';
export * from './moleculesSources/core/index.ts';
export * from './moleculesToken/core/index.ts';
export * from './number/core/index.ts';
export * from './operations/core/index.ts';
export * from './orbital/core/index.ts';
// OSIRIS predictions, OpenChemLib handed in by the caller.
export * from './osiris/core/index.ts';
// Only what the overlay ui's own props point a caller at, and where a card
// goes for a caller that draws its own — a canvas label, a loupe: the rest of
// the geometry of the floating cards is the ui's.
export type {
  EmptiestCornerOptions,
  OverlayBarFoldOptions,
  OverlayCardPlacement,
  OverlayCardPlacementOptions,
  OverlayCorner,
  OverlayDensity,
  OverlayMarkShape,
  OverlayMetrics,
  OverlayPlacement,
  OverlayPointerKind,
} from './overlay/core/index.ts';
export {
  OVERLAY_CARD_OFFSET,
  emptiestCorner,
  overlayBarFolded,
  placeOverlayCard,
} from './overlay/core/index.ts';
export * from './numeric/core/index.ts';
export * from './panel/core/index.ts';
export * from './parallel/core/index.ts';
export * from './pedagogy/core/index.ts';
export * from './periodic/core/index.ts';
export * from './projection/core/index.ts';
export * from './property/core/index.ts';
export * from './range/core/index.ts';
export * from './referents/core/index.ts';
export * from './router/core/index.ts';
export * from './scatter/core/index.ts';
export * from './scatter3d/core/index.ts';
export * from './seo/core/index.ts';
export * from './share/core/index.ts';
// The deck format and its navigation are framework-free, so a backend can read
// a manifest without loading React: `react-cheminfo/slides` is the player.
export * from './slides/core/index.ts';
export * from './split/core/index.ts';
export * from './state/core/index.ts';
// Framework-free molfile and editor-value helpers, so a worker can read a
// molfile without loading the editor that `react-cheminfo/structure` exports.
export * from './structure/core/index.ts';
export * from './symbols/core/index.ts';
export * from './task/core/index.ts';
export * from './taxonomy/core/index.ts';
export * from './tokens/core/index.ts';
export * from './values/core/index.ts';
export * from './worker/core/index.ts';
