const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./MoleculeGrid-V9WyXB01.js","./rolldown-runtime-C0FnF6B9.js","./iframe-COUBEMSa.js","./preload-helper-BHmFeTtP.js","./chunk-5GYAEUAU-DRKDb1nO.js","./chunk-IMSF75WX-yvVUwIQZ.js","./lookup-C9yAJC0b.js","./languageParam-dyZ4WZE3.js","./iframe-DCeCgLga.css","./openchemlib-um1Sd8xk.js","./useT-BQA1Ldyl.js","./languages-BRg0bq_H.js","./lib-Dl_D0dwe.js","./floating-ui.react-dom-aue8dW-e.js","./react-dom-DXIGpig-.js","./emotion-styled.browser.esm-Bp0774o5.js","./extends-D4puxXF7.js","./FigureSlide-DOmJtwHp.js","./Slideshow-DyiU43N8.js","./buttons-BZnUIQXf.js","./icon-Dybd4KM9.js","./iconTypes-BdKrNP8V.js","./classnames-Rozg7O93.js","./reactUtils-D8F_qHwM.js","./useInteractiveAttributes-wPjjUcbp.js","./refs-DM6K3Fls.js","./spinner-RheMz3hj.js","./useValidateProps-BK483fvg.js","./text-8f3KDKsG.js","./joinClassNames-BbK_6p9Z.js","./keyTargets-DZXROCyP.js","./Wordmark-CuxjuIG1.js","./nameColors-CNJVoFu4.js","./familyTokens-CGGRwh4r.js","./marks-B1Elm-jR.js","./useContainerSize-KzdKeSeN.js","./useResizeObserver-61y0FB85.js"])))=>i.map(i=>d[i]);
import{n as e,r as t}from"./rolldown-runtime-C0FnF6B9.js";import{n,t as r}from"./preload-helper-BHmFeTtP.js";import{h as i,n as a}from"./iframe-COUBEMSa.js";import{n as o,t as s}from"./useT-BQA1Ldyl.js";import{n as c}from"./joinClassNames-BbK_6p9Z.js";import{c as l,d as u,i as d,l as f,n as p,r as m,s as h,t as g,u as _}from"./Slideshow-DyiU43N8.js";import"./slides-UXgU1z5v.js";function v(e){let t=[];for(let n of(e??``).split(`
`)){let e=n.trim().split(/\s+/),r=e.pop()??``;if(r!==``&&(t.push({label:e.join(` `),smiles:r}),t.length===6))break}return t}function y(e){return e<=3?{columns:Math.max(1,e),rows:1}:e===4?{columns:2,rows:2}:{columns:3,rows:2}}function b(){return(b=e((()=>{})))()}function x(e){return(0,C.jsx)(`p`,{className:`chem-figure-message`,children:e.children})}function S(){return(0,C.jsx)(`div`,{className:`chem-figure-loading`,"aria-busy":`true`})}var C;function w(){return(w=e((()=>{C=a(),x.__docgenInfo={description:`What a figure slide shows in place of its figure when the marker asks for
something that does not exist: the deck's author reads it while rehearsing
and fixes the marker.
@param props - See {@link FigureMessageProps}.
@returns The message.`,methods:[],displayName:`FigureMessage`,props:{children:{required:!0,tsType:{name:`ReactNode`},description:`The message.`}}},S.__docgenInfo={description:`What a figure slide shows while the code drawing its figure loads: an empty
box the size of the figure, so the text beside it does not move.
@returns The box.`,methods:[],displayName:`FigureLoading`}})))()}function T(e){let t=o(),{value:n,body:r}=f(e.slide.body,`molecules`),i=(0,E.useMemo)(()=>v(n),[n]),a=i.length===0?(0,D.jsx)(x,{children:t(`slides.listMolecules`)}):(0,D.jsx)(E.Suspense,{fallback:(0,D.jsx)(S,{}),children:(0,D.jsx)(O,{molecules:i})});return(0,D.jsx)(E.Suspense,{fallback:null,children:(0,D.jsx)(k,{...e,body:r,figure:a})})}var E,D,O,k;function A(){return(A=e((()=>{E=i(),s(),b(),h(),w(),D=a(),n(),O=(0,E.lazy)(async()=>{let{MoleculeGrid:e}=await r(async()=>{let{MoleculeGrid:e}=await import(`./MoleculeGrid-V9WyXB01.js`);return{MoleculeGrid:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]),import.meta.url);return{default:e}}),k=(0,E.lazy)(async()=>{let{FigureSlide:e}=await r(async()=>{let{FigureSlide:e}=await import(`./FigureSlide-DOmJtwHp.js`);return{FigureSlide:e}},__vite__mapDeps([17,1,2,3,4,5,6,7,8,18,10,11,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36]),import.meta.url);return{default:e}}),T.__docgenInfo={description:"The `molecules` layout: the slide's text beside up to six structures, each\nover its name, listed one per line in a `<!-- molecules: … -->` marker as\n`<name> <SMILES>`. Every structure of a slide is drawn with one bond length,\nso their sizes compare as the molecules' do.\n@param props - The slide, as the player hands it to every layout.\n@returns The slide.",methods:[],displayName:`MoleculesSlide`,props:{slide:{required:!0,tsType:{name:`SlideData`},description:`The slide to draw.`},talkId:{required:!0,tsType:{name:`string`},description:`How the publishing site names the talk in its addresses.`},slideIndex:{required:!0,tsType:{name:`number`},description:`Which slide of the talk this is, zero-based.`},site:{required:!1,tsType:{name:`string`},description:`Which site published the deck, written into the way back.
@default undefined — the site playing it`},talkOrigin:{required:!1,tsType:{name:`string`},description:`Where the publishing site lives, which a relative address in the deck is
resolved against.
@default undefined — the addresses are this site's own`},meta:{required:!0,tsType:{name:`TalkMeta`},description:`What the talk's front-matter said, for a layout that draws from it.`},renderLink:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(link: {
  /** The address the link opens, \`from\` parameter included. */
  href: string;
  /** What the link reads. */
  children: ReactNode;
}) => ReactElement`,signature:{arguments:[{type:{name:`signature`,type:`object`,raw:`{
  /** The address the link opens, \`from\` parameter included. */
  href: string;
  /** What the link reads. */
  children: ReactNode;
}`,signature:{properties:[{key:`href`,value:{name:`string`,required:!0},description:"The address the link opens, `from` parameter included."},{key:`children`,value:{name:`ReactNode`,required:!0},description:`What the link reads.`}]}},name:`link`}],return:{name:`ReactElement`}}},description:`The site's own link, used for the in-app links of the slide.
@default undefined — a plain anchor`},step:{required:!1,tsType:{name:`number`},description:`The step on show, on a slide walked one step at a time.
@default 0`},onStep:{required:!1,tsType:{name:`signature`,type:`function`,raw:`(step: number) => void`,signature:{arguments:[{type:{name:`number`},name:`step`}],return:{name:`void`}}},description:`Called with the step to show, from a click on one of the slide's steps.
@default undefined — the steps are not clickable`}}}})))()}function j(e){let{glyphs:t,id:n,place:r=`corner`,className:i}=e,a=Object.hasOwn(t,n)?t[n]:void 0;return a===void 0?null:(0,M.jsx)(`svg`,{className:c(`slide-glyph`,`slide-glyph--${r}`,`keep-motion`,i,i!==void 0&&`${i}--${r}`),viewBox:`0 0 620 240`,"aria-hidden":`true`,children:(0,M.jsx)(a,{})})}var M;function N(){return(N=e((()=>{M=a(),j.__docgenInfo={description:`The cartoon a slide asks for, on a 620 × 240 canvas. A name nothing answers
draws nothing: a deck is written before the site knows how to draw it, and a
talk must never fail to open in front of a room.
@param props - See {@link SlideGlyphProps}.
@returns The drawing, or \`null\`.`,methods:[],displayName:`SlideGlyph`,props:{glyphs:{required:!0,tsType:{name:`Readonly`,elements:[{name:`Record`,elements:[{name:`string`},{name:`ComponentType`}],raw:`Record<string, ComponentType>`}],raw:`Readonly<Record<string, ComponentType>>`},description:`The cartoons the site draws.`},id:{required:!0,tsType:{name:`string`},description:`The name the slide wrote.`},place:{required:!1,tsType:{name:`union`,raw:`'corner' | 'figure'`,elements:[{name:`literal`,value:`'corner'`},{name:`literal`,value:`'figure'`}]},description:`How the drawing sits on the slide: in the corner of a divider, or as the
figure the slide is about.
@default 'corner'`},className:{required:!1,tsType:{name:`string`},description:`The site's own class, which its drawings' colours and motion hang off; the
drawing also carries it suffixed with \`--<place>\`.
@default undefined`}}}})))()}function P(e,t={}){let{className:n}=t;function r(t){let{glyph:r,body:i}=l(t.slide.body);return(0,F.jsxs)(F.Fragment,{children:[(0,F.jsx)(m,{body:i}),(0,F.jsx)(j,{glyphs:e,id:r,className:n})]})}return r}var F;function I(){return(I=e((()=>{h(),d(),N(),F=a()})))()}var L=t({ClosingSlide:()=>q,Molecules:()=>K,SectionWithACartoon:()=>G,__namedExportsOrder:()=>J,default:()=>W});function R(){return(0,V.jsx)(`circle`,{cx:310,cy:120,r:96,fill:`none`,stroke:`var(--accent)`,strokeWidth:8})}function z(e){let[t,n]=(0,B.useState)(e.index);return(0,V.jsx)(`div`,{style:{height:`100vh`},children:(0,V.jsx)(g,{...e,index:t,onIndex:n})})}var B,V,H,U,W,G,K,q,J;function Y(){return(Y=e((()=>{B=i(),_(),A(),p(),I(),V=a(),H=u(`---
title: Two stimulants
event: Pharmacology, week 5
---

# Two stimulants

---

<!-- layout: section -->

<!-- glyph: ring -->

# 1 · The ring they share

---

<!-- layout: molecules -->

## Two stimulants

- one blocks a transporter
- one blocks a receptor

<!-- molecules:
Cocaine CN1[C@H]2CC[C@@H]1[C@H]([C@H](C2)OC(=O)c1ccccc1)C(=O)OC
Caffeine Cn1cnc2c1c(=O)n(C)c(=O)n2C
-->

---

<!-- layout: end -->

# What you can do now

- Draw both structures
- Find the ring they share
- Name the target of each

<!-- sites: draw, nmr -->
`),U={section:P({ring:R}),molecules:T},W={title:`Slides/Layouts`,component:g,args:{talk:H,index:1,onIndex:()=>void 0,talkId:`week-5`,layouts:U},parameters:{layout:`fullscreen`,docs:{description:{component:`The layouts a site takes from the library: a section divider with the cartoon its marker names, structures over their names, and the closing slide naming the sites the talk showed.`}}},render:e=>(0,V.jsx)(z,{...e})},G={},K={args:{index:2}},q={args:{index:3}},G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{}`,...G.parameters?.docs?.source},description:{story:"A section divider with the cartoon `<!-- glyph: ring -->` names.",...G.parameters?.docs?.description}}},K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  args: {
    index: 2
  }
}`,...K.parameters?.docs?.source},description:{story:`Up to six structures, each over its name, beside the slide's text.`,...K.parameters?.docs?.description}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  args: {
    index: 3
  }
}`,...q.parameters?.docs?.source},description:{story:`What the talk covered, beside every site it showed.`,...q.parameters?.docs?.description}}},J=[`SectionWithACartoon`,`Molecules`,`ClosingSlide`]})))()}export{y as i,Y as n,b as r,L as t};