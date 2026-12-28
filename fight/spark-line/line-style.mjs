export const style=`
#circuit-entry .spark-ride{display:flex;align-items:center;gap:7px;font:600 12.5px/1.2 system-ui,sans-serif;color:#ffdf9e;border:1px solid #f3cc8370;background:#101c29ef;min-height:34px;padding:7px 11px}
#circuit-entry .spark-ride::before{content:"";width:7px;height:7px;border:2px solid #ffda85;border-radius:50%}
body.on-line>:not(#stage,#spark-line,#err,script,style),body.on-line #stage>:not(#sky,#err){visibility:hidden!important}
#spark-line:not([open]){display:none!important}
#spark-line,#spark-line *{box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif}
#spark-line{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;overflow:hidden;display:grid;grid-template-rows:auto 1fr auto;background:linear-gradient(180deg,#071425d9,transparent 24%,transparent 53%,#06101de6 94%),linear-gradient(90deg,#06101e44,transparent 50%);border:0;color:#fffdf4;font-size:15px;isolation:isolate;z-index:250;cursor:auto;color-scheme:dark}
#spark-line::backdrop{background:transparent}
#spark-line [hidden]{display:none!important}
#spark-line .rail-top,#spark-line .rail-foot{display:flex;gap:16px;align-items:center;justify-content:space-between;position:relative;z-index:1}
#spark-line .rail-top{padding:max(17px,env(safe-area-inset-top)) max(24px,env(safe-area-inset-right)) 0 max(24px,env(safe-area-inset-left))}
#spark-line .rail-tag{display:flex;align-items:center;gap:11px;font-size:13px;text-transform:uppercase;letter-spacing:.15em;font-weight:700;text-shadow:0 2px 6px #000b}
#spark-line .rail-tag::before{content:"S";font-weight:850;letter-spacing:0;font-size:17px;color:#102028;background:#ffdb91;display:grid;place-items:center;border-radius:50%;width:32px;height:32px}
#spark-line button{min-height:42px;display:inline-flex;align-items:center;justify-content:center;position:static;margin:0;padding:9px 15px;font-weight:650;font-size:14px;line-height:1.2;cursor:pointer;color:inherit;box-shadow:0 1px 8px #0002;background:#0b192bd9;border:1px solid #f8f4e950;border-radius:99px;letter-spacing:0;touch-action:manipulation;white-space:nowrap}
#spark-line button:hover,#spark-line button:focus-visible{background:#203754;outline:2px solid #fff3c4;outline-offset:2px}
#spark-line button[aria-pressed=true]{color:#ffe3a9;border-color:#f8d498}
#spark-line button.ride-main{background:#a2f4d8;color:#061c21;border-color:#caffeb}
#spark-line button.ride-main:hover{background:#dbfff3}
#spark-line .rail-floor{display:grid;gap:11px;align-self:end;padding:0 max(28px,env(safe-area-inset-right)) max(22px,env(safe-area-inset-bottom)) max(28px,env(safe-area-inset-left));text-shadow:0 2px 9px #040713ee}
#spark-line .rail-foot{align-items:end}
#spark-line h2{margin:4px 0;font-weight:700;font-size:clamp(23px,3.7vw,46px);letter-spacing:-.045em;line-height:1.06}
#spark-line .job{font-size:clamp(13px,1.3vw,16px);margin:0;line-height:1.4;color:#f8f1e5;text-wrap:balance;max-width:49ch}
#spark-line .tally{display:inline-block;background:#0b192be6;color:#ffdb91;border-radius:6px;font-size:12px;font-weight:650;padding:6px 9px}
#spark-line .rail-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
#spark-line .rail-map{display:grid;grid-template-columns:repeat(3,1fr);gap:0;position:relative;max-width:640px;padding:4px;border-radius:26px;border:1px solid #f8f4e935;background:#081726e6}
#spark-line .rail-map button{gap:9px;border:0;box-shadow:none;min-height:38px;background:none;color:#c6d6e3}
#spark-line .rail-map button::before{content:"";width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 2px #b1ceb7}
#spark-line .rail-map button[aria-pressed=true]{background:#283e4c;color:#fff9ea}
#spark-line .rail-map button[aria-pressed=true]::before{background:#ffdc96;box-shadow:0 0 0 2px #ffdc96,0 0 10px #ffdc9688}
#spark-line .rail-look{touch-action:none;display:flex;align-items:center;justify-content:space-between;padding:0 2vw;cursor:grab;min-height:0}
#spark-line .rail-look button{width:44px;min-height:44px;font-size:23px;padding:0 0 3px}
#spark-line{--dock:calc(50px + env(safe-area-inset-top,0px))}
#spark-line [inert]{visibility:hidden}
#spark-line .rail-room{position:absolute;inset:var(--dock) 0 0;width:100%;height:calc(100% - var(--dock));border:0;background:#0a1525;z-index:4}
#spark-line .rail-dock{position:absolute;inset:0 0 auto 0;height:var(--dock);padding:env(safe-area-inset-top,0px) 18px 0 10px;display:flex;align-items:center;justify-content:space-between;background:#081426;color:#ffdf9c;z-index:5;font-size:13px;font-weight:650;border-bottom:1px solid #9adbfb33}
#spark-line button.rail-room-close{font-size:13px;min-height:36px;padding:7px 15px;background:#153746;color:#ebfff8}
@media(max-width:780px){
 #spark-line .rail-top{padding: max(12px,env(safe-area-inset-top)) 12px 0;gap:4px}
 #spark-line .rail-tag{letter-spacing:.08em;font-size:11px;gap:6px}
 #spark-line .rail-tag::before{width:27px;height:27px;font-size:14px}
 #spark-line .rail-floor{gap:10px;padding:0 14px max(14px,env(safe-area-inset-bottom))}
 #spark-line .rail-foot{display:grid;gap:10px;align-items:start}
 #spark-line .rail-actions{justify-content:flex-start;gap:6px}
 #spark-line h2{font-size:27px}
 #spark-line button{font-size:13px;padding:9px 12px}
 #spark-line .rail-map button{font-size:12px;gap:7px;min-height:40px;padding:6px 2px}
 #spark-line .rail-map button::before{width:5px;height:5px}
 #spark-line .rail-look button{width:37px;min-height:37px}
 #spark-line .job{font-size:13px}
 #spark-line .rail-dock{font-size:12px;padding-inline:8px 12px}
 #spark-line .rail-actions button{font-size:12px;padding-inline:10px}
}
@media(max-height:510px){
 #spark-line .rail-floor{padding:0 12px 8px;gap:6px}
 #spark-line .rail-foot{display:flex;align-items:end;gap:4px}
 #spark-line .rail-actions{justify-content:flex-end}
 #spark-line .rail-top{padding:6px 12px 0}
 #spark-line .rail-map{max-width:480px;padding:2px}
 #spark-line .rail-map button,#spark-line button{min-height:33px;font-size:12px;padding:6px 10px}
 #spark-line .job{display:none}
 #spark-line h2{font-size:22px;margin:2px 0}
 #spark-line .tally{font-size:11px;padding:4px 7px}
}
`
