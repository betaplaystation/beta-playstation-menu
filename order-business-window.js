'use strict';

const orderBusinessWindow = (() => {
 const clock=new Intl.DateTimeFormat('en-GB',{
  timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'
 });
 return (now=new Date())=>{
  const parts=Object.fromEntries(clock.formatToParts(now).map(part=>[part.type,part.value]));
  const hour=Number(parts.hour);
  if(hour===9)return null;
  const midnight=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day)-(hour<9?1:0));
  const offset=parts.timeZoneName.replace('GMT','')||'+00:00';
  const at=(date,time)=>new Date(new Date(date).toISOString().slice(0,10)+'T'+time+':00'+offset).toISOString();
  return {start:at(midnight,'10:00'),end:at(midnight+86400000,'09:00')};
 };
})();
