export const CSS_MODALS = `
/* ============ modals ============ */
.inkwell-modal-root{
  width:100%;
  max-width:640px;
  min-width:min(540px,92vw);
  max-height:84vh;
  overflow:auto;
  padding:2px 2px 4px;
  font-family:var(--font-interface,ui-sans-serif,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Microsoft YaHei",sans-serif);
  font-size:13px;
  line-height:1.45;
  color:var(--text-normal);
  -webkit-font-smoothing:antialiased;
}
.inkwell-modal-head{display:flex;align-items:center;gap:11px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid color-mix(in srgb,var(--background-modifier-border) 60%,transparent)}
.inkwell-modal-head-text{min-width:0;flex:1}
.inkwell-modal-title{margin:0;font-size:19px;font-weight:750;letter-spacing:-.25px;line-height:1.3;color:var(--text-normal);word-break:break-word;text-shadow:var(--iw-text-gloss)}
.theme-dark .inkwell-modal-title{text-shadow:none}
.inkwell-modal-sub{font-size:11.5px;color:var(--text-muted);line-height:1.55;margin-top:3px;word-break:break-word}
.inkwell-modal-root h2:not(.inkwell-modal-title){font-size:19px;font-weight:750;letter-spacing:-.2px;line-height:1.3;margin:0 0 12px;color:var(--text-normal)}
.inkwell-version-body{margin-top:2px}
.inkwell-version-modal .inkwell-vtl-card{padding:12px 13px 10px;border-radius:17px}
.inkwell-version-modal .inkwell-vtl-message{font-size:12.5px}
.inkwell-version-modal .inkwell-vtl-preview{font-size:10.5px;padding:7px 8px;margin-top:8px}
.inkwell-modal-root .inkwell-vtl-pv-text{-webkit-line-clamp:3}

/* form building blocks */
.inkwell-form-section{
  position:relative;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 68%,transparent);
  border-radius:16px;
  padding:12px 13px 3px;
  margin-bottom:12px;
  background:var(--iw-surface-2);
  box-shadow:inset 0 1px 0 var(--iw-highlight),inset 0 -1px 0 rgba(15,23,42,.03),0 1px 3px rgba(30,41,70,.06);
}
.inkwell-form-section-title{
  display:flex;
  align-items:center;
  gap:6px;
  margin-bottom:10px;
  font-size:10px;
  font-weight:750;
  letter-spacing:.8px;
  text-transform:uppercase;
  color:var(--text-muted);
}
.inkwell-form-section-title::before{
  content:'';
  flex:none;
  width:5px;
  height:12px;
  border-radius:99px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 58%,#fff),var(--iw-accent));
  box-shadow:0 0 6px color-mix(in srgb,var(--iw-accent) 40%,transparent);
}
.inkwell-field{display:flex;flex-direction:column;gap:5px;margin-bottom:11px}
.inkwell-field-label{font-size:11px;font-weight:700;letter-spacing:.15px;color:var(--text-muted);line-height:1.35}
.inkwell-field-hint{font-size:10.5px;line-height:1.55;color:var(--text-faint)}
.inkwell-date-row{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
.inkwell-date-row .inkwell-input{flex:1 1 140px;min-width:120px}
.inkwell-date-row .inkwell-input.is-time{flex:0 1 112px;min-width:96px;width:112px}
.inkwell-quick-btn{flex:none}
.inkwell-two-col{display:flex;gap:12px;flex-wrap:wrap}
.inkwell-two-col > div{flex:1 1 150px;min-width:140px}
.inkwell-tag-box{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:7px;align-items:center}
.inkwell-tag-pill{
  -webkit-appearance:none;
  appearance:none;
  position:relative;
  min-height:27px;
  padding:0 10px;
  border-radius:99px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 78%,transparent);
  background:var(--iw-btn-bg);
  color:var(--text-muted);
  font-size:10.5px;
  font-weight:600;
  line-height:1;
  cursor:pointer;
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 1px 3px -1px rgba(30,41,70,.18);
  transition:transform .12s ease,filter .12s ease,box-shadow .12s ease;
  text-shadow:var(--iw-text-gloss);
}
.inkwell-tag-pill:hover{transform:translateY(-1px);filter:brightness(1.03)}
.inkwell-tag-pill:active{transform:translateY(1px);box-shadow:var(--iw-shadow-press)}
.inkwell-rule-wrap{margin:0}
.inkwell-rule-row{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px}
.inkwell-rule-row.is-subtle{align-items:center;font-size:11.5px;color:var(--text-muted);margin-bottom:2px}
.inkwell-rule-preset{flex:1 1 150px;min-width:130px;width:auto}
.inkwell-rule-input{flex:2 1 200px;min-width:170px;width:auto}
.inkwell-rule-from{flex:0 1 150px;width:auto;min-width:130px}
.inkwell-review-hint{margin:0 0 10px}
.inkwell-link-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.inkwell-link-text{flex:1 1 130px;min-width:110px;font-size:11.5px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inkwell-subtask-box{padding-bottom:12px}
.inkwell-subtask-head{margin-bottom:8px}
.inkwell-subtask-list{display:flex;flex-direction:column;gap:5px;margin-bottom:8px}
.inkwell-subtask-row{
  display:flex;
  align-items:center;
  gap:7px;
  padding:6px 7px;
  border-radius:10px;
  background:var(--iw-btn-bg);
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 60%,transparent);
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 1px 2px rgba(30,41,70,.08);
  font-size:11.5px;
}
.inkwell-subtask-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-normal);font-weight:500}
.inkwell-subtask-title.is-done{text-decoration:line-through;color:var(--text-faint);font-weight:400}
.inkwell-subtask-add{display:flex;gap:6px}
.inkwell-subtask-add .inkwell-input{flex:1;min-width:0}
.inkwell-modal-footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:15px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--background-modifier-border) 60%,transparent)}
.inkwell-modal-status{flex:1 1 auto;min-width:80px;font-size:10.5px;line-height:1.5;color:var(--text-faint)}

/* iOS switch */
.inkwell-switch-row{display:flex;align-items:center;gap:12px;padding:4px 0 11px}
.inkwell-switch-text{flex:1;min-width:0}
.inkwell-switch-title{font-size:12.5px;font-weight:650;color:var(--text-normal)}
.inkwell-switch-desc{font-size:10.5px;color:var(--text-faint);line-height:1.5;margin-top:1px}
.inkwell-switch{position:relative;flex:none;width:46px;height:28px;display:inline-block;cursor:pointer}
.inkwell-switch-input{position:absolute;opacity:0;width:100%;height:100%;margin:0;z-index:2;cursor:pointer}
.inkwell-switch-track{position:absolute;inset:0;border-radius:99px;background:var(--iw-inset-bg);border:1px solid var(--background-modifier-border);box-shadow:var(--iw-inset-shadow);transition:background .18s ease,border-color .18s ease,box-shadow .18s ease}
.inkwell-switch-knob{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:linear-gradient(180deg,#ffffff,#eef0f5);box-shadow:0 2px 4px rgba(15,23,42,.3),inset 0 1px 0 #fff;transition:transform .2s cubic-bezier(.3,1.3,.5,1)}
.inkwell-switch-input:checked ~ .inkwell-switch-track{background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 64%,#fff),var(--iw-accent));border-color:color-mix(in srgb,var(--iw-accent) 72%,#0b2b6b);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 0 0 3px color-mix(in srgb,var(--iw-accent) 14%,transparent)}
.inkwell-switch-input:checked ~ .inkwell-switch-knob{transform:translateX(18px)}

/* generic inputs/buttons inside modals (fallbacks for Obsidian markup) */
.inkwell-modal-root select{height:35px;border-radius:11px;border:1px solid var(--background-modifier-border);background:var(--iw-btn-bg);color:var(--text-normal);font-size:12px;padding:0 9px;box-shadow:0 1px 0 var(--iw-highlight) inset,0 2px 4px -2px rgba(30,41,70,.14);font-family:inherit}
.inkwell-modal-root input[type=text],.inkwell-modal-root input[type=date],.inkwell-modal-root input[type=time],.inkwell-modal-root input[type=number],.inkwell-modal-root textarea{border-radius:11px;border:1px solid var(--background-modifier-border);background:var(--iw-btn-bg);color:var(--text-normal);padding:7px 10px;font-size:12.5px;box-shadow:0 1px 0 var(--iw-highlight) inset,0 2px 4px -2px rgba(30,41,70,.14);font-family:inherit}
.inkwell-modal-root input:focus,.inkwell-modal-root select:focus,.inkwell-modal-root textarea:focus{border-color:color-mix(in srgb,var(--iw-accent) 65%,var(--background-modifier-border))!important;box-shadow:0 0 0 3px color-mix(in srgb,var(--iw-accent) 16%,transparent)!important;outline:none!important}
.inkwell-modal-root .setting-item{border:1px solid var(--iw-border);border-radius:14px;padding:10px 12px;margin-bottom:8px;background:var(--iw-surface-2);gap:8px;flex-wrap:wrap}
.inkwell-modal-root .setting-item-name{font-size:12.5px;font-weight:650;color:var(--text-normal)}
.inkwell-modal-root .setting-item-description{font-size:11px;color:var(--text-muted);line-height:1.55}
.inkwell-modal-root button:not(.inkwell-btn){
  -webkit-appearance:none;
  appearance:none;
  min-height:32px;
  padding:0 12px;
  border-radius:11px;
  border:1px solid var(--iw-border-strong);
  background:var(--iw-btn-bg);
  color:var(--text-normal);
  font-size:12px;
  font-weight:600;
  line-height:1.2;
  box-shadow:var(--iw-shadow-soft);
  cursor:pointer;
  transition:transform .12s ease,filter .12s ease,box-shadow .12s ease;
}
.inkwell-modal-root button:not(.inkwell-btn):hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.03)}
.inkwell-modal-root button:not(.inkwell-btn):active:not(:disabled){transform:translateY(1px);box-shadow:var(--iw-shadow-press)}
.inkwell-modal-root button.mod-cta:not(.inkwell-btn){
  border-color:color-mix(in srgb,var(--iw-accent) 68%,#0b2b6b)!important;
  color:#fff!important;
  font-weight:700;
  text-shadow:var(--iw-text-gloss-dark);
  background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 58%,#fff) 0%,var(--iw-accent) 48%,color-mix(in srgb,var(--iw-accent) 80%,#0f2f75) 100%)!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 4px rgba(0,0,0,.2),0 5px 12px -4px color-mix(in srgb,var(--iw-accent) 58%,transparent)!important;
}
.inkwell-modal-root button:disabled{opacity:.5;cursor:default}

/* ============ diff modal ============ */
.inkwell-diff-toolbar{display:flex;flex-wrap:wrap;gap:9px;align-items:flex-end;margin:2px 0 12px;padding:11px 12px;border-radius:15px;border:1px solid color-mix(in srgb,var(--background-modifier-border) 64%,transparent);background:var(--iw-surface-2);box-shadow:inset 0 1px 0 var(--iw-highlight),0 2px 5px -3px rgba(30,41,70,.16)}
.inkwell-diff-picker{display:flex;flex-direction:column;gap:4px;flex:1 1 190px;min-width:150px}
.inkwell-diff-picker-label{font-size:9.5px;font-weight:750;letter-spacing:.6px;text-transform:uppercase;color:var(--text-faint);padding-left:2px}
.inkwell-diff-picker select{width:100%;height:35px;border-radius:11px;border:1px solid var(--background-modifier-border);background:var(--iw-btn-bg);color:var(--text-normal);font-size:11.5px;padding:0 8px;box-shadow:0 1px 0 var(--iw-highlight) inset,0 2px 4px -2px rgba(30,41,70,.14);font-family:inherit}
.inkwell-diff-arrow{flex:none;align-self:center;margin-top:14px;font-size:16px;color:var(--text-faint)}
.inkwell-diff-toolbar .inkwell-btn{align-self:flex-end;flex:none}
.inkwell-diff-summary{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:9px;font-size:11.5px;color:var(--text-muted);min-height:24px}
.inkwell-diff-route{font-weight:700;color:var(--text-normal);font-variant-numeric:tabular-nums}
.inkwell-diff-stat{display:inline-flex;align-items:center;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:750;line-height:1.5;font-variant-numeric:tabular-nums}
.inkwell-diff-stat.is-add{background:color-mix(in srgb,var(--color-green,#2da44e) 15%,transparent);color:color-mix(in srgb,var(--color-green,#2da44e) 84%,var(--text-normal));border:1px solid color-mix(in srgb,var(--color-green,#2da44e) 26%,transparent)}
.inkwell-diff-stat.is-del{background:color-mix(in srgb,var(--text-error,#e5484d) 13%,transparent);color:var(--text-error,#e5484d);border:1px solid color-mix(in srgb,var(--text-error,#e5484d) 24%,transparent)}
.inkwell-diff-note{font-size:11px;color:var(--text-muted)}
.inkwell-diff-box{
  max-height:54vh;
  overflow:auto;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 76%,transparent);
  border-radius:14px;
  background:var(--iw-btn-bg);
  padding:7px 0;
  box-shadow:var(--iw-inset-shadow);
  font-family:var(--font-monospace,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);
  font-size:11px;
  line-height:1.6;
}
.inkwell-diff-line{display:flex;gap:7px;align-items:flex-start;padding:1px 10px 1px 6px;border-left:3px solid transparent}
.inkwell-diff-sign{flex:none;width:10px;text-align:center;font-weight:750;opacity:.85;user-select:none}
.inkwell-diff-text{flex:1;min-width:0;white-space:pre-wrap;word-break:break-word}
.inkwell-diff-line.is-add{background:var(--iw-preview-add);border-left-color:color-mix(in srgb,var(--color-green,#2da44e) 68%,transparent);color:color-mix(in srgb,var(--text-normal) 90%,var(--color-green,#2da44e))}
.inkwell-diff-line.is-del{background:var(--iw-preview-del);border-left-color:color-mix(in srgb,var(--text-error,#e5484d) 62%,transparent);color:color-mix(in srgb,var(--text-normal) 90%,var(--text-error,#e5484d))}
.inkwell-diff-line.is-same{color:var(--text-faint)}
.inkwell-diff-more{padding:6px 10px 2px;color:var(--text-faint);font-size:10px}
.inkwell-diff-empty{padding:14px 10px;text-align:center;color:var(--text-faint);font-size:11.5px;font-family:var(--font-interface,inherit)}

/* ============ settings tab ============ */
.inkwell-settings-tab{padding-bottom:36px;font-family:var(--font-interface,ui-sans-serif,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Microsoft YaHei",sans-serif)}
.inkwell-settings-hero{
  position:relative;
  overflow:hidden;
  margin:2px 0 18px;
  padding:15px 16px;
  border:1px solid var(--iw-border);
  border-radius:22px;
  background:
    radial-gradient(120% 96% at 100% 0%,color-mix(in srgb,var(--iw-accent) 24%,transparent) 0%,transparent 60%),
    linear-gradient(165deg,color-mix(in srgb,var(--background-primary) 92%,var(--iw-accent) 4%) 0%,var(--background-primary) 52%,color-mix(in srgb,var(--background-secondary) 76%,var(--background-primary)) 100%);
  box-shadow:var(--iw-shadow-card);
  display:flex;
  align-items:center;
  gap:12px;
  font-family:var(--font-interface,ui-sans-serif,-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Microsoft YaHei",sans-serif);
}
.inkwell-settings-hero .inkwell-title{font-size:17px}
.inkwell-settings-hero .inkwell-status-line{margin-top:5px;font-size:11px}
.inkwell-settings-tab .setting-item{
  border:1px solid var(--iw-border)!important;
  border-radius:16px!important;
  padding:12px 14px!important;
  margin:0 0 10px!important;
  background:var(--iw-surface)!important;
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 5px -2px rgba(30,41,70,.14)!important;
  gap:10px;
  flex-wrap:wrap;
}
.inkwell-settings-tab .setting-item.setting-item-heading{border:none!important;background:transparent!important;box-shadow:none!important;padding:4px 2px 2px!important;margin-bottom:4px!important}
.inkwell-settings-tab .setting-item-name{font-size:13px;font-weight:650;color:var(--text-normal)}
.inkwell-settings-tab .setting-item-description{font-size:11px;line-height:1.55;color:var(--text-muted)}
.inkwell-settings-tab .setting-item-control {gap:6px;flex-wrap:wrap}
.inkwell-settings-tab .setting-item-control input[type=text],
.inkwell-settings-tab .setting-item-control input[type=number],
.inkwell-settings-tab .setting-item-control input[type=password],
.inkwell-settings-tab .setting-item-control textarea,
.inkwell-settings-tab .setting-item-control select{
  height:34px;
  border-radius:11px;
  border:1px solid var(--background-modifier-border);
  background:var(--iw-btn-bg);
  color:var(--text-normal);
  font-size:12px;
  padding:0 10px;
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 2px 4px -2px rgba(30,41,70,.14);
  font-family:inherit;
}
.inkwell-settings-tab .setting-item-control input:focus,
.inkwell-settings-tab .setting-item-control textarea:focus,
.inkwell-settings-tab .setting-item-control select:focus{
  border-color:color-mix(in srgb,var(--iw-accent) 65%,var(--background-modifier-border))!important;
  box-shadow:0 0 0 3px color-mix(in srgb,var(--iw-accent) 16%,transparent)!important;
  outline:none!important;
}
.inkwell-settings-tab .setting-item-control button:not(.inkwell-btn){
  -webkit-appearance:none;
  appearance:none;
  min-height:32px;
  padding:0 12px;
  border-radius:11px!important;
  border:1px solid var(--iw-border-strong)!important;
  background:var(--iw-btn-bg)!important;
  color:var(--text-normal)!important;
  font-size:11.5px!important;
  font-weight:600;
  box-shadow:var(--iw-shadow-soft);
  cursor:pointer;
}
.inkwell-settings-tab .setting-item-control button.mod-cta:not(.inkwell-btn){
  border-color:color-mix(in srgb,var(--iw-accent) 68%,#0b2b6b)!important;
  color:#fff!important;
  font-weight:700;
  text-shadow:var(--iw-text-gloss-dark);
  background:linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 58%,#fff) 0%,var(--iw-accent) 48%,color-mix(in srgb,var(--iw-accent) 80%,#0f2f75) 100%)!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 4px rgba(0,0,0,.2),0 5px 12px -4px color-mix(in srgb,var(--iw-accent) 58%,transparent)!important;
}
.inkwell-settings-tab .checkbox-container{border-radius:99px}
.inkwell-settings-note{
  margin-top:4px;
  padding:11px 13px;
  border-radius:14px;
  border:1px dashed color-mix(in srgb,var(--background-modifier-border) 72%,transparent);
  background:color-mix(in srgb,var(--background-secondary) 46%,transparent);
  font-size:10.5px;
  line-height:1.65;
  color:var(--text-faint);
}
`;
