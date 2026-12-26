// Do not cache document contents.
// The installed application shares the existing browser's local documents.
self.addEventListener("install",e=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 if(e.request.mode!=="navigate")return;
 e.respondWith(fetch(e.request).catch(()=>new Response("<!doctype html><html lang='zh-CN'><meta charset='utf-8'><meta name='viewport' content='width=device-width'><title>CAU Write</title><body style='font:16px sans-serif;background:#19212c;color:#fff;padding:36px'><h1>CAU Write</h1><p>当前没有网络连接。你已经保存在此浏览器中的文档没有被删除。</p><p>联网后重新打开编辑器即可继续写作。</p><button onclick='location.reload()'>重新连接</button></body></html>",{headers:{"Content-Type":"text/html; charset=utf-8"}})));
});
