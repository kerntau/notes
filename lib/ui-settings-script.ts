// 纯常量与防闪烁首帧脚本：供 Server Component (app/layout.tsx) 与 Client Provider 共享。

export const UI_STORAGE_KEY = 'zsb_2027_ui';

/** 注入 <head> 的极简同步脚本：首帧绘制前恢复暗色主题（含 Semi body[theme-mode="dark"]）与语言设置，消除闪烁。 */
export const UI_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem('${UI_STORAGE_KEY}');var s=raw?JSON.parse(raw):{};var mode=s.themeMode==='dark'||s.themeMode==='light'||s.themeMode==='system'?s.themeMode:'light';var sys=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var resolved=mode==='system'?sys:mode;var loc=s.locale==='en'?'en':'zh';var r=document.documentElement;r.dataset.theme=resolved;r.dataset.locale=loc;if(resolved==='dark')r.classList.add('dark');else r.classList.remove('dark');r.style.colorScheme=resolved;r.lang=loc==='en'?'en':'zh-Hans';var syncBody=function(){if(!document.body)return;if(resolved==='dark')document.body.setAttribute('theme-mode','dark');else document.body.removeAttribute('theme-mode');};if(document.body)syncBody();else document.addEventListener('DOMContentLoaded',syncBody,{once:true});}catch(e){}})();`;
