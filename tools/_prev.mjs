import { DISEGNI } from '/home/user/capodanno-isola/disegni.js';
import { chromium } from 'playwright';
const html = `<body style="background:#F3ECDF;margin:0;padding:10px;display:grid;grid-template-columns:1fr 1fr;gap:10px">${Object.entries(DISEGNI).map(([k,s])=>`<div style="border:1px dashed #999">${k}${s}</div>`).join('')}</body>`;
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:760,height:700}});
await p.setContent(html); await p.screenshot({path:'/tmp/dis/prev.png',fullPage:true}); await b.close();
