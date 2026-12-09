import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t}from"./iframe-CmVoaes5.js";import{n,t as r}from"./icon-CZJ8Zimi.js";import{n as i,t as a}from"./HelpTooltip-CXJVMNPv.js";import{i as o,n as s}from"./overlaySurface-SP-10ULH.js";import{a as c,t as l}from"./overlayControlStyles-CHJuc1L3.js";import{n as u,t as d}from"./useOverlayInteraction-TlzAxCx8.js";function f(e){let{icon:t,label:n,value:i,active:s=!1,disabled:l=!1}=e,{disabledReason:d,opensMenu:f=!1,onClick:g,testId:_}=e,{untitled:v=!1}=e,{metrics:y}=o(),{hovered:b,handlers:x}=u(),S=i===void 0?n:`${n} — ${i}`,C=l&&d!==void 0?d:S,w=(0,m.jsx)(`button`,{type:`button`,className:`no-print`,"aria-label":S,"aria-haspopup":f?`menu`:void 0,"aria-expanded":f?s:void 0,"aria-pressed":f?void 0:s,disabled:l,"data-testid":_,style:c(y,{hovered:b,active:s,disabled:l}),onClick:g,...x,children:typeof t==`string`?(0,m.jsx)(r,{icon:t,size:p(y.buttonSize)}):t});return v?w:(0,m.jsx)(a,{content:{title:C},placement:`bottom`,children:(0,m.jsx)(`span`,{style:h,children:w})})}function p(e){return Math.max(12,Math.round(e*.55))}var m,h;function g(){return(g=e((()=>{n(),i(),l(),s(),d(),m=t(),h={display:`inline-flex`},f.__docgenInfo={description:`One setting reduced to its glyph.

A bar of named controls over an embedded figure spends more of the picture
on its own words than the figure spends on the data, so on the bar a setting
is a glyph and its name is what the pointer and the screen reader are told.
That trade is only honest while the name is always there, which is why the
label is required rather than optional and why it carries the current value
with it: an icon nobody can name is a control nobody presses.
@param props - See {@link OverlayIconButtonProps}.
@returns The button.`,methods:[],displayName:`OverlayIconButton`,props:{icon:{required:!0,tsType:{name:`union`,raw:`IconName | ReactElement`,elements:[{name:`IconName`},{name:`ReactElement`}]},description:`The glyph: a Blueprint icon name, or an element of the caller's own — an
inline \`<svg>\` drawing the very mark the figure draws, which is the one
kind of icon a reader does not have to learn.`},label:{required:!0,tsType:{name:`string`},description:"What the setting is called, phrased as the question the reader already\nhas: `Colour by`, `Group outlines`. It is the button's `aria-label` and\nthe family's help card the pointer opens on it, because a glyph says\nnothing until it is named — that is the price of an icon-only bar, and it\nis paid here rather than left to each caller to remember."},value:{required:!1,tsType:{name:`string`},description:"What the setting is currently on, written after the name as\n`label — value`. Give it wherever there is one: `Colour by — species`\nanswers the reader's actual question, where `Colour by` alone only tells\nthem which question the button asks.\n@default undefined — the name alone"},active:{required:!1,tsType:{name:`boolean`},description:`Whether the choices behind it are showing, or the thing it turns on is on.
@default false`},disabled:{required:!1,tsType:{name:`boolean`},description:`Whether it cannot be pressed.
@default false`},disabledReason:{required:!1,tsType:{name:`string`},description:`Why it cannot be pressed, which the pointer is told in place of the name.
A greyed glyph that does not say why is the one thing worse than a glyph.
@default undefined — the pointer is still told the name`},opensMenu:{required:!1,tsType:{name:`boolean`},description:`Whether pressing it opens a menu. Its state is then announced as a menu
that is open or shut rather than as a button that is pressed, which is
what tells a screen reader there is more behind it.
@default false`},onClick:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`Called when it is pressed. Leave it out inside a popover, which listens on
the wrapper it puts around the button and would otherwise be told twice.
@default undefined — nothing of its own happens`},untitled:{required:!1,tsType:{name:`boolean`},description:`Whether the pointer is left without the help card naming the button, for
a button that already opens a card of its own on hover: the two would
otherwise stack. The screen reader is still told the name.
@default false`},testId:{required:!1,tsType:{name:`string`},description:"Value of the `data-testid` attribute.\n@default undefined"}}}})))()}export{g as n,f as t};