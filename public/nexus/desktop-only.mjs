
export function mobileOnlyNotice(host,{el,t}){
 const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(/Mac/i.test(navigator.platform)&&navigator.maxTouchPoints>1);
 if(!mobile)return false;
 const notice=el('p',t('هالأداة متاحة على الكمبيوتر فقط. ما بدأ أي فحص على هذا الجهاز.','This tool is desktop-only. No test was started on this device.'),'box warn');
 notice.setAttribute('role','status');host.append(notice);return true;
}
