import {HandControl} from '../hand-control/hand-control.js';
const start=document.querySelector('#start'),stop=document.querySelector('#stop'),status=document.querySelector('#status');
const controller=new HandControl({onStatus:message=>{
  status.textContent=message;
  // Keep the buttons correct when hiding the tab stops the camera.
  if(!controller.running&&!controller.starting){start.disabled=false;stop.hidden=true;}
}});
start.addEventListener('click',async()=>{
  start.disabled=true;stop.hidden=false;
  try{await controller.start();}catch(error){status.textContent=error.message;}
  finally{if(!controller.running){start.disabled=false;stop.hidden=true;}}
});
stop.addEventListener('click',()=>{controller.stop();start.disabled=false;stop.hidden=true;});
const dialog=document.querySelector('#details');
document.querySelectorAll('[data-name]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelector('#title').textContent=button.dataset.name;dialog.showModal();document.querySelector('#close').focus();
}));
document.querySelector('#close').addEventListener('click',()=>dialog.close());
