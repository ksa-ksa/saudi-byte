(()=>{"use strict";
if("serviceWorker" in navigator&&window.isSecureContext){
 const path="/sw.js";
 try{const tt=window.trustedTypes;const policy=tt?tt.createPolicy("sb-pwa",{createScriptURL(value){const url=new URL(value,location.origin);if(url.origin!==location.origin||url.pathname!==path||url.search||url.hash)throw new TypeError("Unapproved service worker");return url.href}}):null;
 const register=()=>navigator.serviceWorker.register(policy?policy.createScriptURL(path):path,{scope:"/",updateViaCache:"none"}).catch(()=>{console.warn("SAUDI BYTE offline support unavailable")});
 if(document.readyState==="complete")register();else window.addEventListener("load",register,{once:true});
 }catch{console.warn("SAUDI BYTE offline support unavailable")}
}
})();