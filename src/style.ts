export const STYLE = `
:host{display:block;container-type:inline-size;-webkit-tap-highlight-color:transparent}
ha-card{position:relative;display:block;overflow:hidden;--soft:var(--secondary-text-color);--line:color-mix(in srgb,var(--primary-text-color) 16%,transparent);--panel:color-mix(in srgb,var(--primary-text-color) 7%,transparent);--ground:var(--ha-card-background,var(--card-background-color,#fff));--hue:light-dark(#5f6b75,#a9b6c0)}
button{font:inherit;color:inherit;border:0;padding:0;margin:0;background:none;cursor:pointer}
[hidden]{display:none!important}
[data-hue=temperature]{--hue:light-dark(#b4492c,#e58362)}[data-hue=humidity]{--hue:light-dark(#3d838c,#7dbdc4)}[data-hue=co2]{--hue:light-dark(#7a6a55,#c4b196)}[data-hue=voc]{--hue:light-dark(#4c8a5b,#86c795)}[data-hue=pressure]{--hue:light-dark(#4f6fa3,#8fabdb)}[data-hue=light]{--hue:light-dark(#a87a12,#e2b951)}[data-hue=dust]{--hue:light-dark(#8a5f8c,#c79ac9)}[data-hue=opening]{--hue:light-dark(#b8641f,#e39a55)}
.living,.bathroom{--w:#dfd8cf;--n:#383e4e}.bedroom,.window{--w:#dccfb0;--n:#383b39}.kitchen{--w:#cacfca;--n:#30394a}.door{--w:#b8c0c0;--n:#263344}.motion{--w:#bebda8;--n:#2b3034}
.band{position:relative;height:100px;overflow:hidden;isolation:isolate}
.scene{position:absolute;right:0;top:50%;width:max(100%,405.4px);aspect-ratio:1500/370;transform:translateY(-50%);pointer-events:none;overflow:hidden}
.scene img,.badge img{position:absolute;left:0;top:0;width:100%;height:100%}
.night{opacity:0;filter:brightness(1.5);transition:opacity 1s}.dark .night{opacity:1}.numeric .night{filter:brightness(1.5) saturate(.6)}
.leaf .scene img{height:500%;transition:transform .6s steps(4),opacity 1s}.leaf.active .scene img{transform:translateY(-80%)}
.leaf .badge img{height:700%;transition:transform .7s steps(6)}.leaf.active .badge img{transform:translateY(-85.7143%)}
.band::after{content:"";position:absolute;inset:0;--v:var(--w);background:linear-gradient(90deg,rgb(from var(--v) r g b/.95) 30%,rgb(from var(--v) r g b/.7) 48%,rgb(from var(--v) r g b/0) 66%)}.band.dark::after{--v:var(--n)}
.numeric .band::after{background:linear-gradient(90deg,rgb(from var(--v) r g b/.9) 18%,rgb(from var(--v) r g b/0) 54%)}
.gone .scene{filter:grayscale(1)}
.wave{position:absolute;left:80.1%;top:18.5%;opacity:0;transition:opacity .4s}.active .wave{opacity:1}
.wave i{position:absolute;inset:-26px;border-radius:50%;border:1.5px solid light-dark(#b8641f,#e39a55);opacity:0}.active .wave i{animation:wave 2.4s linear infinite}.wave i:nth-child(2){animation-delay:.8s!important}.wave i:nth-child(3){animation-delay:1.6s!important}
@keyframes wave{0%{transform:scale(.45);opacity:0}25%{opacity:.85}100%{transform:scale(1.15);opacity:0}}
.lcd{position:absolute;inset:0;width:100%;height:100%;color:#3a3d3e;fill:currentColor}
.lcd .light-on{fill:#d5dcda;opacity:0;transition:opacity 1s}.dark .lcd .light-on{opacity:.9}
.lcd text{font-weight:500}.lcd .leaf-on,.lcd .leaf-off{stroke:currentColor;stroke-width:2.2}.lcd .leaf-off{fill:none}.lcd .vein{stroke:currentColor;stroke-width:2}.lcd .vein.light{stroke:#cfd0cc}
.open{position:absolute;inset:0;z-index:1;width:100%;display:flex;align-items:center;padding:0 0 0 65px;text-align:start;color:#2b2824}.dark .open{color:#fff}.numeric .open{padding-left:16px}
.chev{position:absolute;right:10px;bottom:10px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#ffffffe0;transition:transform .3s}.dark .chev{background:#4a4a52d9}.chev svg{width:18px}.exp .chev{transform:rotate(180deg)}
.badge{position:absolute;z-index:1;left:14px;top:30px;width:40px;height:40px;border-radius:50%;background:#ffffffc4;pointer-events:none}.dark .badge{background:#ffffff24}.badge span{position:absolute;inset:6px;overflow:hidden}
.txt{min-width:0;max-width:66%}.numeric .txt{max-width:54%}.l1{display:flex;align-items:center;gap:8px}.name{font-size:16.5px;line-height:1.25;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chip{flex:none;display:flex;align-items:center;gap:5px;font-size:12.5px;line-height:20px;font-weight:500;padding:0 8px;border-radius:10px;background:#ffffffb8;color:#3b342b}.dark .chip{background:#0000005c;color:#fff}
.chip::before{content:"";width:7px;height:7px;border-radius:50%;background:#8b9a80}.active .chip::before{background:#d9762b}.gone .chip::before{background:#8a8a8a}
.sub{display:flex;align-items:center;gap:5px;font-size:13px;line-height:1.35;opacity:.85;white-space:nowrap;overflow:hidden}.sub svg{width:14px;flex:none}
.fold{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .32s cubic-bezier(.3,0,.1,1),visibility .32s}.exp .fold{grid-template-rows:1fr;visibility:visible}.clip{min-height:0;overflow:hidden}
.body{padding:12px;display:grid;gap:14px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:8px}
.tiles button{display:grid;gap:1px;min-width:0;padding:9px 11px;border-radius:12px;box-shadow:inset 0 0 0 1px var(--line);text-align:start}.tiles [aria-pressed=true]{background:var(--panel);box-shadow:inset 0 0 0 1.5px var(--hue)}
.tiles .label{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--soft);min-width:0}.tiles .label span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tiles svg{width:16px;flex:none;color:var(--hue)}
.tiles b{font-size:20px;line-height:1.3;font-weight:400;font-variant-numeric:tabular-nums;white-space:nowrap}.tiles small{font-size:13px;color:var(--soft);margin-left:3px}
.foot{display:flex;flex-wrap:wrap;gap:6px 18px}.foot div{display:flex;align-items:center;gap:7px;font-size:14px;line-height:1.3;color:var(--soft)}.foot svg{width:17px;flex:none}.foot .low{color:var(--primary-text-color);font-weight:500}.low svg{color:light-dark(#b4371f,#f08a6c)}
.head{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13.5px;font-weight:500;color:var(--soft)}.title{min-height:36px;text-align:start}
.seg{display:flex;flex:none;border-radius:18px;box-shadow:inset 0 0 0 1px var(--line)}.seg button{height:36px;min-width:48px;padding:0 12px;border-radius:18px;font-size:13px}.seg [aria-pressed=true]{background:var(--panel);color:var(--primary-text-color)}
.plot{position:relative;margin-top:6px;touch-action:pan-y;cursor:crosshair}.plot svg{display:block;width:100%;height:112px;overflow:visible}.plot.rail-only svg{height:64px}.plot.week svg{height:100px}
.plot text{font-size:12px;fill:var(--soft);font-variant-numeric:tabular-nums}.plot .strong{fill:var(--primary-text-color);font-weight:500}
.area{fill:var(--hue);opacity:.1}.line{fill:none;stroke:var(--hue);stroke-width:2;stroke-linejoin:round}.axis{stroke:var(--line)}.dot{fill:var(--hue);stroke:var(--ground);stroke-width:2}.rail{fill:var(--panel)}.bar{fill:var(--hue);opacity:.55}.bar.now{opacity:1}.cursor path{stroke:var(--soft)}
.tip{position:absolute;top:-26px;left:0;padding:4px 9px;border-radius:9px;background:var(--primary-text-color);color:var(--ground);font-size:12.5px;font-weight:500;white-space:nowrap;pointer-events:none}
.sum{font-size:13.5px;color:var(--soft);margin-top:4px}.sum:empty{display:none}
:focus-visible{outline:2px solid #d08a1e;outline-offset:2px}.open:focus-visible{outline-offset:-3px;border-radius:14px}
@container(max-width:380px){.txt{max-width:80%}ha-card:not(.numeric) .band::after{background:linear-gradient(90deg,rgb(from var(--v) r g b/.96) 46%,rgb(from var(--v) r g b/.66) 62%,rgb(from var(--v) r g b/0) 76%)}}
:host([still]) *,:host([still]) *::after{transition:none!important;animation:none!important}:host([still]) .active .wave i{opacity:.6}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}.active .wave i{opacity:.6}}`;
