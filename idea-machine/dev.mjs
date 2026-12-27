import http from 'node:http';
import worker from './worker/index.js';
const port=Number(process.env.PORT||process.argv.find(x=>/^\d+$/.test(x))||3000);
http.createServer(async(req,res)=>{
 try{const chunks=[];for await(const c of req)chunks.push(c);const init={method:req.method,headers:req.headers};if(!['GET','HEAD'].includes(req.method))init.body=Buffer.concat(chunks);const r=await worker.fetch(new Request('http://localhost:'+port+req.url,init),process.env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch{res.writeHead(500);res.end('Server error');}
}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Idea Machine listening on '+port));
