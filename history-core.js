// Pure ordered-cache functions. No network or persistent conversation storage.
(function(root){
 function assignKeys(items){
  const seen=new Map();
  return items.map(item=>{
   const base=item.id?'id:'+item.id:'text:'+item.text;
   const occurrence=(seen.get(base)||0)+1;seen.set(base,occurrence);
   return {...item,key:base+'#'+occurrence};
  });
 }
 function merge(old, fresh, direction='down'){
  // The common case: overlapping windows with an older/newer prefix or suffix.
  const result=old.map(item=>({...item,node:null}));
  const locations=new Map(result.map((e,i)=>[e.key,i]));
  let cursor=direction==='up'?0:result.length;
  for(let i=0;i<fresh.length;i++){
   const f=fresh[i];let location=locations.get(f.key);
   if(location!==undefined){
    result[location]={...result[location],...f};cursor=location+1;continue;
   }
   // Anchor a newly loaded run before the next known item, or after the previous item.
   let next=-1;
   for(let j=i+1;j<fresh.length;j++){if(locations.has(fresh[j].key)){next=locations.get(fresh[j].key);break}}
   const at=next>=0?next:Math.min(cursor,result.length);
   result.splice(at,0,f);
   for(let j=at;j<result.length;j++)locations.set(result[j].key,j);
   cursor=at+1;
  }
  return result.map((item,i)=>({...item,i:i+1}));
 }
 const api={assignKeys,merge};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.PromptHistoryCore=api;
})(globalThis);
