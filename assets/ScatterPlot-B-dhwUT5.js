import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{h as t,n}from"./iframe-uESZOzcb.js";import{c as r,d as i,n as a,t as o}from"./chartAxisScale-W3xpoAvT.js";import{E as s}from"./projectionFixtures-BRHPBgyq.js";import{n as c,t as l}from"./ChartFrame-BiRAfR5j.js";import{A as u,C as d,E as f,M as p,S as m,T as h,_ as g,a as _,b as v,c as y,d as b,f as x,i as S,j as C,k as w,l as T,m as ee,n as te,o as E,p as ne,r as D,s as re,t as ie,u as ae,v as oe,w as se,x as O,y as k}from"./useScatterLabels-DfesIvtp.js";function A(e){let{scores:t,groupOf:n,groups:r,axes:i}=e,{size:a=O,minimumPoints:o=3}=e;return{...f(t,n,r,i),standardDeviations:m(a),minimumPoints:o}}function j(e,t,n,r){let{standardDeviations:i,minimumPoints:a}=e;return se(e,{group:t,xAxis:n,yAxis:r,standardDeviations:i,minimumPoints:a})}function M(){return(M=e((()=>{d(),h()})))()}function N(e,t,n){let r=Math.cos(e.angle),i=Math.sin(e.angle),a=e.rx*e.rx,o=e.ry*e.ry,s=a*r*r+o*i*i,c=(a-o)*r*i,l=a*i*i+o*r*r,u=t.factor*n.factor,d=w({xx:t.factor*t.factor*s,xy:u*c,yy:n.factor*n.factor*l}),f={cx:t.offset+e.cx*t.factor,cy:n.offset+e.cy*n.factor,rx:d.rx,ry:d.ry,angleDegrees:d.angle*P/Math.PI};return!Number.isFinite(f.cx)||!Number.isFinite(f.cy)||!Number.isFinite(f.rx)||!Number.isFinite(f.ry)||!Number.isFinite(f.angleDegrees)?null:f}function ce(e,t=F){let n=Number.isFinite(t)?Math.max(I,Math.floor(t)):F,r=Math.cos(e.angle),i=Math.sin(e.angle),a=Array(n);for(let t=0;t<n;t++){let o=2*Math.PI*t/n,s=e.rx*Math.cos(o),c=e.ry*Math.sin(o);a[t]={x:e.cx+s*r-c*i,y:e.cy+s*i+c*r}}return a}var P,F,I;function L(){return(L=e((()=>{u(),P=180,F=64,I=3})))()}function R(e,t,n,r,i){let a=N(t,n,r);return a===null?B(e,t,n,r,i):z(e,a,i)}function z(e,t,n){let{cx:i,cy:a,rx:o,ry:s,angleDegrees:c}=t,l={"data-group":e,opacity:n.opacity};if(s>0)return(0,H.jsx)(`ellipse`,{...l,...V(n),cx:r(i),cy:r(a),rx:r(o),ry:r(s),transform:`rotate(${r(c)} ${r(i)} ${r(a)})`},e);let u=c*Math.PI/W,d=o*Math.cos(u),f=o*Math.sin(u);return(0,H.jsx)(`line`,{...l,fill:`none`,stroke:n.color,strokeWidth:U,x1:r(i-d),y1:r(a-f),x2:r(i+d),y2:r(a+f)},e)}function B(e,t,n,i,a){let o=ce(t),s=``;for(let e=0;e<o.length;e++){let t=o[e];if(t===void 0)continue;let a=r(n.offset+t.x*n.factor),c=r(i.offset+t.y*i.factor);s+=`${e===0?`M`:`L`}${a} ${c}`}return(0,H.jsx)(`path`,{"data-group":e,d:s===``?s:`${s}Z`,opacity:a.opacity,...V(a)},e)}function V(e){let t=e.fillOpacity??.1;return t>0?{fill:e.color,fillOpacity:t}:{fill:`none`}}var H,U,W;function G(){return(G=e((()=>{i(),L(),H=n(),U=1.5,W=180,R.__docgenInfo={description:`One group outline, mapped onto a plot and ready to be drawn.

The region is fill only, with no boundary drawn: a stroked edge reads as a
measured limit the ellipse never claims to be, and it competes with the dots
the reader is there to count. The fill is deliberately faint for the same
reason it is the whole shape — fills stack where groups overlap, and a tint
heavy enough to see on its own turns two overlapping species into a third
colour the reader then looks for in the legend.

A group whose points lie on a straight line is drawn as the segment it
actually is, and that one is stroked, since a shape of no height fills to
nothing: that a group is perfectly correlated in these two axes is a
finding, and dropping its outline would hide it.
@param group - Which group it belongs to, for the key and the attribute the tests read.
@param ellipse - The outline in data units, from \`confidenceEllipse\` or \`scatterPairEllipse\`.
@param scaleX - Data to pixels, horizontally.
@param scaleY - Data to pixels, vertically; its \`factor\` is negative.
@param ink - See {@link ScatterOutlineInk}.
@returns The element, keyed by group.`,methods:[],displayName:`scatterOutlineShape`}})))()}var K,q,J;function Y(){return(Y=e((()=>{K=t(),d(),M(),G(),q=n(),J=(0,K.memo)(function(e){let{x:t,y:n,groupOf:r,colors:i,scaleX:a,scaleY:o,size:c=O,minimumPoints:l=3,opacities:u,fillOpacity:d}=e,f=A({scores:s([t,n]),groupOf:r,groups:i.length,axes:2,size:c,minimumPoints:l}),p=[];for(let e=0;e<i.length;e++){let t=i[e];if(t===void 0)continue;let n=j(f,e,0,1);if(n===null)continue;let r={color:t,opacity:u?.[e],fillOpacity:d};p.push(R(e,n,a,o,r))}return(0,q.jsx)(`g`,{"data-layer":`ellipses`,children:p})}),J.__docgenInfo={description:`One outline per group, drawn through both scales.

The outline is measured in the data's own units and drawn in pixels, and the
two axes almost never carry the same number of units per pixel — so scaling
the two radii and keeping the data-space angle would draw an ellipse of the
wrong shape at the wrong tilt. \`scatterOutlineShape\` transforms the spread
first and decomposes it after, which is exact on a linear axis.

The outlines are drawn under the dots, which is what lets the region be
filled at all: the fill says where a group sits without taking the dots the
reader is there to count.
@param props - See {@link ScatterEllipseLayerProps}.
@returns The outlines.`,methods:[],displayName:`ScatterEllipseLayer`,props:{x:{required:!0,tsType:{name:`ArrayLike`,elements:[{name:`number`}],raw:`ArrayLike<number>`},description:`Horizontal coordinate of every point, in data units.`},y:{required:!0,tsType:{name:`ArrayLike`,elements:[{name:`number`}],raw:`ArrayLike<number>`},description:`Vertical coordinate of every point, in the same order.`},groupOf:{required:!0,tsType:{name:`ArrayLike`,elements:[{name:`number`}],raw:`ArrayLike<number>`},description:"Which group each point belongs to, as an index into `colors`. A point with\n`-1`, or an index outside the range, is left out of every outline."},colors:{required:!0,tsType:{name:`unknown`},description:`The colour of each group, in group order.`},scaleX:{required:!0,tsType:{name:`ChartScale`},description:`Data to pixels, horizontally.`},scaleY:{required:!0,tsType:{name:`ChartScale`},description:"Data to pixels, vertically; its `factor` is negative."},size:{required:!1,tsType:{name:`union`,raw:`EllipseCoverageSize | EllipseStandardDeviationSize`,elements:[{name:`EllipseCoverageSize`},{name:`EllipseStandardDeviationSize`}]},description:`How much of each group its outline holds.
@default { kind: 'coverage', probability: 0.95 }`},minimumPoints:{required:!1,tsType:{name:`number`},description:`How many points a group needs before it is outlined at all. Below it the
shape says more about the sample than about the group. A caption that has
to account for the groups left out reads them from \`scatterSkippedGroups\`,
over a \`scatterGroupSpread\` of the same points, size and minimum.
@default 3`},opacities:{required:!1,tsType:{name:`unknown`},description:`How strongly each outline is drawn, in group order.
@default undefined — every outline is drawn at full strength`},fillOpacity:{required:!1,tsType:{name:`number`},description:`How solid each region is; \`0\` draws nothing at all, since the fill is the
whole outline. Turn it down when many groups overlap, since the fills
compound.
@default SCATTER_OUTLINE_FILL_OPACITY`}}}})))()}function le(e){let{x:t,y:n,width:r,height:i}=e,a=Z(e.xAxis),o=Z(e.yAxis),{viewport:s,onViewportChange:c,wheelZoom:l=!1}=e,{wheelZoomDelay:u}=e,[d,f]=(0,Q.useState)(null),m=s===void 0?d:s,h=(0,Q.useMemo)(()=>({x:X(a),y:X(o)}),[a,o]),g=(0,Q.useMemo)(()=>m===null?{x:a,y:o}:{x:{...a,domain:m.x,nice:!1},y:{...o,domain:m.y,nice:!1}},[m,a,o]),_=(0,Q.useMemo)(()=>x(t,n,r,i,g.x,g.y),[t,n,r,i,g]),y=(0,Q.useCallback)(e=>{s===void 0&&f(e),c?.(e)},[c,s]),b=(0,Q.useCallback)(()=>{m!==null&&y(null)},[y,m]),S=p({enabled:l,delay:u,onZoom:(e,t,n)=>{y(ee(h,m,e,t,n))}}),C=(0,Q.useMemo)(()=>{if(m===null)return;let{points:e,rect:t}=_;return v(e,{minX:t.x,minY:t.y,maxX:t.x+t.width,maxY:t.y+t.height})},[m,_]);return{..._,xAxis:g.x,yAxis:g.y,viewport:m,inside:C,ref:S.ref,reset:b}}function X(e){return o(e.domain[0],e.domain[1],{count:e.tickCount,nice:e.nice}).domain}function Z(e){let{domain:t,label:n,tickCount:r,showGrid:i,showTicks:a,nice:o}=e,[s,c]=t;return(0,Q.useMemo)(()=>({domain:[s,c],label:n,tickCount:r,showGrid:i,showTicks:a,nice:o}),[s,c,n,r,i,a,o])}var Q;function ue(){return(ue=e((()=>{Q=t(),a(),C(),k(),T()})))()}function de(e){let{x:t,y:n,width:r,height:i,xAxis:a,yAxis:o,groupOf:s,groups:c}=e,{mutedGroups:u,shapeOf:d,shapes:f}=e,{ellipse:p=null,ellipseMinimumPoints:m}=e,{ellipseFillOpacity:h,showGroupMeans:v,markers:y}=e,{pointRadius:x=3.5,outlinedFrom:C,pointLabels:w}=e,{showGroupLabels:T=!1,selected:ee,defaultSelected:E}=e,{onSelectionChange:D,selectMode:ie,onHoverChange:oe,onPinChange:se}=e,{onPointDoubleClick:O,onLassoChange:k,touchLasso:A,viewport:j}=e,{onViewportChange:M,wheelZoom:N,wheelZoomDelay:ce,overlay:P}=e,{label:F,className:I,testId:L}=e,R=le({x:t,y:n,width:r,height:i,xAxis:a,yAxis:o,viewport:j,onViewportChange:M,wheelZoom:N,wheelZoomDelay:ce}),{points:z,rect:B,toX:V,toY:H,inside:U,geometry:W}=R,{ref:G,reset:K}=R,q=(0,fe.useMemo)(()=>ae(c,u),[c,u]),Y=te(z,{pointLabels:w,showGroupLabels:T,groups:c,groupOf:s,colors:q.colors,radius:x,bounds:B}),X=S({points:z,originX:B.x,originY:B.y,selected:ee,defaultSelected:E,onSelectionChange:D,selectMode:ie,touchLasso:A,included:U,hoverRadius:x+8,onHoverChange:oe,onPinChange:se,onLassoChange:k});function Z(e){let t=X.openAt(e);if(t===null||O===void 0){K();return}O(t)}return(0,$.jsx)(l,{width:r,height:i,x:R.xAxis,y:R.yAxis,geometry:W,busy:X.lasso.drawing,overlay:P,className:I,testId:L,label:F??ne(a,o,z.x.length),children:()=>(0,$.jsxs)($.Fragment,{children:[p===null||s===void 0?null:(0,$.jsx)(J,{x:t,y:n,groupOf:s,colors:q.colors,opacities:q.opacities,scaleX:V,scaleY:H,size:p,minimumPoints:m,fillOpacity:h}),(0,$.jsx)(_,{points:z,groupOf:s,colors:q.colors,opacities:q.opacities,shapeOf:d,shapes:f,radius:x,outlinedFrom:C}),(0,$.jsx)(g,{points:z,selected:X.selection.mask,hovered:X.hover.hovered,focused:X.keyboard.cursor,radius:x,groupOf:s,colors:q.colors,showGroupMeans:v,marks:b(y,V,H)}),(0,$.jsx)(re,{labels:Y,radius:x,lassoPath:X.lasso.pathData}),(0,$.jsx)(`rect`,{...B,ref:G,fill:`transparent`,tabIndex:0,onKeyDown:X.keyboard.onKeyDown,onDoubleClick:Z,...X.surface})]})})}var fe,$;function pe(){return(pe=e((()=>{fe=t(),c(),Y(),oe(),y(),E(),T(),ue(),D(),ie(),$=n(),de.__docgenInfo={description:`A cloud of points with a lasso, group outlines and a hover card.

It knows nothing about what produced the coordinates, so the same component
draws a scores map, a k-means result and a UMAP embedding. The point layer
carries no event handlers at all — one transparent rectangle takes every
gesture and the hit tests run over a coordinate array — which is what keeps
two thousand dots inside a frame and what would let a canvas replace the
layer without touching anything else.
@param props - See {@link ScatterPlotProps}.
@returns The plot.`,methods:[],displayName:`ScatterPlot`,props:{groupOf:{required:!1,tsType:{name:`ArrayLike`,elements:[{name:`number`}],raw:`ArrayLike<number>`},description:"Which group each point belongs to, as an index into `groups`. A point with\n`-1`, `NaN`, or an index outside the range, is drawn in the muted ink and\nleft out of every outline.\n@default undefined — every point is one crowd"},groups:{required:!1,tsType:{name:`unknown`},description:`The groups, in the order they are coloured and listed.
@default undefined`},mutedGroups:{required:!1,tsType:{name:`ReadonlySet`,elements:[{name:`string`}],raw:`ReadonlySet<string>`},description:`Which groups are drawn faint, by id — what a legend entry switches.
@default undefined — every group is drawn in full`},shapeOf:{required:!1,tsType:{name:`ArrayLike`,elements:[{name:`number`}],raw:`ArrayLike<number>`},description:"Which shape each point takes, as an index into `shapes`: a second\ngrouping of the same points, drawn while colour keeps the first. A point\nwith `-1`, `NaN`, or an index outside the range, is a disc.\n@default undefined — every point is a disc"},shapes:{required:!1,tsType:{name:`unknown`},description:"The shapes, in the order `shapeOf` names them.\n@default undefined"},pointRadius:{required:!1,tsType:{name:`number`},description:`Radius of a dot, in pixels. A cloud draws the dot at the middle of its box
at this size, one at the front larger and one at the back smaller.
@default 3.5`},outlinedFrom:{required:!1,tsType:{name:`number`},description:`The index from which points are drawn as outlines rather than filled.

It is how a sample the model was built from is told from one placed into
it afterwards: the first kind helped choose where the axes point and is
bound to sit somewhere reasonable, while the second can land anywhere.
Points before it are filled, points from it on are hollow.
@default undefined — every point is filled`},pointLabels:{required:!1,tsType:{name:`ReadonlyArray`,elements:[{name:`union`,raw:`string | undefined`,elements:[{name:`string`},{name:`undefined`}]}],raw:`ReadonlyArray<string | undefined>`},description:`What each point is called, written beside its own dot. A point whose entry
is \`undefined\` is left unnamed, so a caller may label the twenty samples
it cares about and leave the crowd alone.

Names are placed so that no two overlap: one that cannot be fitted near
its own dot is moved aside with a line back to it, and one with nowhere
left to go is dropped rather than written over another.
@default undefined — no point is named`},showGroupLabels:{required:!1,tsType:{name:`boolean`},description:"Whether each group's name is written once, over the middle of that group.\nIt needs `groupOf` and `groups`, since it is their names it writes. They\nare placed like `pointLabels`, biggest group first, so the name that\nspeaks for the most samples keeps the middle of its own crowd.\n@default false"},selected:{required:!1,tsType:{name:`unknown`},description:`The selected rows. Present, the caller owns the selection; the outline
drawn while a lasso is being dragged stays inside the component either
way, so a controlled parent is never asked to re-render sixty times a
second.
@default undefined — the figure keeps its own`},defaultSelected:{required:!1,tsType:{name:`unknown`},description:`The rows selected before the reader touches anything.
@default undefined — nothing is selected`},onSelectionChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(change: SelectionChange) => void`,signature:{arguments:[{type:{name:`SelectionChange`},name:`change`}],return:{name:`void`}}},description:`Called when a lasso is released, a dot is clicked, or the keyboard commits
— never while a lasso is being drawn, and never while a cloud is turned.
@default undefined`},selectMode:{required:!1,tsType:{name:`union`,raw:`'replace' | 'add' | 'remove'`,elements:[{name:`literal`,value:`'replace'`},{name:`literal`,value:`'add'`},{name:`literal`,value:`'remove'`}]},description:`What a gesture does to the selection when no modifier is held. Shift
always adds and Alt always removes, whatever this says.
@default 'replace'`},onHoverChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(index: number) => void`,signature:{arguments:[{type:{name:`number`},name:`index`}],return:{name:`void`}}},description:`Called with the row under the pointer, or \`-1\` when the pointer is on
none.
@default undefined`},onPinChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(index: number) => void`,signature:{arguments:[{type:{name:`number`},name:`index`}],return:{name:`void`}}},description:"Called with the row whose card the reader pinned, or `-1`.\n@default undefined"},onPointDoubleClick:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(point: ScatterPointOpen) => void`,signature:{arguments:[{type:{name:`ScatterPointOpen`},name:`point`}],return:{name:`void`}}},description:`Called when the reader double-clicks a point: the gesture for "tell me
more about this one", or "let me change it".

A double click is also two clicks, so the point is selected first and its
card pinned. That is deliberate: the alternative is to hold every single
click for the length of the double-click interval before acting on it, and
clicking a dot is the commonest gesture in the figure — making it feel
slow to save a redundant selection on the rarest one is the wrong trade.
On a cloud it fires whichever gesture a drag is set to, since a double
click is not a drag.
@default undefined`},onLassoChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(drawing: boolean) => void`,signature:{arguments:[{type:{name:`boolean`},name:`drawing`}],return:{name:`void`}}},description:`Called when a lasso starts being drawn and again when it ends, and never
in between.

The floating chrome reads the drag from the overlay surface instead, which
costs the caller nothing. This is for the piece of chrome that has to say
what letting go will do while sitting *outside* the figure — a caption in
the flow beneath it, which cannot reach that surface.
@default undefined`},wheelZoomDelay:{required:!1,tsType:{name:`number`},description:`How long the pointer has to rest over the figure before the wheel is
caught, in milliseconds.
@default CHART_WHEEL_DWELL`},overlay:{required:!1,tsType:{name:`ReactNode`},description:`What floats over the figure — an \`OverlayBar\`, a legend, a caption, a
readout.
@default undefined`},label:{required:!1,tsType:{name:`string`},description:`What a screen reader is told the figure shows.
@default a sentence built from the axis names and the point count`},className:{required:!1,tsType:{name:`string`},description:`A class for the figure's outermost element, for a site placing it.
@default undefined`},testId:{required:!1,tsType:{name:`string`},description:"Value of the `data-testid` attribute of the wrapper.\n@default undefined"},x:{required:!0,tsType:{name:`ArrayLike`,elements:[{name:`number`}],raw:`ArrayLike<number>`},description:`Horizontal coordinate of every point, in data units.`},y:{required:!0,tsType:{name:`ArrayLike`,elements:[{name:`number`}],raw:`ArrayLike<number>`},description:`Vertical coordinate of every point, in the same order.`},width:{required:!0,tsType:{name:`number`},description:"Total width, in pixels, from `useContainerSize`."},height:{required:!0,tsType:{name:`number`},description:`Total height.`},xAxis:{required:!0,tsType:{name:`ChartAxisSpec`},description:`The horizontal axis.`},yAxis:{required:!0,tsType:{name:`ChartAxisSpec`},description:`The vertical axis.`},ellipse:{required:!1,tsType:{name:`union`,raw:`EllipseSize | null`,elements:[{name:`union`,raw:`EllipseCoverageSize | EllipseStandardDeviationSize`,elements:[{name:`EllipseCoverageSize`},{name:`EllipseStandardDeviationSize`}]},{name:`null`}]},description:"How large the group outlines are, or `null` for none.\n@default null"},ellipseMinimumPoints:{required:!1,tsType:{name:`number`},description:`How many points a group needs before it is outlined at all. Below it the
shape says more about the sample than about the group.
@default 3`},ellipseFillOpacity:{required:!1,tsType:{name:`number`},description:`How solid each group outline is; \`0\` draws nothing at all, since the fill
is the whole outline. Turn it down when many groups overlap, since the
fills compound where two of them cross.
@default SCATTER_OUTLINE_FILL_OPACITY`},showGroupMeans:{required:!1,tsType:{name:`boolean`},description:`Whether each group's average is marked with a cross.
@default false`},markers:{required:!1,tsType:{name:`unknown`},description:`Points drawn over the cloud that are not samples.
@default undefined`},touchLasso:{required:!1,tsType:{name:`boolean`},description:`Whether a drag on a touch screen draws a lasso rather than scrolling the
page. Off, because a chart that traps the page scroll on a phone is a
worse fault than a missing gesture.
@default false`},viewport:{required:!1,tsType:{name:`union`,raw:`ChartViewport | null`,elements:[{name:`ChartViewport`},{name:`null`}]},description:`The frame the plot is zoomed into, in data units. Present, the caller owns
the zoom; \`null\` shows the whole of both axes. A frame reaching outside
the axes is pulled back inside them — the reader can never zoom out past
the picture they started with. A double click on empty ground puts the
frame back around every point.
@default undefined — the plot keeps its own frame`},onViewportChange:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(viewport: ChartViewport | null) => void`,signature:{arguments:[{type:{name:`union`,raw:`ChartViewport | null`,elements:[{name:`ChartViewport`},{name:`null`}]},name:`viewport`}],return:{name:`void`}}},description:`Called with the frame a wheel or a double click asks for, and with \`null\`
when it has reached back out to the whole of the data.
@default undefined`},wheelZoom:{required:!1,tsType:{name:`boolean`},description:`Whether the wheel zooms about the pointer, once the pointer has rested
over the plot for \`wheelZoomDelay\`. Off, because a figure set in a page of
prose must not take the reader's scroll on their way past it; a figure
given a panel of its own should turn it on.
@default false`}}}})))()}export{M as a,R as i,pe as n,A as o,G as r,j as s,de as t};