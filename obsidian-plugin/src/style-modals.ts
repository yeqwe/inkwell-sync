export const CSS_MODALS = `
/* ============ modals (native flat) ============ */
.inkwell-modal-root{
  width:100%;
  max-width:560px;
  min-width:min(420px,90vw);
  max-height:80vh;
  overflow:auto;
  padding:0;
  font-family:var(--font-interface,inherit);
  font-size:13px;
  line-height:1.5;
  color:var(--text-normal);
}
.inkwell-modal-head{display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--background-modifier-border)}
.inkwell-modal-head-text{min-width:0;flex:1}
.inkwell-modal-title{margin:0;font-size:17px;font-weight:600;letter-spacing:0;line-height:1.3;color:var(--text-normal);word-break:break-word;text-shadow:none}
.inkwell-modal-sub{font-size:12px;color:var(--text-muted);line-height:1.5;margin-top:2px;word-break:break-word}
.inkwell-modal-root h2:not(.inkwell-modal-title){font-size:17px;font-weight:600;letter-spacing:0;line-height:1.3;margin:0 0 10px;color:var(--text-normal)}
.inkwell-version-body{margin-top:0}
.inkwell-version-modal .inkwell-vtl-message{font-size:13px}
.inkwell-version-modal .inkwell-vtl-preview{font-size:11px;padding:6px 8px;margin-top:6px}
.inkwell-modal-root .inkwell-vtl-pv-text{-webkit-line-clamp:3}

/* form building blocks */
.inkwell-form-section{border:0;border-radius:0;padding:0;margin:0 0 14px;background:transparent;box-shadow:none}
.inkwell-form-section-title{display:flex;align-items:center;gap:6px;margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--text-muted)}
.inkwell-form-section-title::before{display:none}
.inkwell-field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.inkwell-field-label{font-size:12px;font-weight:500;letter-spacing:0;color:var(--text-muted);line-height:1.4}
.inkwell-field-hint{font-size:11px;line-height:1.5;color:var(--text-faint)}
.inkwell-date-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.inkwell-date-row .inkwell-input{flex:1 1 140px;min-width:110px}
.inkwell-date-row .inkwell-input.is-time{flex:0 1 104px;min-width:90px;width:104px}
.inkwell-quick-btn{flex:none}
.inkwell-two-col{display:flex;gap:10px;flex-wrap:wrap}
.inkwell-two-col>div{flex:1 1 150px;min-width:130px}
.inkwell-tag-box{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;align-items:center}
.inkwell-modal-root .inkwell-tag-pill{
  -webkit-appearance:none;
  appearance:none;
  min-height:24px;
  padding:2px 8px;
  border-radius:var(--radius-s,6px);
  border:1px solid var(--background-modifier-border);
  background:transparent;
  color:var(--text-muted);
  font-size:11px;
  font-weight:400;
  line-height:1.4;
  cursor:pointer;
  box-shadow:none;
  text-shadow:none;
}
.inkwell-modal-root .inkwell-tag-pill:hover{background:var(--background-modifier-hover);color:var(--text-normal);transform:none;filter:none}
.inkwell-modal-root .inkwell-tag-pill:active{transform:none;box-shadow:none}
.inkwell-rule-wrap{margin:0}
.inkwell-rule-row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.inkwell-rule-row.is-subtle{align-items:center;font-size:12px;color:var(--text-muted);margin-bottom:2px}
.inkwell-rule-preset{flex:1 1 150px;min-width:120px;width:auto}
.inkwell-rule-input{flex:2 1 200px;min-width:160px;width:auto}
.inkwell-rule-from{flex:0 1 150px;width:auto;min-width:120px}
.inkwell-review-hint{margin:0 0 10px}
.inkwell-link-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.inkwell-link-text{flex:1 1 130px;min-width:100px;font-size:12px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inkwell-subtask-box{padding:0 0 10px}
.inkwell-subtask-head{margin-bottom:6px}
.inkwell-subtask-list{display:flex;flex-direction:column;gap:0;margin-bottom:8px}
.inkwell-subtask-row{display:flex;align-items:center;gap:6px;padding:5px 2px;border:0;border-top:1px solid var(--background-modifier-border);border-radius:0;background:transparent;box-shadow:none;font-size:12px}
.inkwell-subtask-row:first-child{border-top:0}
.inkwell-subtask-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-normal);font-weight:400}
.inkwell-subtask-title.is-done{text-decoration:line-through;color:var(--text-faint);font-weight:400}
.inkwell-subtask-add{display:flex;gap:6px}
.inkwell-subtask-add .inkwell-input{flex:1;min-width:0}
.inkwell-modal-footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:10px;border-top:1px solid var(--background-modifier-border)}
.inkwell-modal-status{flex:1 1 auto;min-width:80px;font-size:12px;line-height:1.5;color:var(--text-faint)}

/* simple flat toggle */
.inkwell-switch-row{display:flex;align-items:center;gap:10px;padding:2px 0 6px}
.inkwell-switch-text{flex:1;min-width:0}
.inkwell-switch-title{font-size:13px;font-weight:500;color:var(--text-normal)}
.inkwell-switch-desc{font-size:12px;color:var(--text-muted);line-height:1.5;margin-top:1px}
.inkwell-switch{position:relative;flex:none;width:38px;height:22px;display:inline-block;cursor:pointer}
.inkwell-switch-input{position:absolute;opacity:0;width:100%;height:100%;margin:0;z-index:2;cursor:pointer}
.inkwell-switch-track{position:absolute;inset:0;border-radius:11px;background:var(--background-modifier-border);border:0;box-shadow:none;transition:background-color .15s ease}
.inkwell-switch-knob{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--background-primary);box-shadow:none;transition:transform .15s ease}
.inkwell-switch-input:checked~.inkwell-switch-track{background:var(--interactive-accent);box-shadow:none}
.inkwell-switch-input:checked~.inkwell-switch-knob{transform:translateX(16px)}

/* fallback form controls inside modals */
.inkwell-modal-root input[type=text],.inkwell-modal-root input[type=date],.inkwell-modal-root input[type=time],.inkwell-modal-root input[type=number],.inkwell-modal-root textarea{
  border-radius:var(--radius-s,6px);
  border:1px solid var(--background-modifier-border);
  background:var(--background-primary);
  color:var(--text-normal);
  padding:6px 8px;
  font-size:13px;
  box-shadow:none;
  font-family:inherit;
}
.inkwell-modal-root input:focus,.inkwell-modal-root select:focus,.inkwell-modal-root textarea:focus{border-color:var(--interactive-accent);outline:none;box-shadow:0 0 0 1px var(--interactive-accent)}
.inkwell-modal-root .setting-item{border:0;border-top:1px solid var(--background-modifier-border);padding:8px 0;margin:0;background:transparent}
.inkwell-modal-root .setting-item-name{font-size:13px;font-weight:500;color:var(--text-normal)}
.inkwell-modal-root .setting-item-description{font-size:12px;color:var(--text-muted);line-height:1.5}
.inkwell-modal-root button:not(.inkwell-btn){
  -webkit-appearance:none;
  appearance:none;
  min-height:30px;
  padding:4px 10px;
  border-radius:var(--radius-s,6px);
  border:1px solid var(--background-modifier-border);
  background:var(--background-secondary);
  color:var(--text-normal);
  font-size:12px;
  font-weight:500;
  line-height:1.3;
  box-shadow:none;
  cursor:pointer;
  transition:background-color .12s ease;
}
.inkwell-modal-root button:not(.inkwell-btn):hover:not(:disabled){background:var(--background-modifier-hover);transform:none;filter:none}
.inkwell-modal-root button:not(.inkwell-btn):active:not(:disabled){transform:none;box-shadow:none}
.inkwell-modal-root button.mod-cta:not(.inkwell-btn){border-color:var(--interactive-accent);background:var(--interactive-accent);color:var(--text-on-accent,#fff);font-weight:500}
.inkwell-modal-root button:disabled{opacity:.5;cursor:default}

/* ============ diff modal ============ */
.inkwell-diff-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:0 0 10px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.inkwell-diff-picker{display:flex;flex-direction:column;gap:3px;flex:1 1 180px;min-width:140px}
.inkwell-diff-picker-label{font-size:11px;font-weight:400;letter-spacing:0;text-transform:none;color:var(--text-faint);padding:0}
.inkwell-diff-picker select{width:100%;height:32px;border-radius:var(--radius-s,6px);border:1px solid var(--background-modifier-border);background:var(--background-primary);color:var(--text-normal);font-size:12px;padding:0 8px;box-shadow:none;font-family:inherit}
.inkwell-diff-arrow{flex:none;align-self:center;margin-top:14px;font-size:14px;color:var(--text-faint)}
.inkwell-diff-toolbar .inkwell-btn{align-self:flex-end;flex:none}
.inkwell-diff-summary{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;font-size:12px;color:var(--text-muted);min-height:22px}
.inkwell-diff-route{font-weight:500;color:var(--text-normal);font-variant-numeric:tabular-nums}
.inkwell-diff-stat{display:inline-flex;align-items:center;padding:0;border-radius:0;font-size:12px;font-weight:500;line-height:1.5;font-variant-numeric:tabular-nums;border:0;background:transparent}
.inkwell-diff-stat.is-add{color:var(--color-green,#2da44e)}
.inkwell-diff-stat.is-del{color:var(--text-error,#e5484d)}
.inkwell-diff-note{font-size:11px;color:var(--text-muted)}
.inkwell-diff-box{
  max-height:54vh;
  overflow:auto;
  border:1px solid var(--background-modifier-border);
  border-radius:var(--radius-s,6px);
  background:var(--background-secondary);
  padding:6px 0;
  box-shadow:none;
  font-family:var(--font-monospace,ui-monospace,Consolas,monospace);
  font-size:11px;
  line-height:1.6;
}
.inkwell-diff-line{display:flex;gap:7px;align-items:flex-start;padding:0 10px 0 6px;border-left:3px solid transparent}
.inkwell-diff-sign{flex:none;width:10px;text-align:center;font-weight:500;opacity:.9;user-select:none}
.inkwell-diff-text{flex:1;min-width:0;white-space:pre-wrap;word-break:break-word}
.inkwell-diff-line.is-add{background:color-mix(in srgb,var(--color-green,#2da44e) 14%,transparent);border-left-color:var(--color-green,#2da44e);color:var(--text-normal)}
.inkwell-diff-line.is-del{background:color-mix(in srgb,var(--text-error,#e5484d) 12%,transparent);border-left-color:var(--text-error,#e5484d);color:var(--text-normal)}
.inkwell-diff-line.is-same{color:var(--text-faint)}
.inkwell-diff-more{padding:5px 10px 1px;color:var(--text-faint);font-size:11px}
.inkwell-diff-empty{padding:12px 10px;text-align:center;color:var(--text-faint);font-size:12px;font-family:var(--font-interface,inherit)}
`;
