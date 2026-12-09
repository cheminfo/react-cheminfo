import{n as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t}from"./iframe-BAqgoezt.js";import{n,t as r}from"./useT-CkqjKk6e.js";import{n as i,t as a}from"./Prose-CP-K_Pay.js";import{n as o}from"./joinClassNames-BbK_6p9Z.js";function s(e){return{licence:`CC BY ${e}`,licenceUrl:`https://creativecommons.org/licenses/by/${e}/`}}function c(e){return e.page.startsWith(d)?`examples.creditViaCommons`:`examples.credit`}var l,u,d;function f(){return(f=e((()=>{l={licence:`CC0 1.0`,licenceUrl:`https://creativecommons.org/publicdomain/zero/1.0/`},u={licence:`public domain`},d=`https://commons.wikimedia.org/`})))()}function p(e){let{href:t,children:n}=e;return(0,m.jsx)(`a`,{href:t,target:`_blank`,rel:`noopener noreferrer`,children:n})}var m;function h(){return(h=e((()=>{m=t(),p.__docgenInfo={description:`A link to another site, opened in a tab of its own so the page it was
followed from stays where it was. It takes the family's link colour, the
accent.
@param props - See {@link ExternalLinkProps}.
@returns The link.`,methods:[],displayName:`ExternalLink`,props:{href:{required:!0,tsType:{name:`string`},description:`The address, on another site.`},children:{required:!0,tsType:{name:`ReactNode`},description:`The text of the link.`}}}})))()}function g(e){let{credit:t,className:r}=e,i=n();return(0,_.jsx)(`span`,{className:o(`example-credit`,r),children:(0,_.jsx)(a,{text:i(c(t)),nodes:{author:(0,_.jsx)(p,{href:t.page,children:t.author}),licence:t.licenceUrl===void 0?t.licence:(0,_.jsx)(p,{href:t.licenceUrl,children:t.licence})}})})}var _;function v(){return(v=e((()=>{h(),i(),r(),f(),_=t(),g.__docgenInfo={description:`Who an example is owed to and on what terms, in one line: its author links
to the page it is published on, its licence to the licence's own text, and
Wikimedia Commons is named when the page is there, as Commons asks.
@param props - See {@link ExampleCreditLineProps}.
@returns The line.`,methods:[],displayName:`ExampleCreditLine`,props:{credit:{required:!0,tsType:{name:`ExampleCredit`},description:`Who the example is owed to, and on what terms.`},className:{required:!1,tsType:{name:`string`},description:"Class the line carries, in addition to `example-credit`.\n@default undefined"}}}})))()}var y,b,x,S,C;function w(){return(w=e((()=>{f(),v(),y={title:`Credits/ExampleCreditLine`,component:g,args:{credit:{author:`Xiaojun Wang et al.`,...s(`3.0`),page:`https://commons.wikimedia.org/wiki/File:PP_cells_in_Pancreatic_Islet.png`}},argTypes:{className:{control:`text`}},parameters:{layout:`padded`,docs:{description:{component:`Who an example is owed to and on what terms: the author links to the page it is published on, the licence to its own text, and Wikimedia Commons is named when the file is there.`}}}},b={},x={args:{credit:{author:`Broad Bioimage Benchmark Collection`,...l,page:`https://bbbc.broadinstitute.org/BBBC039`}}},S={args:{credit:{author:`Wilson Bentley`,...u,page:`https://commons.wikimedia.org/wiki/File:SnowflakesWilsonBentley.jpg`}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{}`,...b.parameters?.docs?.source},description:{story:`A picture of Wikimedia Commons under CC BY, credited the way Commons asks.`,...b.parameters?.docs?.description}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: {
    credit: {
      author: 'Broad Bioimage Benchmark Collection',
      ...CC0_1,
      page: 'https://bbbc.broadinstitute.org/BBBC039'
    }
  }
}`,...x.parameters?.docs?.source},description:{story:`A dataset published by its own collection, under CC0.`,...x.parameters?.docs?.description}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  args: {
    credit: {
      author: 'Wilson Bentley',
      ...PUBLIC_DOMAIN,
      page: 'https://commons.wikimedia.org/wiki/File:SnowflakesWilsonBentley.jpg'
    }
  }
}`,...S.parameters?.docs?.source},description:{story:`In the public domain: there is no licence page to link to.`,...S.parameters?.docs?.description}}},C=[`FromCommons`,`Dataset`,`PublicDomain`]})))()}w();export{x as Dataset,b as FromCommons,S as PublicDomain,C as __namedExportsOrder,y as default};