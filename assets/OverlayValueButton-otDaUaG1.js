import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t}from"./iframe-BAqgoezt.js";import{n,t as r}from"./icon-MgdCBS9r.js";import{n as i,t as a}from"./HelpTooltip-BNqJUPan.js";import{i as o,n as s}from"./overlaySurface-BnrR289m.js";import{n as c,t as l}from"./useOverlayInteraction-axPrpv1i.js";function u(e){let{colors:t}=e,{metrics:n}=o(),r=t.length>h?h-1:t.length,i=t.length-r,a=p(n),s=[];for(let e=0;e<r;e++){let n=t[e];n!==void 0&&s.push((0,m.jsx)(`span`,{style:d(n,a)},`${e}:${n}`))}return(0,m.jsxs)(`span`,{"aria-hidden":`true`,style:g,children:[s,i>0?(0,m.jsx)(`span`,{style:f(n),children:`+${i}`}):null]})}function d(e,t){return{display:`inline-block`,width:t,height:t,borderRadius:`50%`,background:e,boxShadow:t>=6?`inset 0 0 0 1px var(--border)`:void 0}}function f(e){return{fontSize:Math.max(9,e.labelSize-1),fontVariantNumeric:`tabular-nums`,fontWeight:600,lineHeight:1}}function p(e){return Math.max(4,Math.round(e.buttonSize/6))}var m,h,g;function _(){return(_=e((()=>{s(),m=t(),h=4,g={display:`inline-flex`,alignItems:`center`,gap:2},u.__docgenInfo={description:`The colours of a figure, as the glyph of the control that changes them.

Every other icon on a bar has to be learned before it means anything. This
one does not: a reader who has just looked at four groups of dots knows what
a row of those four colours opens, which is why the control that picks what
the figure is coloured by wears its palette rather than a paint-pot.

Past four colours it becomes three and a count. Eight dots inside a
twenty-four pixel button is a smear, and a smear says less about the figure
than three honest colours and the news that there are more.
@param props - See {@link OverlaySwatchIconProps}.
@returns The row of dots.`,methods:[],displayName:`OverlaySwatchIcon`,props:{colors:{required:!0,tsType:{name:`unknown`},description:`The colours the figure is drawn in, in the order it draws them. Hand it
the very colours on the chart: the whole point of this glyph is that a
reader recognises the plot in it without being taught anything.`}}}})))()}function v(e,t){return w(e,t,{padding:`0 ${e.paddingX}px`,borderRadius:e.controlRadius+1,background:T(t)?`var(--surface-sunken)`:`transparent`})}function y(e,t){return w(e,t,{padding:`0 ${e.paddingX+2}px`,borderRadius:e.controlHeight/2,background:`var(--surface-sunken)`,hairline:{boxShadow:T(t)?`inset 0 0 0 1px var(--border)`:void 0}})}function b(){return{color:`var(--text)`,fontWeight:600}}function x(){return{color:`var(--text-muted)`,fontWeight:500}}function S(e){return{width:1,height:Math.max(10,e.controlHeight-14),background:`var(--border)`,margin:`0 ${E}px`}}function C(){return{display:`inline-flex`,color:`var(--text-faint)`}}function w(e,t,n){let{disabled:r=!1}=t;return{boxSizing:`border-box`,display:`inline-flex`,alignItems:`center`,gap:E,minWidth:e.buttonSize,height:e.controlHeight,padding:n.padding,border:`none`,borderRadius:n.borderRadius,background:n.background,color:`var(--text)`,...n.hairline,font:`inherit`,fontSize:e.fontSize,lineHeight:1,whiteSpace:`nowrap`,cursor:r?`default`:`pointer`,opacity:r?.6:1}}function T(e){let{hovered:t=!1,active:n=!1,disabled:r=!1}=e;return!r&&(t||n)}var E;function D(){return(D=e((()=>{E=4})))()}function O(e){let{label:t,value:n,keyWord:i=t,showKey:s=!0,swatches:l}=e,{active:d=!1,disabled:f=!1,disabledReason:p}=e,{opensMenu:m=!1,onClick:h,testId:g,help:_}=e,{metrics:y}=o(),{hovered:S,handlers:w}=c(),T=`${t} — ${n}`,E=f?p:void 0,D=(0,A.jsxs)(`button`,{type:`button`,title:E??(_===void 0?T:void 0),"aria-label":T,"aria-haspopup":m?`menu`:void 0,"aria-expanded":m?d:void 0,disabled:f,"data-testid":g,style:v(y,{hovered:S,active:d,disabled:f}),onClick:h,...w,children:[l===void 0||l.length===0?null:(0,A.jsx)(u,{colors:l}),s?(0,A.jsx)(`span`,{style:x(),children:i}):null,(0,A.jsx)(`span`,{style:b(),children:n}),(0,A.jsx)(`span`,{"aria-hidden":`true`,style:C(),children:(0,A.jsx)(r,{icon:`caret-down`,size:k(y.fontSize)})})]});return _===void 0||E!==void 0?D:(0,A.jsx)(a,{content:_,children:D})}function k(e){return e+2}var A;function j(){return(j=e((()=>{n(),i(),_(),s(),D(),l(),A=t(),O.__docgenInfo={description:`A setting written as its own value, with a caret saying it can be changed.

It does the job of a caption beside a segmented control or a native select
at the cost of no box at all. The reader scans the bar and reads
\`Species\` and \`95%\`, which is how the figure is drawn; the names of the two
settings are one press away and in every announcement.
@param props - See {@link OverlayValueButtonProps}.
@returns The button.`,methods:[],displayName:`OverlayValueButton`,props:{label:{required:!0,tsType:{name:`string`},description:"What the setting is called, in full and phrased as the question the reader\nalready has: `Colour by`, `Group outlines`. It is never the thing written\non the bar — it goes into `title` and `aria-label` with the value after\nit, so a button showing `Species` still announces `Colour by — Species`."},value:{required:!0,tsType:{name:`string`},description:"What the setting is currently on, which is the thing actually written:\n`Species`, `95%`. Write the answer rather than the jargon."},keyWord:{required:!1,tsType:{name:`string`},description:`The one word written in front of the value on a roomy bar.
@default the label, which is right wherever the name is already one word`},showKey:{required:!1,tsType:{name:`boolean`},description:`Whether that key word is written. This is the first thing a narrowing bar
turns off: the name of a setting is read once and its value every time.
@default true`},swatches:{required:!1,tsType:{name:`unknown`},description:`The figure's own colours, drawn as a row of dots in front of the words. A
reader who has just looked at four groups of dots recognises them without
being taught anything, which is worth more than any paint-pot glyph.
@default undefined — no dots are drawn`},help:{required:!1,tsType:{name:`HelpContent`},description:`What the setting does, in a sentence, opened as the family's help card
when the pointer rests on the button — in place of the plain tooltip
naming the setting and its value, which the button then leaves to its
accessible name.
@default undefined — the pointer is told the name and the value`},active:{required:!1,tsType:{name:`boolean`},description:`Whether the choices behind it are showing.
@default false`},disabled:{required:!1,tsType:{name:`boolean`},description:`Whether it cannot be pressed.
@default false`},disabledReason:{required:!1,tsType:{name:`string`},description:`Why it cannot be pressed, which the pointer is told in place of the name.
A greyed control that does not say why is worse than one that is missing.
@default undefined — the pointer is still told the name and the value`},opensMenu:{required:!1,tsType:{name:`boolean`},description:`Whether pressing it opens a menu, which is what tells a screen reader
there is more behind the words than a press.
@default false`},onClick:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`Called when it is pressed. Leave it out inside a popover, which listens on
the wrapper it puts around the button and would otherwise be told twice.
@default undefined — nothing of its own happens`},testId:{required:!1,tsType:{name:`string`},description:"Value of the `data-testid` attribute.\n@default undefined"}}}})))()}export{S as a,u as c,C as i,_ as l,j as n,y as o,D as r,b as s,O as t};