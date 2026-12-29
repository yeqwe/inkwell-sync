export const CSS_BASE = `
@keyframes inkwell-sync-rotate{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes inkwell-sync-pulse{0%,100%{opacity:.45}50%{opacity:1}}
.inkwell-sync-spinning .inkwell-sync-glyph::before{animation:inkwell-sync-rotate 1s linear infinite}
.inkwell-sync-pulse{animation:inkwell-sync-pulse 1.2s ease-in-out infinite}
.inkwell-statusbar{font-variant-numeric:tabular-nums}

/* Obsidian-native design tokens: flat surfaces, hairline borders, host theme colors only */
.inkwell-sync-view,.inkwell-tasks-view,.inkwell-modal-root,.inkwell-settings-tab{
  --iw-border:var(--background-modifier-border);
  --iw-muted:var(--text-muted);
  --iw-faint:var(--text-faint);
  font-family:var(--font-interface,inherit);
  font-size:13px;
  line-height:1.5;
  color:var(--text-normal);
}

/* ============ view shell ============ */
.inkwell-sync-view,.inkwell-tasks-view{
  display:flex;
  flex-direction:column;
  gap:12px;
  padding:12px 14px 32px;
  background:transparent;
}
.inkwell-sync-view>*,.inkwell-tasks-view>*{flex:0 0 auto;min-height:0}
.inkwell-sync-view *,.inkwell-tasks-view *,.inkwell-modal-root *{box-sizing:border-box}
.inkwell-sync-view button,.inkwell-tasks-view button,.inkwell-modal-root button{font-family:inherit}
.inkwell-sync-view button:focus-visible,.inkwell-tasks-view button:focus-visible,.inkwell-modal-root button:focus-visible,.inkwell-sync-view input:focus-visible,.inkwell-tasks-view input:focus-visible{outline:2px solid var(--interactive-accent);outline-offset:2px}

/* ============ compact header ============ */
.inkwell-header{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;min-width:0}
.inkwell-tasks-header{display:flex;flex-direction:column;gap:4px}
.inkwell-head-text{min-width:0;flex:1;display:flex;flex-direction:column;gap:5px}
.inkwell-title{font-size:15px;font-weight:600;line-height:1.3;color:var(--text-normal);word-break:break-word}
.inkwell-header-actions{flex:none;display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:flex-end}
.inkwell-status-row{display:flex;align-items:center;gap:6px;min-width:0}
.inkwell-status-pill{font-size:12px;line-height:1.4;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0;border:0;background:transparent}
.inkwell-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--text-faint)}
.inkwell-dot.is-ok{background:var(--text-success,#3fb950)}
.inkwell-dot.is-error{background:var(--text-error,#e5484d)}
.inkwell-dot.is-syncing{background:var(--interactive-accent)}
.inkwell-dot.is-idle{background:var(--text-faint)}
.inkwell-status-line{font-size:12px;line-height:1.5;color:var(--text-muted);margin-top:-4px;word-break:break-word;white-space:pre-wrap}
.inkwell-status-line.is-error{color:var(--text-error,#e5484d)}

/* meta summary as one quiet line */
.inkwell-meta{display:flex;flex-direction:column;gap:5px;min-width:0;margin-top:-4px}
.inkwell-meta-stats{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;min-width:0}
.inkwell-stat{display:inline-flex;align-items:baseline;gap:5px;min-width:0;padding:0;border:0;border-radius:0;background:transparent}
.inkwell-stat-value{font-size:13px;font-weight:600;line-height:1.3;color:var(--text-normal);font-variant-numeric:tabular-nums}
.inkwell-stat.is-warn .inkwell-stat-value{color:var(--text-error,#e5484d)}
.inkwell-stat-label{font-size:12px;font-weight:400;line-height:1.4;color:var(--text-muted);white-space:nowrap}
.inkwell-meta-note{font-size:12px;line-height:1.5;color:var(--text-faint);word-break:break-word}

/* progress */
.inkwell-progress{margin:0}
.inkwell-progress-label{display:flex;justify-content:space-between;align-items:center;gap:4px 8px;flex-wrap:wrap;margin-bottom:5px;font-size:12px;font-weight:400;color:var(--text-muted);line-height:1.4}
.inkwell-progress-phase{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.inkwell-progress-pct{flex:none;color:var(--text-muted);font-variant-numeric:tabular-nums}
.inkwell-progress-detail{flex-basis:100%;order:3;color:var(--text-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inkwell-progress-track{position:relative;height:4px;border-radius:4px;overflow:hidden;background:var(--background-modifier-border)}
.inkwell-progress-bar{height:100%;width:0%;border-radius:4px;background:var(--interactive-accent);transition:width .15s ease}

/* ============ flat native-like buttons ============ */
.inkwell-sync-view .inkwell-btn,.inkwell-tasks-view .inkwell-btn,.inkwell-modal-root .inkwell-btn{
  -webkit-appearance:none;
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:4px;
  width:auto;
  min-height:30px;
  height:auto;
  padding:4px 10px;
  border:1px solid var(--background-modifier-border);
  border-radius:var(--radius-s,6px);
  background:var(--background-secondary);
  color:var(--text-normal);
  font-size:12px;
  font-weight:500;
  line-height:1.3;
  letter-spacing:0;
  text-decoration:none;
  white-space:nowrap;
  cursor:pointer;
  box-shadow:none;
  text-shadow:none;
  overflow:visible;
  transition:background-color .12s ease,border-color .12s ease,color .12s ease;
}
.inkwell-sync-view .inkwell-btn::after,.inkwell-tasks-view .inkwell-btn::after,.inkwell-modal-root .inkwell-btn::after{display:none}
.inkwell-sync-view .inkwell-btn:hover:not(:disabled),.inkwell-tasks-view .inkwell-btn:hover:not(:disabled),.inkwell-modal-root .inkwell-btn:hover:not(:disabled){background:var(--background-modifier-hover);color:var(--text-normal);transform:none;filter:none;box-shadow:none}
.inkwell-sync-view .inkwell-btn:active:not(:disabled),.inkwell-tasks-view .inkwell-btn:active:not(:disabled),.inkwell-modal-root .inkwell-btn:active:not(:disabled){background:var(--background-modifier-active-hover,var(--background-modifier-hover));transform:none;box-shadow:none}
.inkwell-sync-view .inkwell-btn:disabled,.inkwell-tasks-view .inkwell-btn:disabled,.inkwell-modal-root .inkwell-btn:disabled{opacity:.5;cursor:default;filter:none}
.inkwell-sync-view .inkwell-btn.inkwell-btn-primary,.inkwell-tasks-view .inkwell-btn.inkwell-btn-primary,.inkwell-modal-root .inkwell-btn.inkwell-btn-primary{background:var(--interactive-accent);border-color:var(--interactive-accent);color:var(--text-on-accent,#fff);font-weight:500}
.inkwell-sync-view .inkwell-btn.inkwell-btn-primary:hover:not(:disabled),.inkwell-tasks-view .inkwell-btn.inkwell-btn-primary:hover:not(:disabled),.inkwell-modal-root .inkwell-btn.inkwell-btn-primary:hover:not(:disabled){background:var(--interactive-accent-hover,var(--interactive-accent));border-color:var(--interactive-accent-hover,var(--interactive-accent));color:var(--text-on-accent,#fff);filter:none}
.inkwell-sync-view .inkwell-btn.inkwell-btn-soft,.inkwell-tasks-view .inkwell-btn.inkwell-btn-soft,.inkwell-modal-root .inkwell-btn.inkwell-btn-soft{background:color-mix(in srgb,var(--interactive-accent) 10%,transparent);border-color:color-mix(in srgb,var(--interactive-accent) 28%,var(--background-modifier-border));color:var(--text-normal)}
.inkwell-sync-view .inkwell-btn.inkwell-btn-ghost,.inkwell-tasks-view .inkwell-btn.inkwell-btn-ghost,.inkwell-modal-root .inkwell-btn.inkwell-btn-ghost{background:transparent;border-color:transparent;color:var(--text-muted)}
.inkwell-sync-view .inkwell-btn.inkwell-btn-ghost:hover:not(:disabled),.inkwell-tasks-view .inkwell-btn.inkwell-btn-ghost:hover:not(:disabled),.inkwell-modal-root .inkwell-btn.inkwell-btn-ghost:hover:not(:disabled){background:var(--background-modifier-hover);color:var(--text-normal)}
.inkwell-sync-view .inkwell-btn.inkwell-btn-danger,.inkwell-tasks-view .inkwell-btn.inkwell-btn-danger,.inkwell-modal-root .inkwell-btn.inkwell-btn-danger{color:var(--text-error,#e5484d);border-color:color-mix(in srgb,var(--text-error,#e5484d) 30%,var(--background-modifier-border));background:transparent}
.inkwell-sync-view .inkwell-btn.inkwell-btn-xs,.inkwell-tasks-view .inkwell-btn.inkwell-btn-xs,.inkwell-modal-root .inkwell-btn.inkwell-btn-xs{min-height:26px;padding:2px 8px;font-size:12px}
.inkwell-sync-view .inkwell-btn.inkwell-btn-sm,.inkwell-tasks-view .inkwell-btn.inkwell-btn-sm,.inkwell-modal-root .inkwell-btn.inkwell-btn-sm{min-height:28px;padding:3px 10px;font-size:12px}
.inkwell-sync-glyph::before{content:'\\21BB';font-size:12px;line-height:1;display:inline-block}

/* ============ sections ============ */
.inkwell-card.inkwell-section{padding:12px 0 0;margin:0;border:0;border-top:1px solid var(--background-modifier-border);border-radius:0;background:transparent;box-shadow:none}
.inkwell-section-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;min-height:22px}
.inkwell-section-title{display:flex;align-items:center;gap:6px;flex:1;min-width:0;font-size:13px;font-weight:600;letter-spacing:0;color:var(--text-normal);line-height:1.35;word-break:break-word}
.inkwell-section-title::before{display:none}
.inkwell-section-hint{flex:none;font-size:11px;font-weight:400;color:var(--text-faint);padding:0;border:0;background:transparent;white-space:nowrap}
.inkwell-section-actions{display:flex;gap:2px;align-items:center;flex:none;margin-left:auto}

/* ============ recent files and sync log ============ */
.inkwell-recent-list,.inkwell-log-list{display:flex;flex-direction:column;gap:0}
.inkwell-recent-file{
  -webkit-appearance:none;
  appearance:none;
  display:flex;
  align-items:center;
  gap:8px;
  width:100%;
  height:auto;
  min-height:32px;
  padding:6px 4px;
  border:0;
  border-radius:var(--radius-s,6px);
  background:transparent;
  color:var(--text-normal);
  font-size:12px;
  font-weight:400;
  line-height:1.4;
  text-align:left;
  cursor:pointer;
  box-shadow:none;
  transition:background-color .12s ease;
}
.inkwell-recent-file:hover{background:var(--background-modifier-hover);transform:none;box-shadow:none}
.inkwell-recent-file::after{content:'›';flex:none;font-size:14px;line-height:1;color:var(--text-faint);margin-left:2px;font-weight:400}
.inkwell-recent-badge{flex:none;max-width:112px;padding:1px 6px;border-radius:4px;font-size:11px;font-weight:500;line-height:1.5;letter-spacing:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:var(--background-secondary);color:var(--text-muted);box-shadow:none}
.inkwell-badge-add{background:color-mix(in srgb,var(--color-green,#2da44e) 14%,transparent);color:var(--color-green,#2da44e)}
.inkwell-badge-update{background:color-mix(in srgb,var(--interactive-accent) 14%,transparent);color:var(--interactive-accent)}
.inkwell-badge-del{background:color-mix(in srgb,var(--text-error,#e5484d) 14%,transparent);color:var(--text-error,#e5484d)}
.inkwell-badge-conflict{background:color-mix(in srgb,var(--color-orange,#e08a1e) 16%,transparent);color:var(--color-orange,#b36b0a)}
.inkwell-badge-merge{background:color-mix(in srgb,var(--color-purple,#8b5cf6) 16%,transparent);color:var(--color-purple,#8b5cf6)}
.inkwell-recent-path{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--text-normal)}
.inkwell-recent-time{flex:none;font-size:11px;color:var(--text-faint);font-variant-numeric:tabular-nums}
.inkwell-log-row{padding:7px 2px;border-top:1px solid var(--background-modifier-border);border-radius:0;background:transparent;box-shadow:none;font-size:12px;line-height:1.5;color:var(--text-muted)}
.inkwell-log-row:first-child{border-top:0}
.inkwell-log-row.is-fail{color:var(--text-error,#e5484d)}
.inkwell-log-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.inkwell-log-icon{flex:none;width:16px;height:16px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:500;line-height:1;color:var(--text-success,#3fb950);background:transparent;box-shadow:none}
.inkwell-log-row.is-fail .inkwell-log-icon{color:var(--text-error,#e5484d)}
.inkwell-log-time{color:var(--text-faint);font-variant-numeric:tabular-nums;font-size:11px}
.inkwell-log-trigger{padding:0 4px;border-radius:3px;background:var(--background-secondary);color:var(--text-muted);font-size:11px;font-weight:500;border:0}
.inkwell-log-row.is-fail .inkwell-log-trigger{color:var(--text-error,#e5484d);background:color-mix(in srgb,var(--text-error,#e5484d) 10%,transparent)}
.inkwell-log-parts{color:var(--text-muted);font-weight:400}
.inkwell-log-fail{color:var(--text-error,#e5484d);font-weight:500}
.inkwell-log-ms{margin-left:auto;color:var(--text-faint);font-size:11px;font-variant-numeric:tabular-nums}
.inkwell-log-error{margin-top:4px;padding:0;border-radius:0;background:transparent;color:var(--text-error,#e5484d);word-break:break-word;font-size:12px;line-height:1.5}

/* empty states */
.inkwell-empty{padding:12px 4px;border:0;border-radius:0;background:transparent;text-align:center;font-size:12px;color:var(--text-faint);line-height:1.5}
.inkwell-empty-loading{animation:inkwell-sync-pulse 1.2s ease-in-out infinite}

/* ============ version timeline (flat list + light rail) ============ */
.inkwell-version-list{display:flex;flex-direction:column;gap:2px}
.inkwell-vtl{display:flex;flex-direction:column;gap:0;position:relative}
.inkwell-vtl-item{position:relative;display:flex;align-items:stretch;gap:9px;padding:8px 0;border-top:1px solid var(--background-modifier-border)}
.inkwell-vtl-item:first-child{border-top:0;padding-top:2px}
.inkwell-vtl-rail{position:relative;flex:none;width:12px;display:flex;justify-content:center}
.inkwell-vtl-rail::before{content:'';position:absolute;top:14px;bottom:-12px;left:50%;width:1px;margin-left:-.5px;background:var(--background-modifier-border)}
.inkwell-vtl-item:last-child .inkwell-vtl-rail::before{display:none}
.inkwell-vtl-node{position:relative;z-index:1;margin-top:5px;flex:none;width:8px;height:8px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--background-primary);border:1.5px solid var(--text-faint);box-shadow:none}
.inkwell-vtl-item.is-current .inkwell-vtl-node{background:var(--interactive-accent);border-color:var(--interactive-accent)}
.inkwell-vtl-item.is-pinned .inkwell-vtl-node{width:12px;height:12px;margin-top:3px;background:var(--color-yellow,#d9a441);border-color:var(--color-yellow,#d9a441)}
.inkwell-vtl-node-star{font-size:9px;line-height:1;color:var(--text-on-accent,#fff)}
.inkwell-vtl-card{position:relative;flex:1;min-width:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.inkwell-vtl-top{display:flex;align-items:center;gap:6px;justify-content:space-between;flex-wrap:wrap}
.inkwell-vtl-heading{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.inkwell-vtl-version{display:inline-flex;align-items:center;height:20px;padding:0 4px;border-radius:4px;font-size:12px;font-weight:600;letter-spacing:0;color:var(--text-normal);background:var(--background-secondary);font-variant-numeric:tabular-nums;box-shadow:none}
.inkwell-vtl-author{font-size:11px;font-weight:400;color:var(--text-muted);padding:0;border:0;background:transparent;white-space:nowrap}
.inkwell-vtl-badge{font-size:11px;font-weight:500;letter-spacing:0;padding:0 4px;border-radius:3px;line-height:1.5;white-space:nowrap;border:0;background:var(--background-secondary);color:var(--text-muted)}
.inkwell-vtl-badge.is-current{background:color-mix(in srgb,var(--interactive-accent) 14%,transparent);color:var(--interactive-accent)}
.inkwell-vtl-badge.is-latest{background:color-mix(in srgb,var(--color-green,#2da44e) 14%,transparent);color:var(--color-green,#2da44e)}
.inkwell-vtl-badge.is-pinned{background:color-mix(in srgb,var(--color-yellow,#d9a441) 20%,transparent);color:var(--color-yellow,#a5730a)}
.inkwell-vtl-badge.is-named{background:color-mix(in srgb,var(--color-purple,#8b5cf6) 14%,transparent);color:var(--color-purple,#8b5cf6)}
.inkwell-vtl-time{flex:none;font-size:11px;color:var(--text-faint);font-variant-numeric:tabular-nums;white-space:nowrap}
.inkwell-vtl-message{margin-top:4px;font-size:13px;font-weight:500;line-height:1.45;color:var(--text-normal);word-break:break-word}
.inkwell-vtl-message.is-generic{font-weight:400;color:var(--text-muted)}
.inkwell-vtl-change{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:4px;font-size:11px;line-height:1.4;color:var(--text-muted)}
.inkwell-vtl-delta{font-weight:500;font-variant-numeric:tabular-nums;font-size:11px;padding:0;border-radius:3px}
.inkwell-vtl-delta.is-add{color:var(--color-green,#2da44e);background:transparent}
.inkwell-vtl-delta.is-del{color:var(--text-error,#e5484d);background:transparent}
.inkwell-vtl-unit{color:var(--text-faint);margin-right:2px}
.inkwell-vtl-size{font-size:11px;font-weight:400;color:var(--text-faint);padding:0;border:0;background:transparent;font-variant-numeric:tabular-nums}
.inkwell-vtl-vs{font-size:11px;color:var(--text-faint);margin-left:auto;white-space:nowrap;font-variant-numeric:tabular-nums}
.inkwell-vtl-statchip{font-size:11px;font-weight:400;padding:0;border-radius:0;line-height:1.5;background:transparent;border:0;color:var(--text-muted)}
.inkwell-vtl-preview{margin-top:6px;display:flex;flex-direction:column;gap:2px;padding:6px 8px;border-radius:var(--radius-s,6px);background:var(--background-secondary);border:0;box-shadow:none;font-family:var(--font-monospace,ui-monospace,Consolas,monospace);font-size:11px;line-height:1.5}
.inkwell-vtl-preview.is-clickable{cursor:pointer;transition:background-color .12s ease}
.inkwell-vtl-preview.is-clickable:hover{background:var(--background-modifier-hover);filter:none}
.inkwell-vtl-pv{display:flex;gap:6px;align-items:flex-start;padding:0 2px;border-radius:2px;min-width:0}
.inkwell-vtl-pv.is-add{background:transparent;color:var(--color-green,#2da44e)}
.inkwell-vtl-pv.is-del{background:transparent;color:var(--text-error,#e5484d)}
.inkwell-vtl-pv-sign{flex:none;font-weight:500;width:8px;text-align:center;opacity:.9}
.inkwell-vtl-pv-text{flex:1;min-width:0;overflow-wrap:anywhere;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5}
.inkwell-vtl-more{font-family:var(--font-interface,inherit);font-size:11px;color:var(--text-faint);padding:3px 2px 0}
.inkwell-vtl-actions{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:6px}
.inkwell-vtl-btn{text-shadow:none}
.inkwell-vtl.is-compact .inkwell-vtl-message{font-size:12px;margin-top:3px}
.inkwell-vtl.is-compact .inkwell-vtl-preview{font-size:11px;padding:5px 7px;margin-top:5px}
.inkwell-vtl.is-compact .inkwell-vtl-actions{margin-top:4px}
.inkwell-ver-more{align-self:flex-start;margin-top:2px}

/* settings tab: keep Obsidian's native Setting rows untouched */
.inkwell-settings-tab{padding-bottom:24px}
.inkwell-settings-status{font-size:12px;line-height:1.5;color:var(--text-muted);margin:0 0 12px;padding:0 2px}
.inkwell-settings-note{margin:12px 0 0;padding:0 2px;border:0;border-radius:0;background:transparent;font-size:12px;line-height:1.6;color:var(--text-faint)}
`;
