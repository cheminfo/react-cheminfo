import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{h as t,n}from"./iframe-BnKbrYNY.js";import{n as r,t as i}from"./useT-UAStuKB1.js";import{n as a,r as o}from"./buttons-DjdNn-eN.js";import{n as s,r as c,t as l}from"./ShortcutList-BXktCOs1.js";function u(e){let{label:t,card:n,live:r=!1}=e,{title:i,icon:a,keys:o,hint:c,rows:u}=n;return(0,d.jsxs)(`section`,{className:r?`hint-card hint-card--live`:`hint-card`,children:[(0,d.jsx)(`p`,{className:`hint-card__label`,children:t}),(0,d.jsxs)(`h3`,{className:`hint-card__title`,children:[a,(0,d.jsx)(`strong`,{children:i}),o&&o.length>0?(0,d.jsx)(l,{keys:o}):null]}),c?(0,d.jsx)(`p`,{className:`hint-card__hint`,children:c}):null,u.length>0?(0,d.jsx)(s,{rows:u}):null]})}var d;function f(){return(f=e((()=>{c(),d=n(),u.__docgenInfo={description:`One card of a hints panel: what it is about, what it names, how that is
used, and the keys and clicks that act on it, the caps in a column.
@param props - See {@link HintCardProps}.
@returns The card.`,methods:[],displayName:`HintCard`,props:{label:{required:!0,tsType:{name:`string`},description:`What the card is about, in small capitals: "Under the pointer".`},card:{required:!0,tsType:{name:`HintCardContent`},description:`What it says.`},live:{required:!1,tsType:{name:`boolean`},description:`Whether the card follows the pointer, edged in the site's colour.
@default false`}}}})))()}function p(e,t){return e?.id===t.id?e:t}function m(e){let{place:t,initial:n,tool:i,onOpenHelp:o}=e,s=r(),c=h(t,n);return(0,_.jsxs)(`div`,{className:`hints-panel`,"data-testid":`hints-panel`,children:[(0,_.jsx)(u,{live:!0,label:s(`hints.place`),card:c},c.id),i?(0,_.jsx)(u,{label:s(`hints.tool`),card:i}):null,o?(0,_.jsx)(a,{className:`hints-panel__more no-print`,variant:`minimal`,size:`small`,icon:`help`,text:s(`hints.everything`),onClick:o}):null]})}function h(e,t){let[n,r]=(0,g.useState)(t),i=(0,g.useRef)(e);(0,g.useLayoutEffect)(()=>{i.current=e});let a=e?.id;return(0,g.useEffect)(()=>{if(a===void 0)return;let e=setTimeout(()=>{i.current&&r(i.current)},i.current?.rest??v);return()=>{clearTimeout(e)}},[a]),p(e,n)}var g,_,v;function y(){return(y=e((()=>{o(),g=t(),i(),f(),_=n(),v=150,m.__docgenInfo={description:`What can be done where the pointer is: the keys and clicks that act on what
it is on, then the tool in hand and how it is used, then the way to the
whole help. A place is named once the pointer rests on it, and stays named
while the pointer leaves the work to come and read it.
@param props - See {@link HintsPanelProps}.
@returns The panel.`,methods:[],displayName:`HintsPanel`,props:{place:{required:!0,tsType:{name:`union`,raw:`HintsPlace | null`,elements:[{name:`HintsPlace`},{name:`null`}]},description:`What the pointer is on, or null while it is off the work.`},initial:{required:!0,tsType:{name:`HintsPlace`},description:`What the panel names before the pointer has rested on anything.`},tool:{required:!1,tsType:{name:`HintCardContent`},description:`The tool in hand, and how it is used.
@default undefined — no card`},onOpenHelp:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`Open the site's whole help.
@default undefined — no button`}}}})))()}var b,x,S,C,w,T,E,D;function O(){return(O=e((()=>{y(),b=n(),x={width:300,height:480,border:`1px solid var(--border)`},S={id:`empty`,title:`Empty space`,rows:[{keys:[`Drag`],label:`Select an area`},{keys:[`Wheel`],label:`Zoom`},{keys:[`Right-drag`],label:`Move the view`}],rest:600},C={id:`atom`,title:`An atom`,rows:[{keys:[`C`,`N`,`O`],label:`Set the element`},{keys:[`+`,`-`],label:`Raise or lower the charge`},{keys:[`Enter`],label:`Type a label`},{keys:[`Delete`],label:`Remove it`}]},w={title:`Guide/HintsPanel`,component:m,decorators:[e=>(0,b.jsx)(`div`,{style:x,children:(0,b.jsx)(e,{})})],parameters:{docs:{description:{component:`A side panel of an editor: what acts on what the pointer is on, then how the tool in hand is used. A place is named once the pointer rests on it, and stays named while the pointer comes over to read it.`}}}},T={args:{place:C,initial:C,tool:{title:`Single bond`,keys:[`1`],hint:`Click an atom to add a bond, or drag to aim it.`,rows:[{keys:[`Click`],label:`Add a bond`},{keys:[`Drag`],label:`Aim it`},{keys:[`Shift`,`Drag`],label:`Any angle`}]},onOpenHelp:()=>void 0}},E={args:{place:null,initial:S}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  args: {
    place: ATOM,
    initial: ATOM,
    tool: {
      title: 'Single bond',
      keys: ['1'],
      hint: 'Click an atom to add a bond, or drag to aim it.',
      rows: [{
        keys: ['Click'],
        label: 'Add a bond'
      }, {
        keys: ['Drag'],
        label: 'Aim it'
      }, {
        keys: ['Shift', 'Drag'],
        label: 'Any angle'
      }]
    },
    onOpenHelp: () => undefined
  }
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  args: {
    place: null,
    initial: EMPTY
  }
}`,...E.parameters?.docs?.source}}},D=[`Default`,`PlaceOnly`]})))()}O();export{T as Default,E as PlaceOnly,D as __namedExportsOrder,w as default};