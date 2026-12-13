/**
 * The parts an editor is assembled from: its panels, its dialogs and the rail
 * they are opened from.
 *
 * Every one of them is handed what it shows and reports what was pressed, so
 * none of them reads a store and none of them knows which editor it is in.
 * That is what lets the same panel stack carry a spectrum, a chromatogram and
 * a drawing.
 */

export type { AboutDialogFrameProps } from './AboutDialogFrame.tsx';
export { AboutDialogFrame } from './AboutDialogFrame.tsx';
export type { ClearButtonProps } from './ClearButton.tsx';
export { ClearButton } from './ClearButton.tsx';
export type { CommandTooltipProps } from './CommandTooltip.tsx';
export { CommandTooltip } from './CommandTooltip.tsx';
export type {
  DocumentationDialogFrameProps,
  DocumentationSection,
} from './DocumentationDialogFrame.tsx';
export { DocumentationDialogFrame } from './DocumentationDialogFrame.tsx';
export type {
  EditorPanel,
  EditorPanelRailProps,
  EditorPanelStackProps,
} from './EditorPanels.tsx';
export { EditorPanelRail, EditorPanelStack } from './EditorPanels.tsx';
export type { FilterInputProps } from './FilterInput.tsx';
export { FilterInput } from './FilterInput.tsx';
export { PanelCount, PanelSearch, PanelSearchField } from './PanelSearch.tsx';
export type { PanelSearchState, PanelTally } from './panelSearchContext.ts';
export { usePanelNeedle, usePanelTally } from './panelSearchContext.ts';
export type { FixedPanelRowProps } from './FixedPanelRow.tsx';
export { FixedPanelRow } from './FixedPanelRow.tsx';
export type { HelpLabelProps } from './HelpLabel.tsx';
export { HelpLabel } from './HelpLabel.tsx';
export type {
  PanelEmptyProps,
  PanelMessageIntent,
  PanelMessageProps,
} from './PanelMessage.tsx';
export { PanelEmpty, PanelMessage } from './PanelMessage.tsx';
export type { PanelFrameProps } from './PanelFrame.tsx';
export { PanelFrame } from './PanelFrame.tsx';
export type { PanelRowProps } from './PanelRow.tsx';
export { PanelRow } from './PanelRow.tsx';
export type { PanelRailProps, RailPanel } from './PanelRail.tsx';
export type { PanelSectionProps } from './PanelSection.tsx';
export { PanelSection } from './PanelSection.tsx';
export type { PanelSettingsButtonProps } from './PanelSettingsButton.tsx';
export { PanelSettingsButton } from './PanelSettingsButton.tsx';
export type { PanelStatusTableProps } from './PanelStatusTable.tsx';
export { PanelStatusTable } from './PanelStatusTable.tsx';
export { PanelRail } from './PanelRail.tsx';
export type { LinkProps, SectionProps } from './Section.tsx';
export { Link, Section } from './Section.tsx';
export type {
  PanelDescriptor,
  SidePanelStackProps,
} from './SidePanelStack.tsx';
export { SidePanelStack } from './SidePanelStack.tsx';
export type { SpectrumColorSwatchProps } from './SpectrumColorSwatch.tsx';
export { SpectrumColorSwatch } from './SpectrumColorSwatch.tsx';
export type { CollapsedPanels } from './useCollapsedPanels.ts';
export { useCollapsedPanels } from './useCollapsedPanels.ts';
export { useConfirmOnEnter } from './useConfirmOnEnter.ts';
export type { PanelSettings, PanelSettingsValues } from './usePanelSettings.ts';
export { usePanelSettings } from './usePanelSettings.ts';
export type { PreferenceSettingsOptions } from './preferenceSettings.ts';
export { preferenceSettings } from './preferenceSettings.ts';
export type { FilterBox } from './useFilterBox.ts';
export { useFilterBox } from './useFilterBox.ts';
export type { RowPlace } from './rowReveal.ts';
export { rowRevealShift } from './rowReveal.ts';
export type {
  VirtualTableColumn,
  VirtualTableHandle,
  VirtualTableProps,
} from './VirtualTable.tsx';
export { VirtualTable } from './VirtualTable.tsx';
export type {
  RevealRowOptions,
  ScrolledRows,
  VirtualRows,
  VirtualRowsOptions,
} from './useVirtualRows.ts';
export { useVirtualRows } from './useVirtualRows.ts';
export type { VirtualWindowRows } from './useVirtualWindowRows.ts';
export { useVirtualWindowRows } from './useVirtualWindowRows.ts';
