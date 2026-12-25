const CATALOG={
espresso:{name:"Эспрессо",prices:{30:150},addons:["extra","vanilla"]},
americano:{name:"Американо",prices:{250:160,350:190,450:220},addons:["extra","vanilla"]},
cappuccino:{name:"Капучино",prices:{250:190,350:230,450:270},addons:["altmilk","extra","vanilla","caramel"]},
latte:{name:"Латте",prices:{250:200,350:240,450:280},addons:["altmilk","extra","vanilla","caramel"]},
raf:{name:"Раф",prices:{250:240,350:290,450:340},addons:["vanilla","caramel"]},
omichka:{name:"Омичка",prices:{250:290,350:340,450:390},addons:["extra"]},
creme:{name:"Крем-брюле",prices:{250:270,350:320,450:370},addons:["extra"]},
spice:{name:"Пряный бархат",prices:{250:270,350:320,450:370},addons:["extra"]},
matcha:{name:"Матча латте",prices:{250:250,350:300,450:350},addons:["altmilk","vanilla"]},
cocoa:{name:"Какао",prices:{250:220,350:270,450:320},addons:["altmilk"]},
sea:{name:"Облепиха — лемонграсс",prices:{250:210,350:250,450:290},addons:["ginger"]},
cinnamon:{name:"Синнабон",prices:{1:190},unitLabel:"порция",addons:[]}
};
const ADDONS={extra:{name:"Доп. эспрессо",price:60},altmilk:{name:"Альтернативное молоко",price:50},vanilla:{name:"Ванильный сироп",price:40},caramel:{name:"Карамельный сироп",price:40},ginger:{name:"Имбирный сироп",price:40}};
const reply=(data,status,headers)=>new Response(JSON.stringify(data),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export default{async fetch(request,env){
const origin=request.headers.get("Origin")||"",allowed=(env.ALLOWED_ORIGIN||"*").split(",").map(x=>x.trim());
const corsOrigin=allowed.includes("*")?"*":(allowed.includes(origin)?origin:"");
const headers={"Access-Control-Allow-Origin":corsOrigin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"};
if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
const url=new URL(request.url);
if(url.pathname==="/health"&&request.method==="GET")return new Response("EKRAN order service is running",{headers});
if(url.pathname!=="/order"||request.method!=="POST")return reply({ok:false,error:"Not found"},404,headers);
if(!corsOrigin)return reply({ok:false,error:"Origin not allowed"},403,headers);
if(!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID)return reply({ok:false,error:"Telegram не настроен."},503,headers);
try{
const body=await request.json(),name=String(body.customerName||"").trim().slice(0,40),service=body.service==="here"?"В кофейне":"С собой",comment=String(body.comment||"").trim().slice(0,300);
if(!name||!Array.isArray(body.items)||body.items.length<1||body.items.length>20)return reply({ok:false,error:"Проверьте имя и состав заказа."},400,headers);
let total=0;const lines=[];
for(const row of body.items){
const p=CATALOG[row.productId],size=Number(row.size),qty=Number(row.quantity);
if(!p||!p.prices[size]||!Number.isInteger(qty)||qty<1||qty>20||!Array.isArray(row.addons))return reply({ok:false,error:"Неизвестная позиция или параметры."},400,headers);
const addons=[...new Set(row.addons)];
if(addons.length>5||addons.some(a=>!p.addons.includes(a)||!ADDONS[a]))return reply({ok:false,error:"Недопустимая добавка."},400,headers);
const unit=p.prices[size]+addons.reduce((sum,a)=>sum+ADDONS[a].price,0);total+=unit*qty;
lines.push("• "+p.name+" · "+(p.unitLabel||size+" мл")+" × "+qty+" — "+(unit*qty)+" ₽"+(addons.length?"\n   + "+addons.map(a=>ADDONS[a].name).join(", "):""));
}
if(total>100000)return reply({ok:false,error:"Слишком большая сумма заказа."},400,headers);
const orderNumber="E"+Date.now().toString().slice(-6);
const message=["☕ <b>НОВЫЙ ЗАКАЗ EDISON</b>","<b>№ "+orderNumber+"</b>","",...lines,"","<b>Итого: "+total+" ₽</b>","<b>Гость:</b> "+esc(name),"<b>Получение:</b> "+service,comment?"<b>Комментарий:</b> "+esc(comment):"","", "<i>Оплата на кассе</i>"].filter(Boolean).join("\n");
const tg=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text:message,parse_mode:"HTML"})});
const result=await tg.json();
if(!tg.ok||!result.ok)return reply({ok:false,error:"Telegram не принял заказ. Повторите попытку."},502,headers);
return reply({ok:true,orderNumber,total},200,headers);
}catch(e){return reply({ok:false,error:"Не удалось обработать заказ."},400,headers);}
}};