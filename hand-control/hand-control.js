import {PinchGate,pinchRatio,controlPoint,mirrorPoint,scrollPose,scrollSpeed} from './gestures.js';

/** Opt-in hand controls for the page you own. No frames leave the browser. */
export class HandControl {
  constructor(options={}) {
    this.options={selector:'[data-hand-select]',preview:true,mirror:true,scroll:true,...options};
    this.gate=new PinchGate();this.epoch=0;this.running=false;this.starting=false;this.busy=false;this.pending=false;
    this.video=document.createElement('video');this.video.autoplay=true;this.video.muted=true;this.video.playsInline=true;
    this.video.setAttribute('playsinline','');this.video.setAttribute('aria-label','پیش‌نمایش دوربین کنترل دست');
    this.panel=document.createElement('aside');this.panel.className='hc-preview';
    this.panel.innerHTML='<div class="hc-label">HAND INPUT · ON DEVICE</div><div class="hc-video-wrap"></div>';
    this.panel.querySelector('.hc-video-wrap').append(this.video);
    this.canvas=document.createElement('canvas');this.panel.querySelector('.hc-video-wrap').append(this.canvas);
    this.panel.hidden=true;document.body.append(this.panel);
    this.cursor=document.createElement('div');this.cursor.className='hc-cursor';this.cursor.hidden=true;document.body.append(this.cursor);
    this.abort=new AbortController();const signal=this.abort.signal;
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stop('با خروج از تب، دوربین متوقف شد.');},{signal});
    window.addEventListener('pagehide',()=>this.stop(),{signal});
    window.addEventListener('resize',()=>this.loseHand(),{signal});
    window.addEventListener('orientationchange',()=>this.loseHand(),{signal});
    this.mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
    this.baseInterval=this.mobile?1000/12:1000/20;this.interval=this.baseInterval;
  }
  status(message){this.options.onStatus?.(message);}
  async start(){
    if(this.running||this.starting)return;
    if(!isSecureContext)throw new Error('صفحه را با HTTPS یا localhost باز کنید.');
    if(!navigator.mediaDevices?.getUserMedia||!window.Worker||!window.WebAssembly||!window.createImageBitmap)
      throw new Error('این مرورگر پشتیبانی نمی‌شود؛ Chrome یا Safari به‌روز را امتحان کنید.');
    this.starting=true;const epoch=++this.epoch;this.status('در حال آماده‌سازی دوربین و مدل…');
    try {
      // streamFactory is an optional developer test adapter; normal use requests a real camera.
      const stream=this.options.streamFactory ? await this.options.streamFactory() : await navigator.mediaDevices.getUserMedia({
        audio:false,video:{facingMode:'user',width:{ideal:this.mobile?480:640},height:{ideal:this.mobile?360:480},frameRate:{ideal:this.mobile?15:24,max:30}}
      });
      if(epoch!==this.epoch||document.hidden){stream.getTracks().forEach(t=>t.stop());if(epoch===this.epoch)this.stop();return;}
      this.stream=stream;this.video.srcObject=stream;this.panel.hidden=false;
      this.panel.classList.toggle('hc-no-preview',!this.options.preview);this.panel.classList.toggle('hc-mirror',this.options.mirror);
      await this.video.play();if(epoch!==this.epoch)return;
      this.worker=new Worker(new URL('./worker.js',import.meta.url));
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(new Error('بارگذاری مدل طول کشید؛ دوباره تلاش کنید.')),45000);
        this.readyReject=reject;this.readyTimeout=timeout;
        this.worker.onerror=()=>{clearTimeout(timeout);reject(new Error('پردازشگر مدل بارگذاری نشد.'));};
        this.worker.onmessage=({data})=>{
          if(epoch!==this.epoch)return;
          if(data.type==='ready'){clearTimeout(timeout);this.readyReject=null;resolve();}
          if(data.type==='error'){clearTimeout(timeout);reject(new Error('مدل یا فایل‌های آن بارگذاری نشدند.'));}
        };
        this.worker.postMessage({type:'init'});
      });
      if(epoch!==this.epoch)return;
      this.running=true;this.starting=false;this.lastVideo=-1;this.lastSent=0;this.lastResult=0;this.lastTick=0;this.average=0;
      this.worker.onerror=()=>this.fail('پردازش دست متوقف شد؛ دوباره شروع کنید.');
      this.worker.onmessage=({data})=>{
        if(epoch!==this.epoch)return;
        if(data.type==='error'){this.fail('پردازش تصویر با خطا متوقف شد.');return;}
        if(data.type==='result'){
          this.busy=false;this.lastResult=performance.now();
          this.average=this.average?this.average*.8+data.ms*.2:data.ms;
          this.interval=Math.max(this.baseInterval,Math.min(250,this.average*1.2));
          this.receive(data.points,data.timestamp);
        }
      };
      stream.getTracks().forEach(t=>t.addEventListener('ended',()=>{if(epoch===this.epoch)this.stop('اتصال دوربین قطع شد.');},{once:true}));
      this.loseHand();this.status('دست را جلوی دوربین بگیرید و انگشت‌ها را باز کنید.');
      this.raf=requestAnimationFrame(t=>this.tick(t,epoch));
    }catch(error){
      if(epoch!==this.epoch)return;
      const message=error.name==='NotAllowedError'?'اجازهٔ دوربین داده نشد؛ ماوس و لمس همچنان کار می‌کنند.':
        error.name==='NotFoundError'?'دوربین قابل‌استفاده پیدا نشد.':
        error.name==='NotReadableError'?'دوربین مشغول است یا در دسترس نیست.':error.message;
      this.stop(message);throw new Error(message);
    }
  }
  fail(message){this.stop(message);this.options.onError?.(new Error(message));}
  stop(message='دوربین خاموش است؛ ماوس و لمس فعال‌اند.'){
    ++this.epoch;this.running=false;this.starting=false;cancelAnimationFrame(this.raf);clearTimeout(this.readyTimeout);
    const reject=this.readyReject;this.readyReject=null;reject?.(new Error('cancelled'));
    this.worker?.terminate();this.worker=null;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;
    this.video.pause();this.video.srcObject=null;this.busy=false;this.pending=false;this.interval=this.baseInterval;
    this.panel.hidden=true;this.loseHand();document.body.append(this.panel,this.cursor);this.status(message);
  }
  destroy(){this.stop();this.abort.abort();this.panel.remove();this.cursor.remove();}
  loseHand(){
    this.gate.reset();this.aim=null;this.smooth=null;this.clearHover();this.cursor.hidden=true;
    this.scrollSince=null;this.scrollAnchor=null;this.scrollVelocity=0;
    this.canvas.getContext('2d').clearRect(0,0,this.canvas.width,this.canvas.height);
  }
  clearHover(){this.hover?.classList.remove('hc-hover');this.hover=null;}
  activeDialog(){return [...document.querySelectorAll('dialog[open]')].filter(d=>d.matches(':modal')).at(-1)||null;}
  targetAt(x,y){
    const dialog=this.activeDialog(),scope=dialog||this.options.scope||document;
    const candidate=document.elementFromPoint(x,y)?.closest(this.options.selector);
    if(!candidate||!scope.contains(candidate)||candidate.disabled||candidate.closest('[inert]')||candidate.getAttribute('aria-disabled')==='true'||!candidate.getClientRects().length)return null;
    return candidate;
  }
  bounds(){
    const r=this.options.scope?.getBoundingClientRect()||{left:0,top:0,right:innerWidth,bottom:innerHeight};
    const left=Math.max(0,r.left)+10,top=Math.max(0,r.top)+10;
    return {left,top,width:Math.max(1,Math.min(innerWidth,r.right)-left-10),height:Math.max(1,Math.min(innerHeight,r.bottom)-top-10)};
  }
  receive(points,timestamp){
    if(!points||points.length!==21||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))){this.loseHand();this.status('دست پیدا نشد.');return;}
    const ratio=pinchRatio(points,this.video.videoWidth/this.video.videoHeight);
    this.drawHand(points);const now=performance.now();
    if(this.options.scroll&&scrollPose(points)&&ratio>.56){
      this.scrollSince??=now;
      if(now-this.scrollSince>220){this.scrollAnchor??=(points[0].y+points[9].y)/2;this.scrollVelocity=scrollSpeed((points[0].y+points[9].y)/2-this.scrollAnchor);this.gate.reset();this.clearHover();this.cursor.hidden=true;this.status('اسکرول با دو انگشت');return;}
    }else if(this.scrollSince!==null){this.scrollSince=null;this.scrollAnchor=null;this.scrollVelocity=0;this.gate.reset();}
    const p=controlPoint(points[8]),bounds=this.bounds();
    this.aim=this.options.mirror?mirrorPoint(p,bounds):{x:bounds.left+p.x*bounds.width,y:bounds.top+p.y*bounds.height};
    this.smooth??={...this.aim};const target=this.targetAt(this.smooth.x,this.smooth.y);
    const chosen=this.gate.update(ratio,timestamp,target);
    this.cursor.classList.toggle('hc-pinching',ratio<.32);
    if(chosen&&chosen===this.targetAt(this.smooth.x,this.smooth.y)){
      this.status('انتخاب شد');this.selectedUntil=now+800;
      if(this.options.onSelect)this.options.onSelect(chosen);else chosen.click();
    }else if(now>(this.selectedUntil||0))this.status(this.gate.armed?'آمادهٔ انتخاب':'برای انتخاب بعدی انگشت‌ها را باز کنید.');
  }
  drawHand(points){
    if(!this.options.preview)return;const w=this.video.videoWidth,h=this.video.videoHeight;
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
    const ctx=this.canvas.getContext('2d');ctx.clearRect(0,0,w,h);ctx.strokeStyle='#a5f3c3';ctx.fillStyle='#ecfff0';ctx.lineWidth=2;
    const edges=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
    ctx.beginPath();for(const [a,b]of edges){ctx.moveTo(points[a].x*w,points[a].y*h);ctx.lineTo(points[b].x*w,points[b].y*h);}ctx.stroke();
    for(const p of points){ctx.beginPath();ctx.arc(p.x*w,p.y*h,3,0,Math.PI*2);ctx.fill();}
  }
  async capture(epoch){
    this.pending=true;let bitmap;
    try{
      try{bitmap=await createImageBitmap(this.video);}catch{
        this.buffer??=document.createElement('canvas');this.buffer.width=this.video.videoWidth;this.buffer.height=this.video.videoHeight;
        this.buffer.getContext('2d').drawImage(this.video,0,0);bitmap=await createImageBitmap(this.buffer);
      }
      if(epoch!==this.epoch||!this.running||document.hidden){bitmap.close();return;}
      this.busy=true;this.lastSent=performance.now();
      this.worker.postMessage({type:'frame',bitmap,timestamp:this.lastSent},[bitmap]);
    }catch{bitmap?.close();if(epoch===this.epoch)this.fail('خواندن تصویر دوربین ممکن نشد.');}
    finally{if(epoch===this.epoch)this.pending=false;}
  }
  tick(time,epoch){
    if(epoch!==this.epoch||!this.running||document.hidden)return;
    const dt=this.lastTick?Math.min(60,time-this.lastTick):16;this.lastTick=time;
    const dialog=this.activeDialog(),host=dialog||document.body;
    if(this.cursor.parentNode!==host)host.append(this.cursor);
    if(this.panel.parentNode!==host)host.append(this.panel);
    if(this.lastResult&&time-this.lastResult>650)this.loseHand();
    if(this.aim&&this.smooth){
      const d=Math.hypot(this.aim.x-this.smooth.x,this.aim.y-this.smooth.y),a=1-Math.exp(-dt/(d<18?85:35));
      this.smooth.x+=(this.aim.x-this.smooth.x)*a;this.smooth.y+=(this.aim.y-this.smooth.y)*a;
      const target=this.targetAt(this.smooth.x,this.smooth.y);if(target!==this.hover){this.clearHover();this.hover=target;target?.classList.add('hc-hover');}
      this.cursor.hidden=false;this.cursor.style.transform=`translate3d(${this.smooth.x-15}px,${this.smooth.y-15}px,0)`;
    }
    if(this.scrollVelocity&&time-this.lastResult<650){const area=dialog?.querySelector('[data-hand-scroll]')||dialog||this.options.scrollRoot||document.scrollingElement;area.scrollTop+=this.scrollVelocity*dt/1000;}
    if(this.busy&&time-this.lastSent>5000){this.fail('پردازش متوقف شد؛ دوباره شروع کنید.');return;}
    if(!this.busy&&!this.pending&&time-this.lastSent>=this.interval&&this.video.readyState>=2&&this.video.currentTime!==this.lastVideo){this.lastVideo=this.video.currentTime;this.capture(epoch);}
    this.raf=requestAnimationFrame(t=>this.tick(t,epoch));
  }
}
