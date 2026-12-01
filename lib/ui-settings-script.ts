// 纯常量与防闪烁首帧脚本：供 Server Component (app/layout.tsx) 与 Client Provider 共享。

export const UI_STORAGE_KEY = 'zsb_2027_ui';

/** 注入 <head> 的极简同步脚本：首帧绘制前恢复暗色主题、长辈大字模式与界面语言，消除闪烁。 */
export const UI_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem('${UI_STORAGE_KEY}');var s=raw?JSON.parse(raw):{};var mode=s.themeMode==='dark'||s.themeMode==='light'||s.themeMode==='system'?s.themeMode:'light';var sys=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var resolved=mode==='system'?sys:mode;var loc=s.locale==='en'?'en':'zh';var elder=s.elderMode===true;var r=document.documentElement;r.dataset.theme=resolved;r.dataset.locale=loc;r.dataset.elder=elder?'true':'false';if(resolved==='dark')r.classList.add('dark');else r.classList.remove('dark');r.style.colorScheme=resolved;r.lang=loc==='en'?'en':'zh-Hans';}catch(e){}})();`;
