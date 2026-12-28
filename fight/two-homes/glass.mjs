export const glass=`body.at-twohomes :is(#top,#top2,#util,#mark,#free,#mode,#low,#acts,#hints2,#padbars,#whisper,#caption,#clearline,#gauge,#score,#crier,#stray,#faint,#hurts,#pace,.seebar,.reins-row,.reins-sheet,.reins-words,.beam-dot,#padcall,#giftcard,#crewLens,#crewPing,#circuit-entry,#chat){visibility:hidden!important;pointer-events:none!important}
#keel{--a:#a7f2e8;--b:#ffd697;--ink:#061727;--paper:#fff3dd;--pane:linear-gradient(120deg,#071222f5,#10283aeb);--edge:1px solid #c7ecff38;position:fixed;inset:0;z-index:41;pointer-events:none;user-select:none;color:var(--paper);font:520 14px/1.33 ui-rounded,-apple-system,BlinkMacSystemFont,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:0;text-align:left;--mx:max(21px,env(safe-area-inset-left));--my:max(18px,env(safe-area-inset-top));--bt:max(18px,env(safe-area-inset-bottom))}
#keel *{box-sizing:border-box;color:inherit}
#keel[hidden],#keel [hidden]{display:none!important}
#keel button{position:relative;pointer-events:auto;cursor:pointer;font:650 13px/1.2 inherit;font-family:inherit;font-size:13px;font-weight:650;letter-spacing:.005em;background:#0b1c2eed;color:#fff6e7;border:var(--edge);border-radius:11px;padding:9px 13px;min-height:41px;white-space:nowrap;touch-action:none;outline-offset:3px;box-shadow:0 2px 8px #02111c20;transition:background .18s,border-color .18s}
#keel button:hover,#keel button:focus-visible{border-color:var(--a);background:#1d4352}
#keel button:focus-visible{outline:2px solid white}
#keel button:active,#keel button[data-held=yes],#keel button[aria-pressed=true]{background:var(--a);color:var(--ink)}
#keel .destination,#keel .nav,#keel .center,#keel .helm,#keel .outcome,#keel .watchgroup,#keel .notice,#keel .over{position:absolute}
#keel .destination,#keel .helm,#keel .outcome,#keel .notice,#keel .over{background:var(--pane);border:var(--edge);border-radius:18px;box-shadow:0 6px 24px #020c1d28,inset 0 1px #ffffff0d}
#keel .destination{top:var(--my);left:var(--mx);min-width:248px;padding:13px 19px 14px 72px}
#keel .kicker{display:block;color:var(--a);font-size:10px;font-weight:750;line-height:1.4;letter-spacing:.18em;text-transform:uppercase}
#keel .planet{position:absolute;left:21px;top:50%;transform:translateY(-50%);width:34px;aspect-ratio:1;border-radius:50%;background:radial-gradient(ellipse at 25% 18%,#fffce8 0,#f9eabe 2%,#66c4bd 24%,#357b9e 43%,#1b3664 60%,#071230 73%);box-shadow:inset 1px 1px 3px #fff9d5,0 0 14px #48f1df42}
#keel .planet[data-side="1"]{background:radial-gradient(ellipse at 25% 18%,#fffce8,#f7b76b 21%,#d17566 45%,#79487c 56%,#170f31 73%);box-shadow:inset 1px 1px 2px #fff9d5,0 0 14px #ff874740}
#keel .planet:before,#keel .planet:after{content:"";position:absolute;inset:10px -10px;border-radius:50%;border:1px solid #f8ecc1c9;transform:rotate(-24deg);border-top-color:transparent}
#keel .planet:after{inset:8px -15px;border-color:#c7d9df69;border-top-color:transparent}
#keel .title{font:500 24px/1.13 Georgia,"Times New Roman",serif;letter-spacing:-.03em;margin:3px 0}
#keel .dim{color:#c6dbe5;font-size:12px}
#keel .center{top:var(--my);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:15px;border:var(--edge);background:#071728e6;border-radius:999px;padding:8px 18px;white-space:nowrap;font-size:13px;box-shadow:0 2px 10px #05132726}
#keel .center b{color:var(--a);font-size:14px}
#keel .center b:last-child{color:var(--b)}
#keel .center time{font-weight:700;letter-spacing:.06em;font-size:13px}
#keel .nav{top:var(--my);right:max(var(--mx),env(safe-area-inset-right));display:flex;gap:6px}
#keel .notice{top:calc(var(--my) + 51px);left:50%;width:max-content;text-align:center;max-width:min(39vw,500px);transform:translateX(-50%);border-radius:12px;padding:8px 14px;font-size:13px;color:#fff5da}
#keel .helm{bottom:var(--bt);left:var(--mx);padding:15px 18px 13px;width:min(380px,calc(100vw - 2 * var(--mx)))}
#keel .who{display:flex;align-items:center;justify-content:space-between;gap:10px}
#keel .title.small{font-size:22px}
#keel .signal{color:var(--b);font-weight:690;text-align:right;white-space:nowrap}
#keel .measure{background:#020c18b5;height:5px;border-radius:6px;margin:10px 0;overflow:hidden;position:relative}
#keel .measure i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#52bdc2,#b2fff1);transform-origin:left center}
#keel .measure b{height:100%;position:absolute;width:2px;background:var(--b);top:0}
#keel .tip{margin-top:4px;font-size:13px;color:#d4e6ec}
#keel .playing{margin-top:10px;display:flex;gap:6px;flex-wrap:wrap}
#keel .playing button{min-width:70px;flex:auto;padding-inline:9px}
#keel button.main{background:var(--a);color:var(--ink);border:0}
#keel button.main:is(:active,[data-held=yes]){background:var(--b);box-shadow:0 0 12px #ffe1a752}
#keel kbd{padding:2px 5px 3px;margin-right:6px;border-radius:5px;font:650 11px/1.2 inherit;font-size:11px;background:#9bbce032;box-shadow:0 1px 0 #b9d2f83d}
#keel button.main kbd{background:#05263b22;box-shadow:0 1px 0 #05263b42}
#keel .routes{display:flex;gap:3px;margin-top:10px;align-items:center}
#keel .routes button{flex:1;font-size:12px;border:1px solid transparent;background:transparent;min-height:32px;padding:4px 9px;color:#bfd3e3;box-shadow:none}
#keel .routes button[aria-pressed=true]{background:#96e5dd17;color:var(--a);border-color:#bffaf032}
#keel .routes button:hover{border-color:#dafff866}
#keel .watchgroup{bottom:var(--bt);left:50%;transform:translateX(-50%);display:flex;text-align:center;justify-content:center;gap:6px;width:max-content;max-width:94vw;flex-wrap:wrap}
#keel .look{width:100%;display:flex;justify-content:center;align-items:center;margin-bottom:3px}
#keel .look>span{max-width:95%;border-radius:13px;padding:8px 16px;border:var(--edge);background:#08162bd9;font:500 21px/1.15 Georgia,serif}
#keel .over{bottom:var(--bt);right:var(--mx);width:min(358px,44vw);padding:16px;max-height:calc(100dvh - 122px);overflow:auto;pointer-events:auto}
#keel .guide{margin:13px 0;display:grid;grid-template-columns:1fr 1fr;gap:6px}
#keel .guide button{display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0;font-size:12px;padding:8px}
#keel .guide button kbd{order:1;margin:0}
#keel .flag{position:absolute;transform:translate(-50%,-100%);text-align:center;font-weight:660;padding:6px 10px;background:#0a1b31ec;border:1px solid #a6dfdb75;border-radius:8px;color:#d4fff9;box-shadow:0 3px 8px #03122433;white-space:nowrap;font-size:12px}
#keel .flag:after{content:"";position:absolute;left:50%;bottom:-9px;width:6px;height:6px;transform:translate(-50%,50%) rotate(45deg);background:var(--a);border:1px solid #102138;box-shadow:0 0 5px #70fbe9}
#keel .flag[data-edge=true]:after{width:0;height:0;background:none;border:6px solid transparent;border-left-color:var(--a);border-left-width:10px;bottom:50%;left:calc(50% + var(--tail-x));transform:translate(-50%,50%) translateY(var(--tail-y)) rotate(var(--tail));box-shadow:none}
#keel .flag[data-warm=yes]{color:var(--b);border-color:#ffd99a6b}
#keel .flag[data-warm=yes]:after{background:var(--b)}
#keel .outcome{top:50%;left:50%;transform:translate(-50%,-50%);max-width:min(440px,94vw);padding:22px;pointer-events:auto;min-width:min(398px,90vw)}
#keel .outcome .title{font-size:30px}
#keel .outcome .tip{margin:12px 0 19px;font-size:15px}
#keel .rail{display:flex;gap:8px;flex-wrap:wrap}
#keel .touchbar{position:absolute;right:var(--mx);bottom:var(--bt);display:flex;max-width:260px;flex-wrap:wrap;gap:5px;justify-content:flex-end}
#keel .touchbar button{min-width:64px;min-height:44px}
#keel .signature{font-size:12px;font-weight:700;letter-spacing:.03em;margin-top:5px}
#keel button[data-vote=true]:not([aria-pressed=true]){border-color:var(--b);color:var(--b)}
#keel .meeting{padding:1px 0 9px;border-bottom:1px solid #a7f2e840}
#keel .meeting .who{flex-wrap:wrap;row-gap:2px}
#keel .meeting .signal{text-transform:none;color:var(--b);letter-spacing:.1px;font-size:12px}
#keel .meeting .dim{line-height:1.36;font-size:12px}
#keel .meeting .reason{margin:0 0 3px;font-size:12px;color:var(--paper)}
#keel .meeting .pledge{font-size:14px;margin:10px 0 0;border-left:2px solid;padding:0 0 0 10px}
#keel .meeting .pledge button{padding:5px 13px;font-size:12px;min-height:32px}
#keel .meeting .returns{white-space:pre-line;font-size:13px;color:var(--a);line-height:1.55;margin:9px 0 3px}
#keel .crew{width:min(410px,44vw);overscroll-behavior:contain}
#keel .bank,#keel .stars,#keel .options{display:grid;gap:5px;grid-template-columns:1fr 1fr;margin:11px 0}
#keel .options{grid-template-columns:repeat(4,1fr);margin:7px 0}
#keel .bank button,#keel .stars button,#keel .options button{min-height:34px;padding:6px 9px;font-size:12px;overflow:hidden;text-overflow:ellipsis;min-width:0}
#keel .options button{font-size:11px;padding:5px}
#keel .stars button{text-align:left;border-left:3px solid}
#keel .stars button[data-up=down],#keel .stars button[data-up=carried]{opacity:.65}
#keel .folio{border-top:1px solid;padding-top:12px}
#keel .folio strong{font-size:13px;color:var(--b)}
#keel .folio .rail{flex-wrap:wrap}
#keel .folio .rail button{flex:auto}
#keel .oath{font:italic 17px/1.33 Georgia,serif;margin:12px 0}
#keel .crew>.dim,#keel .assign{margin-top:11px}
#keel .assign{border-top:var(--edge);padding-top:11px}
@media (max-width:920px){
  #keel{--mx:max(11px,env(safe-area-inset-left));--my:max(11px,env(safe-area-inset-top));--bt:max(11px,env(safe-area-inset-bottom))}
  #keel .destination{min-width:0;padding:10px 12px 10px 54px;max-width:45vw}
  #keel .planet{left:14px;width:25px}
  #keel .title{font-size:20px}
  #keel .center{padding-inline:13px;gap:10px}
  #keel .center em{display:none}
  #keel .notice{top:calc(var(--my) + 77px);max-width:80vw}
  #keel .helm{max-width:min(370px,55vw);padding:10px 12px}
  #keel .helm .title{font-size:19px}
  #keel .over{width:min(360px,52vw)}
  #keel .nav button{padding:7px 10px;min-height:37px}
}
@media (max-width:665px) and (orientation:portrait){
  #keel .title{font-size:19px}
  #keel .destination{width:max-content;max-width:59vw}
  #keel .destination .dim{font-size:11px}
  #keel .nav{gap:5px;display:grid;grid-template-columns:auto auto}
  #keel .nav button{font-size:12px;min-height:36px;padding:6px 9px}
  #keel .nav button:last-child:nth-child(3){grid-column:1/-1}
  #keel .nav button{font-size:11px;padding:6px}
  #keel .center{top:calc(var(--my) + 84px)}
  #keel .center{top:calc(var(--my) + 88px);font-size:11px}
  #keel .center em{display:inline}
  #keel .notice{top:calc(var(--my) + 133px);max-width:92vw}
  #keel .helm{max-width:none;width:calc(100% - var(--mx) * 2);padding:12px 14px 9px}
  #keel .routes button{min-height:37px}
  #keel .touchbar{bottom:calc(var(--bt) + 187px);max-width:162px}
  #keel .touchbar button{padding:6px 9px}
  #keel .over{width:calc(100vw - 2 * var(--mx));max-height:calc(100dvh - 119px);z-index:3}
  #keel .watchgroup{max-width:94vw}
  #keel .watchgroup button{min-height:42px}
}
@media(max-height:510px){
  #keel .helm{padding:8px 11px;width:min(358px,56vw)}
  #keel .routes,#keel .playing{margin-top:5px}
  #keel .measure{margin:5px 0;height:3px}
  #keel .tip{font-size:11px}
  #keel .playing button{min-height:34px}
  #keel .notice{top:calc(var(--my) + 50px);font-size:11px;max-width:43vw;padding:5px 10px}
  #keel .destination .dim,#keel .destination .kicker{display:none}
  #keel .destination .title{font-size:17px}
  #keel .nav button{min-height:32px}
  #keel .over{max-height:calc(100dvh - 68px)}
  #keel .outcome{max-height:94dvh;overflow:auto}
}
@media(hover:none) and (pointer:coarse){#keel .touchbar{display:flex}#keel kbd{display:none}}
#keel .map-key{display:block;min-height:30px;margin:6px 0 -3px;padding:5px 12px;border-radius:30px;background:#183c4f;color:var(--a);border-color:#9aebe84a;font-size:12px}
#keel .flight-chart{pointer-events:auto;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;z-index:8;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(462px,95vw);max-height:calc(100dvh - 26px);padding:18px 21px 15px;background:radial-gradient(125% 68% at 5% 0,#153c4dfc 0,#0b1c2ffb 60%,#081528fb);border:1px solid #c8f9ff44;box-shadow:0 21px 68px #000a,inset 0 2px #eeffff0e;border-radius:22px;scrollbar-width:thin}
#keel .map-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
#keel .flight-chart h2{font-size:26px;letter-spacing:-.035em;line-height:1.1;margin:0}
#keel .map-lead{font-size:13px;color:#d7dfec;margin:2px 0 7px}
#keel .map-sky{height:86px;display:flex;align-items:center;justify-content:space-around;gap:4%;position:relative;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 47% 54%,#5285bc3b,transparent 70%),radial-gradient(1px 1px at 34% 29%,#ffe8aa95,transparent) 0 0/51px 40px,radial-gradient(1px 1px at 77% 69%,#adfffb75,transparent) 0 0/34px 27px}
#keel .map-sky:before{content:"";position:absolute;inset:26% -6% -95%;border:1px dashed #f6e5bb70;border-radius:50%;z-index:-1}
#keel [data-slot]{--mist:#8ef2ff;--sea:#1c6682;--sun:#b4f6ff}
#keel [data-slot="1"]{--mist:#ffbc81;--sea:#9b4656;--sun:#ffcd87}
#keel [data-slot="2"]{--mist:#a8b8ff;--sea:#4c467d;--sun:#ebb9ab}
#keel [data-slot="3"]{--mist:#ffd284;--sea:#b25931;--sun:#ffdc8a}
#keel [data-slot="4"]{--mist:#89fac6;--sea:#18615b;--sun:#b2e783}
#keel :is(.map-coin,.map-orb){display:block;position:relative;width:29px;height:29px;border-radius:100%;flex:none;background:radial-gradient(ellipse at 26% 19%,#ffffffb0 0,transparent 25%),radial-gradient(ellipse at 22% 21%,transparent 30%,#05122535 48%,#071124ed 75%),repeating-linear-gradient(157deg,transparent 0 6px,#fff4 7px 8px,#2e1a3822 8px 10px),linear-gradient(36deg,var(--sea) 22%,var(--sun));box-shadow:inset 0 0 0 1px #ffffff32,0 0 12px color-mix(in srgb,var(--mist) 28%,transparent)}
#keel .map-orb{margin-top:-22px;width:24px;height:24px}
#keel .map-orb:is([data-slot="0"],[data-slot="1"]){margin-top:4px;width:31px;height:31px}
#keel .map-orb[data-slot="2"]{margin-top:-33px}
#keel .map-orb[data-lit="here"]{outline:2px solid var(--a);outline-offset:4px}
#keel .map-orb[data-lit="set"]{outline:2px dashed var(--b);outline-offset:4px}
#keel .map-orb em{position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);font-size:11px;letter-spacing:.025em;color:var(--mist);font-style:normal}
#keel :is([data-slot="4"],[data-slot="0"]) .map-coin:after,#keel .map-orb:is([data-slot="4"],[data-slot="0"]):after{content:"";position:absolute;inset:31% -29%;border:1.6px solid var(--mist);border-top-color:transparent;border-radius:50%;transform:rotate(-22deg)}
#keel .map-deck{display:grid;gap:6px}
#keel button.map-stop{display:flex;align-items:center;gap:14px;min-width:0;min-height:59px;text-align:left;padding:10px 12px 10px 16px;white-space:normal;touch-action:pan-y;background:linear-gradient(92deg,#37516e55,#1020379c);border:1px solid #aaddff22;box-shadow:none}
#keel button.map-stop:disabled{opacity:.92;cursor:default}
#keel .map-stop b{font-size:15px;font-weight:700}
#keel .map-stop small{font-size:12px;display:block;font-weight:480;color:#cedbe6;margin-top:4px}
#keel .map-read{margin-left:auto;text-align:right}
#keel .map-read strong{font-weight:670;color:var(--mist)}
#keel .map-stop:is(:hover:enabled,[aria-pressed="true"],:focus-visible){border-color:var(--mist);background:#1c3b4e;color:var(--paper)}
#keel .flight-chart .map-bottom button.map-hail{flex:none;min-height:44px;background:#ffde92;color:#111d2c;border-color:#fff0cc;font-weight:750}
#keel .map-bottom{min-height:39px;margin-top:9px;font-size:13px;color:var(--a)}
#keel .flight-chart .map-row button{min-height:36px;border-radius:32px;font-size:12px}
@media(max-width:480px){#keel .flight-chart{padding:12px}#keel button.map-stop{padding:8px 9px 8px 12px;gap:12px}#keel .map-stop small{font-size:11px}#keel .map-stop b{font-size:14px}#keel .map-row{gap:7px}#keel .map-lead{font-size:12px}#keel .map-key{min-height:27px}}
@media(max-height:560px){#keel .map-sky{display:none}#keel .flight-chart{padding-block:9px}#keel button.map-stop{min-height:45px;padding-block:6px}#keel .map-key{margin-top:3px;min-height:25px;padding-block:3px}}
#keel .flight-chart .map-row .map-view{margin-left:auto;border:1px solid #8cf4e353}
#keel .flight-chart .map-view[aria-pressed=true]{border-color:var(--a);color:var(--ink);background:var(--a)}
#keel .map-scene{position:relative;isolation:isolate;margin:3px 0 11px;padding:0 4px 8px;overflow:hidden;border-radius:13px;border:1px solid #92e9ed23;background:radial-gradient(100% 98% at 52% 0,#133351aa,transparent),linear-gradient(112deg,#081826,#071423)}
#keel .map-canvas{display:block;position:static;inset:auto;width:100%;height:126px;pointer-events:none;background:none;transform:none;box-shadow:none;opacity:1}
#keel .map-cue{color:#fbe4b6;font-size:13px;font-weight:580;line-height:18px;text-align:center;padding-inline:2px}
#keel .map-counts{display:flex;gap:9px;justify-content:flex-end;align-items:center;font-size:12px;font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}
#keel .map-counts span:first-child{color:#91f5ec}
#keel .map-counts span:last-child{color:#ffc48e}
@media(max-width:400px){#keel .flight-chart h2{font-size:21px}#keel .map-counts{gap:6px;font-size:11px}#keel .flight-chart .map-row{gap:6px}#keel .flight-chart .map-row button{padding:6px 10px}#keel .map-cue{font-size:12px}#keel .map-canvas{height:112px}}
@media(max-height:560px){#keel .map-canvas{height:99px}#keel .map-cue{font-size:12px}#keel .map-scene{margin-bottom:6px;padding-bottom:4px}}
@media(prefers-reduced-motion:reduce){#keel button{transition:none}}`
