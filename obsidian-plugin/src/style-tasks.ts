export const CSS_PANELS = `
/* ============ tasks panel ============ */
.inkwell-task-summary{
  position:relative;
  z-index:1;
  margin-top:9px;
  padding:7px 10px;
  border-radius:11px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 58%,transparent);
  background:var(--iw-inset-bg);
  box-shadow:var(--iw-inset-shadow);
  font-size:10.5px;
  line-height:1.5;
  color:var(--text-muted);
  font-variant-numeric:tabular-nums;
}
.inkwell-chips{
  display:flex;
  flex-wrap:wrap;
  gap:5px;
  padding:4px;
  border-radius:16px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 58%,transparent);
  background:var(--iw-inset-bg);
  box-shadow:var(--iw-inset-shadow);
}
.inkwell-chip{
  -webkit-appearance:none;
  appearance:none;
  position:relative;
  flex:1 1 auto;
  min-height:28px;
  padding:4px 9px;
  border-radius:12px;
  border:1px solid transparent;
  background:transparent;
  color:var(--text-muted);
  font-size:10.5px;
  font-weight:600;
  line-height:1.2;
  box-shadow:none;
  cursor:pointer;
  white-space:nowrap;
  transition:background .14s ease,border-color .14s ease,color .14s ease,transform .12s ease,box-shadow .14s ease;
}
.inkwell-chip:hover{background:color-mix(in srgb,var(--background-primary) 68%,transparent);color:var(--text-normal)}
.inkwell-chip.is-active{
  border-color:color-mix(in srgb,var(--iw-accent) 68%,#0b2b6b)!important;
  color:#fff!important;
  font-weight:700;
  background:
    linear-gradient(180deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.06) 46%,rgba(0,0,0,.08) 100%),
    linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 56%,#fff) 0%,var(--iw-accent) 48%,color-mix(in srgb,var(--iw-accent) 80%,#0f2f75) 100%)!important;
  text-shadow:var(--iw-text-gloss-dark);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 3px 8px -2px color-mix(in srgb,var(--iw-accent) 55%,transparent),0 1px 2px rgba(15,23,42,.16);
}
.inkwell-chip:active{transform:scale(.97)}

.inkwell-filters{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.inkwell-control,.inkwell-input,.inkwell-select{
  -webkit-appearance:none;
  appearance:none;
  width:100%;
  min-height:34px;
  height:34px;
  padding:0 10px;
  border-radius:11px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 82%,var(--text-faint) 8%);
  background:var(--iw-btn-bg);
  color:var(--text-normal);
  font-family:inherit;
  font-size:12px;
  line-height:1.3;
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 2px 4px -2px rgba(30,41,70,.14);
  transition:border-color .14s ease,box-shadow .14s ease,background .14s ease;
}
select.inkwell-control,select.inkwell-select{padding-right:24px;background-image:linear-gradient(45deg,transparent 50%,var(--text-faint) 50%),linear-gradient(135deg,var(--text-faint) 50%,transparent 50%);background-position:calc(100% - 13px) 14px,calc(100% - 9px) 14px;background-size:4px 4px,4px 4px;background-repeat:no-repeat}
textarea.inkwell-input,textarea.inkwell-control{height:auto;min-height:72px;padding:8px 10px;line-height:1.55;resize:vertical}
.inkwell-control:focus,.inkwell-input:focus,.inkwell-select:focus{
  border-color:color-mix(in srgb,var(--iw-accent) 65%,var(--background-modifier-border))!important;
  box-shadow:0 0 0 3px color-mix(in srgb,var(--iw-accent) 16%,transparent),0 1px 0 var(--iw-highlight) inset!important;
  outline:none!important;
}
.inkwell-control::placeholder,.inkwell-input::placeholder{color:var(--text-faint)}
.inkwell-filters .inkwell-control{flex:1 1 92px;min-width:84px;height:34px;font-size:11.5px}
.inkwell-filters .inkwell-control.is-search{
  flex:2 1 130px;
  min-width:112px;
  padding-left:29px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%238a8f98' stroke-width='2.4' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-3.6-3.6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;
  background-position:9px center;
  background-size:14px;
}

.inkwell-error{
  margin-bottom:2px;
  padding:10px 11px;
  border-radius:13px;
  border:1px solid color-mix(in srgb,var(--text-error,#e5484d) 30%,var(--background-modifier-border));
  background:color-mix(in srgb,var(--text-error,#e5484d) 8%,var(--background-primary));
  box-shadow:var(--iw-inset-shadow);
  color:var(--text-error,#e5484d);
  font-size:11.5px;
  line-height:1.55;
  white-space:pre-wrap;
}

.inkwell-task-body{display:flex;flex-direction:column}
.inkwell-group-head{
  display:flex;
  align-items:center;
  gap:7px;
  margin:11px 3px 6px;
  font-size:10px;
  font-weight:700;
  letter-spacing:.6px;
  text-transform:uppercase;
  color:var(--text-muted);
}
.inkwell-group-head:first-child{margin-top:0}
.inkwell-group-head::before{
  content:'';
  flex:none;
  width:7px;
  height:7px;
  border-radius:50%;
  background:linear-gradient(180deg,color-mix(in srgb,var(--text-muted) 45%,#fff),var(--text-muted));
  box-shadow:0 0 0 2px color-mix(in srgb,var(--text-muted) 14%,transparent);
}
.inkwell-group-head::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,color-mix(in srgb,var(--background-modifier-border) 80%,transparent),transparent)}
.inkwell-group-head.is-overdue{color:var(--text-error,#e5484d)}
.inkwell-group-head.is-overdue::before{background:linear-gradient(180deg,color-mix(in srgb,var(--text-error,#e5484d) 45%,#fff),var(--text-error,#e5484d));box-shadow:0 0 0 2px color-mix(in srgb,var(--text-error,#e5484d) 15%,transparent)}

.inkwell-task-row{
  position:relative;
  display:flex;
  align-items:flex-start;
  gap:9px;
  padding:10px 11px;
  margin-bottom:7px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 68%,transparent);
  border-radius:16px;
  background:var(--iw-surface);
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 -1px 0 rgba(15,23,42,.04) inset,0 2px 5px -2px rgba(30,41,70,.16);
  transition:border-color .14s ease,box-shadow .14s ease,transform .14s ease,background .14s ease;
}
.inkwell-task-row:hover{
  border-color:color-mix(in srgb,var(--iw-accent) 30%,var(--background-modifier-border));
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 6px 14px -6px rgba(30,41,70,.28);
  transform:translateY(-1px);
}
.theme-dark .inkwell-task-row:hover{box-shadow:0 1px 0 var(--iw-highlight) inset,0 6px 16px -6px rgba(0,0,0,.65)}
.inkwell-task-row.is-done{opacity:.72;background:var(--iw-surface-2);box-shadow:0 1px 0 var(--iw-highlight) inset,0 1px 3px -1px rgba(30,41,70,.1)}
.inkwell-task-row.is-overdue{border-color:color-mix(in srgb,var(--text-error,#e5484d) 30%,var(--background-modifier-border))}
.inkwell-task-row.is-priority-3::before,.inkwell-task-row.is-priority-2::before{content:'';position:absolute;left:0;top:11px;bottom:11px;width:3px;border-radius:0 99px 99px 0}
.inkwell-task-row.is-priority-3::before{background:linear-gradient(180deg,#ff8a8e,var(--text-error,#e5484d));box-shadow:0 0 6px color-mix(in srgb,var(--text-error,#e5484d) 45%,transparent)}
.inkwell-task-row.is-priority-2::before{background:linear-gradient(180deg,#ffd08a,var(--color-orange,#e08a1e))}

/* ============ task contents ============ */
.inkwell-task-main{flex:1;min-width:0}
.inkwell-task-title{font-size:13px;font-weight:650;line-height:1.45;color:var(--text-normal);word-break:break-word;cursor:pointer;transition:color .14s ease}
.inkwell-task-title:hover{color:var(--iw-accent)}
.inkwell-task-notes{margin-top:3px;font-size:11px;line-height:1.5;color:var(--text-faint);word-break:break-word}
.inkwell-task-meta{display:flex;flex-wrap:wrap;align-items:center;gap:5px 6px;margin-top:6px;font-size:10px;color:var(--text-faint);line-height:1.5}
.inkwell-due{padding:2px 7px;border-radius:99px;font-size:9.5px;font-weight:650;line-height:1.45;background:color-mix(in srgb,var(--background-secondary) 82%,var(--background-primary));color:var(--text-muted);white-space:nowrap;border:1px solid color-mix(in srgb,var(--background-modifier-border) 55%,transparent)}
.inkwell-due.is-overdue{background:color-mix(in srgb,var(--text-error,#e5484d) 14%,transparent);color:var(--text-error,#e5484d);border-color:color-mix(in srgb,var(--text-error,#e5484d) 22%,transparent)}
.inkwell-due.is-today{background:color-mix(in srgb,var(--iw-accent) 14%,transparent);color:var(--iw-accent);border-color:color-mix(in srgb,var(--iw-accent) 24%,transparent)}
.inkwell-prio{font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:6px;background:color-mix(in srgb,var(--background-secondary) 72%,transparent)}
.inkwell-prio.is-high{color:var(--text-error,#e5484d);background:color-mix(in srgb,var(--text-error,#e5484d) 10%,transparent)}
.inkwell-prio.is-mid{color:color-mix(in srgb,var(--color-orange,#e08a1e) 82%,var(--text-normal));background:color-mix(in srgb,var(--color-orange,#e08a1e) 12%,transparent)}
.inkwell-mode-chip{
  padding:2px 7px;
  border-radius:99px;
  font-size:9.5px;
  font-weight:650;
  line-height:1.45;
  background:color-mix(in srgb,var(--iw-accent) 12%,transparent);
  color:color-mix(in srgb,var(--iw-accent) 80%,var(--text-normal));
  border:1px solid color-mix(in srgb,var(--iw-accent) 20%,transparent);
  white-space:nowrap;
}
.inkwell-mode-chip.is-review{background:color-mix(in srgb,var(--color-purple,#8b5cf6) 13%,transparent);color:color-mix(in srgb,var(--color-purple,#8b5cf6) 82%,var(--text-normal));border-color:color-mix(in srgb,var(--color-purple,#8b5cf6) 22%,transparent)}
.inkwell-task-tag{padding:2px 7px;border-radius:99px;font-size:9.5px;font-weight:600;line-height:1.45;white-space:nowrap;border:1px solid color-mix(in srgb,currentColor 20%,transparent)}
.inkwell-task-list{font-size:10px;color:var(--text-faint)}
.inkwell-task-list::before{content:'▸ ';opacity:.6}
.inkwell-subtask-count{font-size:10px;color:var(--text-faint);font-variant-numeric:tabular-nums}

/* glossy circular check */
.inkwell-check{
  -webkit-appearance:none;
  appearance:none;
  flex:none;
  width:24px;
  height:24px;
  margin-top:1px;
  padding:0;
  border-radius:50%;
  border:1.5px solid color-mix(in srgb,var(--text-faint) 62%,var(--background-modifier-border));
  background:linear-gradient(180deg,#ffffff 0%,color-mix(in srgb,var(--background-primary) 86%,var(--background-secondary)) 100%);
  color:transparent;
  font-size:13px;
  line-height:1;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 1px 3px rgba(30,41,70,.16);
  cursor:pointer;
  transition:background .14s ease,border-color .14s ease,transform .12s ease,box-shadow .14s ease,color .14s ease;
}
.theme-dark .inkwell-check{background:linear-gradient(180deg,color-mix(in srgb,var(--background-secondary) 82%,#fff 8%) 0%,var(--background-secondary) 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 1px 3px rgba(0,0,0,.35)}
.inkwell-check:hover{border-color:var(--iw-accent);transform:scale(1.06)}
.inkwell-check:active{transform:scale(.94)}
.inkwell-check.is-done{
  border-color:color-mix(in srgb,var(--iw-accent) 70%,#0f2f75);
  color:#fff;
  font-size:12px;
  font-weight:800;
  background:
    linear-gradient(180deg,rgba(255,255,255,.38) 0%,rgba(255,255,255,.04) 48%,rgba(0,0,0,.1) 100%),
    linear-gradient(180deg,color-mix(in srgb,var(--iw-accent) 56%,#fff) 0%,var(--iw-accent) 52%,color-mix(in srgb,var(--iw-accent) 80%,#0f2f75) 100%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 3px 8px -2px color-mix(in srgb,var(--iw-accent) 58%,transparent);
  text-shadow:0 1px 1px rgba(0,0,0,.25);
}
.inkwell-check-sm{width:20px;height:20px;font-size:10px;margin-top:0}
.inkwell-review-box{display:flex;gap:4px;flex:none;align-items:center}
.inkwell-review-btn{
  -webkit-appearance:none;
  appearance:none;
  position:relative;
  min-height:26px;
  padding:0 8px;
  border-radius:9px;
  font-size:10.5px;
  font-weight:700;
  line-height:1;
  border:1px solid transparent;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 2px 4px -1px rgba(30,41,70,.18);
  cursor:pointer;
  transition:transform .12s ease,filter .12s ease,box-shadow .12s ease;
  text-shadow:var(--iw-text-gloss);
}
.theme-dark .inkwell-review-btn{text-shadow:none}
.inkwell-review-btn:hover{transform:translateY(-1px);filter:brightness(1.04)}
.inkwell-review-btn:active{transform:translateY(1px);box-shadow:var(--iw-shadow-press)}
.inkwell-review-btn.is-remember{color:color-mix(in srgb,var(--color-green,#2da44e) 86%,var(--text-normal));background:linear-gradient(180deg,color-mix(in srgb,var(--color-green,#30b34d) 12%,#fff) 0%,color-mix(in srgb,var(--color-green,#30b34d) 11%,var(--background-primary)) 100%);border-color:color-mix(in srgb,var(--color-green,#30b34d) 34%,transparent)}
.inkwell-review-btn.is-forgot{color:var(--text-error,#e5484d);background:linear-gradient(180deg,color-mix(in srgb,var(--text-error,#e5484d) 9%,#fff) 0%,color-mix(in srgb,var(--text-error,#e5484d) 8%,var(--background-primary)) 100%);border-color:color-mix(in srgb,var(--text-error,#e5484d) 28%,transparent)}
.inkwell-row-actions{flex:none;display:flex;align-items:center;gap:3px}
.inkwell-trash-row{
  display:flex;
  align-items:center;
  gap:8px;
  padding:10px 11px;
  margin-bottom:7px;
  border:1px solid color-mix(in srgb,var(--background-modifier-border) 68%,transparent);
  border-radius:16px;
  background:var(--iw-surface);
  box-shadow:0 1px 0 var(--iw-highlight) inset,0 2px 5px -2px rgba(30,41,70,.14);
}
.inkwell-trash-title{font-size:12.5px;font-weight:600;word-break:break-word;color:var(--text-muted)}
.inkwell-trash-meta{font-size:10px;color:var(--text-faint);margin-top:2px}
.inkwell-panel-footer{margin-top:2px;padding:4px 4px 0;font-size:10px;color:var(--text-faint);line-height:1.6;text-align:center}
`;
