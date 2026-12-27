export const CSS_BASE = `
@keyframes inkwell-sync-rotate{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes inkwell-sync-pulse{0%,100%{opacity:.45;transform:scale(.82)}50%{opacity:1;transform:scale(1.14)}}
@keyframes inkwell-bar-shine{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}
@keyframes inkwell-soft-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.inkwell-sync-spinning svg{animation:inkwell-sync-rotate 1s linear infinite}
.inkwell-sync-pulse{animation:inkwell-sync-pulse 1.1s ease-in-out infinite}
.inkwell-statusbar{font-variant-numeric:tabular-nums}

/* ============ iOS skeuomorphic design tokens ============ */
.inkwell-sync-view,.inkwell-tasks-view,.inkwell-modal-root,.inkwell-settings-tab{
  --iw-accent:var(--interactive-accent,#4f7cff);
  --iw-accent-soft:color-mix(in srgb,var(--iw-accent) 12%,transparent);
  --iw-border:color-mix(in srgb,var(--background-modifier-border) 76%,transparent);
  --iw-border-strong:color-mix(in srgb,var(--background-modifier-border) 86%,var(--text-faint) 14%);
  --iw-surface:linear-gradient(180deg,color-mix(in srgb,var(--background-primary) 93%,var(--iw-accent) 3%) 0%,var(--background-primary) 100%);
  --iw-surface-2:color-mix(in srgb,var(--background-secondary) 66%,var(--background-primary));
  --iw-inset-bg:color-mix(in srgb,var(--background-secondary) 78%,var(--background-primary));
  --iw-highlight:rgba(255,255,255,.92);
  --iw-shadow-card:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 5px rgba(30,41,70,.06),0 12px 26px -18px rgba(30,41,70,.42);
  --iw-shadow-soft:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 4px rgba(30,41,70,.08),0 6px 14px -10px rgba(30,41,70,.30);
  --iw-shadow-press:inset 0 2px 5px rgba(15,23,42,.16),inset 0 -1px 0 rgba(255,255,255,.35);
  --iw-inset-shadow:inset 0 1px 2px rgba(30,41,70,.12),inset 0 -1px 0 rgba(255,255,255,.75);
  --iw-btn-bg:linear-gradient(180deg,#ffffff 0%,color-mix(in srgb,var(--background-primary) 88%,var(--background-secondary)) 52%,color-mix(in srgb,var(--background-secondary) 84%,var(--background-primary)) 100%);
  --iw-gloss:linear-gradient(180deg,rgba(255,255,255,.55) 0%,rgba(255,255,255,.16) 48%,rgba(255,255,255,0) 50%);
  --iw-text-gloss:0 1px 0 rgba(255,255,255,.78);
  --iw-text-gloss-dark:0 1px 1px rgba(0,0,0,.3);
  --iw-preview-add:color-mix(in srgb,var(--color-green,#2da44e) 16%,transparent);
  --iw-preview-del:color-mix(in srgb,var(--text-error,#e5484d) 14%,transparent);
  --iw-gold:var(--color-yellow,#f5a623);
}
.theme-dark .inkwell-sync-view,.theme-dark .inkwell-tasks-view,.theme-dark .inkwell-modal-root,.theme-dark .inkwell-settings-tab{
  --iw-border:color-mix(in srgb,var(--background-modifier-border) 82%,transparent);
  --iw-surface:linear-gradient(180deg,color-mix(in srgb,var(--background-secondary) 86%,#ffffff 6%) 0%,color-mix(in srgb,var(--background-primary) 82%,var(--background-secondary)) 100%);
  --iw-surface-2:color-mix(in srgb,var(--background-secondary) 80%,var(--background-primary));
  --iw-inset-bg:color-mix(in srgb,var(--background-primary) 62%,var(--background-secondary));
  --iw-highlight:rgba(255,255,255,.09);
  --iw-shadow-card:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(0,0,0,.4) inset,0 2px 6px rgba(0,0,0,.28),0 14px 28px -18px rgba(0,0,0,.75);
  --iw-shadow-soft:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(0,0,0,.35) inset,0 2px 5px rgba(0,0,0,.25),0 8px 16px -10px rgba(0,0,0,.55);
  --iw-shadow-press:inset 0 2px 6px rgba(0,0,0,.5),inset 0 -1px 0 rgba(255,255,255,.06);
  --iw-inset-shadow:inset 0 1px 3px rgba(0,0,0,.45),inset 0 -1px 0 rgba(255,255,255,.05);
  --iw-btn-bg:linear-gradient(180deg,color-mix(in srgb,var(--background-secondary) 82%,#ffffff 10%) 0%,var(--background-secondary) 50%,color-mix(in srgb,var(--background-secondary) 84%,var(--background-primary)) 100%);
  --iw-gloss:linear-gradient(180deg,rgba(255,255,255,.14) 0%,rgba(255,255,255,.04) 48%,rgba(255,255,255,0) 50%);
  --iw-text-gloss:none;
  --iw-text-gloss-dark:0 1px 1px rgba(0,0,0,.35);
}

/* ============ view shell ============ */
.inkwell-sync-view,.inkwell-tasks-view{
  position:relative;
  display:flex;
  flex-direction:column;
  gap:14px;
  padding:14px 14px 34px;
  font-family:var(--font-interface,ui-sans-serif,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Microsoft YaHei",sans-serif);
  font-size:13px;
  line-height:1.45;
  color:var(--text-normal);
  background:
    radial-gradient(120% 46% at 50% -8%,color-mix(in srgb,var(--iw-accent) 9%,transparent),transparent 72%),
    linear-gradient(180deg,color-mix(in srgb,var(--background-secondary) 66%,var(--background-primary)) 0%,var(--background-primary) 64%);
  -webkit-font-smoothing:antialiased;
  animation:inkwell-soft-in .22s ease both;
}
/* Cards/sections must keep their intrinsic height and let the view scroll instead. */
.inkwell-sync-view > *,.inkwell-tasks-view > *{flex:0 0 auto !important;min-height:0}
.inkwell-sync-view *,.inkwell-tasks-view *,.inkwell-modal-root *{box-sizing:border-box}
.inkwell-sync-view button,.inkwell-tasks-view button,.inkwell-modal-root button{font-family:inherit}
.inkwell-sync-view button:focus-visible,.inkwell-tasks-view button:focus-visible,.inkwell-modal-root button:focus-visible{outline:2px solid color-mix(in srgb,var(--iw-accent) 55%,transparent);outline-offset:2px}

/* ============ cards ============ */
.inkwell-card{
  position:relative;
  padding:14px;
  border:1px solid var(--iw-border);
  border-radius:20px;
  background:var(--iw-surface);
  box-shadow:var(--iw-shadow-card);
}
.inkwell-hero{
  overflow:hidden;
  padding:15px 14px 13px;
  border-radius:22px;
  background:
    radial-gradient(120% 96% at 100% 0%,color-mix(in srgb,var(--iw-accent) 24%,transparent) 0%,transparent 60%),
    radial-gradient(90% 80% at 0% 100%,color-mix(in srgb,#64d2ff 11%,transparent) 0%,transparent 62%),
    linear-gradient(165deg,color-mix(in srgb,var(--background-primary) 90%,color-mix(in srgb,var(--iw-accent) 18%,#fff)) 0%,var(--background-primary) 45%,color-mix(in srgb,var(--background-secondary) 72%,var(--background-primary)) 100%);
}
.theme-dark .inkwell-hero{
  background:
    radial-gradient(120% 96% at 100% 0%,color-mix(in srgb,var(--iw-accent) 26%,transparent) 0%,transparent 62%),
    radial-gradient(90% 80% at 0% 100%,color-mix(in srgb,#64d2ff 10%,transparent) 0%,transparent 62%),
    linear-gradient(165deg,color-mix(in srgb,var(--background-secondary) 86%,var(--iw-accent) 10%) 0%,var(--background-primary) 48%,var(--background-secondary) 100%);
}
.inkwell-hero::before{
  content:'';
  position:absolute;
  left:-15%;
  right:-15%;
  top:-92px;
  height:170px;
  border-radius:50%;
  background:radial-gradient(closest-side,rgba(255,255,255,.62),rgba(255,255,255,0) 78%);
  pointer-events:none;
}
.theme-dark .inkwell-hero::before{background:radial-gradient(closest-side,rgba(255,255,255,.09),rgba(255,255,255,0) 78%)}
.inkwell-hero::after{
  content:'';
  position:absolute;
  right:-46px;
  top:-58px;
  width:142px;
  height:142px;
  border-radius:50%;
  background:radial-gradient(circle,color-mix(in srgb,var(--iw-accent) 22%,transparent),transparent 70%);
  pointer-events:none;
}
.inkwell-hero.is-error::after{background:radial-gradient(circle,color-mix(in srgb,var(--text-error,#e5484d) 22%,transparent),transparent 70%)}
.inkwell-hero.is-ok::after{background:radial-gradient(circle,color-mix(in srgb,var(--color-green,#30b34d) 18%,transparent),transparent 70%)}
.inkwell-hero.is-error{background:
  radial-gradient(120% 96% at 100% 0%,color-mix(in srgb,var(--text-error,#e5484d) 20%,transparent),transparent 60%),
  linear-gradient(165deg,color-mix(in srgb,var(--background-primary) 90%,color-mix(in srgb,var(--text-error,#e5484d) 12%,#fff)) 0%,var(--background-primary) 48%,var(--background-secondary) 100%)}

/* brand row + app-icon mark */
.inkwell-brand-row{display:flex;align-items:center;gap:10px;min-width:0;position:relative;z-index:1}
.inkwell-brand-mark{
  position:relative;
  flex:none;
  width:40px;
  height:40px;
  border-radius:12px;
  display:flex;
  align-items:center;
  justify-content:center;
  background:
    linear-gradient(180deg,rgba(255,255,255,.32) 0%,rgba(255,255,255,0) 46%),
    linear-gradient(160deg,color-mix(in srgb,var(--iw-accent) 66%,#ffffff) 0%,var(--iw-accent) 46%,color-mix(in srgb,var(--iw-accent) 76%,#141a3a) 100%);
  box-shadow:
    inset 0 1px 1px rgba(255,255,255,.7),
    inset 0 -2px 4px rgba(0,0,0,.24),
    0 1px 2px rgba(15,23,42,.22),
    0 7px 14px -5px color-mix(in srgb,var(--iw-accent) 62%,transparent);
}
.inkwell-brand-mark::before{
  content:'';
  position:absolute;
  inset:1px 1px 50% 1px;
  border-radius:11px 11px 50% 50%/11px 11px 100% 100%;
  background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0));
  pointer-events:none;
}
.inkwell-brand-drop{
  display:block;
  width:12px;
  height:12px;
  border-radius:62% 0 62% 62%;
  background:rgba(255,255,255,.97);
  transform:rotate(-45deg);
  box-shadow:0 1px 2px rgba(0,0,0,.25),inset 0 1px 1px rgba(255,255,255,.9);
}
.inkwell-brand-mark.is-sm{width:32px;height:32px;border-radius:10px}
.inkwell-brand-mark.is-sm .inkwell-brand-drop{width:9px;height:9px}
.inkwell-brand-text{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.inkwell-eyebrow{font-size:9.5px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:color-mix(in srgb,var(--iw-accent) 58%,var(--text-faint));line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inkwell-title{font-size:16.5px;font-weight:700;line-height:1.25;letter-spacing:-.15px;color:var(--text-normal);word-break:break-word;text-shadow:var(--iw-text-gloss)}
.theme-dark .inkwell-title{text-shadow:none}
.inkwell-status-pill{
  flex:none;
  display:inline-flex;
  align-items:center;
  gap:6px;
  padding:4px 9px 4px 7px;
  border-radius:99px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 80%,transparent);
  background:var(--iw-btn-bg);
  box-shadow:var(--iw-shadow-soft);
  font-size:10px;
  font-weight:650;
  color:var(--text-muted);
  line-height:1.2;
  white-space:nowrap;
}
.inkwell-hero.is-ok .inkwell-status-pill{color:color-mix(in srgb,var(--color-green,#30b34d) 72%,var(--text-normal));border-color:color-mix(in srgb,var(--color-green,#30b34d) 26%,var(--background-modifier-border))}
.inkwell-hero.is-error .inkwell-status-pill{color:var(--text-error,#e5484d);border-color:color-mix(in srgb,var(--text-error,#e5484d) 28%,var(--background-modifier-border))}
.inkwell-hero.is-syncing .inkwell-status-pill{color:var(--iw-accent);border-color:color-mix(in srgb,var(--iw-accent) 30%,var(--background-modifier-border))}
.inkwell-dot{
  width:8px;
  height:8px;
  border-radius:50%;
  flex:none;
  display:block;
  background:var(--text-faint);
  box-shadow:inset 0 1px 1px rgba(255,255,255,.55),0 0 0 2px color-mix(in srgb,var(--text-faint) 18%,transparent);
}
.inkwell-dot.is-ok{box-shadow:inset 0 1px 1px rgba(255,255,255,.5),0 0 0 3px color-mix(in srgb,var(--color-green,#30b34d) 20%,transparent)}
.inkwell-dot.is-error{box-shadow:inset 0 1px 1px rgba(255,255,255,.45),0 0 0 3px color-mix(in srgb,var(--text-error,#e5484d) 20%,transparent)}
.inkwell-dot.is-syncing{box-shadow:inset 0 1px 1px rgba(255,255,255,.45),0 0 0 3px color-mix(in srgb,var(--iw-accent) 22%,transparent)}
.inkwell-status-line{
  position:relative;
  z-index:1;
  margin-top:10px;
  padding:8px 11px;
  border-radius:12px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 62%,transparent);
  background:var(--iw-inset-bg);
  box-shadow:var(--iw-inset-shadow);
  font-size:11.5px;
  line-height:1.55;
  color:var(--text-muted);
  white-space:pre-wrap;
  word-break:break-word;
}

/* meta: three stat tiles + footnote */
.inkwell-meta{
  position:relative;
  z-index:1;
  margin-top:10px;
  display:flex;
  flex-direction:column;
  gap:8px;
}
.inkwell-meta-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.inkwell-stat{
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:1px;
  padding:8px 9px 7px;
  border-radius:12px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 64%,transparent);
  background:var(--iw-btn-bg);
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 5px -2px rgba(30,41,70,.18);
  min-width:0;
}
.inkwell-stat-value{font-size:17px;font-weight:750;line-height:1.1;letter-spacing:-.3px;color:var(--text-normal);font-variant-numeric:tabular-nums;text-shadow:var(--iw-text-gloss);overflow:hidden;text-overflow:ellipsis;max-width:100%}
.theme-dark .inkwell-stat-value{text-shadow:none}
.inkwell-stat-label{font-size:9.5px;font-weight:600;letter-spacing:.2px;color:var(--text-muted);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.inkwell-stat.is-accent .inkwell-stat-value{color:var(--iw-accent)}
.inkwell-stat.is-warn .inkwell-stat-value{color:var(--color-orange,#e08a1e)}
.inkwell-meta-note{
  font-size:10px;
  line-height:1.55;
  color:var(--text-faint);
  white-space:pre-line;
  word-break:break-word;
  padding:0 2px;
}

/* progress */
.inkwell-progress{margin-top:10px;position:relative;z-index:1}
.inkwell-progress-label{display:flex;justify-content:space-between;align-items:center;gap:6px 8px;margin-bottom:6px;font-size:10.5px;font-weight:600;color:var(--text-muted);line-height:1.35;flex-wrap:wrap}
.inkwell-progress-phase{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.inkwell-progress-pct{flex:none;color:var(--iw-accent);font-variant-numeric:tabular-nums;font-weight:700}
.inkwell-progress-detail{flex-basis:100%;order:3;opacity:.72;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inkwell-progress-track{
  position:relative;
  height:8px;
  border-radius:99px;
  overflow:hidden;
  background:var(--iw-inset-bg);
  box-shadow:var(--iw-inset-shadow);
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 50%,transparent);
}
.inkwell-progress-bar{
  position:relative;
  height:100%;
  width:0%;
  border-radius:99px;
  overflow:hidden;
  background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 55%,#fff) 0%,var(--iw-accent) 48%,color-mix(in srgb,var(--iw-accent) 82%,#1e3a8a) 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 0 8px color-mix(in srgb,var(--iw-accent) 45%,transparent);
  transition:width .22s ease;
}
.inkwell-progress-bar::after{
  content:'';
  position:absolute;
  inset:0;
  width:42%;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);
  animation:inkwell-bar-shine 1.5s ease-in-out infinite;
}

/* ============ glossy iOS buttons ============ */
.inkwell-btn{
  -webkit-appearance:none;
  appearance:none;
  position:relative;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  min-height:34px;
  height:auto;
  padding:0 13px;
  border-radius:12px;
  border:1px solid var(--iw-border-strong);
  background:var(--iw-btn-bg);
  color:var(--text-normal);
  font-size:12.5px;
  font-weight:600;
  letter-spacing:.1px;
  line-height:1.2;
  cursor:pointer;
  text-decoration:none;
  white-space:nowrap;
  box-shadow:var(--iw-shadow-soft);
  text-shadow:var(--iw-text-gloss);
  overflow:hidden;
  transition:transform .12s ease,box-shadow .12s ease,filter .12s ease,background .12s ease,border-color .12s ease;
}
.inkwell-btn::after{
  content:'';
  position:absolute;
  left:0;
  right:0;
  top:0;
  height:48%;
  background:var(--iw-gloss);
  pointer-events:none;
}
.theme-dark .inkwell-btn{text-shadow:none}
.inkwell-btn:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.03);box-shadow:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 3px 6px rgba(30,41,70,.12),0 10px 18px -10px rgba(30,41,70,.4)}
.inkwell-btn:active:not(:disabled){transform:translateY(1px) scale(.995);box-shadow:var(--iw-shadow-press);filter:brightness(.98)}
.inkwell-btn:disabled{opacity:.52;cursor:default;transform:none;filter:saturate(.7)}
.inkwell-btn-primary{
  border-color:color-mix(in srgb,var(--iw-accent) 68%,#0b2b6b)!important;
  color:#fff!important;
  font-weight:700;
  text-shadow:var(--iw-text-gloss-dark)!important;
  background:
    linear-gradient(180deg,rgba(255,255,255,.38) 0%,rgba(255,255,255,.08) 46%,rgba(0,0,0,.08) 100%),
    linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 58%,#ffffff) 0%,var(--iw-accent) 46%,color-mix(in srgb,var(--iw-accent) 80%,#0f2f75) 100%)!important;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.55),
    inset 0 -2px 4px rgba(0,0,0,.22),
    0 1px 2px rgba(15,23,42,.22),
    0 6px 16px -5px color-mix(in srgb,var(--iw-accent) 62%,transparent)!important;
}
.inkwell-btn-primary:hover:not(:disabled){filter:brightness(1.05) saturate(1.04);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 4px rgba(0,0,0,.2),0 1px 2px rgba(15,23,42,.22),0 9px 20px -5px color-mix(in srgb,var(--iw-accent) 68%,transparent)!important}
.inkwell-btn-primary:active:not(:disabled){box-shadow:inset 0 2px 6px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.2)!important}
.inkwell-btn-soft{
  color:color-mix(in srgb,var(--iw-accent) 82%,var(--text-normal));
  border-color:color-mix(in srgb,var(--iw-accent) 30%,var(--background-modifier-border));
  background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 10%,#fff) 0%,color-mix(in srgb,var(--iw-accent) 9%,var(--background-primary)) 100%);
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 2px 4px -2px color-mix(in srgb,var(--iw-accent) 32%,transparent);
}
.theme-dark .inkwell-btn-soft{background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 20%,var(--background-secondary)) 0%,color-mix(in srgb,var(--iw-accent) 12%,var(--background-primary)) 100%)}
.inkwell-btn-soft:hover:not(:disabled){background:color-mix(in srgb,var(--iw-accent) 14%,var(--background-primary))}
.inkwell-btn-ghost{border-color:transparent;background:transparent;box-shadow:none;color:var(--text-muted);text-shadow:none;font-weight:550}
.inkwell-btn-ghost::after{display:none}
.inkwell-btn-ghost:hover:not(:disabled){background:color-mix(in srgb,var(--background-modifier-hover) 82%,transparent);color:var(--text-normal);box-shadow:none;filter:none}
.inkwell-btn-danger{color:var(--text-error,#e5484d);border-color:color-mix(in srgb,var(--text-error,#e5484d) 26%,var(--background-modifier-border));background:linear-gradient(180deg,color-mix(in srgb,var(--text-error,#e5484d) 8%,#fff) 0%,color-mix(in srgb,var(--text-error,#e5484d) 7%,var(--background-primary)) 100%);text-shadow:var(--iw-text-gloss)}
.inkwell-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--text-error,#e5484d) 13%,var(--background-primary));border-color:color-mix(in srgb,var(--text-error,#e5484d) 42%,var(--background-modifier-border))}
.inkwell-btn-sm{min-height:28px;padding:0 10px;font-size:11.5px;border-radius:10px}
.inkwell-btn-xs{min-height:24px;padding:0 8px;font-size:10.5px;border-radius:9px;gap:4px}
.inkwell-btn-icon{width:32px;min-height:32px;padding:0;flex:none}
.inkwell-btn-sm.inkwell-btn-icon{width:28px}
.inkwell-sync-glyph::before{content:'\\21BB';font-size:15px;font-weight:700;line-height:1;display:inline-block;position:relative;z-index:1}
.inkwell-sync-spinning .inkwell-sync-glyph::before{animation:inkwell-sync-rotate 1s linear infinite}

.inkwell-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.inkwell-actions .inkwell-btn-primary{grid-column:1 / -1;min-height:46px;font-size:15px;letter-spacing:.3px;border-radius:15px;gap:8px}
.inkwell-actions .inkwell-btn-primary::before{
  content:'';
  position:absolute;
  left:8%;
  right:8%;
  top:3px;
  height:44%;
  border-radius:12px;
  background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(255,255,255,0));
  pointer-events:none;
}
.inkwell-actions .inkwell-btn:not(.inkwell-btn-primary){min-height:39px;height:auto;padding:6px 9px;font-size:11.5px;border-radius:13px;white-space:normal;line-height:1.25}

/* ============ section headers ============ */
.inkwell-section-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:11px;min-height:22px}
.inkwell-section-title{
  display:flex;
  align-items:center;
  gap:7px;
  flex:1;
  min-width:0;
  font-size:12.5px;
  font-weight:700;
  letter-spacing:.15px;
  color:var(--text-normal);
  line-height:1.35;
  word-break:break-word;
}
.inkwell-section-title::before{
  content:'';
  flex:none;
  width:19px;
  height:19px;
  border-radius:6px;
  background:
    linear-gradient(180deg,rgba(255,255,255,.45) 0%,rgba(255,255,255,0) 48%),
    linear-gradient(160deg,color-mix(in srgb,var(--iw-accent) 60%,#fff) 0%,var(--iw-accent) 60%,color-mix(in srgb,var(--iw-accent) 78%,#1b2a6b) 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 2px 5px -1px color-mix(in srgb,var(--iw-accent) 48%,transparent),0 1px 1px rgba(15,23,42,.15);
}
.inkwell-section-hint{flex:none;font-size:10px;font-weight:600;color:var(--text-faint);letter-spacing:.1px;padding:2px 7px;border-radius:99px;background:color-mix(in srgb,var(--background-secondary) 74%,transparent);border:1px solid color-mix(in srgb,var(--background-modifier-border) 50%,transparent);white-space:nowrap}
.inkwell-section-actions{display:flex;gap:5px;align-items:center;flex:none;margin-left:auto}

/* ============ recent files ============ */
.inkwell-recent-list,.inkwell-log-list{display:flex;flex-direction:column;gap:6px}
.inkwell-recent-file{
  -webkit-appearance:none;
  appearance:none;
  position:relative;
  display:flex;
  align-items:center;
  gap:7px;
  width:100%;
  height:auto;
  min-height:34px;
  padding:6px 8px 6px 9px;
  border-radius:12px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 62%,transparent);
  background:var(--iw-btn-bg);
  color:var(--text-normal);
  font-size:11.5px;
  line-height:1.4;
  text-align:left;
  cursor:pointer;
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 4px -2px rgba(30,41,70,.16);
  transition:transform .12s ease,box-shadow .12s ease,border-color .12s ease;
}
.inkwell-recent-file:hover{border-color:color-mix(in srgb,var(--iw-accent) 28%,var(--background-modifier-border));transform:translateY(-1px);box-shadow:0 1px 0 var(--iw-highlight) inset,0 4px 8px -3px rgba(30,41,70,.2)}
.inkwell-recent-file:active{transform:translateY(1px);box-shadow:var(--iw-shadow-press)}
.inkwell-recent-file::after{content:'›';flex:none;font-size:15px;line-height:1;color:var(--text-faint);margin-left:1px;font-weight:500}
.inkwell-recent-badge{flex:none;max-width:104px;padding:2px 7px;border-radius:99px;font-size:9px;font-weight:700;line-height:1.45;letter-spacing:.1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:color-mix(in srgb,var(--background-modifier-border) 55%,transparent);color:var(--text-muted);box-shadow:inset 0 1px 0 rgba(255,255,255,.28)}
.inkwell-badge-add{background:color-mix(in srgb,var(--color-green,#30b34d) 17%,transparent);color:color-mix(in srgb,var(--color-green,#30b34d) 82%,var(--text-normal))}
.inkwell-badge-update{background:color-mix(in srgb,var(--iw-accent) 15%,transparent);color:color-mix(in srgb,var(--iw-accent) 82%,var(--text-normal))}
.inkwell-badge-del{background:color-mix(in srgb,var(--text-error,#e5484d) 14%,transparent);color:var(--text-error,#e5484d)}
.inkwell-badge-conflict{background:color-mix(in srgb,var(--color-orange,#e08a1e) 17%,transparent);color:color-mix(in srgb,var(--color-orange,#e08a1e) 78%,var(--text-normal))}
.inkwell-badge-merge{background:color-mix(in srgb,var(--color-purple,#8b5cf6) 17%,transparent);color:color-mix(in srgb,var(--color-purple,#8b5cf6) 80%,var(--text-normal))}
.inkwell-recent-path{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:550}
.inkwell-recent-time{flex:none;font-size:9.5px;color:var(--text-faint);font-variant-numeric:tabular-nums}

/* ============ sync log ============ */
.inkwell-log-row{
  position:relative;
  padding:8px 10px;
  border-radius:12px;
  background:var(--iw-btn-bg);
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 62%,transparent);
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 4px -2px rgba(30,41,70,.14);
  font-size:11px;
  line-height:1.5;
  color:var(--text-muted);
  transition:transform .12s ease,border-color .12s ease;
}
.inkwell-log-row:hover{border-color:color-mix(in srgb,var(--background-modifier-border) 94%,var(--text-faint))}
.inkwell-log-row.is-fail{background:linear-gradient(180deg,color-mix(in srgb,var(--text-error,#e5484d) 7%,#fff) 0%,color-mix(in srgb,var(--text-error,#e5484d) 6%,var(--background-primary)) 100%);border-color:color-mix(in srgb,var(--text-error,#e5484d) 24%,var(--background-modifier-border))}
.theme-dark .inkwell-log-row.is-fail{background:color-mix(in srgb,var(--text-error,#e5484d) 9%,var(--background-primary))}
.inkwell-log-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.inkwell-log-icon{flex:none;width:16px;height:16px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;line-height:1;color:#fff;background:linear-gradient(180deg,color-mix(in srgb,var(--color-green,#30b34d) 55%,#fff),var(--color-green,#30b34d));box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 1px 3px color-mix(in srgb,var(--color-green,#30b34d) 40%,transparent);text-shadow:0 1px 1px rgba(0,0,0,.22)}
.inkwell-log-row.is-fail .inkwell-log-icon{background:linear-gradient(180deg,color-mix(in srgb,var(--text-error,#e5484d) 55%,#fff),var(--text-error,#e5484d));box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 1px 3px color-mix(in srgb,var(--text-error,#e5484d) 40%,transparent)}
.inkwell-log-time{color:var(--text-faint);font-variant-numeric:tabular-nums;font-size:10px}
.inkwell-log-trigger{padding:1px 7px;border-radius:99px;background:color-mix(in srgb,var(--iw-accent) 11%,var(--background-primary));color:color-mix(in srgb,var(--iw-accent) 80%,var(--text-normal));font-size:9px;font-weight:700;letter-spacing:.2px;border:1px solid color-mix(in srgb,var(--iw-accent) 16%,transparent)}
.inkwell-log-row.is-fail .inkwell-log-trigger{background:color-mix(in srgb,var(--text-error,#e5484d) 11%,var(--background-primary));color:var(--text-error,#e5484d);border-color:color-mix(in srgb,var(--text-error,#e5484d) 18%,transparent)}
.inkwell-log-parts{color:var(--text-muted);font-weight:500}
.inkwell-log-fail{color:var(--text-error,#e5484d);font-weight:700}
.inkwell-log-ms{margin-left:auto;color:var(--text-faint);font-size:9.5px;font-variant-numeric:tabular-nums}
.inkwell-log-error{margin-top:5px;padding:6px 8px;border-radius:8px;background:color-mix(in srgb,var(--text-error,#e5484d) 8%,var(--background-primary));color:var(--text-error,#e5484d);word-break:break-word;font-size:10.5px;line-height:1.5}

/* ============ empty states ============ */
.inkwell-empty{
  padding:15px 11px;
  border-radius:13px;
  border:1px dashed color-mix(in srgb,var(--background-modifier-border) 72%,transparent);
  background:color-mix(in srgb,var(--background-secondary) 48%,transparent);
  text-align:center;
  font-size:11px;
  color:var(--text-faint);
  line-height:1.65;
}
.inkwell-empty-loading{animation:inkwell-sync-pulse 1.2s ease-in-out infinite}

/* ============ version timeline ============ */
.inkwell-version-list{display:flex;flex-direction:column;gap:8px}
.inkwell-vtl{display:flex;flex-direction:column;gap:9px;position:relative}
.inkwell-vtl-item{position:relative;display:flex;align-items:stretch;gap:9px;animation:inkwell-soft-in .2s ease both}
.inkwell-vtl-rail{position:relative;flex:none;width:18px;display:flex;justify-content:center}
.inkwell-vtl-rail::before{
  content:'';
  position:absolute;
  top:4px;
  bottom:-10px;
  left:50%;
  width:2px;
  margin-left:-1px;
  border-radius:2px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 44%,var(--background-modifier-border)) 0%,color-mix(in srgb,var(--background-modifier-border) 80%,transparent) 65%,transparent 100%);
}
.inkwell-vtl-item:last-child .inkwell-vtl-rail::before{bottom:auto;height:22px;background:linear-gradient(180deg,color-mix(in srgb,var(--background-modifier-border) 85%,var(--iw-accent) 12%) 0%,transparent 100%)}
.inkwell-vtl-node{
  position:relative;
  z-index:1;
  margin-top:13px;
  flex:none;
  width:12px;
  height:12px;
  border-radius:50%;
  display:flex;
  align-items:center;
  justify-content:center;
  background:radial-gradient(circle at 35% 30%,#ffffff 0%,color-mix(in srgb,var(--iw-accent) 35%,var(--background-primary)) 75%);
  border:2px solid color-mix(in srgb,var(--iw-accent) 78%,var(--background-modifier-border));
  box-shadow:0 0 0 3px color-mix(in srgb,var(--iw-accent) 13%,transparent),0 2px 4px rgba(15,23,42,.2);
}
.inkwell-vtl-item.is-current .inkwell-vtl-node{background:radial-gradient(circle at 35% 30%,#fff 0%,var(--iw-accent) 72%);border-color:color-mix(in srgb,var(--iw-accent) 82%,#0f2f75);box-shadow:0 0 0 3px color-mix(in srgb,var(--iw-accent) 22%,transparent),0 2px 5px rgba(15,23,42,.25)}
.inkwell-vtl-item.is-pinned .inkwell-vtl-node{width:17px;height:17px;margin-top:11px;margin-left:-2.5px;background:linear-gradient(180deg,#ffe08a 0%,var(--iw-gold,#f5a623) 55%,#d8860b 100%);border-color:#c87b08;box-shadow:0 0 0 3px color-mix(in srgb,#f5a623 20%,transparent),0 2px 5px rgba(120,70,0,.28)}
.inkwell-vtl-node-star{font-size:8px;line-height:1;color:#fff;text-shadow:0 1px 1px rgba(120,70,0,.45);display:block}
.inkwell-vtl-card{
  position:relative;
  flex:1;
  min-width:0;
  padding:10px 11px 9px;
  border-radius:16px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 68%,transparent);
  background:var(--iw-surface);
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 5px -2px rgba(30,41,70,.16);
  transition:transform .13s ease,box-shadow .13s ease,border-color .13s ease;
}
.inkwell-vtl-item:hover .inkwell-vtl-card{transform:translateY(-1px);border-color:color-mix(in srgb,var(--iw-accent) 24%,var(--background-modifier-border));box-shadow:0 1px 0 var(--iw-highlight) inset,0 5px 12px -5px rgba(30,41,70,.24)}
.inkwell-vtl-item.is-current .inkwell-vtl-card{border-color:color-mix(in srgb,var(--iw-accent) 36%,var(--background-modifier-border));box-shadow:0 1px 0 var(--iw-highlight) inset,0 0 0 3px color-mix(in srgb,var(--iw-accent) 8%,transparent),0 4px 10px -4px rgba(30,41,70,.2)}
.inkwell-vtl-item.is-pinned .inkwell-vtl-card{border-color:color-mix(in srgb,#f5a623 34%,var(--background-modifier-border))}
.inkwell-vtl-top{display:flex;align-items:center;gap:7px;justify-content:space-between;flex-wrap:wrap}
.inkwell-vtl-heading{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.inkwell-vtl-version{
  display:inline-flex;
  align-items:center;
  height:21px;
  padding:0 8px;
  border-radius:8px;
  font-size:11px;
  font-weight:750;
  letter-spacing:.2px;
  color:#fff;
  font-variant-numeric:tabular-nums;
  background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 60%,#fff) 0%,var(--iw-accent) 52%,color-mix(in srgb,var(--iw-accent) 80%,#16306e) 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 2px 4px -1px color-mix(in srgb,var(--iw-accent) 50%,transparent);
  text-shadow:0 1px 1px rgba(0,0,0,.22);
}
.inkwell-vtl-author{font-size:10px;font-weight:650;color:var(--text-muted);padding:2px 7px;border-radius:99px;background:color-mix(in srgb,var(--background-secondary) 78%,transparent);border:1px solid color-mix(in srgb,var(--background-modifier-border) 55%,transparent);white-space:nowrap}
.inkwell-vtl-badge{font-size:9px;font-weight:700;letter-spacing:.2px;padding:2px 6px;border-radius:99px;line-height:1.35;white-space:nowrap}
.inkwell-vtl-badge.is-current{background:color-mix(in srgb,var(--iw-accent) 14%,transparent);color:var(--iw-accent);border:1px solid color-mix(in srgb,var(--iw-accent) 26%,transparent)}
.inkwell-vtl-badge.is-latest{background:color-mix(in srgb,var(--color-green,#30b34d) 14%,transparent);color:color-mix(in srgb,var(--color-green,#30b34d) 82%,var(--text-normal));border:1px solid color-mix(in srgb,var(--color-green,#30b34d) 26%,transparent)}
.inkwell-vtl-badge.is-pinned{background:linear-gradient(180deg,#ffe08a,#f5a623);color:#6b3f00;border:1px solid #d8860b;box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 1px 3px rgba(120,70,0,.25);text-shadow:0 1px 0 rgba(255,255,255,.35)}
.inkwell-vtl-badge.is-named{background:color-mix(in srgb,var(--color-purple,#8b5cf6) 14%,transparent);color:color-mix(in srgb,var(--color-purple,#8b5cf6) 80%,var(--text-normal));border:1px solid color-mix(in srgb,var(--color-purple,#8b5cf6) 26%,transparent)}
.inkwell-vtl-time{flex:none;font-size:9.5px;color:var(--text-faint);font-variant-numeric:tabular-nums;white-space:nowrap}
.inkwell-vtl-message{margin-top:6px;font-size:12px;font-weight:600;line-height:1.45;color:var(--text-normal);word-break:break-word}
.inkwell-vtl-message.is-generic{font-weight:500;color:var(--text-muted)}
.inkwell-vtl-change{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:6px;font-size:10px;line-height:1.4}
.inkwell-vtl-delta{font-weight:750;font-variant-numeric:tabular-nums;font-size:11px;padding:1px 5px;border-radius:6px}
.inkwell-vtl-delta.is-add{color:color-mix(in srgb,var(--color-green,#30b34d) 84%,var(--text-normal));background:color-mix(in srgb,var(--color-green,#30b34d) 13%,transparent)}
.inkwell-vtl-delta.is-del{color:var(--text-error,#e5484d);background:color-mix(in srgb,var(--text-error,#e5484d) 11%,transparent)}
.inkwell-vtl-unit{color:var(--text-faint);margin-right:2px}
.inkwell-vtl-size{font-size:9.5px;font-weight:600;color:var(--text-muted);padding:1px 5px;border-radius:6px;background:color-mix(in srgb,var(--background-secondary) 75%,transparent);border:1px solid color-mix(in srgb,var(--background-modifier-border) 50%,transparent);font-variant-numeric:tabular-nums}
.inkwell-vtl-vs{font-size:9.5px;color:var(--text-faint);margin-left:auto;white-space:nowrap;font-variant-numeric:tabular-nums}
.inkwell-vtl-statchip{font-size:9.5px;font-weight:650;padding:2px 7px;border-radius:99px;line-height:1.4}
.inkwell-vtl-statchip.is-same{background:color-mix(in srgb,var(--background-secondary) 82%,transparent);color:var(--text-muted);border:1px solid color-mix(in srgb,var(--background-modifier-border) 55%,transparent)}
.inkwell-vtl-statchip.is-initial{background:color-mix(in srgb,var(--iw-accent) 11%,transparent);color:color-mix(in srgb,var(--iw-accent) 78%,var(--text-normal));border:1px solid color-mix(in srgb,var(--iw-accent) 20%,transparent)}
.inkwell-vtl-preview{
  margin-top:8px;
  display:flex;
  flex-direction:column;
  gap:3px;
  padding:6px 7px;
  border-radius:10px;
  background:var(--iw-inset-bg);
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 52%,transparent);
  box-shadow:var(--iw-inset-shadow);
  font-family:var(--font-monospace,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);
  font-size:10px;
  line-height:1.5;
}
.inkwell-vtl-preview.is-clickable{cursor:pointer;transition:border-color .12s ease,filter .12s ease}
.inkwell-vtl-preview.is-clickable:hover{border-color:color-mix(in srgb,var(--iw-accent) 30%,var(--background-modifier-border));filter:brightness(1.02)}
.inkwell-vtl-pv{display:flex;gap:6px;align-items:flex-start;padding:1px 4px;border-radius:5px;min-width:0}
.inkwell-vtl-pv.is-add{background:var(--iw-preview-add);color:color-mix(in srgb,var(--color-green,#2da44e) 82%,var(--text-normal))}
.inkwell-vtl-pv.is-del{background:var(--iw-preview-del);color:color-mix(in srgb,var(--text-error,#e5484d) 85%,var(--text-normal))}
.inkwell-vtl-pv-sign{flex:none;font-weight:750;width:8px;text-align:center;opacity:.9}
.inkwell-vtl-pv-text{flex:1;min-width:0;overflow-wrap:anywhere;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5}
.inkwell-vtl-more{font-family:var(--font-interface,inherit);font-size:9.5px;color:var(--text-faint);padding:2px 4px 0}
.inkwell-vtl-actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:8px}
.inkwell-vtl-btn{text-shadow:none}
.inkwell-vtl.is-compact .inkwell-vtl-card{padding:9px 10px 8px;border-radius:14px}
.inkwell-vtl.is-compact .inkwell-vtl-message{font-size:11.5px;margin-top:5px}
.inkwell-vtl.is-compact .inkwell-vtl-preview{font-size:9.5px;padding:5px 6px;margin-top:6px}
.inkwell-vtl.is-compact .inkwell-vtl-actions{margin-top:7px}
.inkwell-ver-more{align-self:flex-start;margin-top:2px}
`;
