export type { Arrangement } from './arrangement.ts';
export { arrangementShifts } from './arrangement.ts';
export type { Camera } from './camera.ts';
export {
  PIXELS_PER_POINT,
  START_CAMERA,
  ZOOM_PRESETS,
  ZOOM_RANGE,
  ZOOM_STEP,
  fillCamera,
  frameCamera,
  pannedCamera,
  pinchedCamera,
  visibleBox,
  wheelZoomFactor,
  zoomAround,
  zoomOfShare,
  zoomShare,
} from './camera.ts';
export { grownBox, pointsAttribute, roundPoint } from './boxes.ts';
export {
  halfWidthAt,
  heldVolume,
  levelForVolume,
  volumeBelow,
} from './vesselVolume.ts';
export type {
  CameraZoom,
  FittedCamera,
  FittedCameraOptions,
  ViewSize,
} from './fittedCamera.ts';
export { createCameraZoom, createFittedCamera } from './fittedCamera.ts';
export type { BoxPadding, CaptionBox } from './captionBoxes.ts';
export {
  CAPTION_BOX_LIMITS,
  captionPadding,
  changedCaptionBox,
  parseCaptionBox,
  scaleCaptionBox,
} from './captionBoxes.ts';
export type {
  DrawText,
  TextAlign,
  TextLayout,
  TextPatch,
  TextVerticalAlign,
} from './captions.ts';
export {
  CAPTION_SIZE_LIMITS,
  MAX_TEXT,
  addText,
  clampCaptionSize,
  parseText,
  updateText,
} from './captions.ts';
export type { ChemicalRange } from './chemicalText.ts';
export type { DashPattern, LineDash } from './dashes.ts';
export { isLineDash } from './dashes.ts';
export { HALO, haloStrokeWidth, haloText } from './halo.ts';
export { chemicalRanges } from './chemicalText.ts';
export type { Contour, Segment } from './contour.ts';
export {
  contourBounds,
  contourEnd,
  isCubic,
  sampleContour,
} from './contour.ts';
export type { CubicPiece, CurveControl } from './curves.ts';
export {
  bezierOf,
  cubicPoint,
  curveControls,
  curveOutline,
  curvePieces,
} from './curves.ts';
export type { CurveShape, CurveSpot } from './curveShape.ts';
export {
  curveSpotAt,
  handSet,
  withPointAt,
  withoutPoint,
} from './curveShape.ts';
export type {
  InHand,
  InHandOptions,
  PaletteDragEvent,
  PaletteDragProps,
  PalettePointerEvent,
  PaletteTransfer,
  PaletteTransferOptions,
} from './paletteGesture.ts';
export {
  createInHand,
  createPaletteTransfer,
  paletteClick,
  startPaletteDrag,
} from './paletteGesture.ts';
export type { PickerType } from '../../storage/core/fileAccess.ts';
export {
  chooseOpenFile,
  chooseSaveFile,
  writeFile,
} from '../../storage/core/fileAccess.ts';
export type { FontChoice } from './fonts.ts';
export {
  CAPTION_FAMILIES,
  CAPTION_FONTS,
  DRAWING_FONT,
  FONTS,
} from './fonts.ts';
export { angleTo, normalizeAngle, polar, snapAngle } from './angles.ts';
export {
  boundsOf,
  boxContains,
  boxCorners,
  boxDiagonal,
  boxEdges,
  boxFromCorners,
  clampToBox,
  distance,
  distanceToSegment,
  edgesOverlap,
  polygonContains,
  roundBox,
  roundCoordinate,
  signedArea,
} from './geometry.ts';
export type { Corner, RectSize } from './overlap.ts';
export { edgesOverlapArea, keepInside } from './overlap.ts';
export {
  GRAPHIC_TOOLS,
  clickedGraphic,
  draggedGraphic,
  isSketchTool,
  sketchStep,
} from './graphicTools.ts';
export type { GraphicTool, SketchStep, SketchTool } from './graphicTools.ts';
export {
  newGraphic,
  patchedGraphic,
  scaleGraphic,
  shiftGraphic,
  transformGraphic,
} from './graphicEdits.ts';
export type { GradientKind, GraphicGradient } from './graphicGradients.ts';
export { distanceToGraphic } from './graphicOutline.ts';
export type {
  DrawBoxGraphic,
  DrawGraphic,
  DrawPathGraphic,
  DrawPlainBoxGraphic,
  DrawShapeGraphic,
  GraphicPatch,
  GraphicStyle,
  NewGraphic,
} from './graphics.ts';
export {
  graphicCorners,
  isBoxGraphic,
  isBoxKind,
  isClosedGraphic,
  mapPath,
} from './graphics.ts';
export type { PixelSize } from './pixels.ts';
export { coveredPixels } from './pixels.ts';
export { createIdAllocator, identified, nextId } from './ids.ts';
export { localPaper, paperFor } from './localPaper.ts';
export { MIXED, MIXED_VALUE } from './mixed.ts';
export type {
  DrawingObject,
  ObjectIn,
  ObjectList,
  ObjectOfType,
  ObjectSelection,
} from './objects.ts';
export {
  mapObjects,
  objectOf,
  objectsOf,
  onlySelectedOf,
  replaceObject,
  selectedIdsOf,
  selectedOf,
  updateObject,
  withObjectsOf,
} from './objects.ts';
export { mapContour, polygonContour, roundedRect } from './outlines.ts';
export { parseGraphic } from './parseGraphic.ts';
export type { Orientation } from './pages.ts';
export {
  A4,
  PAGE_LIMITS,
  PAGE_SIZES,
  PAPER_SIZES,
  POINTS_PER_CM,
  SLIDE_SIZES,
  US_LETTER,
  centimetres,
  clampSide,
  orientationOf,
  pageOver,
  parseFigureSize,
  parsePage,
  pickedPage,
  placedPage,
  sameFigureSize,
  samePaper,
  sizeInMillimetres,
  turnedTo,
} from './pages.ts';
export {
  PAGE_COUNT_FIELD,
  PAGE_NUMBER_FIELD,
  fillPageFields,
  hasPageFields,
} from './pageFields.ts';
export type { PageDirection, PageStops, PageStopsInput } from './pageStops.ts';
export { NO_STOPS, pageStops, pagesInOrder } from './pageStops.ts';
export type { LabelReferent } from './labelReferent.ts';
export { isReferentKey } from './labelReferent.ts';
export type { PickedColor } from './palette.ts';
export {
  PALETTE,
  isColor,
  joinColor,
  pickedColor,
  sameHex,
  shadeOf,
  splitColor,
  tintOf,
} from './palette.ts';
export { Pen } from './pen.ts';
export type { DrawPicture, PicturePatch, TurnedBox } from './pictures.ts';
export {
  MAX_PICTURE_SOURCE,
  MIN_PICTURE_SIDE,
  centredPicture,
  drawingToPicture,
  isPictureSource,
  normalizeDegrees,
  normalizePicture,
  pictureCentre,
  pictureContains,
  pictureCorners,
  pictureToDrawing,
  resizedAboutCentre,
  updatePicture,
} from './pictures.ts';
export {
  ALT_KEY,
  CAN_FILL_SCREEN,
  IS_MAC,
  MOD_KEY,
  hasModifier,
  shortcutText,
} from './platform.ts';
export type { Script, Span } from './richText.ts';
export { applyChemistry, mergeGlyphs, parseRichText } from './richText.ts';
export type { Glyph } from './richTextMarks.ts';
export { writeRichText } from './richTextWriter.ts';
export type {
  AdjustHandleDefinition,
  ShapeDefinition,
  ShapeGeometry,
  ShapeId,
  ShapeParam,
  ShapeParams,
  ShapePickerId,
  ShapeSection,
  ShapeSectionId,
  ShapeSize,
  ShapeTool,
  ShapeValues,
} from './shapeCatalog.ts';
export {
  SHAPES,
  SHAPE_IDS,
  SHAPE_SECTIONS,
  isShapeId,
} from './shapeCatalog.ts';
export type { PlacedShape } from './shapeGeometry.ts';
export { placedShape, shapeOutline } from './shapeGeometry.ts';
export type { CurveDragOptions, CurveHandle } from './shapeHandles.ts';
export {
  dragShapeHandle,
  resetShapeVertex,
  shapeHandleAt,
  shapeHandles,
  shapeLineAt,
} from './shapeHandles.ts';
export {
  parseShapeParams,
  resolveShapeValues,
  shapeParamsWith,
} from './shapeParams.ts';
export { shapeAspect } from './shapePlacing.ts';
export type { AdjustHandle } from './adjustHandles.ts';
export {
  ADJUST_INSET,
  adjustHandleAt,
  adjustHandles,
  dragAdjustHandle,
  resetAdjustHandle,
} from './adjustHandles.ts';
export type { Patching } from './shared.ts';
export { idsOf, patchOf, sharedValue } from './shared.ts';
export type { DrawGroup } from './groups.ts';
export {
  expandToGroups,
  leafMembers,
  outermostUnits,
  parentsOf,
  reconcileGroups,
  withGroup,
  withoutGroups,
} from './groups.ts';
export { parseGroups, renumberGroups } from './groupFiles.ts';
export type { FrameHandle } from './selectionFrame.ts';
export {
  ROTATE_HANDLE_GAP,
  frameCorners,
  frameCursor,
  frameHandleAt,
  frameHandles,
  frameTransform,
  framedBox,
} from './selectionFrame.ts';
export type { FittedStroke, StrokeFitOptions } from './strokeFit.ts';
export { fitStroke, freehandGraphic } from './strokeFit.ts';
export { symbolFontToUnicode } from './symbolFont.ts';
export type { Similarity } from './transform.ts';
export {
  mapCurve,
  pointMap,
  transformCaption,
  transformPicture,
} from './transform.ts';
export type { Box, DrawPage, Edges, FigureSize, Point } from './types.ts';
export {
  arrayOf,
  isFiniteNumber,
  isKeyOf,
  isOneOf,
  isRecord,
} from '../../values/core/values.ts';
export { along, leftOf, turnAbout, unit } from './vectors.ts';
export type { UndoHistory, UndoHistoryOptions } from './undoHistory.ts';
export { createUndoHistory } from './undoHistory.ts';
export { fitSize, isForeignSvg, svgAsImage } from './foreignSvg.ts';
export type { XmlElement } from './xmlTree.ts';
export {
  attributeOf,
  childrenNamed,
  childrenOf,
  descendantsOf,
  readXmlTree,
  startsWithRoot,
  withoutByteOrderMark,
} from './xmlTree.ts';
export type { PictureHandle } from './pictureHandles.ts';
export {
  dragBoxHandle,
  dragPictureHandle,
  pictureHandleAt,
  pictureHandleCursor,
  pictureHandles,
} from './pictureHandles.ts';
export type { TypedAhead } from './captionTypeAhead.ts';
export { NOTHING_TYPED, typedCaptionText } from './captionTypeAhead.ts';
