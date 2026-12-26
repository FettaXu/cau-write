(() => {
let promptEvent=null;
const button=document.getElementById("installApp"),help=document.getElementById("installHelp");
if(!button||!help)return;
function installed(){return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;}
function sync(){button.hidden=installed();help.hidden=true;}
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();promptEvent=event;button.hidden=false;});
window.addEventListener("appinstalled",()=>{promptEvent=null;sync();});
button.onclick=async()=>{if(promptEvent){const p=promptEvent;promptEvent=null;await p.prompt();if((await p.userChoice).outcome==="accepted")sync();return}help.hidden=!help.hidden;};
sync();
if("serviceWorker" in navigator)navigator.serviceWorker.register("service-worker.js").catch(()=>{});
})();
