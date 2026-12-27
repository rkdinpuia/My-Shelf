import {getStore} from '@netlify/blobs';
import {createHash} from 'node:crypto';

const codes=()=>(process.env.ACCESS_CODES||'').split(',').map(s=>s.trim()).filter(Boolean);
const sha=s=>createHash('sha256').update(s).digest('hex').slice(0,40);

export default async (req)=>{
  if(req.method!=='POST')return new Response('Method not allowed',{status:405});
  const code=req.headers.get('x-shelf-code')||'';
  if(!code||!codes().includes(code))return new Response('Unauthorized',{status:401});
  if(!process.env.ANTHROPIC_API_KEY)return Response.json({error:'The server has no ANTHROPIC_API_KEY set.'},{status:500});

  // Daily cap per access code, so one person cannot run up your bill
  const limit=parseInt(process.env.DAILY_LIMIT||'60',10);
  const usage=getStore('usage');
  const key=sha(code)+'/'+new Date().toISOString().slice(0,10);
  const used=(await usage.get(key,{type:'json'}))||0;
  if(used>=limit)return Response.json({error:'Daily limit reached'},{status:429});

  let body;try{body=await req.json()}catch(e){return new Response('Bad request',{status:400})}
  const {prompt,images=[]}=body||{};
  if(typeof prompt!=='string'||!prompt||prompt.length>12000)return new Response('Bad prompt',{status:400});
  if(!Array.isArray(images)||images.length>4)return new Response('Too many images',{status:400});
  const okType=new Set(['image/jpeg','image/png','image/webp']);
  for(const i of images){if(!i||!okType.has(i.type)||typeof i.data!=='string'||i.data.length>2_500_000)return new Response('Bad image',{status:400})}

  await usage.setJSON(key,used+1);

  const content=[...images.map(i=>({type:'image',source:{type:'base64',media_type:i.type,data:i.data}})),{type:'text',text:prompt}];
  const r=await fetch('https://api.anthropic.com/v1/messages',{
    method:'POST',
    headers:{'content-type':'application/json','x-api-key':process.env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},
    body:JSON.stringify({model:process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5',max_tokens:2000,messages:[{role:'user',content}]})
  });
  const j=await r.json().catch(()=>({}));
  if(!r.ok)return Response.json({error:(j.error&&j.error.message)||'AI request failed'},{status:502});
  const text=(j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n');
  return Response.json({text});
};

export const config={path:'/api/ai'};
