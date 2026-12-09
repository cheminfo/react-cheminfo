import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t}from"./iframe-ytegZjcD.js";import{n,t as r}from"./tooltip-ksLkle0m.js";import{i,n as a,r as o,t as s}from"./useHelpCards-BQ_8Jy52.js";function c(e){let{className:t,content:n,children:i,placement:s=`top`,width:c,popoverClassName:d}=e,f=n.link!==void 0,{isOpen:p,onInteraction:m}=a()(`help`);return(0,l.jsx)(r,{isOpen:p,onInteraction:m,className:t,content:(0,l.jsx)(o,{content:n,width:c}),placement:s,hoverOpenDelay:250,hoverCloseDelay:f?u:0,interactionKind:f?`hover`:`hover-target`,targetTagName:`span`,popoverClassName:d===void 0?`help-tooltip`:`help-tooltip ${d}`,children:i})}var l,u;function d(){return(d=e((()=>{n(),i(),s(),l=t(),u=300,c.__docgenInfo={description:`A piece of help attached to whatever it explains.

The delay before it opens is long enough that sweeping the pointer across a
row of controls opens nothing, help carrying a link stays open long enough
for the pointer to reach the link, and it opens only for a pointer that
moved over its target or a keyboard's focus, as every help card does
(\`useHelpCards\`).
@param props - See {@link HelpTooltipProps}.
@returns The target, with its help.`,methods:[],displayName:`HelpTooltip`,props:{content:{required:!0,tsType:{name:`HelpContent`},description:`The help shown when the pointer rests on the target.`},children:{required:!0,tsType:{name:`ReactNode`},description:`What the help is about.`},placement:{required:!1,tsType:{name:`TooltipProps['placement']`,raw:`TooltipProps['placement']`},description:`Which side the tooltip opens on.
@default 'top'`},width:{required:!1,tsType:{name:`number`},description:`How wide the body is allowed to be, in pixels.
@default 280`},popoverClassName:{required:!1,tsType:{name:`string`},description:"Class the tooltip popover carries, in addition to `help-tooltip`.\n@default undefined"},className:{required:!1,tsType:{name:`string`},description:`Class names added to the root element.
@default undefined`}}}})))()}export{d as n,c as t};