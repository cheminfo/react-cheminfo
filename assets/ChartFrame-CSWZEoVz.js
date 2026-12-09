import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{h as t,n}from"./iframe-D14sUHI4.js";import{n as r}from"./joinClassNames-BbK_6p9Z.js";import{d as i,n as a,r as o,s}from"./chartAxisScale-W3xpoAvT.js";import{n as c,t as l}from"./OverlayLayer-Cb-fB1hx.js";import{_ as u,c as d,f,g as p,i as m,l as h,n as g,o as _,p as v,r as y,s as b,t as x}from"./chartFrameGeometry-B06gYM-2.js";import{n as S,t as C}from"./PlotClip-CafuzxQe.js";function w(e){let{orientation:t,scale:n,pixels:r,plot:i,label:a=``,layer:s=`both`,showGrid:c=!0,showTicks:l=!0}=e,u=t===`bottom`,d=n.domain[0]<0&&n.domain[1]>0,f=`${a}${o(n.exponent)}`;return(0,A.jsxs)(`g`,{className:`chart-axis chart-axis-${t}`,children:[s===`axis`?null:T(u,n,r,i,c,d),s===`grid`?null:E(u,n,r,i,l,f)]})}function T(e,t,n,r,i,a){let o=[];if(i)for(let i of t.values)a&&i===0||o.push((0,A.jsx)(`line`,{...k(e,s(n,i),r),style:_},`grid-${i}`));return a&&o.push((0,A.jsx)(`line`,{"data-chart-rule":`zero`,...k(e,s(n,0),r),style:f},`zero`)),o}function E(e,t,n,r,i,a){let o=[(0,A.jsx)(`line`,{...e?{x1:r.left,x2:r.right,y1:r.bottom,y2:r.bottom}:{x1:r.left,x2:r.left,y1:r.top,y2:r.bottom},style:y},`line`)];if(i)for(let i=0;i<t.values.length;i++){let a=t.values[i],c=t.labels[i];a!==void 0&&c!==void 0&&o.push(D(e,a,s(n,a),c,r))}if(a!==``){let n=i?p(e?`bottom`:`left`,t):0;o.push(O(e,r,n,a))}return o}function D(e,t,n,r,i){let a=e?{x1:n,x2:n,y1:i.bottom,y2:i.bottom+4}:{x1:i.left-4,x2:i.left,y1:n,y2:n},o=e?{x:n,y:i.bottom+16,textAnchor:`middle`}:{x:i.left-8,y:n,textAnchor:`end`,dominantBaseline:`middle`};return(0,A.jsxs)(`g`,{children:[(0,A.jsx)(`line`,{...a,style:h}),(0,A.jsx)(`text`,{...o,style:d,children:r})]},`tick-${t}`)}function O(e,t,n,r){if(e)return(0,A.jsx)(`text`,{x:(t.left+t.right)/2,y:t.bottom+n+14,textAnchor:`middle`,style:m,children:r},`title`);let i=t.left-n-4,a=(t.top+t.bottom)/2;return(0,A.jsx)(`text`,{x:i,y:a,textAnchor:`middle`,transform:`rotate(-90 ${i} ${a})`,style:m,children:r},`title`)}function k(e,t,n){return e?{x1:t,x2:t,y1:n.top,y2:n.bottom}:{x1:n.left,x2:n.right,y1:t,y2:t}}var A;function j(){return(j=e((()=>{a(),i(),u(),A=n(),w.__docgenInfo={description:`One axis of a figure: its rules, its line, its ticks and its title.

A domain that straddles zero always gets a rule there, whatever the grid is
doing, because it is the one line that says which side of nothing a value
fell on — and it is drawn between the grid and the axis in weight so it
reads as a landmark rather than as a second frame.
@param props - See {@link ChartAxisProps}.
@returns The axis.`,methods:[],displayName:`ChartAxis`,props:{orientation:{required:!0,tsType:{name:`union`,raw:`'bottom' | 'left'`,elements:[{name:`literal`,value:`'bottom'`},{name:`literal`,value:`'left'`}]},description:`Which edge of the plot the axis is written along.`},scale:{required:!0,tsType:{name:`ChartAxisScale`},description:"The niced axis, from `chartAxisScale`."},pixels:{required:!0,tsType:{name:`ChartScale`},description:`Data to pixels along this axis's own direction.`},plot:{required:!0,tsType:{name:`PlotRect`},description:`The rectangle the data is drawn in.`},label:{required:!1,tsType:{name:`string`},description:`What the axis measures, built with \`chartAxisTitle\`. Whatever power of ten
the labels were divided by is appended here, never by the caller.
@default '' — the axis carries no title`},layer:{required:!1,tsType:{name:`union`,raw:`'grid' | 'axis' | 'both'`,elements:[{name:`literal`,value:`'grid'`},{name:`literal`,value:`'axis'`},{name:`literal`,value:`'both'`}]},description:"Which half is drawn. The two halves straddle the data: a frame draws the\n`grid` half before it and the `axis` half after, so a rule never lies over\na mark and a tick is never buried under one.\n@default 'both'"},showGrid:{required:!1,tsType:{name:`boolean`},description:`Whether the plot is ruled at every tick.
@default true`},showTicks:{required:!1,tsType:{name:`boolean`},description:`Whether the tick marks and their labels are drawn.
@default true`}}}})))()}function M(){return(0,N.useContext)(P)}var N,P;function F(){return(F=e((()=>{N=t(),P=(0,N.createContext)(null)})))()}function I(e){let{width:t,height:n,x:i,y:a,children:o,overlay:s,busy:c=!1,label:u=``,margins:d={},geometry:f,svgProps:p,scalable:m=!1,className:h,testId:g}=e,_=(0,R.useId)(),y=f??x(t,n,i,a,d),{plot:S,xAxis:T,yAxis:E,x:D,y:O}=y,k={orientation:`bottom`,scale:T,pixels:D,plot:S,label:i.label,showGrid:i.showGrid,showTicks:i.showTicks??!0},A={orientation:`left`,scale:E,pixels:O,plot:S,label:a.label,showGrid:a.showGrid,showTicks:a.showTicks??!0};return(0,z.jsxs)(`div`,{className:r(`chart-frame`,h),style:m?L(t,n):v(t,n),"data-testid":g,children:[(0,z.jsxs)(`svg`,{...p,width:m?`100%`:Math.max(0,t),height:m?`100%`:Math.max(0,n),viewBox:m?`0 0 ${Math.max(0,t)} ${Math.max(0,n)}`:void 0,style:b,role:u===``?void 0:`img`,"aria-label":u===``?void 0:u,"aria-hidden":u===``||void 0,children:[(0,z.jsx)(C,{id:_,plot:S}),(0,z.jsx)(w,{...k,layer:`grid`}),(0,z.jsx)(w,{...A,layer:`grid`}),(0,z.jsx)(`g`,{clipPath:`url(#${_})`,children:o(y)}),(0,z.jsx)(w,{...k,layer:`axis`}),(0,z.jsx)(w,{...A,layer:`axis`})]}),s===void 0?null:(0,z.jsx)(l,{width:t,busy:c,children:(0,z.jsx)(P.Provider,{value:y,children:s})})]})}function L(e,t){return{position:`relative`,width:`100%`,maxWidth:Math.max(0,e),aspectRatio:`${Math.max(1,e)} / ${Math.max(1,t)}`}}var R,z;function B(){return(B=e((()=>{R=t(),c(),j(),S(),F(),g(),u(),z=n(),I.__docgenInfo={description:`The frame every chart in the family is drawn in: a plot rectangle, two
niced axes, a clip, and a layer of floating chrome over the top.

The grid goes down before the caller's marks and the axes go over them, so
a rule never crosses a point and a tick is never buried under one. The clip
is keyed on a generated id: two frames on a page would otherwise share one,
and the second would silently steal the first's.
@param props - See {@link ChartFrameProps}.
@returns The chart.`,methods:[],displayName:`ChartFrame`,props:{width:{required:!0,tsType:{name:`number`},description:"Total width, in pixels, normally from `useContainerSize`."},height:{required:!0,tsType:{name:`number`},description:`Total height.`},x:{required:!0,tsType:{name:`ChartAxisSpec`},description:`The horizontal axis.`},y:{required:!0,tsType:{name:`ChartAxisSpec`},description:`The vertical axis.`},children:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(frame: ChartFrameRender) => ReactNode`,signature:{arguments:[{type:{name:`ChartFrameRender`},name:`frame`}],return:{name:`ReactNode`}}},description:`What is drawn inside the plot, clipped to it: marks, outlines, a tracking
rectangle, in the order they should stack.`},overlay:{required:!1,tsType:{name:`ReactNode`},description:"What floats over the chart in HTML rather than SVG — an `OverlayBar`, a\nlegend, a readout. It is wrapped in an `OverlayLayer`, so it is not\nclipped, not scaled, and lets every pointer event through except on the\ncards themselves; and it reads the frame it floats over with\n`useChartFrame`, so a key held inside the plot follows the plot.\n@default undefined"},busy:{required:!1,tsType:{name:`boolean`},description:`Whether the figure is repainting, which the overlay reads to drop its
backdrop blur for a flat fill while a lasso is being dragged.
@default false`},label:{required:!1,tsType:{name:`string`},description:`What a screen reader is told the chart shows. Without it the chart is
decoration and is hidden from the reader.
@default '' — the chart is hidden from a screen reader`},margins:{required:!1,tsType:{name:`Partial`,elements:[{name:`ChartMargin`}],raw:`Partial<ChartMargins>`},description:`Room left around the plot, merged over the defaults — which already shrink
when an axis carries no title.
@default {}`},geometry:{required:!1,tsType:{name:`ChartFrameRender`},description:`The plot rectangle and mappings, already worked out by
\`chartFrameGeometry\` from the same size, axes and margins — for a figure
that needed them before it rendered.
@default undefined — the frame works them out itself`},svgProps:{required:!1,tsType:{name:`intersection`,raw:`Pick<
  SVGProps<SVGSVGElement>,
  | 'onPointerDown'
  | 'onPointerMove'
  | 'onPointerUp'
  | 'onPointerCancel'
  | 'onPointerLeave'
  | 'onLostPointerCapture'
  | 'onDoubleClick'
  | 'onKeyDown'
  | 'tabIndex'
  | 'cursor'
> & {
  /**
   * The SVG element, for a gesture measuring against it.
   * @default undefined — the frame's SVG is reached by nobody
   */
  ref?: Ref<SVGSVGElement>;
}`,elements:[{name:`Pick`,elements:[{name:`SVGProps`,elements:[{name:`SVGSVGElement`}],raw:`SVGProps<SVGSVGElement>`},{name:`union`,raw:`| 'onPointerDown'
| 'onPointerMove'
| 'onPointerUp'
| 'onPointerCancel'
| 'onPointerLeave'
| 'onLostPointerCapture'
| 'onDoubleClick'
| 'onKeyDown'
| 'tabIndex'
| 'cursor'`,elements:[{name:`literal`,value:`'onPointerDown'`},{name:`literal`,value:`'onPointerMove'`},{name:`literal`,value:`'onPointerUp'`},{name:`literal`,value:`'onPointerCancel'`},{name:`literal`,value:`'onPointerLeave'`},{name:`literal`,value:`'onLostPointerCapture'`},{name:`literal`,value:`'onDoubleClick'`},{name:`literal`,value:`'onKeyDown'`},{name:`literal`,value:`'tabIndex'`},{name:`literal`,value:`'cursor'`}]}],raw:`Pick<
  SVGProps<SVGSVGElement>,
  | 'onPointerDown'
  | 'onPointerMove'
  | 'onPointerUp'
  | 'onPointerCancel'
  | 'onPointerLeave'
  | 'onLostPointerCapture'
  | 'onDoubleClick'
  | 'onKeyDown'
  | 'tabIndex'
  | 'cursor'
>`},{name:`signature`,type:`object`,raw:`{
  /**
   * The SVG element, for a gesture measuring against it.
   * @default undefined — the frame's SVG is reached by nobody
   */
  ref?: Ref<SVGSVGElement>;
}`,signature:{properties:[{key:`ref`,value:{name:`Ref`,elements:[{name:`SVGSVGElement`}],raw:`Ref<SVGSVGElement>`,required:!1},description:`The SVG element, for a gesture measuring against it.
@default undefined — the frame's SVG is reached by nobody`}]}}]},description:`The SVG's handlers and ref, for a chart that answers gestures — a drag
that zooms or selects, a wheel, a double click.
@default undefined — the frame answers none`},scalable:{required:!1,tsType:{name:`boolean`},description:`Whether a still chart scales down with the box it is placed in — a
document read on a phone: its drawing keeps its proportions, its text
with it, and is never wider than \`width\`.
@default false — drawn at its width and height`},className:{required:!1,tsType:{name:`string`},description:`A class added to the wrapper, for a site placing the figure.
@default undefined`},testId:{required:!1,tsType:{name:`string`},description:`Value of the \`data-testid\` attribute of the wrapper, for the end-to-end
tests.
@default undefined`}}}})))()}export{w as a,M as i,B as n,j as o,F as r,I as t};