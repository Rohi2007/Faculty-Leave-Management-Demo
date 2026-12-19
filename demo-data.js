/* Portfolio-only data adapter. No network or real authentication. */
const DEMO_KEY = 'flap-portfolio-v1';
function demoToday() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
}
function demoDate(offset) {
  const d = new Date(demoToday()+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate()+offset);
  return d.toISOString().slice(0,10);
}
const demoRoles = {
  faculty: {name:'Demo Faculty',role:'Assistant Professor',email:'faculty@example.test',gender:'Female',joiningDate:'2020-01-01'},
  hod: {name:'Demo HOD',role:'HOD',email:'hod@example.test',gender:'Male',joiningDate:'2018-01-01'},
  deputy: {name:'Demo Deputy HOD',role:'Dy.HOD',email:'deputy@example.test',gender:'Female',joiningDate:'2019-01-01'},
  admin: {name:'Demo Administrator',role:'Admin',email:'admin@example.test',gender:'Other',joiningDate:'2018-01-01'}
};
function demoSeed() {
  const employees = [...Object.values(demoRoles),{name:'Demo Faculty Two',role:'Associate Professor',email:'faculty2@example.test',gender:'Male',joiningDate:'2021-01-01'}].map((u,i)=>({...u,emp_id:i+1,department:'Computer Science (CSE)',phone:'',reportsTo:u.role==='Admin'?'':'Demo HOD'}));
  const mk=(id,u,from,to,status,type,reason)=>({_id:'sample-'+id,emp_name:u.name,emp_email:u.email,from,to,status,type,reason,session:'Full Day',durationDays:1,duration:'1 Day',substitutions:[],isLOP:false,lopDays:0,lopAmount:0,submittedAt:demoDate(-2),decidedAt:status==='Approved'?demoToday():null});
  return {employees,leaves:[
    mk(1,employees[0],demoDate(1),demoDate(1),'Pending','Casual Leave','Sample personal appointment'),
    mk(2,employees[0],demoDate(-1),demoDate(-1),'Approved','Casual Leave','Sample personal leave'),
    mk(3,employees[4],demoToday(),demoToday(),'Approved','Medical Leave','Sample medical appointment'),
    mk(4,employees[4],demoDate(2),demoDate(2),'Pending','Earned Leave','Sample family event'),
    {...mk(5,employees[4],demoDate(3),demoDate(3),'Pending','Casual Leave','Sample excess leave'),isLOP:true,lopDays:1,lopAmount:2000}
  ]};
}
let demoState;
try { demoState=JSON.parse(sessionStorage.getItem(DEMO_KEY)); } catch {}
if (!demoState || !Array.isArray(demoState.leaves) || !Array.isArray(demoState.employees)) demoState=demoSeed();
function demoSave(){try{sessionStorage.setItem(DEMO_KEY,JSON.stringify(demoState));}catch{}}
function resetDemo(){if(confirm('Reset all fictional records in this tab?')){demoState=demoSeed();demoSave();location.reload();}}
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function demoAvatar(role){let label=role==='HOD'?'H':role==='Dy.HOD'?'D':'F';return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" rx="64" fill="#1e293b"/><text x="64" y="80" text-anchor="middle" font-size="54" font-family="sans-serif" font-weight="bold" fill="#60a5fa">'+label+'</text></svg>');}
function demoBalance(email,date=demoToday()){
  const y=date.slice(0,4), first=Number(date.slice(5,7))<=6;
  const start=y+(first?'-01-01':'-07-01'),end=y+(first?'-06-30':'-12-31');
  const used=demoState.leaves.filter(l=>l.emp_email===email&&l.type==='Casual Leave'&&l.status!=='Rejected'&&l.from>=start&&l.from<=end).reduce((n,l)=>n+l.durationDays,0);
  return {used,remaining:Math.max(0,6-used),total:6,period:start+' to '+end};
}
function demoPermissionCount(email,date=demoToday()){return demoState.leaves.filter(l=>l.emp_email===email&&l.type==='1-Hour Permission'&&l.status!=='Rejected'&&l.from.slice(0,7)===date.slice(0,7)).length;}
function demoReply(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});}
async function demoRequest(url,options={}){
  const u=new URL(url,'https://demo.invalid'),path=u.pathname,b=options.body?JSON.parse(options.body):{}, L=demoState.leaves,E=demoState.employees;
  const mine=email=>L.filter(l=>l.emp_email===email).slice().reverse();
  const pending=()=>L.filter(l=>l.status==='Pending'&&l.emp_email!==currentUser.email);
  const absent=()=>L.filter(l=>l.status==='Approved'&&l.from<=demoToday()&&l.to>=demoToday());
  const fail=(message,status=400)=>demoReply({message},status);
  const ok=data=>{demoSave();return demoReply(data);};
  const admin=currentUser.role==='Admin',hod=['HOD','Dy.HOD'].includes(currentUser.role);
  if(!currentUser.email)return fail('Choose a demo role first.',403);
  if(['/get-employees','/add-employee','/update-employee','/get-today-absent','/get-lop-records','/delete-leave','/reset-leaves','/get-all-leaves'].includes(path)&&!admin)return fail('Demo admin only.',403);
  if(['/get-pending-leaves','/update-leave-status','/get-hod-stats'].includes(path)&&!hod)return fail('Demo HOD only.',403);
  switch(path){
    case '/get-cl-balance': return demoReply(demoBalance(currentUser.email,b.date||demoToday()));
    case '/get-my-leaves': return demoReply(mine(currentUser.email));
    case '/get-leave-summary': {
      const list=mine(currentUser.email), byType={};
      for(const l of list.filter(l=>l.status!=='Rejected')){const t=byType[l.type]??={_id:l.type,days:0,count:0};t.days+=l.durationDays;t.count++;}
      return demoReply({cl:demoBalance(currentUser.email),byType:Object.values(byType),status:{approved:list.filter(l=>l.status==='Approved').length,pending:list.filter(l=>l.status==='Pending').length,rejected:list.filter(l=>l.status==='Rejected').length}});
    }
    case '/apply-leave': {
      const types=['Casual Leave','Medical Leave','Earned Leave','Maternity Leave','Academic','Summer Leave','1-Hour Permission'];
      const from=b.from,to=b.isHalfDay||b.type==='1-Hour Permission'?from:b.to;
      if(admin||!types.includes(b.type)||!/^\d{4}-\d{2}-\d{2}$/.test(from||'')||!/^\d{4}-\d{2}-\d{2}$/.test(to||'')||from<demoToday()||to<from)return fail('Choose valid future dates.');
      const days=b.type==='1-Hour Permission'?0:b.isHalfDay?0.5:(Date.parse(to)-Date.parse(from))/86400000+1;
      if(!Number.isFinite(days)||days<0||days>366)return fail('Invalid duration.');
      if(b.type==='Maternity Leave'&&(currentUser.gender!=='Female'||days>240))return fail('Maternity leave eligibility or duration invalid.');
      if(b.type==='Summer Leave'&&(days>14||Date.parse(demoToday())-Date.parse(currentUser.joiningDate)<2*365.25*86400000))return fail('Summer leave eligibility or duration invalid.');
      const lopDays=b.type==='Casual Leave'?Math.max(0,days-demoBalance(currentUser.email,from).remaining):0;
      const l={_id:'demo-'+crypto.randomUUID(),emp_name:currentUser.name,emp_email:currentUser.email,type:b.type,from,to,durationDays:days,duration:b.type==='1-Hour Permission'?'1 Hour':days+' Day'+(days===1?'':'s'),session:b.session||'Full Day',substitutions:Array.isArray(b.substitutions)?b.substitutions.slice(0,20).map(s=>({faculty:String(s.faculty||''),date:String(s.date||''),class:String(s.class||''),hour:String(s.hour||'')})):[],reason:String(b.reason||'').slice(0,1000),status:'Pending',isLOP:lopDays>0,lopDays,lopAmount:lopDays*2000,submittedAt:new Date().toISOString()};
      L.push(l);return ok({message:'Demo application submitted',isLOP:l.isLOP,lopDays,lopAmount:l.lopAmount,id:l._id});
    }
    case '/get-pending-leaves': return demoReply(pending());
    case '/update-leave-status': {
      const l=pending().find(l=>l._id===b.leaveId);
      if(!l||!['Approved','Rejected'].includes(b.status))return fail('Application unavailable.');
      l.status=b.status;l.decidedAt=new Date().toISOString();return ok({message:'Demo status updated'});
    }
    case '/get-hod-stats':return demoReply({pending:pending().length,approvedMonth:L.filter(l=>l.status==='Approved'&&String(l.decidedAt).slice(0,7)===demoToday().slice(0,7)).length,onLeaveToday:absent().length});
    case '/get-today-absent':return demoReply(absent());
    case '/get-lop-records':return demoReply(L.filter(l=>l.isLOP&&l.status!=='Rejected').slice().reverse());
    case '/get-all-leaves':return demoReply(L.slice().reverse());
    case '/get-employees':return demoReply(E);
    case '/add-employee':
    case '/update-employee':{
      const email=String(b.email||'').trim().toLowerCase(),name=String(b.name||'').trim();
      if(!name||!/^[-\w.+]+@example\.test$/.test(email))return fail('Use a fictional name and an @example.test email.');
      const old=path==='/update-employee'?E.find(e=>e.emp_id===b.emp_id):null;
      if(path==='/update-employee'&&(!old||Object.values(demoRoles).some(r=>r.email===old.email)))return fail('Built-in demo roles are fixed; edit the additional fictional staff instead.');
      if(E.some(e=>e!==old&&e.email===email))return fail('Email already exists.');
      const employee={emp_id:old?old.emp_id:Math.max(0,...E.map(e=>e.emp_id))+1,name,email,role:String(b.role||'Assistant Professor'),gender:String(b.gender||''),department:String(b.department||''),joiningDate:String(b.joiningDate||''),reportsTo:String(b.reportsTo||''),phone:''};
      if(old){for(const l of L.filter(l=>l.emp_email===old.email)){l.emp_name=name;l.emp_email=email;}Object.assign(old,employee);}else E.push(employee);
      return ok({message:'Fictional staff saved',emp_id:employee.emp_id});
    }
    case '/delete-leave':demoState.leaves=L.filter(l=>l._id!==b.leaveId);return ok({message:'Demo record deleted'});
    case '/reset-leaves':demoState.leaves=[];return ok({message:'Demo leave records cleared'});
    default:return fail('Unsupported demo action.',404);
  }
}
function exportDemoCSV(){
  const safe=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';
  const rows=[['Faculty','Email','Type','From','To','Status','Duration','Simulated LOP'],...demoState.leaves.map(l=>[l.emp_name,l.emp_email,l.type,l.from,l.to,l.status,l.duration,l.lopAmount])];
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv'}));
  const a=document.createElement('a');a.href=url;a.download='flap-fictional-leaves.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function filterDemoRows(query){const q=query.toLowerCase();document.querySelectorAll('#admin-view tbody tr').forEach(row=>row.hidden=!row.textContent.toLowerCase().includes(q));}
