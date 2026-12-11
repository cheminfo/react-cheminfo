import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{h as t,n}from"./iframe-Bc54ZVwt.js";import{n as r,t as i}from"./icon-DUE2xYtm.js";import{t as a}from"./clamp-M7_x50VL.js";import{a as o,t as s}from"./numberText-BusbviBU.js";import{n as c,t as l}from"./HelpTooltip-BJ5V4vpQ.js";import{n as u,t as d}from"./NumberInput-cIEXLBbh.js";import{n as f,t as p}from"./usePointerDrag-B76er8Cj.js";function m(e){let{value:t,options:n,onChange:r,ariaLabel:i,disabled:a=!1}=e;return(0,h.jsx)(`select`,{className:`affix-select`,value:t,"aria-label":i,disabled:a,onChange:e=>r(e.currentTarget.value),children:n.map(e=>(0,h.jsx)(`option`,{value:e,children:e},e))})}var h;function g(){return(g=e((()=>{h=n(),m.__docgenInfo={description:"A choice worn inside a box as its affix — the unit of a quantity, `nm` or\n`px` — in the box's type and on its line, as a fixed affix is\n(`.input-affix`, styles/chrome.css). Pass it as a `NumberInput`'s or an\n`InputGroup`'s `rightElement`.\n@param props - See {@link AffixSelectProps}.\n@returns The select.",methods:[],displayName:`AffixSelect`,props:{value:{required:!0,tsType:{name:`string`},description:`The value chosen.`},options:{required:!0,tsType:{name:`unknown`},description:`The values offered, each shown as it is written.`},onChange:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(value: string) => void`,signature:{arguments:[{type:{name:`string`},name:`value`}],return:{name:`void`}}},description:`Called with the value chosen.`},ariaLabel:{required:!0,tsType:{name:`string`},description:`Its accessible name: the select has no label of its own.`},disabled:{required:!1,tsType:{name:`boolean`},description:`@default false`}}}})))()}function _(e){let{value:t,step:n,min:r,max:s,onChange:c,onDragStart:u,onDragEnd:d}=e,{majorStep:p=n*10,minorStep:m=n/10}=e,{label:h,disabled:g=!1}=e,_=(0,v.useRef)(null),{onPointerDown:S}=f({onPress:e=>{if(g)return!1;e.preventDefault();let r=t??0,i=e.clientX;return _.current={x:i,from:r,by:n,last:r,lastX:i},u?.(),!0},onMove:e=>{let t=_.current;if(t===null)return;let i=e.shiftKey?p:e.altKey?m:n,l=i===t.by?t:{x:t.lastX,from:t.last,by:i,last:t.last,lastX:t.lastX},u=Math.round(e.clientX-l.x),d=u===0?l.from:a(o(l.from+u*i,i,l.from),r??-1/0,s??1/0,l.from);_.current={...l,last:d,lastX:e.clientX},d!==l.last&&c(d)},onEnd:()=>{_.current=null,d?.()}});return(0,y.jsx)(l,{content:{title:h},children:(0,y.jsx)(`span`,{"aria-hidden":`true`,className:`number-drag-grip`,style:g?x:b,onPointerDown:S,children:(0,y.jsx)(i,{icon:`arrows-horizontal`,size:14})})})}var v,y,b,x;function S(){return(S=e((()=>{r(),v=t(),c(),p(),s(),y=n(),b={display:`inline-flex`,width:24,height:`100%`,alignItems:`center`,justifyContent:`center`,color:`var(--text-muted)`,cursor:`ew-resize`,touchAction:`none`,userSelect:`none`},x={...b,color:`var(--text-faint)`,cursor:`default`},_.__docgenInfo={description:`A grip that changes a number when dragged sideways, worn at the left of
its box (\`NumberInput\`'s or a Blueprint \`InputGroup\`'s \`leftElement\`): a
fixed 24 px, so it never shrinks over what the box holds at its right — a
unit, a button — however narrow the box gets, and a card saying what it
does. The number is read from where the drag was pressed, so a drag let
go where it started gives the number back exactly as it was; the drag ends
however it ends — let go, cancelled, its pointer taken away —, told once
(\`usePointerDrag\`). The box's own keys and its text stay the way to set a value
exactly; the grip is the pointer's quick way, so it is not a stop for the
keyboard.
@param props - See {@link NumberDragGripProps}.
@returns The grip.`,methods:[],displayName:`NumberDragGrip`,props:{value:{required:!1,tsType:{name:`number`},description:`The number a drag starts from: the one the box stands for, at its full
precision rather than as the box rounds it.
@default undefined — an empty box, from which a drag starts at 0`},step:{required:!0,tsType:{name:`number`},description:`What one CSS pixel of the drag adds.`},majorStep:{required:!1,tsType:{name:`number`},description:`What a pixel adds while Shift is held.
@default step × 10`},minorStep:{required:!1,tsType:{name:`number`},description:`What a pixel adds while Alt is held.
@default step ÷ 10`},min:{required:!1,tsType:{name:`number`},description:`Smallest value the drag reaches.
@default undefined — unbounded below`},max:{required:!1,tsType:{name:`number`},description:`Largest value the drag reaches.
@default undefined — unbounded above`},onChange:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(value: number) => void`,signature:{arguments:[{type:{name:`number`},name:`value`}],return:{name:`void`}}},description:`Called with each number the drag reaches, on the grid of its step.`},onDragStart:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`Called once a drag starts, before the first number it reaches: whoever
follows a number while it is dragged starts following it here.
@default undefined`},onDragEnd:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`Called once the drag ends: let go, cancelled, or its pointer taken away.
@default undefined`},label:{required:!0,tsType:{name:`string`},description:"What dragging it does, as its card says it: `Drag sideways to change the value`."},disabled:{required:!1,tsType:{name:`boolean`},description:`@default false`}}}})))()}function C(e){let[t,n]=(0,E.useState)(e.value);return(0,D.jsxs)(`div`,{style:I,children:[(0,D.jsx)(d,{...e,allowEmpty:!0,value:t,onChange:e=>n(e)}),(0,D.jsx)(`code`,{style:L,"data-testid":`held`,children:t===void 0?`nothing`:String(t)})]})}function w(){}function T(){let[e,t]=(0,E.useState)(1.5),[n,r]=(0,E.useState)(`nm`);return(0,D.jsx)(`div`,{style:I,children:O.map(i=>(0,D.jsx)(d,{size:i,value:e,allowEmpty:!0,step:.1,buttons:i===`medium`,ariaLabel:`Length, ${i}`,testId:`length-${i}`,onChange:t,leftElement:(0,D.jsx)(_,{value:e,step:.1,label:`Drag to change the length, ${i}`,onChange:t}),rightElement:(0,D.jsx)(m,{value:n,options:k,ariaLabel:`Unit, ${i}`,onChange:r})},i))})}var E,D,O,k,A,j,M,N,P,F,I,L,R;function z(){return(z=e((()=>{E=t(),g(),S(),u(),D=n(),O=[`small`,`medium`,`large`],k=[`nm`,`µm`,`px`],A={title:`Number/NumberInput`,component:d,args:{value:.1,step:.01,min:0,ariaLabel:`Concentration`,onChange:w},argTypes:{value:{control:`number`},step:{control:`number`},min:{control:`number`},max:{control:`number`},integer:{control:`boolean`},buttons:{control:`boolean`}},parameters:{layout:`padded`,docs:{description:{component:`A number typed a keystroke at a time: the box keeps the text, the page keeps the number, and the bounds wait until the box is left.`}}},render:e=>(0,D.jsx)(`div`,{style:{width:200},children:(0,D.jsx)(C,{...e})})},j={},M={args:{value:200,min:10,max:2e3,step:50,integer:!0}},N={args:{value:-1.5,min:-5,max:5,step:.1,buttons:!1}},P={render:()=>(0,D.jsx)(`div`,{style:{width:220},children:(0,D.jsx)(T,{})})},F={args:{value:void 0,allowEmpty:!0,stepFrom:12,min:1,step:.5,placeholder:`Mixed`}},I={display:`flex`,flexDirection:`column`,gap:8},L={fontSize:12},j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{}`,...j.parameters?.docs?.source},description:{story:"A concentration in mol/L, where `0.2` has to survive being typed.",...j.parameters?.docs?.description}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  args: {
    value: 200,
    min: 10,
    max: 2000,
    step: 50,
    integer: true
  }
}`,...M.parameters?.docs?.source},description:{story:`A count of points, where a typed decimal is rounded when the box is left.`,...M.parameters?.docs?.description}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  args: {
    value: -1.5,
    min: -5,
    max: 5,
    step: 0.1,
    buttons: false
  }
}`,...N.parameters?.docs?.source},description:{story:`A box in a table, where the buttons would not fit.`,...N.parameters?.docs?.description}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  render: () => <div style={{
    width: 220
  }}>
      <UnitsDemo />
    </div>
}`,...P.parameters?.docs?.source},description:{story:`A length with its grip and its unit, small, medium (with its steppers) and
large: the unit and the grip sit on the typed value's line in every size.`,...P.parameters?.docs?.description}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  args: {
    value: undefined,
    allowEmpty: true,
    stepFrom: 12,
    min: 1,
    step: 0.5,
    placeholder: 'Mixed'
  }
}`,...F.parameters?.docs?.source},description:{story:`A box standing for the heights of shapes selected together, which differ:
it is empty, and its steppers start from the first shape's 12.`,...F.parameters?.docs?.description}}},R=[`Default`,`WholeNumbers`,`NoButtons`,`WithUnits`,`Mixed`]})))()}z();export{j as Default,F as Mixed,N as NoButtons,M as WholeNumbers,P as WithUnits,R as __namedExportsOrder,A as default};