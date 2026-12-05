/**
 * How I Work: ProcessStageController.
 * A non-interactive, looping "screen recording" of two design processes inside a
 * fictional product (Aileron). The only interactive element is the tab toggle.
 *
 * Playback safety: every start gets an incrementing runId. Every wait checks it
 * and every pending timeout is cleared on abort, toggle or when scrolled out of
 * view, so rapid toggling can never leave ghost animations behind.
 * Animated properties: transform, opacity, translate/scale, stroke-dashoffset.
 */
(function () {
  'use strict';

  var STALE = { stale: true };
  var CAM = { x: 480, y: 326 };           // visible centre of the canvas (above the bottom dock)
  var FOCUS = '1280px 720px';             // focus-zoom anchor: the Claude composer
  var PER_CHAR = 10;                      // ms per typed character
  var SLOW = 1.12;                        // global pacing: a touch slower so each beat is easier to follow

  var LABELS = [
    ['Tokens & Scope Audit', 'IA to Rapid Screens', 'The Human Override', 'Prototype Handoff'],
    ['Blast-Radius Map', '5-Version Divergence', 'Taste, Synthesis & Manual Craft', 'Flow Integration']
  ];
  var SUMMARY = [
    'Process 1, 0-to-1 Products. Eric reads a scope from his manager, directs Claude and Figma MCP to build a token system and three screens, then manually removes clutter, fixes grid and contrast, hand-crafts a missing tight-connection alert, and hands off the prototype.',
    'Process 2, Feature Integration. Eric maps the blast radius of a new feature in a live flow, has Claude generate five versions, synthesizes the best parts of three, hand-draws a missing baggage assurance strip, and wires the result into the flow.'
  ];

  /* ------------------------------------------------------------ icons */
  var IC = {
    frame: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 1v10M8.5 1v10M1 3.5h10M1 8.5h10" stroke="#444" fill="none"/></svg>',
    comp: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.5L8 2.5L6 4.5L4 2.5zM6 7.5L8 9.5L6 11.5L4 9.5zM2.5 4L4.5 6L2.5 8L0.5 6zM9.5 4L11.5 6L9.5 8L7.5 6z" fill="#9747ff"/></svg>',
    text: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2.5h8M6 2.5v7" stroke="#444" fill="none"/></svg>',
    fig: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="1" width="5" height="4.6" rx="2.3" fill="#f24e1e"/><rect x="8" y="1" width="5" height="4.6" rx="2.3" fill="#ff7262"/><rect x="3" y="5.7" width="5" height="4.6" rx="2.3" fill="#a259ff"/><rect x="8" y="5.7" width="5" height="4.6" rx="2.3" fill="#1abcfe"/><rect x="3" y="10.4" width="5" height="4.6" rx="2.3" fill="#0acf83"/></svg>',
    spark: '<svg class="bob" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><g class="core"><path d="M16 2l2.2 9.8L28 9l-7.4 7 7.4 7-9.8-2.8L16 30l-2.2-9.8L4 23l7.4-7L4 9l9.8 2.8z" fill="#d97757"/></g><circle cx="16" cy="16" r="3" fill="#faf9f5"/></svg>',
    sparkS: '<svg width="16" height="16" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2l2.2 9.8L28 9l-7.4 7 7.4 7-9.8-2.8L16 30l-2.2-9.8L4 23l7.4-7L4 9l9.8 2.8z" fill="#d97757"/></svg>',
    up: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 11V3M3.5 6.5L7 3l3.5 3.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    check: '<svg class="ck" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="6" fill="#1f8a5b"/><path d="M3.2 6.2l1.9 1.9 3.7-3.9" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    side: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="1.5" y="2.5" width="11" height="9" rx="2" stroke="#6b665c" fill="none"/><path d="M5 2.5v9" stroke="#6b665c"/></svg>',
    cur: '<svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true"><path d="M1 1l12 7.5-5.2 1.3L5.6 15.5z" fill="#1e1e1e" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    play: '<svg class="fg-play" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7-4.5z" fill="#444"/></svg>',
    tools: {
      V: '<path d="M4 3l9 4.5-4 1.2-1.6 4z" fill="currentColor"/>',
      F: '<path d="M5 2v12M11 2v12M2 5h12M2 11h12" stroke="currentColor" fill="none"/>',
      R: '<rect x="3" y="3.5" width="10" height="9" rx="1" stroke="currentColor" fill="none" stroke-width="1.4"/>',
      P: '<path d="M8 2l4 6-4 6-4-6z" stroke="currentColor" fill="none" stroke-width="1.3"/>',
      T: '<path d="M3.5 4h9M8 4v9" stroke="currentColor" fill="none" stroke-width="1.5"/>',
      C: '<path d="M3 3h10v7H8l-3 3v-3H3z" stroke="currentColor" fill="none" stroke-width="1.3"/>',
      A: '<path d="M8 2l1.3 3.7L13 7l-3.7 1.3L8 12 6.7 8.3 3 7l3.7-1.3z" fill="currentColor"/>'
    }
  };

  function T(p) { return 'translate3d(' + p.x + 'px,' + p.y + 'px,0)'; }

  /* ------------------------------------------------------ Aileron UI */
  function sb() { return '<div class="al-sb"><b>9:41</b><span class="al-sig"><i></i><i></i><i></i></span></div>'; }
  function routeCard(k, sub) {
    return '<div class="al-route"' + (k ? ' data-k="route"' : '') + '><div class="al-rt"><b>AUS</b><span class="al-line"><i></i></span><b>SFO</b></div>' +
      '<div class="al-rs"><span>7:42 PM</span><span>9:55 PM</span></div><div class="al-chip">' + sub + '</div></div>';
  }
  function leg(title, sub, pct, color, extra) {
    return '<div class="al-leg' + (extra || '') + '"><b>' + title + '</b><span>' + sub + '</span><div class="al-bar"><i style="width:' + pct + '%;background:' + color + '"></i></div></div>';
  }

  var SCR = {
    home1: function () {
      return '<div class="al-scr" style="height:340px">' + sb() +
        '<div class="al-promo" data-k="promo"><span>Upgrade to Aileron Plus</span><small>Lounge access and priority alerts. 50% off.</small></div>' +
        '<div class="al-shift">' + routeCard(true, 'Boarding in 2h 14m') +
        '<div class="al-card al-gaterow"><small>Departure gate</small><span class="al-gate is-muted" data-k="gate">Gate B14</span></div>' +
        '<div class="al-slot" data-k="slot"><div class="al-tight">Tight Connection: 28m</div></div>' +
        '<div class="al-btn">Open boarding pass</div></div></div>';
    },
    time1: function () {
      return '<div class="al-scr" style="height:340px">' + sb() +
        '<div class="al-h">Live connections</div>' +
        leg('AUS to DEN', '1h 58m | On time', 70, '#1f8a5b') +
        leg('Layover in DEN', '32m buffer | 14m walk', 30, '#e08a00', ' off" data-k="layover') +
        leg('DEN to SFO', '2h 20m | On time', 55, '#1f8a5b') + '</div>';
    },
    gate1: function () {
      return '<div class="al-scr" style="height:340px">' + sb() +
        '<div class="al-h">Boarding pass</div><div class="al-card al-pass"><div class="al-big">B14</div><small>Gate</small><div class="al-qr"></div>' +
        '<div class="al-rs"><span>Seat 14A</span><span>Zone 3</span></div></div><span class="al-badge">Boarding</span></div>';
    },
    home2: function () {
      return '<div class="al-scr" style="height:256px">' + sb() + '<div class="al-shift" style="padding-top:4px">' + routeCard(false, 'Gate B14 | On time') + '</div></div>';
    },
    time2: function () {
      return '<div class="al-scr" style="height:256px">' + sb() + '<div class="al-h">Live connections</div>' +
        leg('AUS to DEN', '1h 58m | On time', 70, '#1f8a5b') + leg('Layover in DEN', '48m buffer', 60, '#1f8a5b') + leg('DEN to SFO', '2h 20m | On time', 55, '#1f8a5b') + '</div>';
    },
    gate2: function () {
      return '<div class="al-scr" style="height:256px">' + sb() + '<div class="al-h">Boarding pass</div><div class="al-card al-pass"><div class="al-big">B14</div><small>Gate</small><div class="al-qr" style="width:64px;height:64px"></div></div></div>';
    }
  };

  /* Aileron v1.0 design system board: foundations, components with variants and states, usage rules. */
  function sw(name, hex, ratio, bg) {
    return '<div class="dsx-sw"><b style="background:' + bg + '">Aa</b><span>' + name + '</span><small>' + hex + ' | ' + ratio + '</small></div>';
  }
  function nsw(name, hex, bg) {
    return '<div class="dsx-n"><i style="background:' + bg + '"></i><span>' + name + '</span><small>' + hex + '</small></div>';
  }
  function btn(cls, label) { return '<span class="dsx-btn ' + cls + '">' + label + '</span>'; }
  function dsBoard() {
    var X0 = -150, W = 440, G = 16;
    var head = item('hid', X0, -410, 896, 40, '', '<div class="dsx-head"><span class="dsx-logo"></span><b>Aileron Design System</b><em>v1.0</em><span class="dsx-tags"><i>Foundations</i><i>Components</i><i>Usage</i></span></div>', 'data-k="dsh"');
    var color = '<div class="dsx-p"><div class="dsx-t"><b>Color</b><small>Semantic status tokens. Every text pair passes WCAG AA (4.5:1).</small></div>' +
      '<div class="dsx-row">' + sw('status/on-time', '#1F6E46', '6.2:1', '#1f6e46') + sw('status/tight', '#8A4B00', '6.8:1', '#8a4b00') + sw('status/delayed', '#B3261E', '6.5:1', '#b3261e') + '</div>' +
      '<div class="dsx-row dsx-neutrals">' + nsw('ink', '#14181F', '#14181f') + nsw('surface', '#FFFFFF', '#ffffff') + nsw('canvas', '#EFEDE8', '#efede8') + nsw('line', '#E6E2D8', '#e6e2d8') + '</div></div>';
    var type = '<div class="dsx-p"><div class="dsx-t"><b>Typography</b><small>Inter, two weights. Body never drops below 12.</small></div>' +
      '<div class="dsx-ty"><div class="dsx-aa">Aa</div><div class="dsx-scale">' +
      '<div><span style="font:700 20px/24px Inter,sans-serif">Title</span><small>20 / 24 | Bold</small></div>' +
      '<div><span style="font:400 12px/16px Inter,sans-serif">Body copy for flight details</span><small>12 / 16 | Regular</small></div>' +
      '<div><span style="font:600 8px/12px Inter,sans-serif;letter-spacing:.04em">LABEL</span><small>8 / 12 | Semibold</small></div></div></div></div>';
    var found = '<div class="dsx-p"><div class="dsx-t"><b>Spacing, radius, elevation</b><small>Every gap and corner comes from one scale.</small></div>' +
      '<div class="dsx-sub">Spacing (4 / 8px grid)</div><div class="dsx-spc">' + [4, 8, 12, 16, 24, 32].map(function (n) { return '<div><i style="width:' + n + 'px"></i><span>' + n + '</span></div>'; }).join('') + '</div>' +
      '<div class="dsx-pair"><div><div class="dsx-sub">Radius</div><div class="dsx-rad">' + [['4', 4], ['8', 8], ['12', 12], ['Pill', 16]].map(function (r) { return '<div><i style="border-radius:' + r[1] + 'px"></i><span>' + r[0] + '</span></div>'; }).join('') + '</div></div>' +
      '<div><div class="dsx-sub">Elevation</div><div class="dsx-elv"><div><i style="box-shadow:none;border:1px solid #e6e2d8"></i><span>E0 Flat</span></div><div><i style="box-shadow:0 1px 2px rgba(20,24,31,.12)"></i><span>E1 Card</span></div><div><i style="box-shadow:0 8px 16px rgba(20,24,31,.16)"></i><span>E2 Sheet</span></div></div></div></div></div>';
    var comps = '<div class="dsx-p"><div class="dsx-t"><b>Components</b><small>Variants across the top, states down the side.</small></div>' +
      '<div class="dsx-grid"><span></span><small>Default</small><small>Pressed</small><small>Disabled</small>' +
      '<small>Primary</small>' + btn('is-p', 'Book') + btn('is-p is-pr', 'Book') + btn('is-p is-dis', 'Book') +
      '<small>Secondary</small>' + btn('is-s', 'Details') + btn('is-s is-pr', 'Details') + btn('is-s is-dis', 'Details') +
      '<small>Ghost</small>' + btn('is-g', 'Skip') + btn('is-g is-pr', 'Skip') + btn('is-g is-dis', 'Skip') + '</div>' +
      '<div class="dsx-badges"><small>Status badge</small><span class="dsx-b" style="background:#1f6e46">On Time</span><span class="dsx-b" style="background:#8a4b00">Tight</span><span class="dsx-b" style="background:#b3261e">Delayed</span></div></div>';
    var usage = '<div class="dsx-use"><div><b class="ok">Do</b><span>Use status color only for flight state, always with a text label.</span></div>' +
      '<div><b class="ok">Do</b><span>Build every gap from the 4 / 8px scale. Touch targets stay 44px.</span></div>' +
      '<div><b class="no">Don\'t</b><span>Rely on color alone, or set text below 4.5:1 contrast.</span></div></div>';
    return head +
      item('hid', X0, -362, W, 190, '01 / Color', '<div class="fg-frame dsx-f" style="height:190px">' + color + '</div>', 'data-k="ds0"') +
      item('hid', X0 + W + G, -362, W, 190, '02 / Typography', '<div class="fg-frame dsx-f" style="height:190px">' + type + '</div>', 'data-k="ds1"') +
      item('hid', X0, -148, W, 228, '03 / Foundations', '<div class="fg-frame dsx-f" style="height:228px">' + found + '</div>', 'data-k="ds2"') +
      item('hid', X0 + W + G, -148, W, 228, '04 / Components', '<div class="fg-frame dsx-f is-comp" style="height:228px">' + comps + '</div>', 'data-k="ds3"') +
      item('hid', X0, 96, 896, 64, '05 / Usage', '<div class="fg-frame dsx-f" style="height:64px">' + usage + '</div>', 'data-k="dsu"');
  }

  function item(cls, x, y, w, h, label, inner, extra) {
    return '<div class="fg-it ' + (cls || '') + '" ' + (extra || '') + ' style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;' + (h ? 'height:' + h + 'px;' : '') + '">' +
      (label ? '<span class="fg-lbl">' + label + '</span>' : '') + inner + '</div>';
  }

  /* ------------------------------------------------------ templates */
  function figma(p) {
    var file = p === 0 ? 'Aileron_v1.fig' : 'Aileron_v1.4.fig';
    var tools = ['V', 'F', 'R', 'P', 'T', 'C', 'A'].map(function (k) {
      return '<span class="fg-tool' + (k === 'V' ? ' on' : '') + '" data-tool="' + k + '"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">' + IC.tools[k] + '</svg></span>';
    }).join('');
    var world = '';
    if (p === 0) {
      world += dsBoard();
      world += item('hid', 0, 190, 580, 28, 'IA Map', '<div class="ia-bar" data-k="ia">Trip Home <i>to</i> Connection Timeline <i>to</i> Boarding Pass</div>');
      world += item('hid', 0, 232, 160, 340, 'Active Trip Home', '<div class="fg-frame" style="height:340px">' + SCR.home1() + '</div>', 'data-k="home"');
      world += item('hid', 218, 232, 160, 340, 'Live Connection Timeline', '<div class="fg-frame" style="height:340px">' + SCR.time1() + '</div>', 'data-k="time"');
      world += item('hid', 436, 232, 160, 340, 'Gate & Boarding Pass', '<div class="fg-frame" style="height:340px">' + SCR.gate1() + '</div>', 'data-k="gate"');
    } else {
      world += '<svg class="fg-noodles" aria-hidden="true"><path class="faint" d="M160 500 C 184 500, 184 500, 208 500"/><path class="faint" d="M368 500 C 392 500, 392 500, 416 500"/>' +
        '<path class="draw" id="nd1" d="M170 440 C 190 440, 190 470, 208 470"/><polygon id="ar1" points="208,470 200,466 200,474"/>' +
        '<path class="draw" id="nd2" d="M150 600 C 190 668, 380 668, 416 520"/><polygon id="ar2" points="416,520 410,528 421,527"/></svg>';
      world += item('', 0, 372, 160, 256, 'Active Trip Home', '<div class="fg-frame" style="height:256px">' + SCR.home2() + '</div><div class="fg-target" data-k="target" style="left:6px;top:76px;width:148px;height:164px"><span>Target Slot: Disruption Recovery</span></div>', 'data-k="home"');
      world += item('', 208, 372, 160, 256, 'Live Connection Timeline', '<div class="fg-frame" style="height:256px">' + SCR.time2() + '</div><div class="fg-pulse" data-k="pulse" style="inset:-4px"></div>', 'data-k="time"');
      world += item('', 416, 372, 160, 256, 'Gate & Boarding Pass', '<div class="fg-frame" style="height:256px">' + SCR.gate2() + '</div>', 'data-k="gate"');
      var vs = [
        ['V1', '<div class="v-ban" data-k="v1part">Flight Delayed 45m<br><u>View Options</u></div>'],
        ['V2', '<div class="v-modal">Your flight is delayed<br><br>Choose a new flight</div>'],
        ['V3', '<div class="v-cards" data-k="v3part"><div class="v-card">UA 412<br>+18m<div class="al-bar"><i style="width:30%;background:#e08a00"></i></div></div><div class="v-card">DL 809<br>+55m<div class="al-bar"><i style="width:80%"></i></div></div></div>'],
        ['V4', '<div class="v-chat"><i></i><i></i><i></i><i></i><i></i></div>'],
        ['V5', '<div class="v-dock" data-k="v5part"><b>Lock New Seat</b><small>Keep Current</small></div>']
      ];
      vs.forEach(function (v, i) {
        world += item('hid', 38 + i * 102, 24, 92, 152, v[0], '<div class="v-frame" style="left:0;top:0">' + v[1] + '</div><span class="v-skip"></span>', 'data-k="v' + (i + 1) + '"');
      });
      world += item('hid', 208, 196, 160, 164, 'Final Feature: Disruption Recovery',
        '<div class="fg-frame" style="height:164px;background:#efede8"></div>' +
        '<div class="ff-slot" data-k="ff1" style="top:6px;height:28px"><div class="v-ban" style="margin:0;height:28px">Flight Delayed 45m <u>View Options</u></div></div>' +
        '<div class="ff-slot" data-k="ff2" style="top:40px;height:52px"><div class="v-cards" style="margin:0;height:52px"><div class="v-card">UA 412 | +18m<div class="al-bar"><i style="width:30%;background:#e08a00"></i></div></div><div class="v-card">DL 809 | +55m<div class="al-bar"><i style="width:80%"></i></div></div></div></div>' +
        '<div class="ff-strip" data-k="ff3" style="top:98px;height:24px">Checked Bag Auto-Transfer | $0 Change Fee</div>' +
        '<div class="ff-slot" data-k="ff4" style="top:128px;height:30px"><div class="v-dock" style="position:static;padding:4px"><b style="padding:2px 0">Lock New Seat</b></div></div>',
        'data-k="final"');
    }
    return '<div class="ps-fig">' +
      '<div class="fg-vp"><div class="fg-cam" id="psCam">' + world + '<div class="fg-sel" id="psSel"><i></i><i></i><i></i><i></i><span class="fg-tok" id="psTok"></span><span class="fg-sz" id="psSz"></span></div><div class="fg-draw" id="psDraw"><span class="fg-dim"></span></div>' + (p === 1 ? '<div class="fg-node" id="nodeA" style="left:160px;top:440px"></div><div class="fg-node" id="nodeB" style="left:150px;top:600px"></div>' : '') + '</div></div>' +
      '<div class="fg-panel fg-filechip">' + IC.fig + '<b>' + file + '</b><small>Drafts</small></div>' +
      '<div class="fg-panel fg-tr"><span class="fg-av">E</span><span class="fg-zoom" id="psZoom">100%</span><span class="fg-modes"><span class="on" id="psDesign">Design</span><span id="psProto">Prototype</span></span><span class="fg-share" id="psShare">Share</span>' + IC.play + '</div>' +
      '<span class="fg-aa" id="psAA">AA Pass</span>' +
      '<div class="fg-dock">' + tools + '<span class="fg-div"></span><span class="fg-dd"><span class="on">Design</span><span>Dev</span></span></div>' +
      '<div class="fg-tag" id="psTag"></div><div class="fg-toast" id="psToast">Link copied to clipboard</div>' +
      (p === 0 ? '<div class="ps-share" id="psSharePop"><b>Share Aileron_v1.fig</b><div class="row"><span>figma.com/proto/aileron-v1-handoff</span><i id="psCopy">Copy link</i></div></div>' : '') +
      '</div>';
  }

  function claude(p) {
    var title = p === 0 ? 'Aileron v1 Design System' : 'Aileron Disruption Recovery';
    return '<div class="ps-claude"><div class="cl-head">' + IC.side + '<span class="cl-title">' + title + '</span><span class="cl-mcp"><i></i>Sonnet 5.5 Medium</span></div>' +
      '<div class="cl-thread" id="psThread"></div>' +
      '<div class="cl-comp" id="psComp"><div class="cl-in" id="psIn" data-empty data-ph="Reply to Claude..."><span class="t"></span><i class="cl-caret"></i></div>' +
      '<div class="cl-bar"><span>+</span><span class="cl-mcp"><i></i>Sonnet 5.5 Medium</span><span class="cl-send" id="psSend">' + IC.up + '</span></div></div></div>';
  }

  function dm() {
    return '<div class="ps-dm"><div class="dm-head"><span class="dm-av">MM</span><div><b>Mr. Manager</b><small>Product Manager | Aileron v1.0</small></div></div>' +
      '<div class="dm-thread" id="dmThread">' +
      '<div class="dm-m"><h6>Mr. Manager<span>10:14 AM</span></h6>New 0-to-1 kickoff for Aileron. Dropped the v1 scope doc here. Let me know if anything looks unclear before we start.<br><span class="dm-file">aileron-v1-scope.md</span></div>' +
      '<div class="dm-m"><h6>Eric<span>10:28 AM</span></h6>Flagged two gaps in the scope. For connections under 35 mins, should we surface an amber risk pill right on Active Trip Home?</div>' +
      '<div class="dm-m"><h6>Mr. Manager<span>10:31 AM</span></h6>Good catch. Yes, surface the amber risk pill immediately on Home so travelers see the tight transfer at a glance.</div></div>' +
      '<div class="dm-comp"><div class="cl-in" id="dmIn" data-empty data-ph="Message Mr. Manager..."><span class="t"></span></div><span class="dm-send" id="dmSend">' + IC.up + '</span></div></div>';
  }

  function overlays(p) {
    if (p !== 0) return '';
    return '<div class="ps-notif" id="psNotif"><header><span class="dm-av" style="width:20px;height:20px;font-size:8px;line-height:20px">MM</span><b>Mr. Manager</b><span>Just now</span></header>' +
      'New 0-to-1 kickoff for Aileron. Dropped the v1 scope doc here. Let me know if anything looks unclear before we start.<br><span class="chip" id="psChip">aileron-v1-scope.md</span></div>' +
      '<div class="ps-md" id="psMd"><header><span class="dm-file" style="margin:0">aileron-v1-scope.md</span><u id="psMdX">x</u></header><pre><h5>Aileron v1.0: Product Scope</h5>Brand: Calm aviation utility. High-contrast ink, stone canvas, semantic status colors. WCAG AA.\nCore Goal: Help travelers track live connections and reach gates fast without airport stress.\n\nCore Screens:\n- Active Trip Home (route AUS to SFO, live countdown, gate)\n- Live Connection Timeline (layover buffer + walking time)\n- Gate &amp; Boarding Pass (scannable code + seat + zone)\n\n<span class="md-gap" id="psGap1"><span>Open Gaps [Needs Clarification]:</span></span><span class="md-gap" id="psGap2"><span>- How should tight connections under 35 mins escalate visually?</span></span><span class="md-gap" id="psGap3"><span>- Should gate changes trigger a persistent banner or inline badge?</span></span></pre></div>';
  }

  /* ------------------------------------------------------ controller */
  function ProcessStageController(section) {
    this.section = section;
    this.tabs = [].slice.call(section.querySelectorAll('.ps-tab'));
    this.toggle = section.querySelector('.ps-toggle');
    this.panel = section.querySelector('.ps-panel');
    this.frame = section.querySelector('.ps-frame');
    this.stage = section.querySelector('#psStage');
    this.railCols = [].slice.call(section.querySelectorAll('.ps-rail-col'));
    this.cap = section.querySelector('#psCap');
    this.mbar = section.querySelector('#psMBar');
    this.sr = section.querySelector('#psSr');
    this.proc = 0;
    this.runId = 0;
    this.timers = new Set();
    this.running = false;
    this.paused = false;
    this.waits = new Set();
    this.pausedAnims = [];
    this.inView = false;
    this.instant = false;
    this.z = 1;
    this.rm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    this.bind();
    this.fit();
    this.select(0, true);
  }

  var P = ProcessStageController.prototype;

  /* ---- wiring ---- */
  P.bind = function () {
    var self = this;
    this.tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { self.select(i); });
    });
    this.toggle.addEventListener('keydown', function (e) {
      var k = e.key, i = self.proc, n = null;
      if (k === 'ArrowRight' || k === 'ArrowDown') n = (i + 1) % 2;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') n = (i + 1) % 2;
      else if (k === 'Home') n = 0;
      else if (k === 'End') n = 1;
      if (n === null) return;
      e.preventDefault();
      self.select(n);
      self.tabs[n].focus();
    });
    if (window.ResizeObserver) new ResizeObserver(function () { self.fit(); }).observe(this.frame);
    else window.addEventListener('resize', function () { self.fit(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { self.setInView(en.isIntersecting); });
      }, { threshold: 0.35 }).observe(this.frame);
    } else { this.setInView(true); }
    document.addEventListener('visibilitychange', function () { self.sync(); });
    var rmChange = function () { self.select(self.proc, true); };
    if (this.rm.addEventListener) this.rm.addEventListener('change', rmChange);
    else if (this.rm.addListener) this.rm.addListener(rmChange);
  };

  P.fit = function () {
    var w = this.frame.clientWidth || 1280;
    this.stage.style.setProperty('--ps-scale', (w / 1280).toFixed(5));
  };

  P.setInView = function (v) { this.inView = v; this.sync(); };

  P.sync = function () {
    var should = this.inView && !document.hidden;
    if (this.rm.matches) { if (!this.running) this.start(); return; }
    if (!this.running) { if (should) this.start(); return; }
    // Already playing: leaving the view pauses where it is, coming back resumes from the same beat.
    if (should) this.resume(); else this.pause();
  };

  P.pause = function () {
    if (this.paused || !this.running) return;
    this.paused = true; this.pauseHit = true;
    var now = performance.now(), self = this;
    this.waits.forEach(function (e) {
      if (e.t) { clearTimeout(e.t); self.timers.delete(e.t); e.left = Math.max(0, e.left - (now - e.at)); e.t = 0; }
    });
    this.section.classList.add('ps-paused');
    this.pausedAnims = [];
    try {
      this.section.getAnimations({ subtree: true }).forEach(function (a) {
        if (a.playState === 'running') { a.pause(); self.pausedAnims.push(a); }
      });
    } catch (e) { /* older browsers: transitions simply finish */ }
  };

  P.resume = function () {
    if (!this.paused) return;
    this.paused = false;
    this.section.classList.remove('ps-paused');
    this.pausedAnims.forEach(function (a) { try { a.play(); } catch (e) { /* element was removed */ } });
    this.pausedAnims = [];
    this.waits.forEach(function (e) { if (!e.t) e.go(); });
  };

  P.select = function (i, force) {
    if (i === this.proc && !force && this.built) return;
    this.abort();
    this.proc = i;
    this.toggle.setAttribute('data-active', String(i));
    this.tabs.forEach(function (t, j) {
      t.setAttribute('aria-selected', String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    this.panel.setAttribute('aria-labelledby', 'ps-tab-' + i);
    this.sr.textContent = SUMMARY[i];
    this.build(i);
    this.built = true;
    this.sync();
  };

  /* ---- run-token lifecycle ---- */
  P.abort = function () {
    this.runId++;
    this.running = false;
    this.paused = false;
    this.waits.clear();
    this.pausedAnims = [];
    this.section.classList.remove('ps-paused');
    this.timers.forEach(function (t) { clearTimeout(t); });
    this.timers.clear();
    this.resetRail();
  };

  P.start = function () {
    if (this.running) return;
    this.running = true;
    var id = ++this.runId, self = this;
    this.instant = !!this.rm.matches;
    this.section.classList.toggle('ps-instant', this.instant);
    this.runLoop(id).catch(function (e) { if (e !== STALE && window.console) console.error(e); });
  };

  P.wait = function (ms, id) {
    var self = this;
    return new Promise(function (res, rej) {
      if (self.runId !== id) { rej(STALE); return; }
      if (self.instant) { res(); return; }
      var e = { left: ms * SLOW, t: 0, at: 0 };
      e.go = function () {
        e.at = performance.now();
        e.t = setTimeout(function () {
          self.timers.delete(e.t); self.waits.delete(e);
          if (self.runId !== id) rej(STALE); else res();
        }, e.left);
        self.timers.add(e.t);
      };
      self.waits.add(e);
      if (!self.paused) e.go();
    });
  };

  P.runLoop = async function (id) {
    var A = this.api(id);
    if (this.instant) {
      await (this.proc === 0 ? this.playZeroToOne(id) : this.playFeatureIntegration(id));
      return;
    }
    this.pauseHit = false;
    this.startMobileBar(id);
    await (this.proc === 0 ? this.playZeroToOne(id) : this.playFeatureIntegration(id));
    // Finished: fade out, then hand over to the other process (1 -> 2 -> 1 ...), toggle following.
    this.stage.classList.add('is-fading');
    await A.w(450);
    this.select(1 - this.proc, true);
  };

  /* ---- build / reset ---- */
  P.build = function (p) {
    var st = this.stage;
    st.classList.remove('is-fading');
    st.innerHTML = '<div class="ps-zoom" id="psZoom0">' + figma(p) + '<div class="ps-seam"></div>' +
      '<div class="ps-right" id="psRight">' + claude(p) + (p === 0 ? dm() : '') + '</div>' + overlays(p) +
      '<div class="ps-ring" id="psRing"></div><div class="ps-cursor" id="psCursor">' + IC.cur + '<span>Eric</span></div>' +
      '<div class="ps-creature" id="psCreature">' + IC.spark + '</div></div>';
    var q = this.q = function (s) { return st.querySelector(s); };
    this.zoomEl = q('#psZoom0'); this.cam = q('#psCam'); this.cursor = q('#psCursor'); this.ring = q('#psRing');
    this.creature = q('#psCreature'); this.right = q('#psRight'); this.thread = q('#psThread');
    this.tree = null; this.sel = q('#psSel'); this.draw = q('#psDraw'); this.tag = q('#psTag');
    this.cur = { x: 1100, y: 700 };
    this.cpos = { x: 1090, y: 610 };
    this.creature.style.transform = T(this.cpos);
    this.z = 1;
    this.rows = {};
    this.cam.style.setProperty('--z', 1);
    this.camSet(1, p === 0 ? 298 : 288, p === 0 ? 280 : 300, true);
    if (p === 1) { this.seedLayers(); }
    this.resetRail();
  };

  P.seedLayers = function () {
    this.addRow('home', 'Active Trip Home', 'frame', 0, true);
    this.addRow('time', 'Live Connection Timeline', 'frame', 0, true);
    this.addRow('gate', 'Gate & Boarding Pass', 'frame', 0, true);
  };

  /* ---- measurement ---- */
  P.k = function () { return this.zoomEl.getBoundingClientRect().width / 1280; };
  P.at = function (el) {
    var r = el.getBoundingClientRect(), z = this.zoomEl.getBoundingClientRect(), k = z.width / 1280;
    return { x: (r.left + r.width / 2 - z.left) / k, y: (r.top + r.height / 2 - z.top) / k };
  };
  P.wr = function (el) {          // world rect of an element inside the camera
    var r = el.getBoundingClientRect(), c = this.cam.getBoundingClientRect(), k = this.k() * this.z;
    return { x: (r.left - c.left) / k, y: (r.top - c.top) / k, w: r.width / k, h: r.height / k };
  };
  P.byK = function (k, scope) { return (scope || this.cam).querySelector('[data-k="' + k + '"]'); };

  /* ---- camera, layers, properties (DOM only) ---- */
  P.camSet = function (z, cx, cy, now, ms) {
    this.z = z;
    var c = this.cam;
    c.style.transition = now ? 'none' : 'transform ' + Math.round((ms || 1000) * SLOW) + 'ms var(--ease-camera)';
    c.style.transform = 'translate3d(' + (CAM.x - cx * z) + 'px,' + (CAM.y - cy * z) + 'px,0) scale(' + z + ')';
    c.style.setProperty('--z', z);
  };
  var NOROW = function () { return { style: {}, classList: { add: function () {}, remove: function () {}, toggle: function () {} } }; };
  P.addRow = function (key) { var r = NOROW(); this.rows[key] = r; return r; };
  P.selRow = function () {};
  P.props = function (kind, el, fill) {
    var tok = this.q('#psTok'), sz = this.q('#psSz');
    if (el) { var r = this.wr(el); sz.textContent = Math.round(r.w) + ' x ' + Math.round(r.h); }
    tok.textContent = fill || '';
  };
  P.select2 = function (el, padKey, kind, fill) {
    var r = this.wr(el), s = this.sel;
    s.style.left = r.x + 'px'; s.style.top = r.y + 'px'; s.style.width = r.w + 'px'; s.style.height = r.h + 'px';
    this.props(kind, el, fill);
    s.classList.add('on');
  };
  P.deselect = function () { this.sel.classList.remove('on'); };
  P.setZoomText = function (n) { this.q('#psZoom').textContent = Math.round(n) + '%'; };
  P.setTool = function (k) {
    [].forEach.call(this.stage.querySelectorAll('.fg-tool'), function (t) { t.classList.toggle('on', t.getAttribute('data-tool') === k); });
  };
  P.flashAA = function () {
    var a = this.q('#psAA'), self = this;
    a.classList.add('on');
    if (!this.instant) { var t = setTimeout(function () { self.timers.delete(t); a.classList.remove('on'); }, 700); this.timers.add(t); }
  };
  P.redline = function (x, y, w, h, label) {
    var d = document.createElement('div');
    d.className = 'fg-red';
    d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    d.innerHTML = '<b>' + label + '</b>';
    this.cam.appendChild(d);
    var self = this, t = setTimeout(function () { self.timers.delete(t); if (d.parentNode) d.parentNode.removeChild(d); }, 1000);
    this.timers.add(t);
    if (this.instant) d.parentNode.removeChild(d);
  };
  P.say = function (txt) {
    var tg = this.tag, self = this;
    tg.textContent = txt;
    tg.classList.add('on');
    if (this.tagT) { clearTimeout(this.tagT); this.timers.delete(this.tagT); }
    if (!this.instant) {
      this.tagT = setTimeout(function () { self.timers.delete(self.tagT); tg.classList.remove('on'); }, 2000);
      this.timers.add(this.tagT);
    }
  };
  P.worldGhost = function (src, extraCls) {
    var r = this.wr(src), g = src.cloneNode(true);
    g.removeAttribute('data-k');
    g.className = 'fg-ghost ' + (extraCls || '');
    g.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;margin:0;';
    this.cam.appendChild(g);
    return g;
  };

  /* ---- progress rail ---- */
  P.resetRail = function () {
    var cols = this.railCols, labels = LABELS[this.proc];
    cols.forEach(function (c, i) {
      var b = c.querySelector('.ps-rail-bar b');
      c.classList.remove('is-on', 'is-done');
      b.style.transition = 'none';
      b.style.transform = 'scaleX(0)';
      c.querySelector('.ps-rail-t').textContent = labels[i];
    });
    if (this.mbar) { this.mbar.style.transition = 'none'; this.mbar.style.transform = 'scaleX(0)'; }
    if (this.cap) this.cap.textContent = 'Stage 01 of 04: ' + labels[0];
  };
  P.startMobileBar = function (id) {
    var m = this.mbar; if (!m) return;
    m.style.transition = 'none'; m.style.transform = 'scaleX(0)';
    void m.offsetWidth;
    m.style.transition = 'transform ' + (this.proc === 0 ? this.total0 || 54000 * SLOW : this.total1 || 42700 * SLOW) + 'ms linear';
    m.style.transform = 'scaleX(1)';
  };
  P.mark = function (n, ms) {
    var cols = this.railCols;
    cols.forEach(function (c, i) {
      var b = c.querySelector('.ps-rail-bar b');
      c.classList.toggle('is-on', i === n - 1);
      c.classList.toggle('is-done', i < n - 1);
      if (i < n - 1) { b.style.transition = 'transform 0.2s ease'; b.style.transform = 'scaleX(1)'; }
      else if (i === n - 1) {
        b.style.transition = 'none'; b.style.transform = 'scaleX(0)'; void b.offsetWidth;
        b.style.transition = this.instant ? 'none' : 'transform ' + Math.round(ms * SLOW) + 'ms linear';
        b.style.transform = 'scaleX(1)';
      } else { b.style.transition = 'none'; b.style.transform = 'scaleX(0)'; }
    }, this);
    if (this.cap) this.cap.textContent = 'Stage 0' + n + ' of 04: ' + LABELS[this.proc][n - 1];
    this.stageT0 = performance.now();
    (this.marks = this.marks || [])[n] = this.stageT0;
  };

  /* ---- async actions, bound to a run id ---- */
  P.api = function (id) {
    var self = this;
    function w(ms) { return self.wait(ms, id); }

    async function moveTo(t, o) {
      o = o || {};
      var p = t && t.nodeType ? self.at(t) : { x: t.x, y: t.y };
      p = { x: p.x + (o.dx || 0), y: p.y + (o.dy || 0) };
      self.cur = p;
      var ms = o.ms || 800;
      self.cursor.style.transition = 'transform ' + Math.round(ms * SLOW) + 'ms var(--ease-cursor)';
      self.cursor.style.transform = T(p);
      await w(ms);
    }
    async function click(el) {
      await w(160);
      self.ring.style.transform = T(self.cur);
      self.ring.classList.remove('go'); void self.ring.offsetWidth; self.ring.classList.add('go');
      if (el) el.classList.add('ps-press');
      await w(110);
      if (el) el.classList.remove('ps-press');
    }
    async function focus(s, ms) {
      self.zoomEl.style.transformOrigin = FOCUS;
      self.zoomEl.style.transform = s === 1 ? 'none' : 'scale(' + s + ')';
      await w(ms || 700);
    }
    async function cam(z, cx, cy, ms, from) {
      self.camSet(z, cx, cy, false, ms);
      A.zoomRead(self.zoomFrom || 100, z * 100, ms);
      self.zoomFrom = z * 100;
      await w(ms + 40);
    }
    function zoomRead(a, b, ms) {
      if (self.instant) { self.setZoomText(b); return; }
      var t0 = performance.now();
      (function step() {
        if (self.runId !== id) return;
        var f = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - f, 3);
        self.setZoomText(a + (b - a) * e);
        if (f < 1) requestAnimationFrame(step);
      })();
    }
    async function type(boxSel, text, speed) {
      var box = self.q(boxSel), t = box.querySelector('.t');
      box.removeAttribute('data-empty');
      if (self.instant) { t.textContent = text; return; }
      for (var i = 0; i < text.length; i++) {
        t.textContent += text.charAt(i);
        await w((speed || PER_CHAR) + (/[.,:;]/.test(text.charAt(i)) ? 90 : 0));
      }
    }
    function clearBox(boxSel, ph) {
      var box = self.q(boxSel);
      box.querySelector('.t').textContent = '';
      box.setAttribute('data-empty', '');
    }
    async function creatureGo(pt, ms, arc) {
      var c = self.creature, from = self.cpos;
      self.cpos = pt;
      ms = ms || 700;
      if (self.instant) { c.style.transform = T(pt); return; }
      var mid = { x: (from.x + pt.x) / 2, y: Math.min(from.y, pt.y) - (arc === undefined ? 28 : arc) };
      var an = c.animate([{ transform: T(from) }, { transform: T(mid), offset: 0.5 }, { transform: T(pt) }],
        { duration: ms * SLOW, easing: 'cubic-bezier(0.34,1.56,0.64,1)', fill: 'forwards' });
      an.onfinish = function () { c.style.transform = T(pt); try { an.cancel(); } catch (e) { /* ignore */ } };
      await w(ms);
    }
    function tinker(on) { self.creature.classList.toggle('is-tinker', on); }
    function show(el, on) { el.classList.toggle('on', on !== false); }
    var A = { w: w, moveTo: moveTo, click: click, focus: focus, cam: cam, zoomRead: zoomRead, type: type, clearBox: clearBox, creatureGo: creatureGo, tinker: tinker, show: show };
    return A;
  };

  /* ---- shared Claude helpers ---- */
  P.claudeHome = function () {
    var chip = this.thread.querySelector('.cl-tool:last-of-type') || this.thread.querySelector('.cl-tool');
    var tools = this.thread.querySelectorAll('.cl-tool');
    if (tools.length) { var p = this.at(tools[tools.length - 1]); return { x: p.x + 112, y: p.y }; }
    return { x: 1090, y: 600 };
  };
  P.msgIn = function (node) {
    this.thread.appendChild(node);
    if (this.instant) node.classList.add('in');
    else { void node.offsetWidth; node.classList.add('in'); }
  };
  P.userMsg = function (text) {
    var d = document.createElement('div');
    d.className = 'cl-msg cl-user';
    d.innerHTML = '<span class="fg-av">E</span>';
    d.appendChild(document.createTextNode(text));
    this.msgIn(d);
  };
  P.asstMsg = function (text, tool) {
    var d = document.createElement('div');
    d.className = 'cl-msg cl-as';
    d.innerHTML = '<div class="cl-as-h">' + IC.sparkS + '<span>' + text + '</span></div><div class="cl-tool"><i class="sp"></i>' + IC.check + '<span>Figma MCP | ' + tool + '</span></div>';
    this.msgIn(d);
    return d.querySelector('.cl-tool');
  };

  /* One full prompt beat: focus, click composer, type, click send, bubble out. */
  P.promptBeat = async function (A, text, boxSel) {
    await A.focus(1.18, 550);
    await A.moveTo(this.q('#psIn'), { ms: 550 });
    await A.click(this.q('#psComp'));
    await A.type('#psIn', text);
    await A.moveTo(this.q('#psSend'), { ms: 450 });
    await A.click(this.q('#psSend'));
    A.clearBox('#psIn');
    this.userMsg(text);
    await A.focus(1, 600);
  };

  /* ====================================================== PROCESS 1 */
  P.playZeroToOne = async function (id) {
    var A = this.api(id), self = this, q = this.q;
    var P1 = 'Using Figma MCP on this file, build Aileron\'s v1 design system from the brand brief: WCAG AA semantic status tokens (On Time, Tight, Delayed), 4/8px spacing scale, type styles, and core flight cards, badges, and buttons.';
    var P2 = 'Scope aligned with Mr. Manager. Map Aileron\'s IA and generate 3 mobile screens using only our new Aileron tokens: 1) Active Trip Home, 2) Live Connection Timeline, 3) Gate & Boarding Pass. Keep gate info scannable.';
    this.zoomFrom = 100; this.marks = [];

    /* ---- Stage 1: Tokens & Scope Audit ---- */
    this.mark(1, 14000);
    this.addRow('page', 'Page 1', 'frame', 0, true); this.selRow('page');
    this.props('Page', null, 'surface/canvas');
    await A.w(400);
    q('#psNotif').classList.add('on');
    await A.w(700);
    await A.moveTo(q('#psChip'), { ms: 700 });
    await A.click(q('#psChip'));
    q('#psNotif').classList.remove('on');
    q('#psMd').classList.add('on');
    await A.w(600);
    [1, 2, 3].forEach(function (n) { q('#psGap' + n).classList.add('on'); });
    await A.w(500);
    await A.moveTo(q('#psMdX'), { ms: 600 });
    await A.click(q('#psMdX'));
    q('#psMd').classList.remove('on');
    await A.w(100);

    await this.promptBeat(A, P1);
    var tool = this.asstMsg('Building the Aileron v1.0 design system: foundations, components, usage.', 'create_variables & components');
    await A.w(300);
    A.tinker(true);
    await A.cam(1, 298, -130, 900);
    await A.creatureGo(this.at(this.byK('dsh')), 600, 36);
    A.tinker(false);
    var DSK = ['dsh', 'ds0', 'ds1', 'ds2', 'ds3', 'dsu'];
    DSK.forEach(function (k, i) {
      var t = setTimeout(function () {
        self.timers.delete(t);
        self.byK(k).classList.remove('hid');
        self.addRow(k, k, 'frame', 0);
      }, self.instant ? 0 : i * 140);
      if (!self.instant) self.timers.add(t); else { self.byK(k).classList.remove('hid'); }
    });
    await A.w(900);
    await A.cam(1.5, 70, -255, 800);                // Color: tokens with contrast ratios
    A.creatureGo(this.at(this.byK('ds0')), 600, 20);
    await A.w(1300);
    await A.cam(1.5, 526, -255, 800);               // Typography
    A.creatureGo(this.at(this.byK('ds1')), 600, 20);
    await A.w(1100);
    await A.cam(1.4, 70, -34, 800);                 // Spacing, radius, elevation
    A.creatureGo(this.at(this.byK('ds2')), 600, 20);
    await A.w(1300);
    await A.cam(1.5, 526, -34, 800);                // Components: variants and states
    A.creatureGo(this.at(this.byK('ds3')), 600, 20);
    await A.w(1500);
    await A.cam(1.1, 298, -120, 800);               // Back out to the whole documented board
    A.creatureGo(this.claudeHome(), 800, 36);
    await A.w(700);
    await A.cam(1, 298, 280, 900);
    tool.classList.add('done');
    await A.w(200);

    /* ---- Stage 2: IA to Rapid Screens ---- */
    this.mark(2, 9500);
    await this.promptBeat(A, P2);
    tool = this.asstMsg('Mapping the IA and generating the three screens on our tokens.', 'generate_screens (3)');
    await A.w(300);
    A.tinker(true);
    await A.w(400);
    await A.creatureGo(this.at(this.byK('ia')), 700, 36);
    A.tinker(false);
    this.byK('ia').classList.remove('hid');
    this.addRow('ia', 'IA Map', 'frame', 0);
    await A.w(300);
    var names = [['home', 'Active Trip Home'], ['time', 'Live Connection Timeline'], ['gate', 'Gate & Boarding Pass']];
    for (var i = 0; i < 3; i++) {
      this.byK(names[i][0]).classList.remove('hid');
      this.addRow('s_' + names[i][0], names[i][1], 'frame', 0);
      if (i === 0) {
        this.addRow('promo', 'Promo Banner', 'frame', 1);
        this.addRow('route', 'Route Card', 'frame', 1);
        this.addRow('gate_t', 'Gate B14', 'text', 1);
        this.addRow('slot', 'Status Slot', 'frame', 1);
      }
      A.creatureGo(this.at(this.byK(names[i][0])), 600, 20);
      await A.w(i === 2 ? 500 : 350);
    }
    await A.creatureGo(this.claudeHome(), 800, 36);
    tool.classList.add('done');
    await A.w(300);

    /* ---- Stage 3: The Human Override (hero) ---- */
    this.mark(3, 19700);
    this.right.classList.add('is-recede');
    await A.cam(1.34, 189, 402, 1100);
    await A.w(500);

    // Override 1: prune the promo banner
    var promo = q('.al-promo');
    await A.moveTo(promo, { ms: 1000 });
    await A.click(promo);
    this.select2(promo, null, 'Frame', 'surface/promo', 'promo');
    await A.w(1100);
    this.say('Removed clutter');
    promo.classList.add('gone');
    q('.al-shift').classList.add('up');
    this.deselect();
    this.rows.promo.style.display = 'none';
    await A.w(1500);

    // Override 2a: snap the layover card to the 8px grid
    var card = q('.al-leg.off');
    await A.moveTo(card, { ms: 1100 });
    await A.click(card);
    this.select2(card, null, 'Frame', 'surface/card', 's_time');
    await A.w(700);
    var kz = this.k() * this.z;
    this.sel.classList.remove('on');
    card.style.translate = '0 0';
    await A.moveTo({ x: this.cur.x - 10 * this.z * 1, y: this.cur.y }, { ms: 600 });
    var sr = this.wr(this.byK('time').querySelector('.al-scr')), cr = this.wr(card);
    this.redline(sr.x, cr.y + cr.h / 2, 16, 2, '16');
    this.select2(card, null, 'Frame', 'surface/card', 's_time');
    await A.w(1100);
    this.deselect();

    // Override 2b: fix contrast token on the gate text
    var gate = q('.al-gate');
    await A.moveTo(gate, { ms: 1100 });
    await A.click(gate);
    this.select2(gate, null, 'Text', 'text/muted', 'gate_t');
    await A.w(900);
    gate.classList.remove('is-muted'); gate.classList.add('is-ink');
    q('#psTok').textContent = 'text/primary';
    q('#psTok').classList.add('flip');
    this.flashAA();
    await A.w(1200);
    q('#psTok').classList.remove('flip');
    this.deselect();

    // Override 3: hand-craft the missing tight-connection pill
    var slot = q('.al-slot');
    await A.moveTo(slot, { dx: -60, dy: -6, ms: 1000 });
    this.setTool('F');
    await A.w(400);
    await A.click(slot);
    var sr2 = this.wr(slot), d = this.draw;
    d.style.left = sr2.x + 'px'; d.style.top = sr2.y + 'px'; d.style.width = sr2.w + 'px'; d.style.height = sr2.h + 'px';
    d.style.transformOrigin = '0 0'; d.style.transition = 'none'; d.style.transform = 'scale(0.05,1)';
    d.querySelector('.fg-dim').textContent = Math.round(sr2.w) + ' x ' + Math.round(sr2.h);
    d.classList.add('on'); void d.offsetWidth;
    d.style.transition = this.instant ? 'none' : 'transform 0.9s var(--ease-snap)';
    d.style.transform = 'scale(1,1)';
    await A.moveTo({ x: this.at(slot).x + 60, y: this.at(slot).y + 6 }, { ms: 900 });
    await A.w(300);
    this.props('Frame', slot, 'status/tight');
    this.rows.slot.classList.add('sel');
    q('.al-tight').classList.add('on');
    d.classList.remove('on');
    this.setTool('V');
    this.say('Added tight-transfer alert');
    await A.w(1600);
    this.selRow(null);
    this.right.classList.remove('is-recede');
    await A.cam(1.08, 298, 262, 1100);
    await A.w(2200);

    if (this.instant) { this.right.classList.add('is-recede'); this.mark(3, 0); return; }

    /* ---- Stage 4: Prototype Handoff ---- */
    this.mark(4, 8600);
    await A.cam(1, 298, 280, 700);
    await A.moveTo(q('#psShare'), { ms: 650 });
    await A.click(q('#psShare'));
    q('#psSharePop').classList.add('on');
    await A.w(500);
    await A.moveTo(q('#psCopy'), { ms: 450 });
    await A.click(q('#psCopy'));
    q('#psToast').classList.add('on');
    await A.w(700);
    q('#psToast').classList.remove('on');
    q('#psSharePop').classList.remove('on');
    this.right.classList.add('is-dm');
    this.creature.style.opacity = '0';
    await A.w(550);
    await A.focus(1.14, 550);
    await A.moveTo(q('#dmIn'), { ms: 500 });
    await A.click(q('#dmIn'));
    A.show(q('#dmIn'), false);
    q('#dmIn').removeAttribute('data-empty');
    q('#dmIn .t').textContent = 'figma.com/proto/aileron-v1-handoff | Prototype is ready.';
    await A.w(400);
    await A.moveTo(q('#dmSend'), { ms: 500 });
    await A.click(q('#dmSend'));
    A.clearBox('#dmIn');
    var m = document.createElement('div');
    m.className = 'dm-m in2';
    m.innerHTML = '<h6>Eric<span>Just now</span></h6>Prototype is ready. Added the tight-connection risk state and locked all frames to tokens. Ready for walkthrough and dev sign-off.<div class="dm-link"><b>figma.com/proto/aileron-v1-handoff</b><span>Aileron v1.0 | Figma prototype</span></div><div class="dm-sent">Sent</div>';
    q('#dmThread').appendChild(m);
    void m.offsetWidth; m.classList.add('in');
    await A.w(400);
    await A.focus(1, 600);
    await A.w(1300);
    if (!this.pauseHit) this.total0 = performance.now() - this.marks[1];
  };

  /* ====================================================== PROCESS 2 */
  P.playFeatureIntegration = async function (id) {
    var A = this.api(id), self = this, q = this.q;
    var PR = 'Using the Aileron design system tokens and components, create 5 versions of an Instant Disruption Recovery module for Active Trip Home. Keep layouts scannable under airport stress and stay within existing patterns.';
    this.zoomFrom = 100; this.marks = [];
    var home = this.byK('home'), time = this.byK('time'), gate = this.byK('gate');

    /* ---- Stage 1: Blast-Radius Map ---- */
    this.mark(1, 5700);
    this.selRow('home');
    this.props('Frame', home.querySelector('.fg-frame'), 'surface/canvas');
    await A.w(1000);
    await A.moveTo(home, { dy: -60, ms: 1100 });
    await A.w(500);
    this.byK('target').classList.add('on');
    await A.moveTo(this.byK('target'), { ms: 700 });
    await A.w(600);
    this.byK('pulse').classList.add('on');
    await A.moveTo(time, { dy: -40, ms: 900 });
    await A.w(900);

    /* ---- Stage 2: 5-Version Divergence ---- */
    this.mark(2, 9600);
    this.selRow(null);
    await this.promptBeat(A, PR);
    var tool = this.asstMsg('Generating five versions inside the existing patterns.', 'generate_variations (5)');
    await A.w(300);
    A.tinker(true);
    await A.w(600);
    await A.creatureGo(this.at(this.byK('v1')), 800, 40);
    A.tinker(false);
    for (var i = 1; i <= 5; i++) {
      this.byK('v' + i).classList.remove('hid');
      this.addRow('v' + i, 'V' + i, 'comp', 0);
      if (i < 5) A.creatureGo(this.at(this.byK('v' + (i + 1))), 600, 16);
      await A.w(i === 5 ? 500 : 200);
    }
    this.byK('final').classList.remove('hid');
    this.addRow('final', 'Final Feature', 'frame', 0);
    await A.creatureGo(this.claudeHome(), 900, 36);
    tool.classList.add('done');
    await A.w(500);

    /* ---- Stage 3: Taste, Synthesis & Manual Craft (hero) ---- */
    this.mark(3, 17000);
    this.right.classList.add('is-recede');
    this.byK('target').classList.remove('on'); this.byK('pulse').classList.remove('on');
    await A.cam(1.24, 288, 194, 1100);
    await A.w(400);

    async function extract(vk, partK, slotK, redLabel) {
      var vEl = self.byK(vk), part = self.byK(partK), slot = self.byK(slotK);
      await A.moveTo(part, { ms: 1000 });
      await A.click(part);
      self.select2(part, null, 'Frame', 'surface/card', vk);
      await A.w(500);
      self.sel.classList.remove('on');
      var g = self.worldGhost(part, 'lift');
      var from = self.cur, dest = self.wr(slot), src = self.wr(part);
      var dx = dest.x - src.x, dy = dest.y - src.y;
      void g.offsetWidth;
      g.style.translate = dx + 'px ' + dy + 'px';
      var to = { x: from.x + dx * self.z, y: from.y + dy * self.z };
      await A.moveTo(to, { ms: 900 });
      if (redLabel) self.redline(dest.x + dest.w / 2, dest.y - 12, 2, 12, redLabel);
      slot.classList.add('in');
      g.style.opacity = '0';
      await A.w(400);
      if (g.parentNode) g.parentNode.removeChild(g);
      self.deselect();
    }
    async function skip(vk, why) {
      var vEl = self.byK(vk);
      await A.moveTo(vEl, { ms: 800 });
      await A.w(220);
      vEl.classList.add('dim');
      var sk = vEl.querySelector('.v-skip'); sk.textContent = why; sk.classList.add('on');
    }

    await extract('v1', 'v1part', 'ff1');
    await skip('v2', 'Skipped: blocks gate info');
    await extract('v3', 'v3part', 'ff2', '12');
    await skip('v4', 'Skipped: too slow');
    await extract('v5', 'v5part', 'ff4');

    // manual craft: hand-draw the missing assurance strip with the Frame tool
    var strip = this.byK('ff3'), sr = this.wr(strip);
    this.setTool('F');
    await A.moveTo(strip, { dx: -64, dy: -10, ms: 900 });
    await A.w(300);
    await A.click(null);
    var d = this.draw;
    d.style.left = sr.x + 'px'; d.style.top = sr.y + 'px'; d.style.width = sr.w + 'px'; d.style.height = sr.h + 'px';
    d.style.transformOrigin = '0 0'; d.style.transition = 'none'; d.style.transform = 'scale(0.05,0.2)';
    d.querySelector('.fg-dim').textContent = Math.round(sr.w) + ' x ' + Math.round(sr.h);
    d.classList.add('on'); void d.offsetWidth;
    d.style.transition = this.instant ? 'none' : 'transform 1s var(--ease-snap)';
    d.style.transform = 'scale(1,1)';
    await A.moveTo({ x: this.at(strip).x + 64, y: this.at(strip).y + 10 }, { ms: 1000 });
    await A.w(300);
    strip.classList.add('on');
    d.classList.remove('on');
    this.setTool('V');
    this.say('Synthesized + manually refined');
    await A.w(1500);
    this.right.classList.remove('is-recede');

    if (this.instant) { this.right.classList.add('is-recede'); this.mark(3, 0); return; }

    /* ---- Stage 4: Flow Integration ---- */
    this.mark(4, 9800);
    await A.cam(1, 288, 300, 1000);
    var fin = this.byK('final');
    await A.moveTo(fin, { ms: 800 });
    await A.click(fin);
    this.select2(fin, null, 'Frame', 'surface/canvas', 'final');
    await A.w(400);
    this.sel.classList.remove('on');
    var fr = this.wr(fin), hr = this.wr(home);
    var tx = hr.x - fr.x, ty = hr.y + 76 - fr.y;
    fin.classList.add('lift');
    fin.style.translate = tx + 'px ' + ty + 'px';
    await A.moveTo({ x: this.cur.x + tx, y: this.cur.y + ty }, { ms: 900 });
    fin.classList.remove('lift'); fin.classList.add('dropped');
    this.byK('target').classList.remove('on');
    await A.w(400);
    // prototype mode
    q('#psDesign').classList.remove('on'); q('#psProto').classList.add('on');
    q('#nodeA').classList.add('on'); q('#nodeB').classList.add('on');
    [['nd1', 'ar1'], ['nd2', 'ar2']].forEach(function (pair) {
      var pth = self.q('#' + pair[0]), len = pth.getTotalLength ? pth.getTotalLength() : 200;
      pth.style.setProperty('--len', len);
    });
    await A.w(300);
    await A.moveTo(q('#nodeA'), { ms: 650 });
    await A.click(q('#nodeA'));
    q('#nd1').classList.add('on'); q('#ar1').classList.add('on');
    await A.moveTo(time, { dx: -80, dy: -10, ms: 800 });
    await A.w(200);
    await A.moveTo(q('#nodeB'), { ms: 650 });
    await A.click(q('#nodeB'));
    q('#nd2').classList.add('on'); q('#ar2').classList.add('on');
    await A.moveTo(gate, { dx: -70, dy: 40, ms: 1000 });
    this.say('Ready for Mr. Manager review & handoff');
    await A.w(1800);
    if (!this.pauseHit) this.total1 = performance.now() - this.marks[1];
  };

  /* ---------------------------------------------------------- init */
  function init() {
    var s = document.getElementById('how-i-work');
    if (!s || !document.getElementById('psStage')) return;
    window.PortfolioProcessStage = new ProcessStageController(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
