import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{h as t,n}from"./iframe-wZaEs1dV.js";import{n as r,r as i,t as a}from"./lib-B0s3g9DX.js";function o(e){return{mode:`molecule`,idCode:e.getIdcode(),molfile:e.getMolfile(),smiles:e.getSmiles(),molecule:e.getMolecule()}}function s(e){return{mode:`reaction`,idCode:e.getIdcode(),molfile:e.getRxn(),smiles:e.getSmiles()}}function c(e){let{onChange:t,fragment:n=!1,inputFormat:a=`idcode`,value:c=``,mode:f=`molecule`,raises:p=0}=e,[m]=(0,l.useState)(c),[h,g]=(0,l.useState)(!1),[_,v]=(0,l.useState)(p);p!==_&&!h&&m!==``&&v(p);let y=(0,l.useCallback)(e=>{g(!0),t(o(e))},[t]),b=(0,l.useCallback)(e=>{g(!0),t(s(e))},[t]);return(0,u.jsx)(`div`,{style:d,children:f===`reaction`?(0,u.jsx)(i,{width:`100%`,height:`100%`,fragment:n,inputFormat:a,inputValue:m,onChange:b},_):(0,u.jsx)(r,{width:`100%`,height:`100%`,fragment:n,inputFormat:a,inputValue:m,onChange:y},_)})}var l,u,d;function f(){return(f=e((()=>{l=t(),a(),u=n(),d={position:`absolute`,inset:0},c.__docgenInfo={description:`The react-ocl canvas, filling whatever box it is put in.

Its value is frozen at mount, so the caller remounts it — by changing its
\`key\` — to load a different structure into it.

OpenChemLib fits the structure to the canvas when it is loaded, and on a
later resize only shrinks it when it no longer fits. So when the box is made
taller right after mount, the editor is built again at the new size, unless
it is empty or something was drawn on it.
@param props - What to draw, how it is written, and where to send it.
@returns The canvas.`,methods:[],displayName:`EditorCanvas`,props:{onChange:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(change: StructureEditorChange) => void`,signature:{arguments:[{type:{name:`union`,raw:`StructureEditorMoleculeChange | StructureEditorReactionChange`,elements:[{name:`StructureEditorMoleculeChange`},{name:`StructureEditorReactionChange`}]},name:`change`}],return:{name:`void`}}},description:`Called on every stroke, with the editor read out synchronously.`},fragment:{required:!1,tsType:{name:`boolean`},description:`Draw a query fragment rather than a whole structure, which is what a
substructure filter needs.
@default false`},inputFormat:{required:!1,tsType:{name:`CanvasEditorInputFormat`},description:"How `value` is written.\n@default 'idcode'"},value:{required:!1,tsType:{name:`string`},description:`What the canvas holds when it appears. Read once, at mount: the editor is
uncontrolled, so feeding a later value back would replace the structure
and reset every coordinate under the pen.
@default ''`},mode:{required:!1,tsType:{name:`union`,raw:`'molecule' | 'reaction'`,elements:[{name:`literal`,value:`'molecule'`},{name:`literal`,value:`'reaction'`}]},description:`Whether the editor draws one structure or a reaction.
@default 'molecule'`},raises:{required:!1,tsType:{name:`number`},description:`How many times the toolbar floor made the box taller. A raise after mount
rebuilds the editor, so the structure is fitted to the box it is shown in.
@default 0`}}}})))()}f();export{c as EditorCanvas};