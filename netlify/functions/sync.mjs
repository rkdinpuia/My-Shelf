import {getStore} from '@netlify/blobs';
import {createHash} from 'node:crypto';

const codes=()=>(process.env.ACCESS_CODES||'').split(',').map(s=>s.trim()).filter(Boolean);
const sha=s=>createHash('sha256').update(s).digest('hex').slice(0,40);

export default async (req)=>{
  const code=req.headers.get('x-shelf-code')||'';
  if(!code||!codes().includes(code))return new Response('Unauthorized',{status:401});
  const store=getStore('shelf');
  const key='users/'+sha(code);

  if(req.method==='GET'){
    const d=await store.get(key,{type:'json'});
    return Response.json({docs:(d&&d.docs)||{}});
  }
  if(req.method==='POST'){
    let body;try{body=await req.json()}catch(e){return new Response('Bad request',{status:400})}
    const cur=(await store.get(key,{type:'json'}))||{docs:{}};
    for(const [id,data] of Object.entries((body&&body.docs)||{})){
      if(/^(b\d+|meta)$/.test(id))cur.docs[id]=data;
    }
    if(JSON.stringify(cur).length>4_000_000)return new Response('Too large',{status:413});
    await store.setJSON(key,cur);
    return Response.json({ok:true});
  }
  return new Response('Method not allowed',{status:405});
};

export const config={path:'/api/sync'};
