/* 船长工作台大师 · 首页画面「船长OPC超级个体」的页面脚本。
 * 只读工作台的公司配置 window.WB_COMPANY（../data/company.js，字段见 references/state-contract.md）；
 * 没有配置时用一个示例公司，方便单独打开看效果。进度、汇报全部是模拟，界面固定标“模拟”。
 * 不联网、不存密钥、不接任何后台。 */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var DEMO = {
    company: { name: '示例公司', slogan: '一个人 · 六个 AI 岗位 · 卖向海外' },
    roles: [
      { id: 'chief', name: '统筹助理', duties: ['汇总各岗位进度', '整理今日日报'] },
      { id: 'position', name: '市场定位', duties: ['对比竞品找差异点'] },
      { id: 'scout', name: '选品专家', duties: ['扫描平台热销榜'] },
      { id: 'creative', name: '素材专家', duties: ['做商品主图和场景图'] },
      { id: 'content', name: '内容专家', duties: ['改写爆款脚本'] },
      { id: 'service', name: '客服专家', duties: ['整理差评原因'] }
    ]
  };
  var inWorkbench = !!window.WB_COMPANY;
  var cfg = window.WB_COMPANY || DEMO;
  var company = cfg.company || {};
  var NAME = String(company.name || '我的 OPC 公司');
  var roles = (cfg.roles || []).slice(0, 14);
  var COLORS = ['#c8a5ff', '#8bbfff', '#b5efd5', '#f3a6c3', '#f5c087', '#b9d091', '#e9d083', '#b9b0ef', '#90d3da', '#dab0e6', '#95bce9', '#e1ba8e', '#b3dcb2', '#c4a5ff'];
  var ICONS = ['◫', '◎', '⌕', '✦', '↗', '⌘', '¥', '▤', '⇄', '∞', '▱', '◇', '◉', '◈'];
  // 老板固定用第 12 套小人；岗位按顺序轮换其余 11 套（都是 Claw-Empire 的原创像素人物）
  var SPRITES = [3, 8, 7, 2, 1, 10, 5, 4, 6, 9, 11, 3, 8, 7];
  // 桌子和地毯的颜色按岗位大类取（只影响画面，不出现在界面文字里）
  var DEPT = { position: 'research', scout: 'research', kol: 'planning', content: 'planning', creative: 'design', live: 'video', store: 'listing', site: 'listing' };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  var list = roles.map(function (r, i) {
    var duties = (r.duties && r.duties.length ? r.duties : ['日常工作']).map(String);
    return {
      id: String(r.id || 'role-' + i), name: String(r.name || '岗位'), number: i + 1,
      color: r.color || COLORS[i % COLORS.length], icon: ICONS[i % ICONS.length],
      spriteKey: SPRITES[i % SPRITES.length] + '-D-1', department: DEPT[r.id] || 'operations',
      duties: duties, duty: 0, progress: 3 + ((i * 17) % 40), speed: 0.6 + ((i * 7) % 10) / 10
    };
  });
  var byId = {}; list.forEach(function (r) { byId[r.id] = r; });

  // 项目组：统筹助理坐前方统筹席，其余每 3 个一组，组名取这一组第一个岗位的名字
  function core(name) { return name.replace(/(专家|管家|经理|助理|专员)$/, '') || name; }
  var rest = list.filter(function (r) { return r.id !== 'chief'; });
  var teams = [];
  for (var t = 0; t < rest.length && teams.length < 4; t += 3) {
    var group = rest.slice(t, t + 3);
    teams.push({ name: 'ABCD'.charAt(teams.length) + ' · ' + core(group[0].name) + '组', memberIds: group.map(function (r) { return r.id; }) });
  }

  // 顶栏和标题
  document.title = NAME + ' · 船长OPC超级个体';
  $('#brand-name').textContent = NAME;
  $('#brand-sub').textContent = '船长OPC超级个体 · 一人公司工作台';
  $('#header-note').textContent = company.slogan || ('一个人 · ' + list.length + ' 个 AI 岗位');
  $('#office-title').textContent = '老板，' + list.length + ' 个 AI 岗位已就位，请指示！';
  $('#rail-count').textContent = list.length + ' 个岗位';
  $('#progress-title').textContent = list.length + '岗位进度';
  if (inWorkbench) $('#shell-link').hidden = false;

  var managed = true, office = null, selectedId = null, selectedUntil = 0, msgTimer = 0;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function message(text) { var m = $('#command-message'); m.textContent = text; m.hidden = false; clearTimeout(msgTimer); msgTimer = setTimeout(function () { m.hidden = true; }, 5000); }
  function taskTitle(r) { return r.duties[r.duty % r.duties.length]; }
  function stage(r) { return !managed ? '已暂停' : r.progress >= 96 ? '收尾中' : '工作中'; }

  function render() {
    $('#function-buttons').innerHTML = list.map(function (r) {
      return '<button type="button" class="function-button" data-role="' + esc(r.id) + '" style="--role-color:' + esc(r.color) + '" aria-label="' + pad(r.number) + ' ' + esc(r.name) + '，点一下让他来汇报（模拟）"><img src="sprites/' + r.spriteKey + '.png" alt=""><span class="role-icon" aria-hidden="true">' + r.icon + '</span><strong>' + esc(r.name) + '</strong><span class="function-number">' + pad(r.number) + '</span></button>';
    }).join('');
    $('#role-progress').innerHTML = list.map(function (r) {
      var p = Math.round(r.progress);
      return '<button type="button" class="progress-item" data-role="' + esc(r.id) + '" data-state="working" style="--role-color:' + esc(r.color) + '" title="' + esc(r.name) + ' · ' + esc(taskTitle(r)) + '（模拟）"><span class="progress-top"><img src="sprites/' + r.spriteKey + '.png" alt=""><strong>' + pad(r.number) + ' ' + esc(r.name) + '</strong><span class="progress-meta"><b class="progress-percent">' + p + '<span class="percent-unit">%</span></b><em class="progress-state">' + stage(r) + '</em></span></span><span class="progress-meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><i style="width:' + p + '%"></i></span></button>';
    }).join('');
    $('#approval-summary').textContent = managed ? '托管中 · 模拟推进' : '已暂停 · 进度保留';
    $('#office-summary').textContent = managed ? '托管中 · 项目组协作中（模拟）' : '手动模式 · 点岗位让他来汇报';
  }
  function tick() {
    if (!managed || reduced || document.hidden) return;
    list.forEach(function (r) {
      r.progress += r.speed * (0.4 + Math.random() * 0.8);
      if (r.progress >= 100) { r.progress = 2 + Math.random() * 6; r.duty += 1; }
      var card = $('#role-progress').querySelector('[data-role="' + r.id + '"]'); if (!card) return;
      var p = Math.round(r.progress);
      card.querySelector('.progress-percent').firstChild.textContent = String(p);
      card.querySelector('.progress-meter i').style.width = p + '%';
      card.querySelector('.progress-meter').setAttribute('aria-valuenow', String(p));
      card.querySelector('.progress-state').textContent = stage(r);
    });
  }

  function members() {
    var boss = { id: 'boss', name: '老板', role: NAME + ' 负责人', kind: 'human', status: 'working', spriteKey: '12-D-1', color: '#f5d99a', department: 'ceo' };
    return [boss].concat(list.map(function (r) {
      return { id: r.id, name: r.name, role: r.name, kind: 'ai', status: 'working', color: r.color, spriteKey: r.spriteKey, moduleNumber: r.number, department: r.department, taskTitle: taskTitle(r), progress: Math.round(r.progress) };
    }));
  }
  function tasks() { return list.map(function (r) { return { id: 'sim-' + r.id + '-' + r.duty, assignee: r.id, title: taskTitle(r), status: 'working', progress: Math.round(r.progress) }; }); }

  function fitOffice() {
    requestAnimationFrame(function () {
      var box = $('#dispatch-office-viewport'), surface = $('#office-scroll-surface');
      var filled = innerWidth >= 901, report = $('#report-overlay'), dock = filled ? $('.command-progress') : box;
      if (report && dock && report.parentElement !== dock) dock.append(report);
      box.dataset.sceneFill = String(filled);
      var scale = Math.max(0, (filled ? Math.max : Math.min)(box.clientWidth / 1760, box.clientHeight / 1034));
      surface.style.width = 1760 * scale + 'px'; surface.style.height = 1034 * scale + 'px';
      $('#dispatch-office-fit').style.transform = filled ? 'scale(' + scale + ')' : 'translate(-50%,-50%) scale(' + scale + ')';
      if (office) office.resize();
    });
  }
  function sceneChanged(scene) {
    var rep = scene.report;
    if (scene.phase === 'reporting' && rep && rep.text) {
      $('#report-sentence').textContent = rep.text; $('#report-overlay').hidden = false;
    } else if (scene.phase !== 'reporting') {
      $('#report-overlay').hidden = true;
    }
  }
  function callOver(id) {
    var r = byId[id]; if (!r || !office) return;
    selectedId = id; selectedUntil = performance.now() + 7000;
    var ok = office.simulateReport(id, { taskTitle: taskTitle(r) });
    message(ok ? r.name + '正在走过来汇报（模拟）' : r.name + '前面还有人在汇报，稍等一下');
  }
  function setManaged(v) {
    managed = !!v;
    $('#managed-mode').setAttribute('aria-pressed', String(managed));
    if (office) office.setPaused(!managed || reduced || document.hidden);
    render();
  }

  render();
  office = window.CaptainOffice.mount($('#dispatch-office-canvas'), {
    autoReport: true, officeTitle: NAME + ' · AI 办公室', frontId: 'chief', teams: teams,
    getMembers: members, getTasks: tasks, getTheme: function () { return 'night'; },
    getDepartment: function (m) { return m.department; },
    getSelected: function () { return performance.now() < selectedUntil ? selectedId : null; },
    onSelect: callOver, onSceneChange: sceneChanged
  });
  $('#component-state').textContent = '岗位汇报 · 模拟';
  $('#function-buttons').addEventListener('click', function (e) { var b = e.target.closest('[data-role]'); if (b) callOver(b.getAttribute('data-role')); });
  $('#role-progress').addEventListener('click', function (e) { var b = e.target.closest('[data-role]'); if (b) callOver(b.getAttribute('data-role')); });
  $('#close-report').addEventListener('click', function () { $('#report-overlay').hidden = true; });
  $('#managed-mode').addEventListener('click', function () { setManaged(!managed); });
  $('#command-fullscreen').addEventListener('click', function () {
    try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (_) { message('浏览器没能进入全屏，可以用浏览器自己的全屏'); }
  });
  document.addEventListener('visibilitychange', function () { if (office) office.setPaused(!managed || reduced || document.hidden); });
  document.addEventListener('fullscreenchange', fitOffice);
  window.addEventListener('resize', fitOffice);
  if (typeof ResizeObserver === 'function') new ResizeObserver(fitOffice).observe($('#dispatch-office-viewport'));
  fitOffice();
  setInterval(tick, 400);
})();
