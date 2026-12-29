export const CSS_PANELS = `
/* ============ tasks panel (native flat list) ============ */
.inkwell-task-summary{font-size:12px;line-height:1.5;color:var(--text-muted);font-variant-numeric:tabular-nums;padding:0;margin:0;border:0;background:transparent}
.inkwell-chips{display:flex;flex-wrap:wrap;gap:4px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.inkwell-tasks-view .inkwell-chip{
  -webkit-appearance:none;
  appearance:none;
  flex:0 1 auto;
  min-height:26px;
  padding:2px 8px;
  border-radius:var(--radius-s,6px);
  border:1px solid transparent;
  background:transparent;
  color:var(--text-muted);
  font-size:12px;
  font-weight:400;
  line-height:1.4;
  box-shadow:none;
  cursor:pointer;
  white-space:nowrap;
  transition:background-color .12s ease,color .12s ease;
}
.inkwell-tasks-view .inkwell-chip:hover{background:var(--background-modifier-hover);color:var(--text-normal);transform:none;box-shadow:none}
.inkwell-tasks-view .inkwell-chip.is-active{background:color-mix(in srgb,var(--interactive-accent) 14%,transparent);color:var(--interactive-accent);border-color:transparent;font-weight:500;box-shadow:none;text-shadow:none}
.inkwell-tasks-view .inkwell-chip:active{transform:none}

.inkwell-filters{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.inkwell-sync-view .inkwell-input,.inkwell-sync-view .inkwell-select,.inkwell-sync-view .inkwell-control,
.inkwell-tasks-view .inkwell-input,.inkwell-tasks-view .inkwell-select,.inkwell-tasks-view .inkwell-control,
.inkwell-modal-root .inkwell-input,.inkwell-modal-root .inkwell-select,.inkwell-modal-root .inkwell-control{
  -webkit-appearance:none;
  appearance:auto;
  width:100%;
  min-height:32px;
  height:32px;
  padding:0 8px;
  border-radius:var(--radius-s,6px);
  border:1px solid var(--background-modifier-border);
  background:var(--background-primary);
  color:var(--text-normal);
  font-family:inherit;
  font-size:13px;
  line-height:1.3;
  box-shadow:none;
  transition:border-color .12s ease;
}
.inkwell-modal-root .inkwell-input,.inkwell-modal-root .inkwell-select,.inkwell-modal-root .inkwell-control{background:var(--background-primary)}
.inkwell-sync-view .inkwell-input:focus,.inkwell-sync-view .inkwell-select:focus,.inkwell-sync-view .inkwell-control:focus,
.inkwell-tasks-view .inkwell-input:focus,.inkwell-tasks-view .inkwell-select:focus,.inkwell-tasks-view .inkwell-control:focus,
.inkwell-modal-root .inkwell-input:focus,.inkwell-modal-root .inkwell-select:focus,.inkwell-modal-root .inkwell-control:focus{outline:none;border-color:var(--interactive-accent);box-shadow:0 0 0 1px var(--interactive-accent)}
.inkwell-input::placeholder,.inkwell-control::placeholder{color:var(--text-faint)}
textarea.inkwell-input,textarea.inkwell-control{height:auto;min-height:72px;padding:6px 8px;line-height:1.5;resize:vertical}
.inkwell-filters .inkwell-control{flex:1 1 92px;min-width:84px;height:30px;min-height:30px;font-size:12px}
.inkwell-filters .inkwell-control.is-search{flex:2 1 140px;min-width:112px}
.inkwell-tasks-view .inkwell-error,.inkwell-modal-root .inkwell-error,
.inkwell-sync-view .inkwell-error{margin:0;padding:6px 8px;border:1px solid color-mix(in srgb,var(--text-error,#e5484d) 35%,var(--background-modifier-border));border-radius:var(--radius-s,6px);background:color-mix(in srgb,var(--text-error,#e5484d) 8%,transparent);color:var(--text-error,#e5484d);font-size:12px;line-height:1.5;white-space:pre-wrap;box-shadow:none}

.inkwell-task-body{display:flex;flex-direction:column;gap:0}
.inkwell-group-head{display:flex;align-items:center;gap:6px;margin:12px 0 2px;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--text-muted)}
.inkwell-group-head:first-child{margin-top:0}
.inkwell-group-head::before,.inkwell-group-head::after{display:none}
.inkwell-group-head.is-overdue{color:var(--text-error,#e5484d)}

.inkwell-task-row{
  position:relative;
  display:flex;
  align-items:flex-start;
  gap:8px;
  padding:8px 2px;
  margin:0;
  border:0;
  border-top:1px solid var(--background-modifier-border);
  border-radius:0;
  background:transparent;
  box-shadow:none;
  transition:background-color .12s ease;
}
.inkwell-group-head+.inkwell-task-row{border-top:0}
.inkwell-task-row:hover{background:var(--background-modifier-hover);transform:none;box-shadow:none;border-color:var(--background-modifier-border)}
.inkwell-task-row.is-done{opacity:.65;background:transparent}
.inkwell-task-row.is-overdue::before,.inkwell-task-row.is-priority-3::before,.inkwell-task-row.is-priority-2::before{content:'';position:absolute;left:0;top:9px;bottom:9px;width:2px;border-radius:1px;background:var(--text-error,#e5484d)}
.inkwell-task-row.is-priority-2::before{background:var(--color-orange,#e08a1e)}
.inkwell-task-row.is-priority-3::before{background:var(--text-error,#e5484d)}

/* task contents */
.inkwell-task-main{flex:1;min-width:0}
.inkwell-task-title{font-size:13px;font-weight:500;line-height:1.45;color:var(--text-normal);word-break:break-word;cursor:pointer}
.inkwell-task-title:hover{color:var(--interactive-accent)}
.inkwell-task-notes{margin-top:2px;font-size:12px;line-height:1.5;color:var(--text-muted);word-break:break-word}
.inkwell-task-meta{display:flex;flex-wrap:wrap;align-items:center;gap:3px 8px;margin-top:4px;font-size:11px;color:var(--text-faint);line-height:1.5}
.inkwell-due{font-size:11px;font-weight:500;line-height:1.5;color:var(--text-muted)}
.inkwell-due.is-overdue{color:var(--text-error,#e5484d)}
.inkwell-due.is-today{color:var(--interactive-accent)}
.inkwell-prio{font-size:11px;font-weight:500;background:transparent;padding:0;border-radius:0;color:var(--text-muted)}
.inkwell-prio.is-high{color:var(--text-error,#e5484d)}
.inkwell-prio.is-mid{color:var(--color-orange,#b36b0a)}
.inkwell-mode-chip{font-size:11px;font-weight:400;line-height:1.5;padding:0;border:0;border-radius:0;background:transparent;color:var(--text-muted);white-space:nowrap}
.inkwell-mode-chip.is-review{color:var(--color-purple,#8b5cf6)}
.inkwell-task-tag{padding:0 4px;border-radius:3px;font-size:11px;font-weight:400;line-height:1.5;white-space:nowrap;border:0}
.inkwell-task-list{font-size:11px;color:var(--text-faint)}
.inkwell-task-list::before{content:'· ';opacity:.6}
.inkwell-subtask-count{font-size:11px;color:var(--text-faint);font-variant-numeric:tabular-nums}

/* simple flat check square */
.inkwell-tasks-view .inkwell-check{
  -webkit-appearance:none;
  appearance:none;
  flex:none;
  width:18px;
  height:18px;
  margin-top:2px;
  padding:0;
  border-radius:4px;
  border:1.5px solid var(--text-faint);
  background:transparent;
  color:transparent;
  font-size:11px;
  line-height:1;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  box-shadow:none;
  cursor:pointer;
  transition:background-color .12s ease,border-color .12s ease;
}
.inkwell-tasks-view .inkwell-check:hover{border-color:var(--interactive-accent);transform:none}
.inkwell-tasks-view .inkwell-check:active{transform:none}
.inkwell-tasks-view .inkwell-check.is-done{border-color:var(--interactive-accent);background:var(--interactive-accent);color:var(--text-on-accent,#fff);font-weight:500;box-shadow:none}
.inkwell-tasks-view .inkwell-check-sm{width:16px;height:16px;font-size:10px;margin-top:1px}
.inkwell-review-box{display:flex;gap:4px;flex:none;align-items:center}
.inkwell-tasks-view .inkwell-review-btn{
  -webkit-appearance:none;
  appearance:none;
  min-height:24px;
  padding:2px 7px;
  border-radius:var(--radius-s,6px);
  font-size:11px;
  font-weight:500;
  line-height:1.3;
  border:1px solid var(--background-modifier-border);
  background:transparent;
  box-shadow:none;
  cursor:pointer;
  text-shadow:none;
}
.inkwell-tasks-view .inkwell-review-btn:hover{background:var(--background-modifier-hover);filter:none;transform:none}
.inkwell-review-btn.is-remember{color:var(--color-green,#2da44e);border-color:color-mix(in srgb,var(--color-green,#2da44e) 32%,var(--background-modifier-border))}
.inkwell-review-btn.is-forgot{color:var(--text-error,#e5484d);border-color:color-mix(in srgb,var(--text-error,#e5484d) 30%,var(--background-modifier-border))}
.inkwell-row-actions{flex:none;display:flex;align-items:center;gap:2px}
.inkwell-trash-row{display:flex;align-items:center;gap:8px;padding:8px 2px;margin:0;border:0;border-top:1px solid var(--background-modifier-border);border-radius:0;background:transparent;box-shadow:none}
.inkwell-trash-title{font-size:13px;font-weight:400;word-break:break-word;color:var(--text-muted)}
.inkwell-trash-meta{font-size:11px;color:var(--text-faint);margin-top:1px}
.inkwell-panel-footer{margin-top:4px;padding:8px 2px 0;border-top:1px solid var(--background-modifier-border);font-size:11px;color:var(--text-faint);line-height:1.5;text-align:left}
`;
