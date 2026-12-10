import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t}from"./iframe-CvkorWny.js";import{_ as n,a as r,f as i,g as a,h as o,m as s,o as c,p as l}from"./Slideshow-Lzm-iTna.js";function u(e){let t=e.trim();if(!t.startsWith(`#`))return{heading:``,rest:t};let n=t.indexOf(`
`);return n===-1?{heading:t,rest:``}:{heading:t.slice(0,n).trim(),rest:t.slice(n+1).trim()}}function d(){return(d=e((()=>{})))()}function f(e){let{body:t,figure:a,placement:s=`side`,slide:c,renderLink:l,talkOrigin:d}=e,{body:f,demos:m}=n(t),{heading:h,rest:g}=u(f),_=o(e);return(0,p.jsx)(`div`,{className:`slide slide--content figure-slide figure-slide--${s}`,"data-layout":c.layout,children:(0,p.jsxs)(`div`,{className:`slide-content`,children:[h===``?null:(0,p.jsx)(i,{body:h,origin:_,renderLink:l}),(0,p.jsxs)(`div`,{className:`figure-slide__body`,children:[g===``?null:(0,p.jsx)(`div`,{className:`figure-slide__text`,children:(0,p.jsx)(i,{body:g,origin:_,renderLink:l})}),(0,p.jsx)(`div`,{className:`figure-slide__figure`,children:a})]}),(0,p.jsx)(r,{demos:m,origin:_,renderLink:l,talkOrigin:d})]})})}var p;function m(){return(m=e((()=>{a(),d(),s(),l(),c(),p=t(),f.__docgenInfo={description:`The frame a site's figure layout draws in: the slide's heading pinned at the
top as on any content slide, then its text and the figure — side by side, or
the figure under the text — and the demo links the slide ends on. A
registered layout draws itself whole, so this repeats around a figure what
the player's own content slide does around a body.
@param props - See {@link FigureSlideProps}.
@returns The slide.`,methods:[],displayName:`FigureSlide`,props:{slide:{required:!0,tsType:{name:`SlideData`},description:`The slide to draw.`},talkId:{required:!0,tsType:{name:`string`},description:`How the publishing site names the talk in its addresses.`},slideIndex:{required:!0,tsType:{name:`number`},description:`Which slide of the talk this is, zero-based.`},site:{required:!1,tsType:{name:`string`},description:`Which site published the deck, written into the way back.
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
@default undefined — the steps are not clickable`},body:{required:!0,tsType:{name:`string`},description:`The slide's Markdown, the figure's marker already taken out.`},figure:{required:!0,tsType:{name:`ReactNode`},description:`What the layout draws beside the text.`},placement:{required:!1,tsType:{name:`union`,raw:`'side' | 'below'`,elements:[{name:`literal`,value:`'side'`},{name:`literal`,value:`'below'`}]},description:`Where the figure sits: beside the text, or under it across the slide.
@default 'side'`}}}})))()}m();export{f as FigureSlide};