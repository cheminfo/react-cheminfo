import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{h as t,n}from"./iframe-CmVoaes5.js";function r(e,t){let n=[],r=0;for(;r<=e.length;){let i=t===``?-1:e.indexOf(t,r+1),a=i===-1?e.length:i;if(n.push({at:r,text:e.slice(r,a)}),i===-1)break;r=i}return n}function i(e){let{text:t,separator:n=` · `,style:i,title:u,className:d,testId:f}=e,{lines:p=1}=e,m=p>1?a(p):c;return(0,s.jsx)(`span`,{className:d,style:i===void 0?m:{...m,...i},title:u,"data-testid":f,children:r(t,n).map((e,t)=>p>1&&t>0&&e.text.startsWith(n)?(0,s.jsxs)(o.Fragment,{children:[n,(0,s.jsx)(`span`,{style:l,children:e.text.slice(n.length)})]},e.at):(0,s.jsx)(`span`,{style:l,children:e.text},e.at))})}function a(e){return{display:`-webkit-box`,minWidth:0,overflow:`hidden`,WebkitBoxOrient:`vertical`,WebkitLineClamp:e,whiteSpace:`normal`}}var o,s,c,l;function u(){return(u=e((()=>{o=t(),s=n(),c={display:`block`,minWidth:0,overflow:`hidden`,textOverflow:`ellipsis`,whiteSpace:`nowrap`},l={display:`inline-block`,whiteSpace:`pre`},i.__docgenInfo={description:`A text kept to one line without cutting a phrase in two: a quantity and its
unit (\`≥ 23.63 nm²\`), a size (\`2048 × 2048\`), a name. The text is split at
its separators and each phrase is laid out whole; the phrases that do not
fit are left out from the end and an ellipsis says so; what is read and
copied is the text as it was given, and a card or a popover beside the
line says it whole. Given more \`lines\`, it wraps between its phrases first.
@param props - See {@link OneLineProps}.
@returns The line.`,methods:[],displayName:`OneLine`,props:{text:{required:!0,tsType:{name:`string`},description:"The text: phrases joined by `separator`."},separator:{required:!1,tsType:{name:`string`},description:`What joins two phrases; a phrase left out takes the separator before it
along, so the line never ends on one.
@default ' · '`},style:{required:!1,tsType:{name:`CSSProperties`},description:`The line's own look: its colour, its size.
@default undefined`},title:{required:!1,tsType:{name:`string`},description:`A native title holding the whole text, for a line with no designed card
saying it in full.
@default undefined — no title`},className:{required:!1,tsType:{name:`string`},description:`Class names added to the line.
@default undefined`},testId:{required:!1,tsType:{name:`string`},description:"Value of the line's `data-testid`.\n@default undefined"},lines:{required:!1,tsType:{name:`number`},description:`How many lines the phrases may take: past one, the text wraps between its
phrases — after a separator, never inside a phrase — and is cut with an
ellipsis on its last line only.
@default 1`}}}})))()}var d,f,p,m,h;function g(){return(g=e((()=>{u(),d=n(),f={title:`Format/OneLine`,component:i,args:{text:`Particles · ≥ 23.63 nm² · 2048 × 2048 · TEM, 110 000×`,title:`Particles · ≥ 23.63 nm² · 2048 × 2048 · TEM, 110 000×`},parameters:{layout:`padded`,docs:{description:{component:`A text kept to one line without cutting a phrase in two: the phrases that do not fit are left out from the end, and an ellipsis says so.`}}},render:e=>(0,d.jsx)(`div`,{style:{width:220},children:(0,d.jsx)(i,{...e})})},p={},m={args:{lines:2}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{}`,...p.parameters?.docs?.source},description:{story:`Four phrases in a column too narrow for all of them.`,...p.parameters?.docs?.description}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  args: {
    lines: 2
  }
}`,...m.parameters?.docs?.source},description:{story:`The same phrases on two lines, wrapped between them, never inside one.`,...m.parameters?.docs?.description}}},h=[`Default`,`TwoLines`]})))()}g();export{p as Default,m as TwoLines,h as __namedExportsOrder,f as default};