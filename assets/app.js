(function(){
"use strict";
var type=document.body.dataset.type||"url";
var $=function(id){return document.getElementById(id)};
document.querySelectorAll(".field").forEach(function(f){f.classList.toggle("show",f.dataset.for===type)});
var canvas=$("qr"),ctx=canvas.getContext("2d"),msg=$("msg"),logoImg=null,current=null;
if(window.qrcode&&qrcode.stringToBytesFuncs["UTF-8"])qrcode.stringToBytes=qrcode.stringToBytesFuncs["UTF-8"];
function v(id){var e=$(id);return e?e.value.trim():""}
function escWifi(s){return s.replace(/([\\;,:"])/g,"\\$1")}
function payload(){
  switch(type){
    case "url":{var u=v("f-url");if(!u)return"";if(!/^https?:\/\//i.test(u))u="https://"+u;return u}
    case "whatsapp":{var n=v("f-wa-num").replace(/\D/g,"");if(!n)return"";var m=v("f-wa-msg");return "https://wa.me/"+n+(m?"?text="+encodeURIComponent(m):"")}
    case "wifi":{var s=v("f-wifi-ssid");if(!s)return"";var t=v("f-wifi-type");return "WIFI:T:"+t+";S:"+escWifi(s)+";"+(t==="nopass"?"":"P:"+escWifi(v("f-wifi-pass"))+";")+";"}
    case "text":return v("f-text");
    case "vcard":{var name=v("f-vc-name");if(!name&&!v("f-vc-phone"))return"";
      return "BEGIN:VCARD\nVERSION:3.0\nFN:"+name+(v("f-vc-org")?"\nORG:"+v("f-vc-org"):"")+(v("f-vc-phone")?"\nTEL:"+v("f-vc-phone"):"")+(v("f-vc-email")?"\nEMAIL:"+v("f-vc-email"):"")+(v("f-vc-url")?"\nURL:"+v("f-vc-url"):"")+"\nEND:VCARD"}
    case "email":{var to=v("f-em-to");if(!to)return"";var q=[];if(v("f-em-sub"))q.push("subject="+encodeURIComponent(v("f-em-sub")));if(v("f-em-body"))q.push("body="+encodeURIComponent(v("f-em-body")));return "mailto:"+to+(q.length?"?"+q.join("&"):"")}
    case "phone":{var p=v("f-phone").replace(/[^\d+]/g,"");return p?"tel:"+p:""}
    case "sms":{var sn=v("f-sms-num").replace(/[^\d+]/g,"");if(!sn)return"";var sm=v("f-sms-msg");return "sms:"+sn+(sm?"?&body="+encodeURIComponent(sm):"")}
  }return"";
}
function makeQR(text){
  var level=logoImg?"H":"M";
  var qr=qrcode(0,level);qr.addData(text,"Byte");qr.make();return qr;
}
function draw(size){
  var text=payload();
  var fg=$("c-fg").value,bg=$("c-bg").value;
  canvas.width=size;canvas.height=size;
  ctx.fillStyle=bg;ctx.fillRect(0,0,size,size);
  if(!text){current=null;msg.textContent="اكتب البيانات وسيظهر الرمز هنا";setBtns(false);return}
  var qr;
  try{qr=makeQR(text)}catch(e){current=null;msg.textContent="النص طويل جدًا، اختصره قليلًا";setBtns(false);return}
  current={qr:qr,text:text,fg:fg,bg:bg};
  var count=qr.getModuleCount(),quiet=4,cell=size/(count+quiet*2);
  ctx.fillStyle=fg;
  for(var r=0;r<count;r++)for(var c=0;c<count;c++)
    if(qr.isDark(r,c))ctx.fillRect(Math.floor((c+quiet)*cell),Math.floor((r+quiet)*cell),Math.ceil(cell),Math.ceil(cell));
  if(logoImg){
    var ls=size*0.2,x=(size-ls)/2;
    ctx.fillStyle=bg;ctx.fillRect(x-8,x-8,ls+16,ls+16);
    ctx.drawImage(logoImg,x,x,ls,ls);
  }
  msg.textContent="جاهز. جرّبه بكاميرا هاتفك قبل الطباعة.";
  setBtns(true);
}
function setBtns(on){["dl-png","dl-svg","copy"].forEach(function(id){$(id).disabled=!on})}
function render(){draw(640)}
document.querySelectorAll("input,select,textarea").forEach(function(e){
  if(e.id==="c-logo")return;e.addEventListener("input",render);e.addEventListener("change",render);
});
$("c-logo").addEventListener("change",function(e){
  var f=e.target.files[0];if(!f){logoImg=null;render();return}
  var img=new Image();img.onload=function(){logoImg=img;render()};img.src=URL.createObjectURL(f);
});
function download(url,name){var a=document.createElement("a");a.href=url;a.download=name;a.click()}
$("dl-png").addEventListener("click",function(){
  if(!current)return;var size=parseInt($("c-size").value,10);draw(size);
  download(canvas.toDataURL("image/png"),"qr-code.png");render();
});
$("dl-svg").addEventListener("click",function(){
  if(!current||logoImg){if(logoImg)msg.textContent="SVG بدون شعار. احذف الشعار أو حمّل PNG.";if(!current||logoImg)return}
  var qr=current.qr,count=qr.getModuleCount(),quiet=4,total=count+quiet*2,d="";
  for(var r=0;r<count;r++)for(var c=0;c<count;c++)
    if(qr.isDark(r,c))d+="M"+(c+quiet)+" "+(r+quiet)+"h1v1h-1z";
  var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+total+" "+total+'"><rect width="'+total+'" height="'+total+'" fill="'+current.bg+'"/><path d="'+d+'" fill="'+current.fg+'"/></svg>';
  download(URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"})),"qr-code.svg");
});
$("copy").addEventListener("click",function(){
  if(!current||!navigator.clipboard||!window.ClipboardItem){msg.textContent="النسخ غير متاح هنا، حمّل PNG بدلًا منه.";return}
  canvas.toBlob(function(b){navigator.clipboard.write([new ClipboardItem({"image/png":b})]).then(function(){msg.textContent="تم نسخ الصورة."})});
});
render();
})();
