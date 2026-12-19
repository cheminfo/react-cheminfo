import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t}from"./iframe-BnKbrYNY.js";import{n,t as r}from"./icon-BmFbH91-.js";import{n as i,t as a}from"./useT-UAStuKB1.js";import{n as o}from"./joinClassNames-BbK_6p9Z.js";import{n as s,t as c}from"./HelpTooltip-N40dEFZF.js";import{r as l,t as u}from"./activationKey-DvpMF5jE.js";import{t as d}from"./helpName-uK3f7RM1.js";function f(e){let{content:t,label:n,icon:a=`help`,size:s=13,placement:u=`right`,className:f,onClick:m}=e,h=i();return(0,p.jsx)(c,{content:t,placement:u,children:(0,p.jsx)(r,{icon:a,size:s,tabIndex:0,"aria-label":n??d(t,h),className:o(`help-icon`,f),onClick:m,onKeyDown:m===void 0?void 0:l(m)})})}var p;function m(){return(m=e((()=>{n(),u(),a(),s(),p=t(),f.__docgenInfo={description:`The small question mark that sits beside a field label.

It is reachable by tab, so the explanation is not reserved to whoever is
holding a pointer.
@param props - See {@link HelpIconProps}.
@returns The glyph and its help.`,methods:[],displayName:`HelpIcon`,props:{content:{required:!0,tsType:{name:`HelpContent`},description:"The help the glyph reveals. A site with free-form help passes only a\n`body`."},label:{required:!1,tsType:{name:`string`},description:`What a screen reader calls the glyph.
@default the help's title, or the chrome's own word for help when it has
none`},icon:{required:!1,tsType:{name:`IconName`},description:`Glyph drawn, for a site that marks help with another sign.
@default 'help'`},size:{required:!1,tsType:{name:`number`},description:`Size of the glyph in pixels, so it sits on the line of the label it
follows.
@default 13`},placement:{required:!1,tsType:{name:`union`,raw:`'top' | 'right' | 'bottom' | 'left'`,elements:[{name:`literal`,value:`'top'`},{name:`literal`,value:`'right'`},{name:`literal`,value:`'bottom'`},{name:`literal`,value:`'left'`}]},description:`Which side the help opens on.
@default 'right'`},className:{required:!1,tsType:{name:`string`},description:"Class the glyph carries, in addition to `help-icon`.\n@default undefined"},onClick:{required:!1,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`What a click on the glyph does besides showing the help, also run by
Enter or Space.
@default undefined — the glyph only shows the help`}}}})))()}export{m as n,f as t};