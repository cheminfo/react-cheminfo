import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t}from"./iframe-DS2FjwGd.js";function n(e){let t=new Set,n=Array(e.length);for(let r=0;r<e.length;r++){let i=e[r];if(!i)continue;let a=typeof i.label==`string`?i.label:``,o=`${i.keys.join(` `)} ${a}`;t.has(o)&&(o=`${o} ${r}`),t.add(o),n[r]=o}return n}function r(e){let t=n(e.rows);return(0,a.jsx)(`dl`,{className:`shortcut-list`,children:e.rows.map((e,n)=>(0,a.jsxs)(`div`,{className:`shortcut-list__row`,children:[(0,a.jsx)(`dt`,{children:(0,a.jsx)(i,{keys:e.keys})}),(0,a.jsx)(`dd`,{children:e.label})]},t[n]))})}function i(e){return(0,a.jsx)(`span`,{className:`shortcut-keys`,children:e.keys.map(e=>(0,a.jsx)(`kbd`,{children:e},e))})}var a;function o(){return(o=e((()=>{a=t(),r.__docgenInfo={description:`Keys and what they do, one line each, the caps in a column of their own so
the eye runs down them.
@param props - The lines.
@param props.rows - The keys and what they do.
@returns The list.`,methods:[],displayName:`ShortcutList`,props:{rows:{required:!0,tsType:{name:`unknown`},description:``}}},i.__docgenInfo={description:`Keys drawn as caps, in the grey of a guide.
@param props - The keys.
@param props.keys - The keys.
@returns The caps.`,methods:[],displayName:`ShortcutKeys`,props:{keys:{required:!0,tsType:{name:`unknown`},description:``}}}})))()}export{r as n,o as r,i as t};