/* 船长OPC 总部大屏 · 美术版候选（2026-12-16）
 * 三维版：房间、墙、家具、小人都是真的三维物体（夜景霓虹风格），能 360 度转、缩放；墙上的地图和大屏裁自 Nano Banana Pro 俯视图（assets/tex/）。
 * Cap-skill 随包版（2026-12-20 从老板 dist/hq-art 原样搬来）：去掉了登录、公司后台、本机记录和私人链接，进度和动态都是模拟的。
 * 第一段（数据、面板、派活、公司后台、动态）照抄自 ../hq/hq.js 2026-12-16 版（只读复用，那边以后改了这里不会跟着变）；
 * 第二段“3D 总部”是这一版自己的：房间矩形在 ROOMS（俯视图 1600×1195 预览坐标）。
 */
import * as THREE from './hq/vendor/three.module.js';
/* ------------------------------- 数据 ------------------------------- */
const GROUPS = [
  { name: '船长室', c: '#f5c451' },
  { name: '选品市场', c: '#ffb86b' },
  { name: '内容投流', c: '#ff7a70' },
  { name: '客户与经营', c: '#b08cff' },
];
// rect: [x0, z0, x1, z1]（米）；door: 门开在哪一边 n/s/w/e
const STATIONS = [
  { id: 'module-08', no: '08', name: '船长知识库', group: '船长室', c: '#f5c451', rect: [-6, -4, 0, 5], anchor: [-3.4, 2.3, -3.7],
    sum: '公司的资料和经验都存在本机 Obsidian，随时查得到', inside: ['关系图谱', '文件列表和搜索', '笔记正文和反向链接'] },
  { id: 'module-06', no: '06', name: '船长 Cap-Skill', group: '船长室', c: '#ffa53a', rect: [0, -4, 6, 5], anchor: [2.8, 1.5, 1.6],
    sum: '一个总入口：听懂你的真实诉求，派给对的智能体', inside: ['人说的话 → AI 听到的 → AI 会做什么', '25 个智能体分五组', '详细版能力地图'] },
  { id: 'module-15', no: '15', name: '全球市场分析', group: '选品市场', c: '#ffb86b', rect: [-21, -14, -10.8, -6], door: 's',
    sum: '整理目标市场的画像、竞品和进入建议', inside: ['市场画像', '竞品观察', '进入建议'] },
  { id: 'module-03', no: '03', name: '全球选品专家', group: '选品市场', c: '#ff8ad8', rect: [-10.4, -14, -0.2, -6], door: 's',
    sum: '从同类带货视频出发，筛出值得测的商品', inside: ['选品拆解原视频', '亚马逊套图', '工厂画廊'] },
  { id: 'module-04', no: '04', name: '船长素材大师', group: '内容投流', c: '#ff7a70', rect: [0.2, -14, 10.4, -6], door: 's',
    sum: '把一件商品变成能直接用的图和视频', inside: ['白底主图 / 带货场景图', 'AI 视频 / 混剪成片', '派活看板：报价 → 确认 → 出图'] },
  { id: 'module-05', no: '05', name: '投流专家', group: '内容投流', c: '#4fe3d0', rect: [10.8, -14, 21, -6], door: 's',
    sum: '看广告花了多少、带来多少成交，给出今天的建议', inside: ['投放总览', '广告计划明细', '今日建议'] },
  { id: 'module-12', no: '12', name: 'OPC自媒体', group: '内容投流', c: '#6fa8ff', rect: [-21, -4, -8, 5], door: 'e', wide: true,
    sum: '一个人的自媒体：选题、内容、发布、获客、复盘', inside: ['选题 → 内容 → 发布', '获客 → 复盘', '原片播放'] },
  { id: 'module-10', no: '10', name: '全球客户管理', group: '客户与经营', c: '#b08cff', rect: [8, -4, 21, 5], door: 'w', wide: true,
    sum: '全球的客户和项目都在一个地球上', inside: ['地球上的项目定位', '客户档案和跟进建议', '案例资料'] },
  { id: 'module-07', no: '07', name: '企业财务', group: '客户与经营', c: '#ffe066', rect: [-21, 7, -6.5, 14], door: 'n', wide: true,
    sum: '一本账看清：赚了多少、钱回来多少、花在哪', inside: ['财务总览', '圆盘分析 / 账目表', '记一笔、导入数据'] },
  { id: 'module-11', no: '11', name: 'AI自动化独立站', group: '客户与经营', c: '#8fd3ff', rect: [6.5, 7, 21, 14], door: 'n', wide: true,
    sum: '说出想法，AI 帮你搭品牌独立站', inside: ['写下品牌和想法', '真实案例', '官网实时预览'] },
];
const PLACES = [
  { key: 'cases', name: '案例', anchor: [-3.6, 1.6, 8.2] },
  { key: 'door', name: '前台 · 大门', anchor: [0.2, 1.4, 9.3] },
  { key: 'warehouse', name: '海外仓货盘', anchor: [3.7, 1.3, 11.3] },
];
/* 房间右侧“数字员工”卡的资料（renderRoom 用；派活面板标题也用 masterOf） */
const RCARD = {
  '15': { xx: '海关', act: '查一个商品在各国海关的进出口数据，帮你挑先做哪个市场',
    can: [['◍', '查各国进口量', '查「手提包」在各国的进口量'], ['↗', '看这几年涨还是跌', '看收纳盒近三年各国进口趋势'], ['◎', '推荐先做的市场', '按进口数据推荐先做的三个市场']],
    tryit: ['查宠物饮水机去年进口最多的五个国家', '比较防晒衣在两个目标国家的进口量', '这个 HS 编码在哪个国家涨得最快'],
    note: ['船长接口：0 美元（查的是各国海关公开统计）', '要等多久：没测过', '要检查：HS 编码对不对、数据是哪一年的'] },
  '03': { xx: '选品', act: '按八个环节给候选商品打 100 分，挑出值得小批量测的',
    can: [['▦', '建候选池', '给美国市场建一个 20 款的候选池'], ['★', '八环节打分', '给这 3 款商品按八环节打分'], ['¥', '利润测算和测试方案', '算一下手提包的利润，出小批量测试方案']],
    tryit: ['从这条带货视频里找值得测的商品', '收纳盒和宠物饮水机哪个先测', '给防晒衣补齐证据缺口'],
    note: ['船长接口：0 美元（用本机 Claude 额度）', '要等多久：没测过', '要检查：运费、佣金、退货率按你的实际改'] },
  '04': { xx: '素材', act: '把一件商品变成能直接用的图和视频：白底主图、带货场景图、AI 视频、混剪成片',
    can: [['▣', '白底主图 / 场景图', '出一组白底主图和场景图'], ['▶', '5 秒 AI 视频', '用商品图生成 5 秒竖屏视频'], ['✂', '带字幕的混剪成片', '剪一条带字幕的带货成片']],
    tryit: ['手提包出一张白底主图、一张咖啡馆场景图', '两个模型各出一版做 A/B 对比', '把今天的素材剪成 9 秒带货成片'],
    note: ['船长接口：出图约 0.02 美元 / 张；混剪 0 美元', '要等多久：出图 33–58 秒 / 张、8 秒混剪约 5 秒（实测）；AI 视频没测过', '要检查：商品颜色、logo、文字和实物对不对'] },
  '05': { xx: '投流', act: '看广告花了多少、带来多少成交，给出今天加减预算的建议；加预算要你点头',
    can: [['▤', '投放总览', '看一下这周广告的花费和成交'], ['≡', '逐条看广告计划', '找出花钱多、成交少的广告计划'], ['✓', '今天的建议', '给今天的预算调整建议']],
    tryit: ['手提包这条广告要不要加预算', '把 ROAS 低于 1.5 的计划列出来', '写一份这周的投流复盘'],
    note: ['船长接口：0 美元（广告费在广告后台另扣）', '要等多久：没测过', '要检查：加预算前看 ROAS 和库存'] },
  '12': { xx: '社媒', act: '找趋势和爆款、拆竞品和达人账号、挖评论里的买家原话',
    can: [['↗', '找这周在涨的话题', '找这周在涨的宠物用品话题'], ['◉', '拆一个达人账号', '拆一个卖收纳盒的达人账号'], ['❝', '挖评论里的买家原话', '把防晒衣爆款视频评论里的买家原话整理出来']],
    tryit: ['拆三条手提包爆款视频的结构', '给素材大师写一份照着拍的脚本要点', '找五个适合合作的达人'],
    note: ['船长接口：0 美元（用本机 Claude 额度）', '要等多久：没测过', '要检查：数据日期、账号是不是同一个市场'] },
  '08': { name: '船长知识库大师', xx: '知识库', act: '把选品记录、爆款拆解、投流复盘存进本机 Obsidian 知识库，随时查得到',
    can: [['⇣', '存一份资料', '把这份投流复盘存进知识库'], ['⌕', '查以前的经验', '查一下以前收纳盒的选品记录'], ['✳', '连成知识图谱', '把选品和投流的笔记连起来']],
    tryit: ['把今天的客服话术整理成一页 SOP', '找出所有提到“退货”的笔记', '给新同事整理一份入门清单'],
    note: ['船长接口：0 美元（存在本机，用本机 Claude 额度）', '要等多久：没测过', '要检查：存进的是哪一个 Obsidian 库'] },
  '06': { name: 'Cap-Skill 总入口', xx: '总入口', act: '先听懂你的真实诉求，再派给对的大师',
    can: [['❝', '听懂一句话', '我想把一款新品卖到海外，从哪开始'], ['⇉', '拆成几步', '把“开一家 TikTok 小店”拆成几步'], ['⤳', '派给对的大师', '这件事该找哪位大师']],
    tryit: ['我手上有一批手提包，怎么卖到美国', '帮我安排这周的上新流程', '你一共能做哪些事'],
    note: ['船长接口：0 美元（用本机 Claude 额度）', '要等多久：没测过', '要检查：它派给的大师对不对'] },
  '10': { xx: '客服', act: '把各平台的买家消息收进一个收件台，AI 先回常见问题，搞不定转真人',
    can: [['▥', '统一收件台', '把 TikTok 和独立站的消息接进一个收件台'], ['⚡', 'AI 先回常见问题', '写 10 条物流和退货的常见回复'], ['☎', '转人工', '设置哪些问题转真人接手']],
    tryit: ['宠物饮水机买家问漏水怎么回', '整理这周最多人问的五个问题', '写一段催好评的话术'],
    note: ['船长接口：0 美元（用本机 Claude 额度）', '要等多久：没测过', '要检查：退款、赔付类回复发出前要真人看'] },
  '07': { xx: '收款', act: '海外的钱怎么合规收回来、换成人民币，每笔回款和手续费对得上',
    can: [['⬚', '选收款方式', '按我的店铺情况推荐收款工具'], ['≋', '核对回款和手续费', '核对这个月的回款和手续费'], ['⇄', '换汇结汇的路', '美元回款怎么换成人民币最省']],
    tryit: ['个人和公司收款有什么区别', '列出这个月还没到账的回款', '算一下这笔回款扣了多少手续费'],
    note: ['船长接口：0 美元（用本机 Claude 额度）', '要等多久：没测过', '要检查：税务和合规结论要找专业人士确认'] },
  '11': { xx: '建站', act: '为独立站选平台、搭首页和商品页、结账页，先在本机出候选给你看',
    can: [['⌂', '选建站平台', '按我的预算推荐建站平台'], ['▭', '首页和商品页', '给手提包做一个品牌首页和商品页'], ['◫', '本机候选预览', '先在本机出两版首页候选']],
    tryit: ['把收纳盒做成一页落地页', '给独立站写关于我们和退换货政策', '检查结账页少了哪些信息'],
    note: ['船长接口：0 美元（用本机 Claude 额度）', '要等多久：没测过', '要检查：价格、运费、退换货政策和实际一致'] },
};
const RFLOW = { // 上下游：按动线（主线 15→03→04→11→05→10、04/05 审批、10→08 和 05→08 回流、07 收账单、12 送爆款结构）
  '06': [['前台'], ['15']], '15': [['06'], ['03']], '03': [['15'], ['04']], '04': [['03', '12'], ['11']], '11': [['04'], ['05']],
  '05': [['11'], ['10', '08']], '10': [['05'], ['08']], '08': [['10', '05'], []], '07': [['04', '05', '11'], []], '12': [[], ['04']] };
const RAPPROVE = { '04': '出图报价', '05': '投放预算' };
function masterOf(no) { return RCARD[no]?.name || (RCARD[no] ? `船长${RCARD[no].xx}大师` : (STATIONS.find((x) => x.no === no)?.name || no)); }
const RECENT_IMG = ['main-nano', 'scene-nano', 'scene-gpt', '3view-nano', '3view-gpt']; // 04 今天真实出的 5 张图（缩小副本，原图在 modules/module-04/assets/material-20261216/）
const PHRASES = ['收到！', '交给你了', '这个我来', '通过 ✓', '好，马上看', '同意这个方案', '不错，过了', '看下细节', '已归档', '下一步'];
/* ------------------------------- 学员定制（Cap-skill 船长工作台大师） ------------------------------- */
/* 工作台文件夹里有 data/company.js（window.WB_COMPANY）时，按公司配置换公司名、标题、口号、岗位、颜色、房间里的文字和图；
 * 没有时 HQ 是 null，下面每一处改动都不生效，画面和老板原版一模一样。
 * 字段见 Cap-skill 工作台大师 references/state-contract.md 的 theme.look_options.hq_art。楼的布局不变，最多 10 间房。 */
const HQ_SLOTS_SKILL = { '15': 'cap-tiktok-customs', '03': 'cap-tiktok-selection', '04': 'cap-tiktok-creative', '05': 'cap-tiktok-ads', '12': 'cap-tiktok-social', '08': 'cap-tiktok-knowledge', '06': 'cap-skill', '10': 'cap-tiktok-service', '07': 'cap-tiktok-payments', '11': 'cap-tiktok-site' };
const HQ_ROUTE = ['15', '03', '04', '11', '05', '10']; // 跑一单走的房间（楼里的路线不变；空房间跳过）
const HQ_PALETTES = { // 三套房间配色：captain 船长原色 / ocean 深海蓝 / sunset 落日橙
  captain: Object.fromEntries(STATIONS.map((s) => [s.no, s.c])),
  ocean: { '08': '#7fd4ff', '06': '#4fb3ff', '15': '#5fe0d0', '03': '#6fa8ff', '04': '#8f8cff', '05': '#4fe3a8', '12': '#9fd8ff', '10': '#b08cff', '07': '#7be3ff', '11': '#5fc0e8' },
  sunset: { '08': '#ffcf6a', '06': '#ff9a4a', '15': '#ffb86b', '03': '#ff7a8a', '04': '#ff6f61', '05': '#ffd166', '12': '#ff8ad8', '10': '#e88cff', '07': '#ffe066', '11': '#ffa07a' },
};
const HQ = (() => {
  const C = window.WB_COMPANY;
  if (!C || typeof C !== 'object' || !Array.isArray(C.roles) || !C.roles.length) return null;
  const O = (C.theme && C.theme.look_options && C.theme.look_options.hq_art) || {}, co = C.company || {};
  const str = (v, d = '') => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' ? String(v) : d);
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : []);
  const hex = (v) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : '');
  const url = (p) => { p = str(p); if (!p || /^[a-z]+:/i.test(p) || p.startsWith('/') || p.includes('..')) return ''; return '../' + p.replace(/^\.\//, ''); }; // 只认工作台文件夹里的文件（按工作台根目录写相对路径）
  const SLOTS = STATIONS.map((s) => s.no), pal = HQ_PALETTES[O.palette] || HQ_PALETTES.captain;
  const roles = C.roles.filter((r) => r && typeof r.id === 'string' && str(r.name)), byId = new Map(roles.map((r) => [r.id, r]));
  const rooms = {}, used = new Set();
  const listed = Array.isArray(O.rooms) ? O.rooms.filter((x) => x && SLOTS.includes(String(x.slot))) : [];
  listed.forEach((x) => { const k = String(x.slot); rooms[k] = { ...x, slot: k }; if (byId.has(x.role)) used.add(x.role); });
  if (!listed.length) { // 没写 rooms：统筹类岗位进 06 总入口，其余先排跑一单那条线，再排 12、07、08
    const chief = roles.find((r) => /^(chief|boss|hub|lead|coordinator)/.test(r.id) || /统筹|总入口|总控|调度|总助|助理/.test(r.name));
    if (chief) { rooms['06'] = { slot: '06', role: chief.id }; used.add(chief.id); }
    const order = [...(chief ? [] : ['06']), ...HQ_ROUTE, '12', '07', '08'];
    roles.filter((r) => !used.has(r.id)).slice(0, order.length).forEach((r, k) => { rooms[order[k]] = { slot: order[k], role: r.id }; used.add(r.id); });
  }
  const extra = roles.filter((r) => !used.has(r.id));
  const GROUP_OF = { '08': '指挥室', '06': '指挥室', '15': '选品市场', '03': '选品市场', '04': '内容投流', '05': '内容投流', '12': '内容投流', '10': '客户与经营', '07': '客户与经营', '11': '客户与经营' };
  const ICONS = ['◎', '▤', '✓', '↗'];
  const short = (n) => n.replace(/^(船长|AI ?)/, '').replace(/(专家|管家|助理|大师|经理|主管|专员|岗位|岗)$/, '') || n;
  const H = { owner: str(O.owner, str(co.name, '我的公司')), name: str(co.name, '我的公司'), extra, rooms, plates: {}, work: {}, img: {}, face: {}, closes: {}, vids: {}, model: {}, keep: {}, run: {}, after: {}, approve: {} };
  H.title = str(O.title, H.name); H.slogan = str(O.slogan, str(co.slogan, 'AI 出海工作台'));
  H.logo = str(O.logo, str(co.mark, H.name.slice(0, 1)) + ' AI');
  H.tagline = str(O.tagline, roles.length > 10 ? `${roles.length} 个 AI 岗位（楼里 10 间）· 一个人的跨国公司` : `${roles.length} 个 AI 岗位 · 一个人的跨国公司`);
  STATIONS.forEach((s) => {
    const x = rooms[s.no] || {}, r = byId.get(x.role);
    s.dn = str(x.no, r ? s.no : '--'); // 空房间不占编号
    if (!r) {
      Object.assign(s, { empty: true, id: 'empty-' + s.no, name: str(x.name, '空房间 · 待招聘'), group: '待招聘', c: '#596078', sum: '这间还空着：给它安排一个岗位，房间就会亮灯、有人上岗', inside: ['待招聘'] });
      RCARD[s.no] = { name: '空房间 · 待招聘', act: '', can: [], tryit: [], note: ['3D 楼最多 10 间房，这间还空着', '回对话说“给这间安排岗位”'] };
      H.plates[s.no] = ''; H.work[s.no] = ['待招聘']; H.face[s.no] = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
      return;
    }
    const duties = arr(r.duties).slice(0, 5), outs = arr(r.outputs).slice(0, 4);
    Object.assign(s, { role: r, id: r.id, name: str(x.name, r.name), group: str(x.group, str(r.group, GROUP_OF[s.no])), c: hex(x.color) || pal[s.no] || s.c, sum: str(x.sum, str(r.title, r.name)), inside: duties.length ? duties.slice(0, 4) : [r.name] });
    const call = str(x.call, short(s.name)), can = Array.isArray(x.can) ? x.can.map((c, k) => (Array.isArray(c) ? [str(c[0], ICONS[k % 4]), str(c[1]), str(c[2], str(c[1]))] : [ICONS[k % 4], str(c), str(c)])).filter((c) => c[1]) : [];
    RCARD[s.no] = {
      name: str(x.master, s.name), xx: call, act: str(x.act, str(r.title, s.sum)),
      can: (can.length ? can : s.inside.map((d, k) => [ICONS[k % 4], d, d])).slice(0, 3),
      tryit: (arr(x.try).length ? arr(x.try) : outs.length ? outs.map((o) => `出一份${o}`) : s.inside.map((d) => `今天先${d}`)).slice(0, 3),
      note: (arr(x.note).length ? arr(x.note) : ['进度和数字都是模拟的，接上真实数据才会变真', '会花钱的动作先报价，你点头才做', '要检查：交出来的东西和你的实际业务对不对']).slice(0, 4),
    };
    H.plates[s.no] = str(x.plate, call.length <= 4 ? call + (/[A-Za-z]$/.test(call) ? '' : '大师') : call).slice(0, 8);
    H.work[s.no] = arr(x.say).length ? arr(x.say) : [...s.inside, ...outs.map((o) => `${o}好了`)];
    H.model[s.no] = /^(master-\d\d|staff-[mf]\d|boss)$/.test(str(x.model)) ? x.model : '';
    H.face[s.no] = url(x.face) || `assets/masters/master-${/^master-\d\d$/.test(H.model[s.no]) ? H.model[s.no].slice(7) : s.no}.png?v=m1`;
    H.img[s.no] = url(x.image); H.closes[s.no] = arr(x.closeups).map(url).filter(Boolean); H.vids[s.no] = url(x.video);
    H.keep[s.no] = x.detail === 'original' || (x.detail !== 'auto' && r.executor && r.executor.skill === HQ_SLOTS_SKILL[s.no]);
    H.run[s.no] = str(x.run, `「{p}」· ${s.inside[0]}`); H.after[s.no] = str(x.after, '批了，开工');
    const ap = x.approve === false ? '' : str(x.approve, { 'cap-tiktok-creative': '出图报价', 'cap-tiktok-ads': '投放预算' }[r.executor && r.executor.skill] || '');
    if (ap) H.approve[s.no] = ap;
  });
  /* 大堂里的两块名牌：老板原版是“案例”“海外仓货盘”，学员版默认换成通用的叫法，可在 places 里改 */
  const pl = O.places || {};
  PLACES.forEach((p) => { if (p.key === 'cases') p.name = str(pl.cases, '案例墙'); else if (p.key === 'warehouse') p.name = str(pl.warehouse, '货盘仓库'); else if (p.key === 'door') p.name = str(pl.door, p.name); });
  const on = (no) => { const s = STATIONS.find((x) => x.no === no); return !!s && !s.empty; };
  H.on = on;
  /* 分组：按房间顺序取前 4 个（底部分组进度只放得下 4 个） */
  GROUPS.length = 0;
  STATIONS.forEach((s) => { if (!s.empty && GROUPS.length < 4 && !GROUPS.some((g) => g.name === s.group)) GROUPS.push({ name: s.group, c: s.c }); });
  /* 上下游、审批 */
  const route = HQ_ROUTE.filter(on); H.route = route;
  Object.keys(RFLOW).forEach((k) => delete RFLOW[k]); Object.keys(RAPPROVE).forEach((k) => delete RAPPROVE[k]);
  Object.assign(RAPPROVE, H.approve);
  const link = (a, b) => { if (!on(a) || !on(b)) return; (RFLOW[a] ||= [[], []])[1].push(b); (RFLOW[b] ||= [[], []])[0].push(a); };
  if (on('06')) { (RFLOW['06'] ||= [[], []])[0].push('前台'); if (route[0]) link('06', route[0]); } else if (route[0]) (RFLOW[route[0]] ||= [[], []])[0].push('前台');
  route.forEach((no, k) => { if (k) link(route[k - 1], no); });
  if (on('12') && on('04')) link('12', '04');
  for (const no of ['04', '05', '11']) if (on('07')) link(no, '07');
  for (const no of ['05', '10']) if (on('08')) link(no, '08');
  /* 跑一单：每一步的说法和它落在哪间房 */
  const dn = (no) => STATIONS.find((x) => x.no === no).dn, nm = (no) => short(STATIONS.find((x) => x.no === no).name);
  H.steps = ['前台接单', on('06') ? `送到 ${dn('06')} ${nm('06')}` : '送去派单', route[0] ? `派给 ${dn(route[0])} ${nm(route[0])}` : '派单'];
  H.stepAt = [null, on('06') ? { no: '06', here: false } : null, on('06') ? { no: '06', here: true } : null];
  H.idx = { carry: {}, stop: {}, appr: {}, after: {} };
  route.forEach((no) => {
    H.idx.carry[no] = H.steps.length; H.steps.push(`送到 ${dn(no)} ${nm(no)}`); H.stepAt.push({ no, here: false });
    H.idx.stop[no] = H.steps.length; H.steps.push(`${dn(no)} ${nm(no)} · ${STATIONS.find((x) => x.no === no).inside[0]}`); H.stepAt.push({ no, here: true });
    if (H.approve[no]) { H.idx.appr[no] = H.steps.length; H.steps.push(`${dn(no)} ${H.approve[no]} · 等老板批`); H.stepAt.push({ no, here: true }); H.idx.after[no] = H.steps.length; H.steps.push(`${dn(no)} ${H.after[no]}`); H.stepAt.push({ no, here: true }); }
  });
  H.products = arr(O.products).length ? arr(O.products).slice(0, 8) : ['一件新品', '爆款候选', '老客复购'];
  H.msg = (no, p) => H.run[no].replace(/\{p\}/g, p);
  H.call = (no) => RCARD[no]?.xx || nm(no);
  H.stats = (Array.isArray(O.stats) && O.stats.length ? O.stats : (Array.isArray(C.kpis) ? C.kpis : []).map((k) => ({ value: k && k.sim && k.sim.start != null ? (k.prefix || '') + k.sim.start + (k.unit || '') : '—', label: k && k.label }))).filter((x) => x && str(x.label)).slice(0, 4).map((x) => ({ value: str(x.value, '—'), label: str(x.label) }));
  /* 近景：成品图和成片视频只用学员自己放进工作台的文件；没给就是占位图，不带老板 04 房的手提包和视频 */
  const ph = {};
  H.close = (n) => { const k = RECENT_IMG.indexOf(n), own = H.closes['04'] || []; if (own.length) return own[(k < 0 ? 0 : k) % own.length]; return (ph[n] ||= phURL(n.startsWith('3view') ? '三视图放这里' : '成品图放这里', STATIONS.find((x) => x.no === '04').c)); };
  H.recent = (no) => H.closes[no] || [];
  H.video = (no) => H.vids[no] || '';
  H.mon = (no) => { const s = STATIONS.find((x) => x.no === no); return s.empty ? ['空房间', '待招聘'] : [nm(no), s.inside[0]]; };
  H.detail = (no) => { const s = STATIONS.find((x) => x.no === no); return s.empty ? null : H.keep[no] ? DETAIL[no] : genDetail; };
  return H;
})();
function SN0(no) { return STATIONS.find((s) => s.no === no); } // 场景搭建时 SN 还没定义，先用这个
function phURL(text, c) { // 占位图：学员还没放自己的成品图时用
  const cv = document.createElement('canvas'); cv.width = 560; cv.height = 660; const g = cv.getContext('2d');
  g.fillStyle = '#141824'; g.fillRect(0, 0, 560, 660); g.strokeStyle = c; g.lineWidth = 6; g.setLineDash([18, 14]); g.strokeRect(24, 24, 512, 612); g.setLineDash([]);
  g.fillStyle = c; g.font = `700 44px "PingFang SC","Microsoft YaHei",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 280, 300);
  g.fillStyle = '#9aa3b8'; g.font = `500 28px "PingFang SC","Microsoft YaHei",sans-serif`; g.fillText('换成你自己的文件', 280, 370);
  return cv.toDataURL('image/png');
}
function hqFit(g, text, px, maxW, weight = 700) { // 字太长就缩小，放得进 maxW
  const fam = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  let p = px; g.font = `${weight} ${p}px ${fam}`;
  while (p > 12 && g.measureText(text).width > maxW) { p -= 4; g.font = `${weight} ${p}px ${fam}`; }
  return p;
}
function hqDom() { // 页面上的公司名、标题、口号、统计数字和侧栏（只在有学员配置时跑）
  const n = STATIONS.filter((s) => !s.empty).length;
  document.title = `${HQ.name} · 3D 工作台`;
  const st = document.createElement('style');
  st.textContent = '.card.empty,.tag.empty{opacity:.42;filter:grayscale(.7)}#hq-extra{margin:.6em 0 0;font-size:.95em;color:#9aa3b8;line-height:1.5}#hq-extra b{color:#fff}';
  document.head.append(st);
  $('.brand .en').textContent = HQ.title; $('.brand .zh').textContent = HQ.slogan; $('.brand .sub').textContent = HQ.tagline;
  const fit = (sel, n) => { const e = $(sel), len = [...e.textContent].length; if (len <= n) return; const em = parseFloat(getComputedStyle(e).fontSize) / parseFloat(getComputedStyle(e.parentElement).fontSize); e.style.fontSize = (em * Math.max(0.55, n / len)).toFixed(3) + 'em'; }; // 字多就按比例缩小（跟着页面缩放），不换成好几行
  fit('.brand .en', 8); fit('.brand .zh', 9);
  $('.total .cap small').textContent = `${n} 个岗位平均`;
  const dl = $('.stats'), cells = [...dl.children];
  cells[1].querySelector('dt').textContent = n;
  cells.slice(2).forEach((c, k) => { const x = HQ.stats[k]; if (!x) { c.remove(); return; } c.querySelector('dt').textContent = x.value; c.querySelector('dd').textContent = x.label + ' · 模拟'; });
  $('#pill-overview b.amber').textContent = n;
  if (HQ.extra.length) {
    const p = el('p', '', `另有 <b>${HQ.extra.length}</b> 个岗位没进楼：${HQ.extra.map((r) => esc(r.name)).join('、')}（3D 楼最多 10 间房，它们在 <a href="../index.html?shell=1">派活看板</a> 里照常干活）`);
    p.id = 'hq-extra'; dl.after(p);
  }
  const shell = el('a', 'btn', '派活看板'); shell.href = '../index.html?shell=1'; shell.title = '回到工作台的派活看板（全部岗位、数据插座都在那里）';
  $('#btn-home')?.before(shell);
}

const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let seed = 20261215;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const pad = (n) => String(n).padStart(2, '0');

/* ------------------------------- 面板 ------------------------------- */
const hud = $('#hud'), labelsEl = $('#labels');
const state = { focus: -1, group: null, tour: false, noGL: false, desk: -1, flow: 'solo', urgent: false };
STATIONS.forEach((s) => { s.p = s.empty ? 0 : 5 + Math.floor(Math.random() * 85); s.rate = 0.5 + Math.random() * 1.6; s.hold = 0; });

const cardsEl = $('#cards'), groupsEl = $('#groups'), tabsEl = $('#tabs'), segEl = $('#segbar');
STATIONS.forEach((s, i) => {
  const b = el('button', s.empty ? 'card empty' : 'card', `<span class="l1"><span class="nm">${s.name}</span><span class="pc">0%</span></span><span class="l2"><i>${s.dn || s.no}</i>${s.group}<u></u></span>`);
  b.type = 'button'; b.style.setProperty('--c', s.c); b.title = '打开 ' + s.name; s.cardN = b.querySelector('u');
  b.addEventListener('click', () => enter(i)); // 底部卡片：随包版没有岗位功能页，点了打开这间房
  cardsEl.append(b); s.card = b; s.cardPc = b.querySelector('.pc');
  const seg = el('i'); seg.style.setProperty('--c', s.c); segEl.append(seg); s.seg = seg;
});
// 工具入口：不是岗位，画面里没有房间，也不派活；排在岗位卡片后面最后一列，点了直接打开（2026-12-16 用户要求加入盘中工作台）
const TOOLS = [];
TOOLS.forEach((t) => {
  const b = el('button', 'card tool', `<span class="l1"><span class="nm">${t.name}</span><span class="pc">→</span></span><span class="l2"><i>${t.tag}</i>${t.sub}</span>`);
  b.type = 'button'; b.style.setProperty('--c', t.c); b.style.setProperty('--p', '100%'); b.title = '打开 ' + t.name;
  b.addEventListener('click', () => window.location.assign(t.href));
  cardsEl.append(b); t.card = b;
});
GROUPS.forEach((g) => {
  const b = el('button', 'grp', `<span class="l1"><span class="nm">${g.name}</span><span class="pc">0%</span></span><span class="l2">${STATIONS.filter((s) => s.group === g.name).map((s) => s.name).join(' · ')}</span>`);
  b.type = 'button'; b.style.setProperty('--c', g.c);
  b.addEventListener('click', () => setGroup(g.name));
  groupsEl.append(b); g.el = b; g.pc = b.querySelector('.pc');
});
[{ name: '全景', v: null }, ...GROUPS.map((g) => ({ name: g.name, v: g.name }))].forEach((t) => {
  const b = el('button', 'btn', t.name); b.type = 'button';
  b.addEventListener('click', () => setGroup(t.v));
  tabsEl.append(b); t.el = b; (tabsEl.items ||= []).push(t);
});

/* ------------------------------- 派活 ------------------------------- */
/* 随包版：任务和“谁来做”只在这次打开的页面里（不写进浏览器存储，刷新就清空）。
 * 任务：{ id, name, type, urgent, steps: [{ s: 岗位 id, label, review }], at: 走到第几步, t }；at 等于 steps.length 就是做完了。 */
const LS_TASKS = 'tasks', LS_STAFF = 'staff';
const loadJSON = (k, d) => d;
const saveJSON = () => {};
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tasks = loadJSON(LS_TASKS, []);
if (!Array.isArray(tasks)) tasks = [];
tasks = tasks.filter((t) => t && typeof t.name === 'string' && Array.isArray(t.steps) && t.steps.length && Number.isInteger(t.at));
let staff = loadJSON(LS_STAFF, {});
if (!staff || typeof staff !== 'object' || Array.isArray(staff)) staff = {};
let applyStaff = () => {};
const byNo = (no) => STATIONS.find((s) => s.no === no);
const byId = (id) => STATIONS.find((s) => s.id === id);
const staffOf = (s) => (staff[s.id]?.kind === 'human' ? { human: true, name: (staff[s.id].name || '').trim() || '真人' } : { human: false, name: 'AI' });
// 跨岗位的流程：[岗位编号, 这一步做什么, 要不要负责人审]
let FLOWS = [
  { key: 'solo', name: '只派这个岗位' },
  { key: 'research', name: '市场调研', steps: [['15', '市场调研', 1], ['08', '存进知识库']] },
  { key: 'launch', name: '新品上架', steps: [['15', '市场调研'], ['03', '选品评估', 1], ['04', '素材制作'], ['11', '商品上架', 1], ['05', '开始投放']] },
  { key: 'content', name: '内容生产', steps: [['03', '卖点拆解'], ['04', '素材制作', 1], ['12', '发布'], ['05', '投流放量']] },
  { key: 'ads', name: '广告投放', steps: [['04', '广告素材'], ['05', '搭建计划', 1], ['07', '核对预算', 1]] },
  { key: 'site', name: '独立站搭建', steps: [['15', '市场定位'], ['11', '搭站', 1], ['04', '页面素材'], ['05', '引流']] },
  { key: 'client', name: '客户跟进', steps: [['10', '跟进客户', 1], ['07', '回款对账'], ['08', '归档']] },
  { key: 'kb', name: '经验沉淀', steps: [['06', '整理要点'], ['08', '存进知识库', 1]] },
];
const onHand = (s) => tasks.filter((t) => t.at < t.steps.length && t.steps[t.at].s === s.id);
function buildSteps(s, key, parts) {
  const f = FLOWS.find((x) => x.key === key);
  if (!f || !f.steps) return Array.from({ length: parts }, (_, k) => ({ s: s.id, label: parts > 1 ? `第 ${k + 1}/${parts} 项` : '完成任务', review: k === parts - 1 }));
  return f.steps.map(([no, label, review]) => ({ s: byNo(no).id, label, review: !!review }));
}
function renderTasks() {
  STATIONS.forEach((s) => {
    const n = onHand(s).length, who = staffOf(s);
    if (s.cardN) s.cardN.textContent = n ? n + ' 项' : '';
    if (s.tagN) s.tagN.textContent = n ? n : '';
    if (s.tagWho) s.tagWho.textContent = who.human ? '真人 · ' + who.name : live.on && !s.online && n ? '执行器未上线' : '';
  });
}
function advance(task) {
  const step = task.steps[task.at], s = byId(step.s);
  task.at += 1;
  const next = task.steps[task.at];
  if (!next) pushFeed(`交付 · ${esc(task.name)}`, s, true);
  else if (next.s !== step.s) pushFeed(`${esc(task.name)} → ${next.label}`, byId(next.s), true);
  saveJSON(LS_TASKS, tasks); renderTasks(); renderDesk(); renderSelection();
}
function removeTask(task) { tasks = tasks.filter((t) => t !== task); saveJSON(LS_TASKS, tasks); renderTasks(); renderDesk(); renderSelection(); }

const modal = $('#modal'), mName = $('#m-name'), mParts = $('#m-parts'), mHuman = $('#m-human');
function renderDesk() {
  const open = state.desk >= 0;
  modal.hidden = !open;
  STATIONS.forEach((s, i) => { if (s.frame) s.frame.visible = i === state.focus || i === state.desk; });
  if (!open) return;
  const s = STATIONS[state.desk], who = staffOf(s);
  modal.style.setProperty('--c', s.c); setDeskArt(s);
  $('#m-title').innerHTML = `交给 <b>${masterOf(s.no)}</b> · 新增任务`;
  $('#m-sum').textContent = `${s.dn || s.no} · ${s.group} · ${s.sum}`;
  const flows = FLOWS.filter((f) => !f.steps || f.steps.some(([no]) => no === s.no));
  if (!flows.some((f) => f.key === state.flow)) state.flow = 'solo';
  const typesEl = $('#m-types'); typesEl.textContent = '';
  flows.forEach((f) => {
    const b = el('button', f.key === state.flow ? 'on' : '', f.name); b.type = 'button';
    b.addEventListener('click', () => { state.flow = f.key; renderDesk(); });
    typesEl.append(b);
  });
  const solo = state.flow === 'solo', parts = Number(mParts.value) || 1;
  $('#m-parts-box').classList.toggle('off', !solo);
  const steps = buildSteps(s, state.flow, parts);
  $('#m-parts-n').textContent = solo ? parts : steps.length;
  $('#m-flow').innerHTML = steps.map((st) => {
    const r = byId(st.s), w = staffOf(r);
    return `<span style="--c:${r.c}">${r.name} · ${st.label}${st.review ? `<em>${w.human ? esc(w.name) + '（真人）' : 'AI'} 审</em>` : ''}</span>`;
  }).join('<i>→</i>');
  $('#m-pri').querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.v === '1') === state.urgent));
  $('#m-staff').querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.v === 'human') === who.human));
  mHuman.hidden = !who.human;
  if (document.activeElement !== mHuman) mHuman.value = staff[s.id]?.name || '';
  const list = onHand(s), ol = $('#m-tasks'); ol.textContent = '';
  $('#m-count').textContent = list.length;
  if (!list.length) ol.append(el('li', 'none', '还没有活。左边填好，点“派活”。'));
  list.forEach((t) => {
    const li = el('li', t.urgent ? 'urgent' : '', `<b>${esc(t.name)}</b><button type="button" class="ok">完成这步 ✓</button><button type="button" class="del" aria-label="删除">×</button><small>${t.urgent ? '加急 · ' : ''}${esc(t.steps[t.at].label)} · 第 ${t.at + 1}/${t.steps.length} 步${t.steps[t.at].review ? ' · 要审' : ''}</small>`);
    li.style.setProperty('--c', s.c);
    li.querySelector('.ok').addEventListener('click', () => advance(t));
    li.querySelector('.del').addEventListener('click', () => removeTask(t));
    ol.append(li);
  });
}
function openDesk(i) { state.tour = false; state.desk = i; state.flow = live.on && STATIONS[i].no === '15' ? 'research' : 'solo'; state.urgent = false; mName.value = ''; $('#m-input').value = ''; mName.classList.remove('bad'); renderDesk(); renderSelection(); if (!modal.hidden) mName.focus(); }
function closeDesk() { state.desk = -1; renderDesk(); }
function sendTask() {
  const s = STATIONS[state.desk], name = mName.value.trim();
  if (!s) return;
  if (!name) { mName.classList.remove('bad'); void mName.offsetWidth; mName.classList.add('bad'); mName.focus(); return; }
  const task = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, type: state.flow, urgent: state.urgent, steps: buildSteps(s, state.flow, Number(mParts.value) || 1), at: 0, t: Date.now() };
  if (task.urgent) tasks.unshift(task); else tasks.push(task);
  saveJSON(LS_TASKS, tasks);
  pushFeed(`${task.urgent ? '加急' : '派单'} · ${esc(name)} →`, byId(task.steps[0].s), true);
  renderTasks(); closeDesk();
}
mName.addEventListener('input', () => mName.classList.remove('bad'));
mName.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) sendTask(); });
mParts.addEventListener('input', renderDesk);
$('#m-pri').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.urgent = b.dataset.v === '1'; renderDesk(); } });
$('#m-staff').addEventListener('click', (e) => {
  const b = e.target.closest('button'), s = STATIONS[state.desk]; if (!b || !s) return;
  staff[s.id] = { kind: b.dataset.v, name: staff[s.id]?.name || '' };
  saveJSON(LS_STAFF, staff); applyStaff(); renderTasks(); renderDesk(); if (b.dataset.v === 'human') mHuman.focus();
});
mHuman.addEventListener('input', () => { const s = STATIONS[state.desk]; if (!s) return; staff[s.id] = { kind: 'human', name: mHuman.value.slice(0, 12) }; if (!live.on) saveJSON(LS_STAFF, staff); renderTasks(); renderDesk(); });
$('#m-send').addEventListener('click', sendTask);
$('#m-cancel').addEventListener('click', closeDesk);
$('#m-close').addEventListener('click', closeDesk);
$('#m-enter').addEventListener('click', () => enter(state.desk));
modal.addEventListener('pointerdown', (e) => { if (e.target === modal) closeDesk(); });
renderTasks();

/* ------------------------------- 公司后台 ------------------------------- */
/* Cap-skill 随包版（2027船长3D工作台）：不带登录、公司后台和 /api 接口。下面几个名字留着，是因为上面派活的代码还会问一句“连没连后台”。 */
const live = { on: false };
const isBoss = () => false;
const viewer = { hidden: true }, account = { hidden: true };
function poll() {}

function renderHud() {
  const pool = live.on ? STATIONS.filter((s) => !s.idle) : STATIONS.filter((s) => !s.empty);
  const total = pool.length ? Math.round(pool.reduce((a, s) => a + s.p, 0) / pool.length) : 0;
  $('#total-num').textContent = total;
  const busy = live.on ? STATIONS.filter((s) => onHand(s).length).length : STATIONS.filter((s) => !s.empty && s.p < 100).length;
  $('#st-busy').textContent = busy; $('#pill-busy').textContent = busy;
  STATIONS.forEach((s) => {
    const p = Math.round(s.p);
    s.card.style.setProperty('--p', p + '%'); s.cardPc.textContent = p + '%';
    s.seg.classList.toggle('on', live.on ? !s.idle && s.p < 100 : s.p < 100);
    if (s.tagPc) s.tagPc.textContent = live.on && s.idle ? '空闲' : p >= 100 ? '已交付' : p + '%';
    s.tag?.style.setProperty('--p', p + '%');
  });
  GROUPS.forEach((g) => {
    const list = STATIONS.filter((s) => s.group === g.name);
    const p = Math.round(list.reduce((a, s) => a + s.p, 0) / list.length);
    g.el.style.setProperty('--p', p + '%'); g.pc.textContent = p + '%';
  });
}
function renderSelection() {
  const f = state.focus >= 0 ? STATIONS[state.focus] : null;
  STATIONS.forEach((s, i) => {
    s.card.classList.toggle('sel', i === state.focus);
    s.card.classList.toggle('dim', f ? i !== state.focus : !!state.group && s.group !== state.group);
    s.tag?.classList.toggle('sel', i === state.focus);
    if (s.frame) s.frame.visible = i === state.focus || i === state.desk;
  });
  TOOLS.forEach((t) => t.card.classList.toggle('dim', !!f || !!state.group));
  tabsEl.items.forEach((t) => t.el.classList.toggle('on', !f && t.v === state.group));
  $('#pill-overview').hidden = !!f; $('#pill-focus').hidden = !f;
  hud.classList.toggle('focused', !!f);
  groupsEl.hidden = !!f; $('#detail').hidden = !f;
  $('#feed-scope').textContent = f ? f.no : state.group ? state.group : 'ALL';
  if (f) {
    $('#pill-focus').style.setProperty('--fc', f.c);
    $('#focus-no').textContent = f.dn || f.no; $('#focus-name').textContent = f.name;
    $('#row2-cap').innerHTML = `这间在做什么 <small>${f.dn || f.no} · ${f.name}</small>`;
    const d = $('#detail'); d.style.setProperty('--c', f.c);
    const list = onHand(f), who = staffOf(f);
    const items = list.length ? list.slice(0, 4).map((t) => `<li>${t.urgent ? '加急 · ' : ''}${esc(t.name)}（${esc(t.steps[t.at].label)}）</li>`).join('') : `<li>还没有派活 · ${f.sum}</li>`;
    d.innerHTML = `<span class="who"><small>${f.dn || f.no}</small>${f.name}</span><span class="st">${who.human ? '真人 · ' + esc(who.name) : 'AI 智能体'} · 手上 <b>${list.length}</b> 项</span><ul>${items}</ul><button class="btn solid" type="button">派活 →</button>`;
    d.querySelector('button').addEventListener('click', () => openDesk(state.focus));
  } else {
    $('#row2-cap').textContent = '分组进度';
  }
  $('#btn-view').querySelector('b').textContent = state.tour ? '巡游' : f ? '岗位' : '全景';
  $('#btn-view').setAttribute('aria-pressed', String(state.tour));
}
function enter(i) { try { if (i >= 0 && i !== roomAt) openRoom(i); } catch (e) { /* 页面还在加载 */ } } // 随包版没有岗位功能页：改成打开这间房
/** 点岗位：直接打开派活面板，镜头不动。巡游时才把镜头推到那一间。 */
function choose(i, fromTour = false) {
  if (!fromTour) return openRoom(i); // 美术版：点房间先进这间的整屏画面，派活在画面里
  state.focus = i; state.group = null;
  renderSelection(); applyView();
}
function setGroup(name) {
  state.tour = false; state.focus = -1; state.group = name;
  renderSelection(); applyView();
}
$('#btn-back').addEventListener('click', () => setGroup(null));
$('#btn-enter').addEventListener('click', () => enter(state.focus));
$('#btn-enter').textContent = '进入岗位页 →';
$('#btn-view').addEventListener('click', () => {
  state.tour = !state.tour;
  if (state.tour) { tourAt = 0; choose((state.focus + 1) % STATIONS.length, true); } else setGroup(null);
});
$('#btn-full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {});
});
document.addEventListener('fullscreenchange', () => { $('#btn-full').textContent = document.fullscreenElement ? '退出全屏' : '全屏'; });
window.addEventListener('keydown', (e) => {
  // 回退键（Backspace）= 返回上一层，和 Esc 一样；正在输入框里打字时不算
  const typing = e.target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
  const up = e.key === 'Escape' || (e.key === 'Backspace' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey);
  if (up && e.key === 'Backspace') e.preventDefault();
  if (!viewer.hidden || !account.hidden) { if (up) { if (!viewer.hidden) viewer.hidden = true; else account.hidden = true; } return; }
  if (state.desk >= 0) { if (up) closeDesk(); return; }
  if (typing) return;
  if (roomAt < 0 && (e.key === '0' || e.key === '+' || e.key === '=' || e.key === '-')) {
    if (e.key === '0') resetCam(); else zoomStep(e.key === '-' ? 1.4 : 1 / 1.4);
    return;
  }
  if (up) { if (typeof stopFollow === 'function') stopFollow(); setGroup(null); resetCam(); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const n = STATIONS.length, d = e.key === 'ArrowRight' ? 1 : -1;
    state.tour = false; state.focus = (state.focus + d + n) % n; state.group = null; renderSelection(); applyView();
  }
});

/* 动态、时钟、进度模拟 */
const feedEl = $('#feed');
var pplOn = false; // 换成 Blender 人物后，动态由动线推（下面的随机动态停掉）
function pushFeed(text, s, real = false, at = 0, rt = null) {
  const d = at ? new Date(at * 1000) : new Date();
  const li = el('li', real ? 'real' : rt?.o ? 'rt' : '', `<span>${text}</span><b>${s.name}</b><time>${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}</time>`);
  li.style.setProperty('--c', s.c); if (rt?.o) { li._o = rt.o; li.title = '点一下：镜头跟着这张任务卡走'; }
  feedEl.prepend(li); if (!rt || rt.arc) onFeed(s);
  while (feedEl.children.length > 9) feedEl.lastElementChild.remove();
}
feedEl.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li?._o) startFollow(li._o); });
function randomFeed() {
  if (live.on || pplOn) return;
  const a = pick(STATIONS); let b = pick(STATIONS); if (b === a) b = STATIONS[(STATIONS.indexOf(a) + 1) % STATIONS.length];
  const kind = Math.random();
  if (kind < 0.4) pushFeed(`派单 · ${pick(a.inside)} →`, b);
  else if (kind < 0.75) pushFeed(`审核通过 · ${pick(a.inside)}`, a);
  else pushFeed(`${a.name} → 交接`, b);
}
function tickClock() {
  const d = new Date(), h = d.getHours();
  $('#clock').textContent = `${pad(h)}:${pad(d.getMinutes())}`;
  $('#clock-sec').textContent = `${pad(h)}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  $('#clock-part').textContent = `实时 · ${h >= 6 && h < 18 ? '白天' : '夜晚'}`;
}
function tickSim() {
  if (live.on) return;
  STATIONS.forEach((s) => {
    if (s.empty) return;
    if (s.p >= 100) {
      s.hold -= 1;
      if (s.hold <= 0) { s.p = 0; s.rate = 0.5 + Math.random() * 1.6; if (!pplOn) pushFeed('新一轮 · 派单 →', s); }
    } else {
      s.p = Math.min(100, s.p + s.rate * (0.6 + Math.random() * 0.8));
      if (s.p >= 100) { s.hold = 6 + Math.floor(Math.random() * 5); if (!pplOn) pushFeed('交付归档 ·', s); }
    }
  });
  renderHud();
}
for (let i = 0; i < 7; i++) randomFeed();
if (HQ) hqDom();
tickClock(); renderHud(); renderSelection();
setInterval(() => { if (!document.hidden) { tickClock(); tickSim(); } }, 1000);
setInterval(() => { if (!document.hidden) randomFeed(); }, 2600);

/* ------------------------------- 3D 总部（three.js） ------------------------------- */
/* 一块有厚度的 4:3 底板；每间房：主色深色地板 + 有厚度的矮墙和霓虹墙顶 + 主色点光 + 能认出岗位的家具和小人（BUILD 里按房间写）。
 * 房间范围按俯视图 1600×1195 预览坐标描的矩形（原图的 1/3），在 ROOMS 里改；1 预览像素 = 0.03 个三维单位。
 * 镜头：拖动绕楼 360 度转、上下拖改俯仰（离地面约 35 到 80 度）、滚轮缩放、右键或 Shift 拖动平移，带阻尼和惯性；双击空白 / Esc / 0 / “复位”回初始视角。 */
let applyView = () => {};
let tourAt = 0;
const ART_V = Date.now().toString(36); // 每次打开页面都重新取房间图：统筹换了同名新图，刷新就能看到
const ART = { top: 'assets/hq-topdown.jpg?v=20261216', room: (no) => (HQ && HQ.img[no]) || `assets/room-${no}.jpg?v=${ART_V}` };
// room-11 左下、右下角有很淡的邻屋残影：显示时裁掉边缘（object-view-box，原图不动）
const ROOM_CROP = { '11': 'inset(0% 7% 9% 17%)' };
const cropRoom = (img, no) => { img.style.objectViewBox = ROOM_CROP[no] || 'none'; };
const PX = 0.03, BW = 48, BD = 35.84, BT = 1.1, WALL_H = 1.0;
const wx = (px) => px * PX - BW / 2, wz = (py) => py * PX - BD / 2;
// r = [左, 上, 右, 下]（预览像素）；gap = 门洞 [哪面墙 n/s/w/e, 起, 止]
const ROOMS = {
  '15': { r: [40, 32, 420, 376], gap: ['s', 195, 268] },
  '03': { r: [420, 32, 797, 376], gap: ['s', 565, 650] },
  '04': { r: [800, 32, 1176, 376], gap: ['s', 945, 1030] },
  '05': { r: [1178, 32, 1562, 376], gap: ['s', 1330, 1405] },
  '12': { r: [30, 408, 522, 768], gap: ['e', 555, 608] },
  '08': { r: [575, 408, 790, 768], gap: ['s', 655, 715], skip: 'e' }, // 船长室拆成两间（2026-12-17）：中间一道玻璃隔断（PARTITION）
  '06': { r: [790, 408, 1022, 768], gap: ['s', 880, 932], skip: 'w' },
  '10': { r: [1078, 408, 1568, 768], gap: ['w', 570, 615] },
  '07': { r: [25, 815, 560, 1120], gap: ['n', 62, 112] },
  '11': { r: [1030, 815, 1566, 1120], gap: ['n', 1042, 1090] },
  cases: { r: [563, 815, 752, 1108] },
  door: { r: [752, 850, 862, 962] },
  warehouse: { r: [862, 880, 1030, 1105] },
};
const PARTITION = { x: 790, y0: 408, y1: 768, door: [650, 700] }; // 08 知识库和 06 总入口之间的玻璃隔断（带门洞）
const HUB = [900, 588]; // 派单光弧从总入口（06）正中的圆形调度台出发

const stage = $('#stage'), dust = $('#dust');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: new URLSearchParams(location.search).has('freeze') /* ?freeze=1 截图用：画面留着不清 */ }); } catch (err) { console.warn('[hq-art] WebGL 不可用', err); }
if (!renderer) { const m = document.createElement('p'); m.textContent = '这台电脑的浏览器打不开三维画面（WebGL 不可用）。换 Chrome 或 Safari 最新版再试。'; m.style.cssText = 'position:fixed;inset:40% 10% auto;color:#fff;font:18px/1.6 sans-serif;text-align:center;z-index:99'; document.body.append(m); } // 显卡用不了：随包版没有二维版，给一句提示

let TXT = 1.5; /* 2026-12-18 下午改成按可视区自动取：从 1.8 往下试，取两栏放得下、楼不小于 1.5 倍时八成五的最大值（见 resize） */
let HUD_H = 900;
function fitHud() {
  const u = clamp(Math.min(window.innerWidth / 1668, window.innerHeight / HUD_H), 0.55, 1.7); /* 高度按 900 算（原 1040）：浏览器扣掉地址栏后只剩 870 左右高时字不再被压小 */
  hud.style.fontSize = labelsEl.style.fontSize = $('#roomview').style.fontSize = 10 * u * TXT + 'px'; /* 2026-12-18 用户：“字小……这些文字类的都放大百分之五十”：首页面板、名称牌、气泡、房间近景都乘 1.5 */
  $('#hud2').style.fontSize = 10 * u + 'px'; /* 登录、查看成果这类弹窗保持原大小（放大会超出 1440×900） */
  return u;
}
/* 派活面板顶上的房间图；图丢了就不显示 */
function setDeskArt(s) {
  const img = $('#m-art'); if (!img) return;
  const src = ART.room(s.no);
  if (img.dataset.src !== src) { img.dataset.src = src; img.hidden = true; cropRoom(img, s.no); img.onload = () => { img.hidden = false; }; img.onerror = () => { img.hidden = true; }; img.src = src; }
}

renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.prepend(renderer.domElement);
const canvas = renderer.domElement;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#05060a');
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600), probe = new THREE.PerspectiveCamera(30, 1, 0.5, 600);

const canvasTex = (draw, w = 256, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const radial = (inner, mid, outer = 'rgba(0,0,0,0)') => canvasTex((g, n) => {
  const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, inner); r.addColorStop(0.45, mid); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, n, n);
});
const softRect = canvasTex((g, w, h) => { // 房间地面光晕：四边淡出的长方形
  const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.18, '#fff'); gx.addColorStop(0.82, '#fff'); gx.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gx; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(255,255,255,0)'); gy.addColorStop(0.2, '#fff'); gy.addColorStop(0.8, '#fff'); gy.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gy; g.fillRect(0, 0, w, h);
}, 128, 128);
const glowStrip = canvasTex((g, w, h) => { // 霓虹线外面那一圈光：中间亮、两边淡
  const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(255,255,255,0)'); gy.addColorStop(0.5, 'rgba(255,255,255,1)'); gy.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gy; g.fillRect(0, 0, w, h);
}, 8, 64);
const add = (o) => { scene.add(o); return o; };
const glowMat = (c, opacity, map = null) => new THREE.MeshBasicMaterial({ color: c, map, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

/* 房间：拾取面、地面光晕 */
const pickables = [];
const rectW = (r) => [wx(r[0]), wz(r[1]), wx(r[2]), wz(r[3])];
function roomGeo(key, color, data) {
  const [x0, z0, x1, z1] = rectW(ROOMS[key].r), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const pick = add(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false })));
  pick.position.set(cx, 0.05, cz); pick.userData.pick = data; pickables.push(pick);
  let glow = null;
  if (color) { glow = add(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, d * 0.94).rotateX(-Math.PI / 2), glowMat(color, 0.05, softRect))); glow.position.set(cx, 0.03, cz); }
  return { x0, z0, x1, z1, cx, cz, glow };
}
/* ---- 场景：底板、地板、墙、家具、小人（真三维物体）；风格：近黑底、金边底板、房间主色灯光、霓虹墙顶、发光屏幕 ---- */
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const matCache = new Map();
function mat(key) { // L# 受光、B# 自发光、G# 加色光晕
  let m = matCache.get(key);
  if (!m) {
    const c = key.slice(1);
    m = key[0] === 'B' ? new THREE.MeshBasicMaterial({ color: c }) : key[0] === 'G' ? glowMat(c, 0.38, glowStrip) : new THREE.MeshLambertMaterial({ color: c });
    matCache.set(key, m);
  }
  return m;
}
const boxes = new Map();
const box = (key, w, h, d, x, y, z, ry = 0) => { let l = boxes.get(key); if (!l) boxes.set(key, (l = [])); l.push([w, h, d, x, y, z, ry]); };
const mesh = (geo, m, x, y, z, cast = true) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; scene.add(o); return o; };
const texLoader = new THREE.TextureLoader();
const tex = (name) => { const t = texLoader.load(`assets/tex/tex-${name}.jpg?v=20261216`, () => { needsFrame = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
/* 发光屏幕：深色边框 + 贴图屏面 + 一圈光晕；ry=0 时屏面朝 +z */
let curRoom = -1; const roomScreens = [], DESKS = []; // DESKS：每张工位桌（进房间时往桌上摆杂物、给显示器放画面）
function screen(name, w, h, x, y, z, ry = 0, glow = '#ffffff', bright = 1) {
  const c = Math.cos(ry), s = Math.sin(ry);
  box('L#0d0f16', w + 0.16, h + 0.16, 0.1, x, y, z, ry);
  const m = new THREE.MeshBasicMaterial({ map: name ? (typeof name === 'string' ? tex(name) : name) : null, color: name ? new THREE.Color(bright, bright, bright) : glow });
  const p = mesh(new THREE.PlaneGeometry(w, h), m, x + s * 0.056, y, z + c * 0.056, false); p.rotation.y = ry;
  const g = mesh(new THREE.PlaneGeometry(w * 1.35, h * 1.6), glowMat(glow, 0.22, glowSoft), x + s * 0.07, y, z + c * 0.07, false); g.rotation.y = ry;
  roomScreens.push({ m, room: curRoom, base: name ? bright : 1, g: g.material });
  return p;
}
const glowSoft = canvasTex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, n * 0.2, n / 2, n / 2, n / 2); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); }, 128);

/* 底板（深色侧面 + 金色边线 + 楼下光晕），走廊地面 */
const board = add(new THREE.Mesh(new THREE.BoxGeometry(BW, BT, BD), new THREE.MeshLambertMaterial({ color: '#10121a' })));
board.position.y = -BT / 2;
const floorMain = add(new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.4, BD - 0.4).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#1a1c24' })));
floorMain.position.y = 0.002; floorMain.receiveShadow = true;
const GOLD = '#ffcf6a';
[[BW + 0.3, BD / 2 + 0.15, 0], [BW + 0.3, -BD / 2 - 0.15, 0], [BD + 0.3, BW / 2 + 0.15, 1], [BD + 0.3, -BW / 2 - 0.15, 1]].forEach(([len, off, rot]) => {
  for (const [y, th, h, op] of [[0.03, 0.14, 0.1, 1], [-BT + 0.04, 0.1, 0.08, 0.55]]) {
    const m = add(new THREE.Mesh(new THREE.BoxGeometry(len, h, th), new THREE.MeshBasicMaterial({ color: GOLD, transparent: op < 1, opacity: op })));
    m.position.set(rot ? off : 0, y, rot ? 0 : off); if (rot) m.rotation.y = Math.PI / 2;
  }
  const g = add(new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), glowMat(GOLD, 0.35, glowStrip)));
  g.rotation.x = -Math.PI / 2; if (rot) g.rotation.z = Math.PI / 2; g.position.set(rot ? off : 0, 0.02, rot ? 0 : off);
});
const under = add(new THREE.Mesh(new THREE.PlaneGeometry(BW * 1.9, BD * 2.1).rotateX(-Math.PI / 2), glowMat('#ffffff', 0.8, radial('rgba(255,190,90,0.55)', 'rgba(255,150,60,0.18)'))));
under.position.y = -BT - 0.05; under.renderOrder = -1;
scene.add(new THREE.HemisphereLight('#ffe4cc', '#1e1514', 0.9));
const sunL = new THREE.DirectionalLight('#fff0dc', 0.9); sunL.position.set(-16, 40, 22); sunL.castShadow = true;
Object.assign(sunL.shadow.camera, { left: -27, right: 27, top: 21, bottom: -21, near: 5, far: 110 }); sunL.shadow.mapSize.set(2048, 2048); sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.02;
scene.add(sunL);

/* 墙：有厚度的矮墙（房间主色的深色）+ 墙顶霓虹线 + 光晕；门洞留空 */
const T = 0.3, DOORS = [], FRAME = 'L#3a3f4e', SKIRT = 'L#2a2d37';
function walls(def, color, h = WALL_H, label = null) {
  const [x0, z0, x1, z1] = rectW(def.r).map((v, k) => v + (k < 2 ? 0.2 : -0.2));
  const sides = { n: [[x0, z0], [x1, z0]], s: [[x0, z1], [x1, z1]], w: [[x0, z0], [x0, z1]], e: [[x1, z0], [x1, z1]] };
  const W_ = 'L' + mix(color, '#2a1d20', 0.5), N_ = 'B' + mix(color, '#ffffff', 0.22), G_ = 'G' + color;
  for (const k of ['n', 's', 'w', 'e']) {
    if (def.skip && def.skip.includes(k)) continue;
    let segs = [sides[k]];
    if (def.gap && def.gap[0] === k) {
      const [, a, b] = def.gap, horiz = k === 'n' || k === 's', A = horiz ? wx(a) : wz(a), B = horiz ? wx(b) : wz(b), [p, q] = sides[k];
      segs = horiz ? [[p, [A, p[1]]], [[B, p[1]], q]] : [[p, [p[0], A]], [[p[0], B], q]];
      const DH = Math.max(1.7, h + 0.7), L = horiz ? p[1] : p[0], M = (A + B) / 2, W2 = B - A; // 门框：两根立柱 + 门楣（比矮墙高，一眼看出是门）+ 门楣下一条房间色灯带
      if (horiz) { box(FRAME, 0.16, DH, T + 0.12, A, DH / 2, L); box(FRAME, 0.16, DH, T + 0.12, B, DH / 2, L); box(FRAME, W2 + 0.32, 0.16, T + 0.12, M, DH, L); box(N_, W2, 0.03, T + 0.16, M, DH - 0.095, L); }
      else { box(FRAME, T + 0.12, DH, 0.16, L, DH / 2, A); box(FRAME, T + 0.12, DH, 0.16, L, DH / 2, B); box(FRAME, T + 0.12, 0.16, W2 + 0.32, L, DH, M); box(N_, T + 0.16, 0.03, W2, L, DH - 0.095, M); }
      DOORS.push({ k, L, M, W: W2, DH, color, label });
    }
    for (const [[ax, az], [bx, bz]] of segs) {
      const len = Math.hypot(bx - ax, bz - az); if (len < 0.2) continue;
      const cx = (ax + bx) / 2, cz = (az + bz) / 2, ry = Math.abs(bx - ax) > Math.abs(bz - az) ? 0 : Math.PI / 2;
      box(W_, len + T, h, T, cx, h / 2, cz, ry);
      box(SKIRT, len + T + 0.02, 0.12, T + 0.05, cx, 0.06, cz, ry); // 踢脚线
      box(N_, len + T, 0.06, T + 0.02, cx, h + 0.03, cz, ry);
      box(G_, len + 0.4, 0.5, 0.01, cx, h, cz, ry);
      box(G_, len + 0.4, 0.01, 0.7, cx, h + 0.02, cz, ry);
    }
  }
  return matCache.get(G_);
}
/* 地面材质（2026-12-17 建筑感）：地毯块、木地板、环氧地坪；贴图是灰白的，颜色还是房间主色的深色 */
const FLOOR_KIND = { '15': 'carpet', '05': 'carpet', '12': 'carpet', '10': 'carpet', '03': 'epoxy', '04': 'epoxy', '11': 'epoxy', '06': 'epoxy', '08': 'wood', '07': 'wood' };
const FLOOR_REP = { carpet: 2.4, wood: 1.8, epoxy: 4.8, stone: 2.4 };
let fseed = 7; const frnd = () => { fseed = (fseed * 16807) % 2147483647; return fseed / 2147483647; }; // 贴图自己的随机数，不动小人用的那一串
const floorTex = {
  carpet: canvasTex((g, w) => {
    const n = 4, q = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = (i + j) % 2; g.fillStyle = v ? '#e2e2e2' : '#f3f3f3'; g.fillRect(i * q, j * q, q, q);
      g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 2;
      for (let k = 5; k < q; k += 8) { g.beginPath(); if (v) { g.moveTo(i * q + k, j * q); g.lineTo(i * q + k, j * q + q); } else { g.moveTo(i * q, j * q + k); g.lineTo(i * q + q, j * q + k); } g.stroke(); }
    }
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, w); g.moveTo(0, i * q); g.lineTo(w, i * q); g.stroke(); }
  }, 512, 512),
  wood: canvasTex((g, w, h) => {
    const rows = 8, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -Math.floor(frnd() * 200);
      while (x < w) {
        const len = 170 + Math.floor(frnd() * 160), v = 196 + Math.floor(frnd() * 50);
        g.fillStyle = `rgb(${v},${v - 10},${v - 24})`; g.fillRect(x, r * ph, len, ph);
        g.strokeStyle = 'rgba(60,30,10,0.12)'; g.lineWidth = 1.5;
        for (let k = 0; k < 5; k++) { const y = r * ph + 7 + k * (ph - 10) / 5, o = frnd() * 4 - 2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len / 3, y + o, x + (2 * len) / 3, y - o, x + len, y); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x, r * ph, 2, ph); x += len;
      }
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(0, r * ph, w, 2);
    }
  }, 512, 512),
  epoxy: canvasTex((g, w) => {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, w, w);
    for (let k = 0; k < 2600; k++) { const v = frnd() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.5)'; g.fillStyle = v; g.fillRect(frnd() * w, frnd() * w, 1.6, 1.6); }
    const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.08)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, w); // 伸缩缝
  }, 512, 512),
  stone: canvasTex((g, w) => {
    const n = 2, q = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? '#e9e5de' : '#f2efe9'; g.fillRect(i * q, j * q, q, q);
      g.strokeStyle = 'rgba(120,110,100,0.16)'; g.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) { g.beginPath(); let x = i * q + frnd() * q, y = j * q + frnd() * q; g.moveTo(x, y); for (let m = 0; m < 4; m++) { x += frnd() * 60 - 30; y += frnd() * 60 - 30; g.lineTo(x, y); } g.stroke(); }
    }
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i <= n; i++) { g.fillRect(i * q - 1, 0, 3, w); g.fillRect(0, i * q - 1, w, 3); }
  }, 512, 512),
};
const FLOOR_TINT = { '06': '#191512', '08': '#7d5636' }; // 总入口：近黑的深色地坪；知识库：暖色木地板
function floorOf(r, color, kind = null, tint = null) {
  const [x0, z0, x1, z1] = rectW(r), w = x1 - x0, d = z1 - z0;
  let m = 'L' + mix(color, '#150f11', 0.76);
  if (kind) {
    const t = floorTex[kind].clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / FLOOR_REP[kind], d / FLOOR_REP[kind]); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    m = new THREE.MeshLambertMaterial({ color: tint || (kind === 'wood' ? mix(mix('#8a5e38', color, 0.3), '#150f11', 0.35) : mix(color, '#150f11', 0.72)), map: t });
  }
  return mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m, (x0 + x1) / 2, 0.008, (z0 + z1) / 2, false);
}

/* 家具零件 */
const LEG = 'L#3a3f4e', DARK = 'L#191c26', DESK = 'L#e9e6e0', WOOD = 'L#6b4a36', WOODD = 'L#3f2a20', CHAIR = 'L#3a2f2d', BOXC = 'L#c99a5b';
function deskAt(ox, oz, ry, scr = '#7ff3ff', top = DESK, w = 1.5, dual = false) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (lx, lz) => [ox + lx * c + lz * s, oz - lx * s + lz * c];
  DESKS.push({ ox, oz, ry, w, dual, room: curRoom, top });
  const b = (k, bw, bh, bd, lx, y, lz) => { const [x, z] = P(lx, lz); box(k, bw, bh, bd, x, y, z, ry); };
  b(top, w, 0.07, 0.78, 0, 0.74, 0); b(LEG, 0.06, 0.72, 0.7, -w / 2 + 0.06, 0.36, 0); b(LEG, 0.06, 0.72, 0.7, w / 2 - 0.06, 0.36, 0);
  for (const off of dual ? [-0.36, 0.36] : [0]) { b(DARK, 0.66, 0.42, 0.05, off, 1.12, -0.22); b('B' + scr, 0.58, 0.34, 0.02, off, 1.12, -0.19); b(DARK, 0.07, 0.2, 0.07, off, 0.86, -0.24); }
  b('L#2c3040', 0.42, 0.02, 0.14, 0, 0.785, 0.1);
  b(CHAIR, 0.52, 0.08, 0.52, 0, 0.47, 0.74); b(CHAIR, 0.52, 0.55, 0.07, 0, 0.78, 0.98); b(CHAIR, 0.08, 0.43, 0.08, 0, 0.22, 0.74);
  const [sx, sz] = P(0, 0.74); return { x: sx, z: sz, yaw: ry + Math.PI };
}
/* 重复的非方块零件（叶子、小人身体各部分）也合批：同一形状 + 同一材质一次画完，颜色按个体给 */
const insts = new Map(), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), V4 = new THREE.Vector3(), S4 = new THREE.Vector3();
function inst(name, geo, material, x, y, z, { s = 1, rx = 0, ry = 0, color = null, cast = true } = {}) {
  let b = insts.get(name); if (!b) insts.set(name, (b = { geo, material, cast, list: [] }));
  Q4.setFromEuler(E4.set(rx, ry, 0, 'YXZ')); b.list.push({ m: new THREE.Matrix4().compose(V4.set(x, y, z), Q4, S4.set(s, s, s)), color });
  return [name, b.list.length - 1];
}
const leafGeo = new THREE.SphereGeometry(0.42, 12, 9), leafMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
const leaf = (x, y, z, s, c) => inst('leaf', leafGeo, leafMat, x, y, z, { s, color: c });
function plant(x, z, s = 1) {
  box('L#3a3f4e', 0.42 * s, 0.4 * s, 0.42 * s, x, 0.2 * s, z);
  leaf(x, 0.78 * s, z, s, '#3f9a4b'); leaf(x + 0.2 * s, 1.08 * s, z - 0.1 * s, 0.62 * s, '#4fb35a');
}
function tripod(x, z, h = 1.4) { for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; box('L#20232e', 0.04, h, 0.04, x + Math.sin(a) * 0.18, h / 2, z + Math.cos(a) * 0.18); } }

/* 小人：卡通职员（2026-12-17 用户选的风格 C，职场风）：有头发、有肤色、白 / 浅蓝衬衫、针织衫、西装外套、西裤或半裙；
   远看靠衣服颜色和头发深浅区分。身体一组零件绕脚下转，头一组绕脖子转（点头、转头）；头顶光圈 = AI，真人没有 */
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function seg(a, b, r) { const A = V3(a), B = V3(b), d = B.clone().sub(A), len = d.length(), g = new THREE.CapsuleGeometry(r, Math.max(0.01, len), 4, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); }
const ball = (r, x, y, z) => new THREE.SphereGeometry(r, 8, 6).translate(x, y, z);
const both = (f) => [f(1), f(-1)];
const SHY = 1.04, SHX = 0.255, NECK = 1.14;
const ARM = { // 手臂姿势：S 垂手、T 打字、H 双手捧在胸前、L 一只手拿东西一只垂着、X 抱胸
  S: (k) => [seg([k * SHX, SHY, 0], [k * 0.29, 0.63, 0.02], 0.062)],
  T: (k) => [seg([k * SHX, SHY, 0], [k * 0.27, 0.82, 0.06], 0.062), seg([k * 0.27, 0.82, 0.06], [k * 0.14, 0.86, 0.36], 0.058)],
  H: (k) => [seg([k * SHX, SHY, 0], [k * 0.28, 0.8, 0.04], 0.062), seg([k * 0.28, 0.8, 0.04], [k * 0.16, 0.9, 0.3], 0.058)],
};
const HAND = { S: (k) => ball(0.058, k * 0.29, 0.58, 0.03), T: (k) => ball(0.055, k * 0.13, 0.87, 0.4), H: (k) => ball(0.055, k * 0.15, 0.91, 0.33) };
const POSE = {};
for (const p of ['S', 'T', 'H']) POSE[p] = { arm: mergeGeos(both(ARM[p]).flat()), hand: mergeGeos(both(HAND[p])) };
POSE.U = { arm: mergeGeos([seg([SHX, SHY, 0], [0.36, 1.0, 0.12], 0.062), seg([0.36, 1.0, 0.12], [0.31, 1.38, 0.18], 0.058), ...ARM.S(-1)]), hand: mergeGeos([ball(0.055, 0.31, 1.42, 0.19), HAND.S(-1)]) }; // 一只手举高（自媒体举手机）
POSE.L = { arm: mergeGeos([...ARM.H(1), ...ARM.S(-1)]), hand: mergeGeos([HAND.H(1), HAND.S(-1)]) };
POSE.X = { arm: mergeGeos([seg([SHX, SHY, 0], [0.27, 0.84, 0.08], 0.064), seg([-SHX, SHY, 0], [-0.27, 0.86, 0.08], 0.064), seg([0.27, 0.84, 0.1], [-0.2, 0.93, 0.22], 0.062), seg([-0.27, 0.86, 0.1], [0.2, 0.98, 0.24], 0.062)]), hand: mergeGeos([ball(0.05, -0.21, 0.93, 0.2), ball(0.05, 0.21, 0.98, 0.22)]) };
const gTorso = new THREE.CapsuleGeometry(0.2, 0.26, 6, 14).scale(1, 1, 0.8).translate(0, 0.85, 0);
const gFront = new THREE.BoxGeometry(0.11, 0.34, 0.03).translate(0, 0.93, 0.152); // 西装外套里露出的衬衫
const gBadge = mergeGeos([new THREE.BoxGeometry(0.1, 0.07, 0.02).translate(0.09, 0.9, 0.17)]); // 胸前工牌
const gHips = new THREE.CylinderGeometry(0.2, 0.19, 0.14, 14).translate(0, 0.55, 0);
const gSkirt = new THREE.CylinderGeometry(0.19, 0.27, 0.34, 14).translate(0, 0.44, 0);
const gLegs = mergeGeos(both((k) => seg([k * 0.1, 0.52, 0], [k * 0.1, 0.1, 0], 0.082)));
const gShoes = mergeGeos(both((k) => new THREE.BoxGeometry(0.13, 0.07, 0.24).translate(k * 0.1, 0.035, 0.04)));
const gThighs = mergeGeos(both((k) => [seg([k * 0.1, 0.52, 0.02], [k * 0.1, 0.5, 0.4], 0.088), seg([k * 0.1, 0.5, 0.4], [k * 0.1, 0.1, 0.42], 0.075)]).flat()); // 坐着：大腿朝前、小腿垂下
/* Q 版大头（2026-12-17 用户：“我要的是在干活的小人”）：头约占身高三分之一，有眼睛、笑嘴、腮红；男短发、女波波头或马尾 */
const HR = 0.3, HC = 0.26;
const gHead = mergeGeos([new THREE.SphereGeometry(HR, 22, 16).scale(1, 0.94, 0.96).translate(0, HC, 0), new THREE.CylinderGeometry(0.075, 0.08, 0.14, 10), ball(0.055, HR, HC - 0.01, 0), ball(0.055, -HR, HC - 0.01, 0)]);
const gEyes = mergeGeos(both((k) => new THREE.SphereGeometry(0.046, 10, 8).scale(0.8, 1.15, 0.5).translate(k * 0.105, HC + 0.015, 0.268)));
const gMouth = new THREE.TorusGeometry(0.052, 0.014, 5, 12, Math.PI).rotateZ(Math.PI).translate(0, HC - 0.06, 0.272);
const gCheeks = mergeGeos(both((k) => new THREE.SphereGeometry(0.042, 10, 6).scale(1, 0.6, 0.3).translate(k * 0.165, HC - 0.055, 0.232)));
const capG = (r, th) => new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI * th);
const gHairM = mergeGeos([capG(HR + 0.02, 0.42).translate(0, HC + 0.012, -0.012), new THREE.SphereGeometry(HR + 0.012, 18, 8, Math.PI + 0.4, Math.PI - 0.8, Math.PI * 0.42, Math.PI * 0.22).translate(0, HC, -0.014), new THREE.SphereGeometry(0.12, 10, 8).scale(1.5, 0.6, 1).translate(0.05, HC + 0.27, 0.13)]);
const gHairF = mergeGeos([capG(HR + 0.026, 0.45).translate(0, HC + 0.01, -0.01), new THREE.SphereGeometry(HR + 0.034, 20, 10, Math.PI / 2 + 0.8, Math.PI * 2 - 1.6, Math.PI * 0.4, Math.PI * 0.36).translate(0, HC - 0.005, -0.01)]);
const gHairP = mergeGeos([capG(HR + 0.024, 0.44).translate(0, HC + 0.012, -0.01), new THREE.SphereGeometry(0.1, 10, 8).translate(0, HC + 0.16, -HR + 0.02), new THREE.SphereGeometry(0.11, 10, 8).scale(1, 2.1, 1).translate(0, HC - 0.06, -HR - 0.06)]); // 马尾
const gHalo = new THREE.TorusGeometry(0.21, 0.022, 6, 24), gShadow = new THREE.CircleGeometry(0.4, 20);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38, depthWrite: false });
const SKINS = ['#f2cba8', '#e8b48c', '#dba47a', '#c48a63', '#f5d6bc'];
const HAIRS = ['#2b1d16', '#4a3123', '#6b4631', '#8a5a3a', '#3b2a20', '#1d1714', '#9a6640'];
const SHIRTS = ['#f4f3f0', '#f4f3f0', '#f0f0ec', '#c9dbef', '#b9cfe6', '#e3e9f0'];
const KNITS = ['#d8ccb8', '#a9aeb7', '#8a93a3', '#e6ddd0'];
const JACKETS = ['#2b3a57', '#3c414c', '#5d6573', '#273049'];
const PANTS = ['#2a3449', '#3a3e48', '#565c68', '#1f2531'];
const pickR = (a) => a[Math.floor(rnd() * a.length)];
const chars = [], halos = [], people = [];
/* ===== 人物：Blender 卡通职员（2026-12-17 用户同意“换人物并做动线”）=====
 * 模型在 assets/people/：有 manifest.json 就按清单加载全员；没有就先用样板 master-04.glb，按人换衣服颜色。
 * 做法：每个模型的零件并成一个网格（每块零件记一个色号，颜色和显隐按人给），一个人只画一次；
 * 动作放在几副共享骨架上（打字 4 种节拍、站着 3 种、走路 3 种…），很多人共用一副，人多了动画开销也不涨；
 * 一次性的动作（举手交付、伸懒腰、喝水、交接、点头）临时借一副骨架，做完还回去。
 * 模型里没有的动作（走路、指着、交接、点头、伸懒腰、喝水、举手）按同一副骨架现算；全员模型带了同名动作就用模型自带的。
 * 地址加 ?geo=1 换回代码拼的旧小人。 */
const PPL_S = 1.8, SEAT_Y = 0.25, SEAT_FWD = 0.18, PPL_N = 32; // 人高约 1.8（和原来的小人一样）；坐下时抬高一点、往桌子挪一点，手正好落在键盘上
const PPL = await loadPeople();
pplOn = !!PPL;
const LOBBY_M = {}; // 大堂地面、形象墙的材质：晚上调暗
async function loadPeople() {
  if (new URLSearchParams(location.search).has('geo')) return null;
  try {
    const [{ GLTFLoader }, SU, BU] = await Promise.all([import('./vendor/GLTFLoader.js'), import('./vendor/SkeletonUtils.js'), import('./vendor/BufferGeometryUtils.js')]);
    const dir = 'assets/people/';
    let man = null;
    try { const r = await fetch(dir + 'manifest.json', { cache: 'no-cache' }); if (r.ok) man = await r.json(); } catch (e) { /* 还没有全员清单 */ }
    const list = (Array.isArray(man) ? man : man?.models || []).filter((m) => m && m.file).map((m) => ({ ...m, room: m.room == null ? null : String(m.room).padStart(2, '0') })); // 清单里房间号是 3、15，楼里是 03、15
    if (!list.length) list.push({ file: 'master-04.glb', sample: true, room: '04', role: 'master' });
    const loader = new GLTFLoader();
    const got = await Promise.all(list.map((m) => loader.loadAsync(dir + m.file + '?v=p2').then((g) => prepModel(m, g, BU)).catch((e) => { console.warn('[hq-art] 模型没加载上', m.file, e); return null; })));
    const models = got.filter(Boolean);
    if (!models.length) return null;
    return { models, SU, sample: models.length === 1 };
  } catch (err) { console.warn('[hq-art] 人物模型没加载上，先用代码拼的小人', err); return null; }
}
function prepModel(m, g, BU) {
  const sms = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) sms.push(o); });
  const hd = m.hideable || m.hide || [], hide = new Set((Array.isArray(hd) ? hd : Object.values(hd).map((h) => h && h.mesh)).filter(Boolean).map(String)), slots = [], base = [];
  const slotOf = (k, mt) => {
    let i = slots.indexOf(k); if (i >= 0) return i;
    const c = mt.color || new THREE.Color(1, 1, 1), e = mt.emissive && mt.emissive.r + mt.emissive.g + mt.emissive.b > 0 ? 0.9 : 0;
    base.push(c.r, c.g, c.b, e); return slots.push(k) - 1;
  };
  const geos = [];
  let map = null;
  for (const sm of sms) {
    const mt = sm.material; if (mt.map && !map) map = mt.map;
    const hk = hide.has(sm.name) ? sm.name : hide.has(sm.parent?.name) ? sm.parent.name : null;
    const g2 = sm.geometry.clone(), n = g2.attributes.position.count, i = slotOf(hk ? 'obj:' + hk : mt.name || 'm' + geos.length, mt);
    g2.setAttribute('mi', new THREE.BufferAttribute(new Float32Array(n).fill(i), 1));
    g2.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(g2.attributes.skinIndex.array), 4)); // 各零件的骨骼编号类型统一，才能并成一个
    const sw = g2.attributes.skinWeight;
    if (!(sw.array instanceof Float32Array)) { const a = new Float32Array(sw.count * 4); for (let k = 0; k < sw.count; k++) for (let j = 0; j < 4; j++) a[k * 4 + j] = sw.getComponent(k, j); g2.setAttribute('skinWeight', new THREE.BufferAttribute(a, 4)); }
    if (!g2.index) g2.setIndex([...Array(n).keys()]);
    const vc = g2.attributes.color; if (vc) { const a = new Float32Array(n * 3); for (let k = 0; k < n; k++) { a[k * 3] = vc.getX(k); a[k * 3 + 1] = vc.getY(k); a[k * 3 + 2] = vc.getZ(k); } g2.setAttribute('color', new THREE.BufferAttribute(a, 3)); } // 顶点色统一成同一种格式才能并
    g2.morphAttributes = {};
    geos.push(g2);
  }
  const common = ['position', 'normal', 'skinIndex', 'skinWeight', 'uv', 'color'].filter((k) => geos.every((x) => x.attributes[k]));
  for (const x of geos) for (const k of Object.keys(x.attributes)) if (k !== 'mi' && !common.includes(k)) x.deleteAttribute(k);
  const geo = BU.mergeGeometries(geos, false);
  const clips = {}; for (const c of g.animations) clips[c.name.toLowerCase()] = c;
  return { info: m, gltf: g, geo, slots, base: new Float32Array(base), map: common.includes('uv') ? map : null, vcol: common.includes('color'), clips, boneInverses: sms[0].skeleton.boneInverses, bind: sms[0].bindMatrix.clone() };
}
/* 一个人一份材质：色号 → 颜色（第四位：>0 自发光，-1 藏起来），同一个着色程序 */
function pplMaterial(model) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', map: model.map || null, vertexColors: model.vcol });
  const pal = Array.from({ length: PPL_N }, (_, i) => (i < model.slots.length ? new THREE.Vector4().fromArray(model.base, i * 4) : new THREE.Vector4(1, 1, 1, 0)));
  m.userData.pal = pal;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPal = { value: pal };
    sh.vertexShader = `attribute float mi;\nuniform vec4 uPal[${PPL_N}];\nvarying vec4 vPal;\n` + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvPal = uPal[int(mi + 0.5)];')
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tif (vPal.w < -0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);');
    sh.fragmentShader = 'varying vec4 vPal;\n' + sh.fragmentShader
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * vPal.rgb, opacity );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * max(vPal.w, 0.0);'); // 自发光用这块自己的颜色（顶点色也算上）
  };
  m.customProgramCacheKey = () => 'ppl' + (model.map ? 'm' : '') + (model.vcol ? 'c' : '');
  return m;
}
/* 共享骨架：放在原点（看不见，只用来摆姿势），人身上的网格按“分离绑定”借它的姿势，再挪到自己的位置 */
const rigRoot = new THREE.Group(); rigRoot.name = 'rigs';
if (PPL) scene.add(rigRoot);
function makeRig() {
  const c = PPL.SU.clone(PPL.models[0].gltf.scene); let sk = null; const kill = [];
  c.traverse((o) => { if (o.isSkinnedMesh) { sk = sk || o.skeleton; kill.push(o); } });
  kill.forEach((o) => o.removeFromParent()); rigRoot.add(c);
  return { root: c, skeleton: sk, mixer: new THREE.AnimationMixer(c), sks: new Map(), busy: false };
}
const skFor = (rig, model) => { if (model === PPL.models[0]) return rig.skeleton; let s = rig.sks.get(model); if (!s) rig.sks.set(model, (s = new THREE.Skeleton(rig.skeleton.bones, model.boneInverses))); return s; };
/* 动作：先用模型自带的，缺的按骨架现算（方向都按人物自己的朝向：+Y 上、+Z 前、+X 人物左手边） */
const CL = {};
const AIMC = { upper_armL: 'forearmL', forearmL: 'handL', upper_armR: 'forearmR', forearmR: 'handR', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR', spine: 'chest', chest: 'neck', neck: 'head' };
const smooth = (x) => x * x * (3 - 2 * x), bump = (t, a, b, c, d) => (t < a ? 0 : t < b ? smooth((t - a) / (b - a)) : t < c ? 1 : t < d ? 1 - smooth((t - c) / (d - c)) : 0), swg = (u, k = 1) => Math.sin(u * Math.PI * 2 * k);
const GEST = {
  walk: ['idle', 0.44, true, (u) => { // 双手捧着任务卡小跑
    const a = 0.62 * swg(u), c = Math.cos(u * 6.283), bL = 0.8 * Math.max(0, c), bR = 0.8 * Math.max(0, -c);
    return { aim: { thighL: [0, -Math.cos(a), Math.sin(a)], thighR: [0, -Math.cos(a), -Math.sin(a)], shinL: [0, -Math.cos(a - bL), Math.sin(a - bL)], shinR: [0, -Math.cos(-a - bR), Math.sin(-a - bR)], upper_armL: [0.14, -0.72, 0.68], forearmL: [-0.32, 0.14, 0.94], upper_armR: [-0.14, -0.72, 0.68], forearmR: [0.32, 0.14, 0.94] }, hips: [0, 0.012 * Math.abs(swg(u)), 0] };
  }],
  stroll: ['idle', 0.5, true, (u) => { // 空手走回去：手臂前后摆
    const a = 0.55 * swg(u), c = Math.cos(u * 6.283), bL = 0.7 * Math.max(0, c), bR = 0.7 * Math.max(0, -c), s = 0.45 * swg(u);
    return { aim: { thighL: [0, -Math.cos(a), Math.sin(a)], thighR: [0, -Math.cos(a), -Math.sin(a)], shinL: [0, -Math.cos(a - bL), Math.sin(a - bL)], shinR: [0, -Math.cos(-a - bR), Math.sin(-a - bR)], upper_armL: [0.1, -Math.cos(s), -Math.sin(s)], forearmL: [0.08, -Math.cos(s - 0.3), -Math.sin(s - 0.3)], upper_armR: [-0.1, -Math.cos(s), Math.sin(s)], forearmR: [-0.08, -Math.cos(s + 0.3), Math.sin(s + 0.3)] }, hips: [0, 0.01 * Math.abs(swg(u)), 0] };
  }],
  point: ['idle', 2.4, true, (u) => ({ aim: { upper_armR: [-0.42 + 0.05 * swg(u), 0.16 + 0.04 * swg(u, 2), 0.89], forearmR: [-0.36, 0.3 + 0.05 * swg(u), 0.88] }, rot: { head: [0, 1, 0, -0.16 + 0.12 * swg(u)] } })], // 指着自己的招牌道具讲
  handover: ['idle', 1.6, false, (t) => ({ w: bump(t, 0, 0.4, 1.1, 1.6), aim: { upper_armL: [0.1, -0.3, 0.95], forearmL: [-0.08, 0.05, 1], upper_armR: [-0.1, -0.3, 0.95], forearmR: [0.08, 0.05, 1] }, rot: { spine: [1, 0, 0, 0.12] } })], // 双手接卡
  nod: ['idle', 1.5, false, (t) => ({ rot: { head: [1, 0, 0, t < 1.44 ? 0.34 * Math.max(0, Math.sin((t / 0.72) * Math.PI * 2)) : 0] } })], // 点头两下
  raise: ['typing', 2.0, false, (t) => ({ w: bump(t, 0, 0.35, 1.5, 2.0), aim: { upper_armR: [-0.28, 0.93, 0.22], forearmR: [-0.06 + 0.32 * Math.sin(t * 11), 1, 0.08] }, rot: { head: [0, 1, 0, -0.2] } })], // 交付：举手
  stretch: ['typing', 3.0, false, (t) => ({ w: bump(t, 0, 0.7, 2.2, 3.0), aim: { upper_armL: [0.22, 0.95, -0.12], forearmL: [0.04, 1, -0.1], upper_armR: [-0.22, 0.95, -0.12], forearmR: [-0.04, 1, -0.1] }, rot: { chest: [1, 0, 0, -0.2], head: [1, 0, 0, -0.22] } })], // 伸懒腰
  sdrink: ['typing', 3.0, false, (t) => ({ w: bump(t, 0, 0.6, 2.3, 3.0), aim: { upper_armR: [-0.35, -0.3, 0.89], forearmR: [0.38, 0.86, 0.34] }, rot: { head: [1, 0, 0, -0.16 * bump(t, 0.6, 0.9, 2.0, 2.3)] } })], // 喝口水
};
function poseOf(rig, clip, t) {
  rig.mixer.stopAllAction(); const a = rig.mixer.clipAction(clip); a.reset().play(); rig.mixer.setTime(t);
  const P = rig.skeleton.bones.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone(), s: b.scale.clone() })); a.stop(); return P;
}
function procClip(name, [baseName, dur, loop, fn], rig) {
  const bones = rig.skeleton.bones, N = bones.length, base = poseOf(rig, CL[baseName], 0);
  const par = bones.map((b) => bones.indexOf(b.parent)), q0 = new THREE.Quaternion(); rig.root.updateMatrixWorld(true); bones[0].parent.getWorldQuaternion(q0);
  const idx = Object.fromEntries(bones.map((b, i) => [b.name, i])), hips = idx.hips ?? -1;
  const dirL = bones.map((b) => (AIMC[b.name] && idx[AIMC[b.name]] != null ? base[idx[AIMC[b.name]]].p.clone().normalize() : null)); // 这节骨头在自己坐标里指向下一节的方向
  const nk = Math.max(2, Math.round(dur * 15) + 1), times = new Float32Array(nk), Q = bones.map(() => new Float32Array(nk * 4)), Pp = bones.map(() => new Float32Array(nk * 3));
  const Wd = bones.map(() => new THREE.Quaternion()), W0 = new THREE.Quaternion(), qd = new THREE.Quaternion(), inv = new THREE.Quaternion(), L = new THREE.Quaternion(), v = new THREE.Vector3(), tv = new THREE.Vector3();
  for (let k = 0; k < nk; k++) {
    const tt = (k / (nk - 1)) * dur; times[k] = tt;
    const sp = fn(loop ? (k === nk - 1 ? 0 : tt / dur) : tt) || {}, w = sp.w ?? 1;
    for (let i = 0; i < N; i++) {
      const b = bones[i], Wp = par[i] >= 0 ? Wd[par[i]] : q0, aim = sp.aim?.[b.name], rot = sp.rot?.[b.name];
      L.copy(base[i].q);
      if (aim && dirL[i] && w > 0) {
        W0.copy(Wp).multiply(L); v.copy(dirL[i]).applyQuaternion(W0); tv.set(aim[0], aim[1], aim[2]).normalize().multiplyScalar(w).addScaledVector(v, 1 - w).normalize();
        qd.setFromUnitVectors(v, tv); L.copy(inv.copy(Wp).invert().multiply(qd.multiply(W0)));
      }
      if (rot && w > 0) { W0.copy(Wp).multiply(L); qd.setFromAxisAngle(v.set(rot[0], rot[1], rot[2]).normalize(), rot[3] * w); L.copy(inv.copy(Wp).invert().multiply(qd.multiply(W0))); }
      Wd[i].copy(Wp).multiply(L);
      if (k > 0 && Q[i][(k - 1) * 4] * L.x + Q[i][(k - 1) * 4 + 1] * L.y + Q[i][(k - 1) * 4 + 2] * L.z + Q[i][(k - 1) * 4 + 3] * L.w < 0) L.set(-L.x, -L.y, -L.z, -L.w);
      L.toArray(Q[i], k * 4);
      v.copy(base[i].p); if (i === hips && sp.hips) v.add(tv.fromArray(sp.hips)); v.toArray(Pp[i], k * 3);
    }
  }
  const tracks = [];
  bones.forEach((b, i) => {
    tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, Q[i]));
    tracks.push(i === hips ? new THREE.VectorKeyframeTrack(b.name + '.position', times, Pp[i]) : new THREE.VectorKeyframeTrack(b.name + '.position', [0, dur], [...base[i].p.toArray(), ...base[i].p.toArray()]));
    tracks.push(new THREE.VectorKeyframeTrack(b.name + '.scale', [0, dur], [...base[i].s.toArray(), ...base[i].s.toArray()]));
  });
  return new THREE.AnimationClip(name, dur, tracks);
}
const LOOPS = new Map(), POOL = [];
const PH_N = { typing: 4, idle: 3, walk: 3, stroll: 3, point: 2 };
function loopRig(name, ph = 0, ts = 1) {
  ph = ph % (PH_N[name] || 1); const k = name + '|' + ph + '|' + ts; let r = LOOPS.get(k);
  if (!r) { r = makeRig(); const a = r.mixer.clipAction(CL[name]); a.play(); a.time = ((ph % PH_N[name]) / PH_N[name]) * CL[name].duration; r.mixer.timeScale = ts; r.mixer.update(0); LOOPS.set(k, r); }
  return r;
}
if (PPL) {
  for (const md of PPL.models) for (const [k, c] of Object.entries(md.clips)) if (!CL[k]) CL[k] = c;
  const tmp = makeRig(); POOL.push(tmp);
  if (!CL.typing && CL.idle) CL.typing = CL.idle;
  if (!CL.idle && CL.typing) CL.idle = CL.typing;
  for (const [k, g] of Object.entries(GEST)) if (!CL[k] && CL[g[0]]) CL[k] = procClip(k, g, tmp);
  CL.stroll = CL.stroll || CL.walk; // 模型自带 walk 时，空手走也用它
  tmp.mixer.stopAllAction();
}
const PP = [], PCOL = new THREE.Color();
const RUN_SAMPLE_ROOM = PPL?.models[0].info.room || '04'; // 样板模型自带的道具（相机、手提包）只给这一间的大师
function slotI(P, name) { return P.model.slots.indexOf(name); }
function setSlot(P, name, hex) { const i = slotI(P, name); if (i < 0 || !hex) return; PCOL.set(hex); P.mtl.userData.pal[i].set(PCOL.r, PCOL.g, PCOL.b, P.model.base[i * 4 + 3]); }
function hideSlot(P, name, on) { const i = slotI(P, name); if (i >= 0) P.mtl.userData.pal[i].w = on ? -1 : P.model.base[i * 4 + 3]; }
function pickModel(o) {
  const ms = PPL.models, room = o.master || (o.room >= 0 ? STATIONS[o.room]?.no : null);
  if (HQ && o.master && HQ.model[o.master]) { const m = ms.find((x) => x.info.file === HQ.model[o.master] + '.glb'); if (m) return m; } // 学员指定这间用哪个人物模型
  const want = (f) => ms.filter((m) => f(m.info));
  const c = o.master ? want((m) => m.role === 'master' && String(m.room) === String(o.master)) : o.kind === 'boss' ? want((m) => m.role === 'boss') : [];
  if (c.length) return c[0];
  const staff = want((m) => m.role === 'staff' || m.role === 'runner' || m.role === o.kind).filter((m) => !m.room || String(m.room) === String(room));
  const pool = staff.length ? staff : want((m) => m.role !== 'master' && m.role !== 'boss');
  return pool.length ? pool[(PP.length * 7 + 3) % pool.length] : ms[0];
}
function dressP(P, d) { // 样板模型：按人换衣服颜色；全员模型自带衣服，只管道具和工牌
  const sample = PPL.sample || P.model.info.sample;
  if (sample && d) {
    setSlot(P, 'jacket', d.top); setSlot(P, 'shirt', d.shirt); setSlot(P, 'pants', d.pants);
    setSlot(P, 'skin', d.skin); setSlot(P, 'skin_shade', mix(d.skin, '#b86a50', 0.22)); setSlot(P, 'hair', d.hair); setSlot(P, 'brow', mix(d.hair, '#000000', 0.3));
    setSlot(P, 'shoes', ['#2a211c', '#3b2a20', '#1d1d22', '#5a3a26'][PP.length % 4]);
  }
  const mine = P.kind === 'master' && (!sample || P.master === RUN_SAMPLE_ROOM);
  P.model.slots.forEach((s, i) => { if (s.startsWith('prop') || s.startsWith('obj:')) hideSlot(P, s, !mine); });
  if (!sample) { hideSlot(P, 'obj:card_item', true); hideSlot(P, 'obj:cup_item', false); } // 全员模型：自带的白卡不用（用会变色的任务卡），杯子跟着喝水动作出现
  hideSlot(P, 'badge', P.kind !== 'master'); hideSlot(P, 'clip', P.kind !== 'master');
}
const pplSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 0.75);
function pplMesh(model) {
  const mtl = pplMaterial(model), mesh = new THREE.SkinnedMesh(model.geo, mtl);
  mesh.bindMode = THREE.DetachedBindMode; mesh.bind(skFor(loopRig('idle'), model), model.bind);
  mesh.boundingSphere = pplSphere; mesh.scale.setScalar(PPL_S); mesh.castShadow = false; mesh.receiveShadow = true;
  return { mesh, mtl };
}
function setLoopP(P, name) { // 走路的脚步节奏跟着速度：平时 4 格/秒，跑一单的跑单员更快
  const f = P.order && P.order.fast, ts = name === 'walk' ? (f ? 3.4 : 1.5) : name === 'stroll' ? (f ? 3.4 : 1.8) : 1;
  P.loop = name; if (!P.shot) P.mesh.skeleton = skFor(loopRig(name, P.ph, ts), P.model);
}
function placeP(P) {
  const f = P.seated ? SEAT_FWD : 0;
  P.mesh.position.set(P.x + Math.sin(P.yaw) * f, P.seated ? SEAT_Y : 0, P.z + Math.cos(P.yaw) * f); P.mesh.rotation.y = P.yaw;
}
function pplPerson(x, z, yaw, o, d) {
  if (HQ && o.room >= 0 && STATIONS[o.room]?.empty) return null; // 空房间没人
  const kind = o.kind || (o.master ? 'master' : 'staff'), model = pickModel({ ...o, kind });
  const { mesh, mtl } = pplMesh(model);
  const P = { mesh, mtl, model, x, z, yaw, yaw0: yaw, seated: !!o.seated, ai: o.ai !== false, room: o.room ?? -1, master: o.master || null, kind, desk: -1, ph: PP.length, loop: null, shot: null, face: null };
  if (P.seated) { const dk = DESKS[DESKS.length - 1]; if (dk && dk.room === P.room && Math.hypot(dk.ox + Math.sin(dk.ry) * 0.74 - x, dk.oz + Math.cos(dk.ry) * 0.74 - z) < 0.3) P.desk = DESKS.length - 1; }
  dressP(P, d); placeP(P); setLoopP(P, P.seated ? 'typing' : P.kind === 'master' && PPL.sample ? 'point' : 'idle'); // 全员模型的大师站着时举着自己的手持物，隔一会儿指一下招牌道具
  scene.add(mesh); PP.push(P);
  people.push({ room: P.room, seated: P.seated, master: !!P.master, ph: 0, parts: [], x, z, top: P.seated ? SEAT_Y + 0.86 * PPL_S : PPL_S, P });
  if (P.master) namePlate(P.master, x, PPL_S + 0.5, z, STATIONS[P.room]?.c || '#ffffff');
  return P;
}

const partMat = new THREE.MeshLambertMaterial({ color: '#ffffff' }), hairMat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), eyeMat = mat('B#2a201c'), mouthMat = mat('B#a8423f'), cheekMat = mat('L#f3a29c'), haloMat = mat('B#fff4cf');
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
let gHS = null, mglowMat = null; // 客服耳机（按新的头缩小）；大师脚下光晕
/* 十位大师照设定图（大师设定图_1/2.jpg）：f 女、wear 外套 blazer / 针织或西装背心 vest / 只穿衬衫 shirt；颜色向房间主色靠 */
const MASTER = {
  '15': { f: true, wear: 'blazer', top: '#f08a2e', shirt: '#f4f3f0', pants: '#2c3346' }, // 橙色西装 · 报表
  '03': { f: false, wear: 'vest', top: '#d63f9c', shirt: '#c9dbef', pants: '#3b4a66' }, // 玫红针织背心 · 放大镜和商品卡
  '04': { f: false, wear: 'blazer', top: '#ef5a4c', shirt: '#f4f3f0', pants: '#3b4a66' }, // 珊瑚红西装 · 相机和手提包
  '05': { f: true, wear: 'vest', top: '#1fb8a6', shirt: '#f4f3f0', pants: '#3a3e48' }, // 青绿马甲 · 仪表平板
  '12': { f: true, wear: 'blazer', top: '#3a6fe0', shirt: '#f4f3f0', pants: '#4a5d80', pose: 'U' }, // 宝蓝休闲西装 · 举手机
  '08': { f: true, wear: 'blazer', top: '#d99a2b', shirt: '#f4f3f0', pants: '#6b5442' }, // 琥珀开衫 · 抱书
  '06': { f: false, wear: 'blazer', top: '#24356b', shirt: '#f4f3f0', pants: '#24356b', tie: '#f0b13a', pose: 'L' }, // 藏青西装金领带 · 金色指南针
  '10': { f: true, wear: 'blazer', top: '#8a5ad8', shirt: '#f4f3f0', pants: '#5b3f8f' }, // 紫色西装 · 耳机和平板
  '07': { f: false, wear: 'vest', top: '#f2c623', shirt: '#f4f3f0', pants: '#8f7a5e', tie: '#23252c', pose: 'L' }, // 明黄针织背心 · 计算器和文件夹
  '11': { f: false, wear: 'shirt', top: '#9cc9f0', shirt: '#9cc9f0', pants: '#1f2a45' }, // 天蓝衬衫 · 笔记本电脑
};
const gVee = new THREE.BoxGeometry(0.1, 0.14, 0.03).translate(0, 1.07, 0.15); // 背心领口露出的衬衫
const gMring = new THREE.RingGeometry(0.5, 0.56, 40);
const gTie = new THREE.BoxGeometry(0.045, 0.26, 0.02).translate(0, 0.93, 0.172);
/* 大师头顶的小名牌：房间色小胶囊 + 两个字的大师名 */
const MASTER_NAME = HQ ? HQ.plates : { '15': '海关大师', '03': '选品大师', '04': '素材大师', '05': '投流大师', '12': '社媒大师', '08': '知识库大师', '06': '总入口', '10': '客服大师', '07': '收款大师', '11': '建站大师' };
const UIFONT = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
function namePlate(no, x, y, z, c) {
  const txt = MASTER_NAME[no] || '', w = 64 + txt.length * 52;
  const t = canvasTex((g, W, H) => { rrect(g, 4, 6, W - 8, H - 12, (H - 12) / 2, '#0b0d14e6'); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.roundRect(4, 6, W - 8, H - 12, (H - 12) / 2); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(34, H / 2, 9, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = `600 44px ${UIFONT}`; g.textBaseline = 'middle'; g.fillText(txt, 54, H / 2 + 2); }, w, 76);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); sp.position.set(x, y, z); sp.scale.set(0.34 * w / 76, 0.34, 1); sp.renderOrder = 3; scene.add(sp);
  return sp;
}
function dress(o, seated) {
  const female = o.female ?? rnd() < 0.5, r = rnd(), blazer = o.blazer ?? r < 0.3, knit = !blazer && r < 0.5, shirt = pickR(SHIRTS);
  const top = o.jacket || (blazer ? pickR(JACKETS) : knit ? pickR(KNITS) : shirt);
  return { female, tail: female && rnd() < 0.4, blazer: blazer || !!o.jacket, shirt, top, skin: pickR(SKINS), hair: pickR(HAIRS), pants: o.pants || pickR(PANTS), skirt: female && !seated && !o.jacket && rnd() < 0.45 };
}
function person(x, z, yaw, { seated = false, ai = true, room = -1, moving = false, headset = false, pose, master = null, jacket, female, blazer, pants, kind } = {}) {
  const ms = master && MASTER[master];
  const d = dress({ jacket, female: ms ? ms.f : female, blazer, pants }, seated), s = 1, y0 = seated ? -0.03 : 0, ps = pose || ms?.pose || (seated ? 'T' : master ? 'H' : 'S');
  let sleeve = d.top, wear = d.blazer ? 'blazer' : 'shirt';
  if (ms) { Object.assign(d, { top: ms.top, shirt: ms.shirt, pants: ms.pants, skirt: false, blazer: ms.wear === 'blazer' }); wear = ms.wear; sleeve = ms.wear === 'blazer' ? ms.top : ms.shirt; }
  if (PPL) { rnd(); return pplPerson(x, z, yaw, { seated, ai, room, master, kind }, d); } // Blender 人物（随机数照旧消耗，别的摆设不变）
  if (headset && !gHS) gHS = gHeadset.clone().scale(0.86, 0.86, 0.86).translate(0, HC + 0.02, 0);
  if (!moving) { // 不动的人：各部分并进合批里
    const c = Math.cos(yaw), s_ = Math.sin(yaw), at = (lx, ly, lz) => [x + lx * c + lz * s_, y0 + ly, z - lx * s_ + lz * c];
    const rec = { room, seated, master: !!master, ph: rnd() * 6.28, parts: [], x, z, top: y0 + 1.76 * s }; people.push(rec);
    const P = (name, geo, m, color, h) => { const [px, py, pz] = at(0, h ? NECK * s : 0, 0); rec.parts.push({ name, k: inst(name, geo, m, px, py, pz, { ry: yaw, s, color })[1], x: px, y: py, z: pz, yaw, s, h }); };
    P('torso', gTorso, partMat, d.top); P('arm' + ps, POSE[ps].arm, partMat, sleeve); P('hand' + ps, POSE[ps].hand, partMat, d.skin);
    if (wear === 'blazer') P('front', gFront, partMat, d.shirt); else if (wear === 'vest') P('vee', gVee, partMat, d.shirt);
    if (ms?.tie) P('tie', gTie, partMat, ms.tie);
    if (master) P('badge', gBadge, partMat, '#ffffff');
    if (seated) P('thighs', gThighs, partMat, d.pants); else if (d.skirt) P('skirt', gSkirt, partMat, d.pants); else P('hips', gHips, partMat, d.pants);
    const hk = d.female ? (d.tail ? 'hairP' : 'hairF') : 'hairM';
    P('head', gHead, partMat, d.skin, true); P(hk, { hairM: gHairM, hairF: gHairF, hairP: gHairP }[hk], hairMat, d.hair, true); P('eyes', gEyes, eyeMat, null, true); P('mouth', gMouth, mouthMat, null, true); P('cheeks', gCheeks, cheekMat, null, true);
    if (headset) P('headset', gHS, mat('L#262a36'), null, true); // 客服戴的耳机
    if (!seated) { inst('legs', gLegs, partMat, x, y0, z, { ry: yaw, s, color: d.skirt ? '#3a3439' : d.pants }); inst('shoes', gShoes, mat('L#2a211c'), x, y0, z, { ry: yaw, s }); inst('shadow', gShadow, shadowMat, x, 0.02, z, { rx: -Math.PI / 2, cast: false }); }
    const h = inst('halo', gHalo, haloMat, x, y0 + 1.86 * s, z, { rx: Math.PI / 2, cast: false }); halos.push({ h, room, ai });
    if (master) { masterProp(master, at, s, yaw, STATIONS[room]?.c || '#ffffff'); namePlate(master, x, y0 + 2.12, z, STATIONS[room]?.c || '#ffffff'); } // 大师和大家一样大，靠房间色外套、配件和头顶小名牌区分
    return null;
  }
  // 走动的人：上身一块、头一块（顶点颜色合成一个网格），两条腿绕胯摆
  const vc = (list) => { const ps2 = [], ns = [], cs = [], col = new THREE.Color(); for (const [g0, hex] of list) { const g = g0.index ? g0.toNonIndexed() : g0; col.set(hex); ps2.push(...g.attributes.position.array); ns.push(...g.attributes.normal.array); for (let k = 0; k < g.attributes.position.count; k++) cs.push(col.r, col.g, col.b); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(ps2, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); return o; };
  const vm = new THREE.MeshLambertMaterial({ vertexColors: true });
  const g = new THREE.Group();
  const upper = new THREE.Mesh(vc([[gTorso, d.top], [POSE[ps].arm, d.top], [POSE[ps].hand, d.skin], ...(d.blazer ? [[gFront, d.shirt]] : []), [d.skirt ? gSkirt : gHips, d.pants]]), vm);
  const head = new THREE.Mesh(vc([[gHead, d.skin], [d.female ? (d.tail ? gHairP : gHairF) : gHairM, d.hair], [gEyes, '#2a201c'], [gMouth, '#a8423f'], [gCheeks, '#f3a29c']]), vm); head.position.y = NECK;
  const legGeo = vc([[seg([0, 0, 0], [0, -0.42, 0], 0.082), d.skirt ? '#3a3439' : d.pants], [new THREE.BoxGeometry(0.13, 0.07, 0.24).translate(0, -0.485, 0.04), '#2a211c']]);
  const legL = new THREE.Mesh(legGeo, vm), legR = new THREE.Mesh(legGeo, vm);
  legL.position.set(-0.1, 0.52, 0); legR.position.set(0.1, 0.52, 0);
  g.add(upper, head, legL, legR);
  const halo = new THREE.Mesh(gHalo, haloMat); halo.rotation.x = Math.PI / 2; halo.position.y = 1.86; halo.visible = ai; g.add(halo);
  const shd = new THREE.Mesh(gShadow, shadowMat); shd.rotation.x = -Math.PI / 2; shd.position.y = 0.02; g.add(shd);
  g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
  const ch = { g, head, legL, legR, halo, room, path: null, i: 0, speed: 0, wait: 0, phase: rnd() * 6.28 };
  chars.push(ch); return ch;
}
/* 每间的大师主角：高一点、穿房间主色的外套、胸前工牌，手上拿这间的配件（不动，只转头） */
function masterProp(no, at, s, yaw, c) {
  const B = (k, w, h, dd, lx, ly, lz) => { const [px, py, pz] = at(lx * s, ly * s, lz * s); box(k, w * s, h * s, dd * s, px, py, pz, yaw); };
  const M = (geo, k, lx, ly, lz) => { const [px, py, pz] = at(lx * s, ly * s, lz * s); const m = mesh(geo.clone().scale(s, s, s), k, px, py, pz); m.rotation.y = yaw; return m; };
  const hl = 'B' + mix(c, '#ffffff', 0.35);
  ({
    '15': () => { B('L#f4f1ea', 0.28, 0.36, 0.02, 0, 0.98, 0.36); [0.1, 0.16, 0.07, 0.13].forEach((hh, k) => B('B#ffb35a', 0.04, hh, 0.01, -0.08 + k * 0.055, 0.86 + hh / 2, 0.372)); }, // 报表
    '03': () => { B('L#f4f1ea', 0.16, 0.22, 0.02, -0.14, 0.98, 0.35); B('B#5ff08a', 0.12, 0.035, 0.01, -0.14, 0.9, 0.362); M(new THREE.TorusGeometry(0.075, 0.014, 6, 18), 'L#d9dde3', 0.16, 1.02, 0.36); B('L#2a2d36', 0.025, 0.12, 0.025, 0.16, 0.89, 0.36); }, // 商品卡 + 放大镜
    '04': () => { B('L#23262e', 0.22, 0.14, 0.1, 0.15, 0.96, 0.36); M(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 14).rotateX(Math.PI / 2), 'L#14161c', 0.15, 0.96, 0.44); B('L#e8584a', 0.26, 0.26, 0.1, -0.31, 0.38, 0.04); M(new THREE.TorusGeometry(0.08, 0.012, 6, 16, Math.PI), 'L#e8584a', -0.31, 0.51, 0.04); }, // 相机 + 珊瑚红手提包
    '05': () => { B('L#20232c', 0.3, 0.21, 0.02, 0, 0.98, 0.36); B('B#7bd96b', 0.12, 0.1, 0.01, -0.06, 0.99, 0.372); B('B#ff5a4f', 0.1, 0.1, 0.01, 0.07, 0.99, 0.372); }, // 平板仪表
    '12': () => { B('L#1b1d24', 0.1, 0.19, 0.02, 0.31, 1.52, 0.21); B(hl, 0.085, 0.165, 0.01, 0.31, 1.52, 0.222); }, // 举高的手机（房间里本来就有环形补光灯）
    '08': () => { ['#8a5a3c', '#c9a46a', '#6e4a36'].forEach((col, k) => B('L' + col, 0.3 - k * 0.02, 0.06, 0.22, 0, 0.9 + k * 0.062, 0.3)); [[-0.26, 1.12, 0.32, 0.5], [0.24, 1.2, 0.3, 0.38], [-0.18, 1.3, 0.26, 0.3]].forEach(([lx, ly, lz, g]) => { const [px, py, pz] = at(lx * s, ly * s, lz * s); glowDot('#ffe08a', px, py, pz, g); }); }, // 抱着书 + 小星光
    '06': () => { M(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 20), 'L#e8b440', 0.16, 0.93, 0.34); M(new THREE.CylinderGeometry(0.068, 0.068, 0.01, 20), 'B#fff2c8', 0.16, 0.948, 0.34); B('B#ff5a4f', 0.012, 0.005, 0.1, 0.16, 0.955, 0.34); const [px, py, pz] = at(0.16 * s, 1.0 * s, 0.34 * s); glowDot('#ffc24a', px, py, pz, 0.6); }, // 金色指南针
    '10': () => { B('L#20232c', 0.3, 0.21, 0.02, 0, 0.98, 0.36); B('B#c9b0ff', 0.26, 0.17, 0.01, 0, 0.98, 0.372); [['#ff8ad8', 0.42, 1.55], ['#5fd0ff', 0.58, 1.42], ['#7bd96b', 0.4, 1.3], ['#ffb35a', 0.56, 1.18]].forEach(([col, lx, ly]) => B('B' + col, 0.2, 0.09, 0.02, lx, ly, 0.12)); }, // 平板（头上戴耳机）+ 身边彩色消息气泡
    '07': () => { B('L#3b4a7a', 0.14, 0.19, 0.03, 0.15, 0.95, 0.37); B('B#a8e0c0', 0.1, 0.04, 0.01, 0.15, 1.0, 0.387); B('L#c9a46a', 0.05, 0.34, 0.26, -0.33, 0.56, 0.06); }, // 计算器 + 夹在胳膊下的牛皮纸文件夹
    '11': () => { B('L#2a2e38', 0.36, 0.02, 0.24, 0, 0.9, 0.3); B('L#2a2e38', 0.36, 0.24, 0.02, 0, 1.02, 0.19); B('B#9fdcff', 0.32, 0.2, 0.01, 0, 1.02, 0.202); }, // 笔记本电脑
  })[no]?.();
}
function walker(path, speed, ai, room = -1, cup = false) {
  if (PPL) { Math.floor(rnd() * path.length); dress({}, false); rnd(); rnd(); return null; } // 换成动线里的跑腿，不再来回走（随机数照旧消耗）
  const st = Math.floor(rnd() * path.length), c = person(path[st][0], path[st][1], 0, { ai, room, moving: true, pose: cup ? 'L' : 'S' });
  if (cup) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.12, 10), mat('L#f4f1ea')); m.position.set(0.15, 0.97, 0.36); c.g.add(m); } // 端着杯子 // 走动的人只用脚下的影子，阴影贴图不用每帧重画
  c.path = path; c.i = (st + 1) % path.length; c.speed = speed; c.wait = rnd() * 3; return c;
}
const seat = (sp, i, p = 1) => { if (rnd() < p) person(sp.x, sp.z, sp.yaw, { seated: true, room: i }); };
const animated = []; // 每帧转动 / 闪动的东西

/* 每间房：地板 + 墙 + 主色灯 + 标志物 */
const SI = (no) => STATIONS.findIndex((s) => s.no === no);
const R = (key) => { const [x0, z0, x1, z1] = rectW(ROOMS[key].r); return { x0, z0, x1, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 }; };
function roomLight(r, color, k = 1) { const l = new THREE.PointLight(color, 42 * k, 16, 2); l.position.set(r.cx, 3.6, r.cz + 0.5); scene.add(l); }
function backPanel(r, color, x0, x1, h = 2.3) { box('L' + mix(color, '#141720', 0.7), x1 - x0, h, 0.16, (x0 + x1) / 2, h / 2, r.z0 + 0.42); return r.z0 + 0.51; }
/* ---- 屏幕内容和小道具（不写字：只用色块、条、气泡）：贴近每位大师在 Cap-skill 里真正干的活 ---- */
const rrect = (g, x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const PALS = ['#ff8ad8', '#5fd0ff', '#ffd166', '#b08cff', '#7bd96b', '#ff7a59', '#4fe3d0', '#f4f4f4'];
function bottle(g, cx, by, s, col) { // 一件商品（瓶子）的剪影
  rrect(g, cx - 14 * s, by - 52 * s, 28 * s, 52 * s, 8 * s, col);
  rrect(g, cx - 8 * s, by - 64 * s, 16 * s, 14 * s, 3 * s, '#2b2f3d');
  rrect(g, cx - 9 * s, by - 36 * s, 18 * s, 12 * s, 2 * s, 'rgba(255,255,255,.55)');
}
const cardTex = (pass, k) => canvasTex((g, w, h) => { // 候选商品卡：商品色块 + 两行信息条 + 分数条
  rrect(g, 0, 0, w, h, 10, pass ? '#0f2a1d' : '#161a24');
  rrect(g, 8, 8, 40, 40, 6, PALS[k % PALS.length]);
  rrect(g, 56, 12, 60, 8, 4, '#ffffff55'); rrect(g, 56, 28, 40, 8, 4, '#ffffff33');
  rrect(g, 8, h - 20, w - 16, 10, 5, '#ffffff1a');
  rrect(g, 8, h - 20, (w - 16) * (pass ? 0.9 : 0.25 + (k % 4) * 0.08), 10, 5, pass ? '#3ef08a' : '#ff6b6b');
}, 128, 88);
const abTex = (scene) => canvasTex((g, w, h) => { // A：白底主图；B：带货场景图
  if (!scene) { g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, w, h); g.fillStyle = '#00000018'; g.beginPath(); g.ellipse(w / 2, h * 0.82, 70, 12, 0, 0, 7); g.fill(); bottle(g, w / 2, h * 0.82, 2.2, '#ff8ab0'); }
  else {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffb37a'); gr.addColorStop(1, '#6a3d8f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2440'; g.fillRect(0, h * 0.72, w, h); g.fillStyle = '#ffe2a8'; g.beginPath(); g.arc(w * 0.78, h * 0.22, 26, 0, 7); g.fill();
    for (let k = 0; k < 5; k++) { g.fillStyle = ['#3f9a4b', '#4fb35a'][k % 2]; g.beginPath(); g.ellipse(w * 0.16 + k * 9, h * 0.6 - k * 12, 16, 30, 0.5 - k * 0.2, 0, 7); g.fill(); }
    bottle(g, w * 0.55, h * 0.78, 2.0, '#ff8ab0');
  }
  g.fillStyle = scene ? '#4fe3d0' : '#ff9a4a'; g.beginPath(); g.arc(22, 22, 12, 0, 7); g.fill(); // 角上的色点区分 A / B 两个模型
}, 320, 220);
const feedTex = (seed0, film) => { // 竖屏：一条可以往上滚的长图（成片或短视频流）
  const t = canvasTex((g, w, h) => {
    for (let k = 0; k < 4; k++) {
      const y = k * 160, c1 = PALS[(seed0 + k) % PALS.length], c2 = PALS[(seed0 + k + 3) % PALS.length];
      const gr = g.createLinearGradient(0, y, 0, y + 160); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, y, w, 160);
      if (film) bottle(g, w / 2, y + 120, 1.0, '#ffffff');
      else { g.fillStyle = '#ffffff55'; g.beginPath(); g.arc(w / 2, y + 70, 22, 0, 7); g.fill(); }
      rrect(g, 8, y + 132, w - 30, 7, 3, '#ffffffaa'); rrect(g, 8, y + 144, w - 46, 6, 3, '#ffffff66');
      g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(w - 12, y + 96, 6, 0, 7); g.fill(); g.fillStyle = '#ffffffcc'; g.beginPath(); g.arc(w - 12, y + 114, 5, 0, 7); g.fill();
    }
  }, 90, 640);
  t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 0.25); return t;
};
const timelineTex = canvasTex((g, w, h) => { // 剪辑时间线：三条轨道的彩色片段
  g.fillStyle = '#10131c'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) rrect(g, x + 4, 6, 56, 40, 4, PALS[(x / 64) % PALS.length] + 'cc');
  [['#5fd0ff', 56], ['#b08cff', 86], ['#7bd96b', 116]].forEach(([c, y], tr) => { let x = 0; while (x < w) { const len = 40 + ((x * 7 + tr * 31) % 90); rrect(g, x + 2, y, len - 4, 22, 4, c); x += len; } });
}, 512, 150);
timelineTex.wrapS = THREE.RepeatWrapping;
const trendTex = canvasTex((g, w, h) => { // 趋势榜：名次色点 + 由长到短的热度条 + 涨跌三角
  g.fillStyle = '#0d1020'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 6; k++) {
    const y = 16 + k * 32; g.fillStyle = ['#ffd166', '#d9dde8', '#ff9a4a', '#5fd0ff', '#5fd0ff', '#5fd0ff'][k]; g.beginPath(); g.arc(20, y + 10, 8, 0, 7); g.fill();
    const gr = g.createLinearGradient(40, 0, w - 50, 0); gr.addColorStop(0, '#4f8cff'); gr.addColorStop(1, '#ff6fd8'); rrect(g, 40, y + 2, (w - 100) * (1 - k * 0.13), 16, 8, gr);
    g.fillStyle = k === 4 ? '#ff6b6b' : '#3ef08a'; g.beginPath(); if (k === 4) { g.moveTo(w - 36, y + 4); g.lineTo(w - 20, y + 4); g.lineTo(w - 28, y + 18); } else { g.moveTo(w - 36, y + 18); g.lineTo(w - 20, y + 18); g.lineTo(w - 28, y + 4); } g.fill();
  }
}, 320, 210);
const creatorTex = (k) => canvasTex((g, w, h) => { // 达人卡：头像 + 三根数据条
  rrect(g, 0, 0, w, h, 14, '#141828ee'); rrect(g, 0, 0, w, 6, 3, PALS[k]);
  g.fillStyle = PALS[(k + 2) % PALS.length]; g.beginPath(); g.arc(w / 2, 46, 26, 0, 7); g.fill();
  [0.8, 0.55, 0.7].forEach((f, j) => { rrect(g, 14, 90 + j * 20, w - 28, 9, 4, '#ffffff1f'); rrect(g, 14, 90 + j * 20, (w - 28) * f, 9, 4, ['#ff6fd8', '#5fd0ff', '#ffd166'][j]); });
}, 120, 160);
const inboxTex = (() => { // 收件台：三列渠道，一列列消息气泡（买家灰、回复紫）
  const t = canvasTex((g, w, h) => {
    g.fillStyle = '#0e0b1c'; g.fillRect(0, 0, w, h);
    ['#ff4d8d', '#3ecf6e', '#4f8cff'].forEach((c, col) => {
      const x0 = 10 + col * (w / 3);
      for (let k = 0; k < 18; k++) { const y = k * 56 + 8, me = (k + col) % 2 === 1, bw = 70 + ((k * 37 + col * 13) % 70); rrect(g, me ? x0 + w / 3 - 24 - bw : x0, y, bw, 38, 12, me ? '#8e6bff' : '#2c2f44'); g.fillStyle = c; g.beginPath(); g.arc(me ? x0 + w / 3 - 18 : x0 + bw + 8, y + 30, 4, 0, 7); g.fill(); }
    });
  }, 512, 1008);
  t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 0.4); return t;
})();
const bubbleTex = (c) => canvasTex((g, w, h) => { rrect(g, 4, 4, w - 8, h - 18, 14, c); g.fillStyle = c; g.beginPath(); g.moveTo(16, h - 16); g.lineTo(12, h - 2); g.lineTo(30, h - 16); g.fill(); g.fillStyle = '#ffffffdd'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(w / 2 - 14 + k * 14, (h - 14) / 2 + 2, 4.5, 0, 7); g.fill(); } }, 80, 64);
const noteTex = (k) => canvasTex((g, w, h) => { rrect(g, 0, 0, w, h, 10, '#f3efe6'); rrect(g, 0, 0, w, 14, 6, ['#ffb547', '#b08cff', '#4fe3d0', '#ff8ad8', '#7bd96b'][k % 5]); for (let j = 0; j < 6; j++) rrect(g, 10, 26 + j * 15, (w - 20) * (j % 3 === 2 ? 0.6 : 0.9), 6, 3, '#00000026'); }, 100, 130);
const sprite = (map, x, y, z, s, opts = {}) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, ...opts })); sp.position.set(x, y, z); sp.scale.set(s, s * (opts.aspect || 1), 1); scene.add(sp); return sp; };
const glowDot = (col, x, y, z, s) => sprite(glowSoft, x, y, z, s, { color: col, blending: THREE.AdditiveBlending });
function mergeGeos(list) { const ps = [], ns = []; for (const g of list) { const n = g.index ? g.toNonIndexed() : g; ps.push(...n.attributes.position.array); ns.push(...n.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); return o; }
const gHeadset = mergeGeos([new THREE.TorusGeometry(0.375, 0.035, 6, 18, Math.PI), new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12).rotateZ(Math.PI / 2).translate(0.36, 0, 0), new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12).rotateZ(Math.PI / 2).translate(-0.36, 0, 0), new THREE.BoxGeometry(0.03, 0.03, 0.24).translate(0.33, -0.13, 0.13)]);
const BUILD = {
  '15'(r, c, i) { // 发光世界地图墙 + 各国进口量发光柱 + 地球仪 + 长桌（市场分析）
    const zw = backPanel(r, c, r.x0 + 1.2, r.x1 - 1.2);
    screen('15-map', 6.6, 1.75, r.cx - 0.6, 1.32, zw, 0, '#ffb35a', 1.15);
    [1.6, 1.1, 1.9, 0.8, 1.35].forEach((hgt, k) => { // 各国进口量：五根发光柱，高低慢慢起伏
      const x = r.cx + 3.15 + k * 0.3, col = ['#ffb35a', '#ffd166', '#ff8a3d', '#ffe3a0', '#ffc07a'][k];
      const bar = mesh(new THREE.BoxGeometry(0.2, 1, 0.2).translate(0, 0.5, 0), 'B' + col, x, 0, zw + 0.45, false);
      const g = mesh(new THREE.PlaneGeometry(0.5, 1).translate(0, 0.5, 0), glowMat(col, 0.3, glowSoft), x, 0, zw + 0.58, false);
      animated.push((t) => { const s = hgt * (0.85 + 0.15 * Math.sin(t * 0.9 + k * 1.3)); bar.scale.y = s; g.scale.y = s * 1.1; });
    });
    box(WOOD, 5.2, 0.09, 1.3, r.cx, 0.78, r.cz - 0.6); box(WOODD, 5.0, 0.74, 1.1, r.cx, 0.37, r.cz - 0.6);
    for (const dx of [-1.2, 1.2]) { box(DARK, 0.7, 0.44, 0.05, r.cx + dx, 1.12, r.cz - 0.9); box('B#5fd0ff', 0.62, 0.36, 0.02, r.cx + dx, 1.12, r.cz - 0.87); }
    mesh(new THREE.CylinderGeometry(0.05, 0.18, 0.4, 10), 'L#c8a25a', r.cx - 2.1, 1.0, r.cz - 0.6);
    const globe = mesh(new THREE.SphereGeometry(0.42, 24, 18), 'L#2f7fd6', r.cx - 2.1, 1.5, r.cz - 0.6); animated.push((t) => { globe.rotation.y = t * 0.4; });
    mesh(new THREE.TorusGeometry(0.47, 0.025, 6, 30), 'L#c8a25a', r.cx - 2.1, 1.5, r.cz - 0.6).rotation.y = Math.PI / 2;
    person(r.cx + 0.2, r.cz - 1.7, 0, { room: i, master: '15' });
    for (const dx of [-1.2, 1.2]) { box(CHAIR, 0.52, 0.08, 0.52, r.cx + dx, 0.47, r.cz + 0.35); box(CHAIR, 0.52, 0.55, 0.07, r.cx + dx, 0.78, r.cz + 0.6); person(r.cx + dx, r.cz + 0.32, Math.PI, { seated: true, room: i }); }
    plant(r.x1 - 0.9, r.z1 - 1.0); plant(r.x0 + 0.9, r.z0 + 1.0, 0.8);
  },
  '03'(r, c, i) { // 候选商品卡片墙（少数亮绿通过、其余变暗淘汰）+ 八环节评分屏 + 样品小桌（选品大师）
    const zw = backPanel(r, c, r.x0 + 0.8, r.x1 - 0.8, 2.6);
    const cols = 6, cw = 1.2, ch = 0.8, gx = 0.2, pass = new Set([2, 7, 15]), fails = [];
    for (let k = 0; k < 18; k++) {
      const col = k % cols, row = Math.floor(k / cols), x = r.cx - ((cols - 1) * (cw + gx)) / 2 + col * (cw + gx), y = 2.15 - row * (ch + 0.16), ok = pass.has(k);
      box('L#0b0d14', cw + 0.08, ch + 0.08, 0.06, x, y, zw + 0.03);
      const m = new THREE.MeshBasicMaterial({ map: cardTex(ok, k) }); m.color.setScalar(ok ? 1.15 : 0.4);
      mesh(new THREE.PlaneGeometry(cw, ch), m, x, y, zw + 0.07, false);
      if (ok) { const g = mesh(new THREE.PlaneGeometry(cw * 1.6, ch * 1.8), glowMat('#3ef08a', 0.35, glowSoft), x, y, zw + 0.09, false); animated.push((t) => { g.material.opacity = 0.25 + 0.15 * Math.sin(t * 2 + k); }); }
      else fails.push(m);
    }
    animated.push((t) => { const on = Math.floor(t / 1.1) % fails.length; fails.forEach((m, j) => m.color.setScalar(j === on ? 0.85 : 0.4)); }); // 正在逐张打分：扫到哪张亮一下
    const sg = new THREE.Group(); sg.position.set(r.x1 - 0.62, 0.25, r.cz - 0.4); sg.rotation.y = -Math.PI / 2; sg.scale.setScalar(1.3); scene.add(sg); // 八环节评分屏
    const fr = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 0.08), mat('L#0b0d14')); fr.position.y = 1.5; fr.castShadow = true; sg.add(fr);
    for (const lx of [-0.7, 0.7]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), mat(LEG)); leg.position.set(lx, 0.3, 0); sg.add(leg); }
    const sgl = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), glowMat('#ff8ad8', 0.18, glowSoft)); sgl.position.set(0, 1.5, 0.06); sg.add(sgl);
    const barG = new THREE.BoxGeometry(1, 0.13, 0.02).translate(0.5, 0, 0);
    [0.9, 0.7, 0.85, 0.6, 0.95, 0.75, 0.8, 0.65].forEach((v, k) => {
      const bg = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.13, 0.01).translate(0.75, 0, 0), mat('B#262a3a')); bg.position.set(-0.78, 2.3 - k * 0.22, 0.045); sg.add(bg);
      const b = new THREE.Mesh(barG, mat('B' + ['#ff8ad8', '#5fd0ff', '#ffd166', '#b08cff', '#7bd96b', '#ff7a59', '#4fe3d0', '#ffffff'][k])); b.position.set(-0.78, 2.3 - k * 0.22, 0.06); sg.add(b);
      animated.push((t) => { b.scale.x = 1.5 * v * (0.9 + 0.1 * Math.sin(t * 1.3 + k)); });
    });
    box('L#f4f2f6', 1.7, 0.07, 0.9, r.cx + 0.6, 0.8, r.cz + 1.2); for (const [dx, dz] of [[-0.75, -0.38], [0.75, -0.38], [-0.75, 0.38], [0.75, 0.38]]) box(LEG, 0.06, 0.78, 0.06, r.cx + 0.6 + dx, 0.39, r.cz + 1.2 + dz); // 样品小桌
    mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.38, 14), 'L#ff8ab0', r.cx + 0.15, 1.02, r.cz + 1.2); box('L#5fd0ff', 0.36, 0.26, 0.3, r.cx + 0.65, 0.96, r.cz + 1.15); mesh(new THREE.SphereGeometry(0.15, 14, 10), 'L#ffd166', r.cx + 1.1, 0.98, r.cz + 1.25);
    person(r.cx - 1.3, zw + 1.6, Math.PI, { room: i }); person(r.cx + 1.2, zw + 1.9, Math.PI + 0.3, { room: i });
    box(DARK, 0.42, 0.03, 0.3, r.cx + 1.25, 0.85, r.cz + 1.45); box('B#8fd3ff', 0.4, 0.26, 0.02, r.cx + 1.25, 0.99, r.cz + 1.32); person(r.cx + 2.0, r.cz + 1.4, -0.7, { room: i, master: '03' }); person(r.cx + 0.6, r.cz + 2.5, Math.PI, { room: i });
  },
  '04'(r, c, i) { // 商品小展台 + A/B 两块成品大屏 + 9:16 成片墙 + 剪辑桌（素材大师：AI 出图、AI 视频、混剪成片）
    const zw = backPanel(r, c, r.x0 + 1.4, r.x1 - 1.4);
    screen(abTex(false), 3.1, 2.05, r.cx - 0.8, 1.45, zw, 0, '#ffe0c8', 1.05);
    screen(abTex(true), 3.1, 2.05, r.x1 - 0.51, 1.45, r.cz - 2.5, -Math.PI / 2, '#ffb37a', 1.05);
    const px = r.cx, pz = r.cz - 0.3; // 展台：一件商品慢慢转，上面一圈光
    mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.7, 36), 'L#f2efea', px, 0.35, pz);
    mesh(new THREE.TorusGeometry(0.76, 0.03, 6, 40).rotateX(Math.PI / 2), 'B' + c, px, 0.71, pz, false);
    const prod = new THREE.Group(); prod.position.set(px, 0.71, pz); scene.add(prod);
    const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.62, 20), mat('L#ff8ab0')); pb.position.y = 0.31; pb.castShadow = true; prod.add(pb);
    const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16), mat('L#2b2f3d')); pc.position.y = 0.7; prod.add(pc);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.02), mat('B#ffffff')); pl.position.set(0, 0.34, 0.19); prod.add(pl);
    glowDot('#ffd0e0', px, 1.2, pz, 1.8); animated.push((t) => { prod.rotation.y = t * 0.6; });
    const films = []; // 右墙：一排 9:16 竖屏成片，画面一直往上滚
    box('L' + mix(c, '#141720', 0.7), 0.16, 2.4, 7.6, r.x1 - 0.42, 1.2, r.cz - 0.5);
    for (let k = 0; k < 4; k++) { const ft = feedTex(k * 2, true); ft.offset.y = k * 0.25; films.push(ft); screen(ft, 0.66, 1.17, r.x1 - 0.51, 1.4, r.cz - 0.2 + k * 0.84, -Math.PI / 2, '#ff9ab8', 1.05); }
    animated.push((t) => { films.forEach((ft, k) => { ft.offset.y = (t * 0.06 + k * 0.25) % 1; }); });
    const ex = r.x0 + 2.6, ez = r.cz + 2.0; // 剪辑桌：时间线屏幕，片段一直往前走，红色播放线不动
    box(DESK, 2.2, 0.07, 0.8, ex, 0.74, ez); box(LEG, 0.06, 0.72, 0.7, ex - 1.02, 0.36, ez); box(LEG, 0.06, 0.72, 0.7, ex + 1.02, 0.36, ez);
    box(DARK, 0.08, 0.42, 0.08, ex, 0.96, ez - 0.25);
    screen(timelineTex, 1.9, 0.56, ex, 1.38, ez - 0.28, 0, '#8fd3ff', 1.05);
    box('B#ff4d4d', 0.025, 0.56, 0.02, ex - 0.2, 1.38, ez - 0.2);
    animated.push((t) => { timelineTex.offset.x = (t * 0.05) % 1; });
    box(CHAIR, 0.52, 0.08, 0.52, ex, 0.47, ez + 0.74); box(CHAIR, 0.52, 0.55, 0.07, ex, 0.78, ez + 0.98); person(ex, ez + 0.74, Math.PI, { seated: true, room: i });
    person(r.cx + 1.3, r.cz + 0.3, -0.5, { room: i, master: '04', pose: 'L' }); person(r.cx - 0.3, zw + 1.5, Math.PI, { room: i });
  },
  '05'(r, c, i) { // 弧形数据大屏 + 弧形工作台 + 预算 / 止损仪表（投流大师）
    const R0 = 5.4, cx = r.cx, cz = r.z0 + 0.6 + R0, L = 1.25;
    const st = tex('05-screens'); st.wrapS = THREE.RepeatWrapping; st.repeat.x = -1; st.offset.x = 1;
    mesh(new THREE.CylinderGeometry(R0, R0, 1.9, 40, 1, true, Math.PI - L / 2, L), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide }), cx, 1.55, cz, false);
    mesh(new THREE.CylinderGeometry(R0 - 0.1, R0 - 0.1, 2.6, 40, 1, true, Math.PI - L / 2, L), glowMat('#4fe3d0', 0.14, glowSoft), cx, 1.55, cz, false);
    box('L#0d0f16', 8.6, 0.6, 0.3, cx, 0.3, r.z0 + 0.75);
    for (let k = -1; k <= 1; k++) { const a = k * 0.42, x = cx + Math.sin(a) * 4.0, z = cz - Math.cos(a) * 4.0 + 0.9; seat(deskAt(x, z, -a, '#7ff3ff', 'L#2a2f3c', 1.6, true), i, 1); }
    const gg = new THREE.Group(); gg.position.set(r.x1 - 2.2, 0, r.cz + 1.7); gg.rotation.y = -0.45; scene.add(gg); // 仪表：左绿（预算够）右红（该止损），指针来回摆
    const st2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), mat(LEG)); st2.position.y = 0.55; gg.add(st2);
    const plate = new THREE.Mesh(new THREE.CircleGeometry(0.85, 32, 0, Math.PI), mat('L#0d0f16')); plate.position.set(0, 1.25, 0); gg.add(plate);
    [['#3ef08a', Math.PI / 2, Math.PI / 2], ['#ffd166', Math.PI / 4, Math.PI / 4], ['#ff4d4d', 0, Math.PI / 4]].forEach(([col, a0, arc]) => { const tr = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.08, 6, 20, arc), mat('B' + col)); tr.rotation.z = a0; tr.position.set(0, 1.25, 0.03); gg.add(tr); });
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.045, 0.03).translate(0.3, 0, 0), mat('B#ffffff')); needle.position.set(0, 1.25, 0.07); gg.add(needle);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), mat('B#ffffff')); cap.position.set(0, 1.25, 0.08); gg.add(cap);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: '#552222' })); lamp.position.set(0.62, 1.95, 0); gg.add(lamp);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.0), glowMat('#4fe3d0', 0.16, glowSoft)); gl.position.set(0, 1.35, -0.05); gg.add(gl);
    animated.push((t) => { const a = 1.65 + 0.95 * Math.sin(t * 0.45); needle.rotation.z = a; lamp.material.color.set(a < Math.PI / 4 ? '#ff3b3b' : '#552222'); });
    plant(r.x1 - 0.9, r.z1 - 1.0);
    person(r.x0 + 2.0, r.cz + 1.4, 0.5, { room: i, master: '05' }); // 投流大师：拿着平板仪表
  },
  '12'(r, c, i) { // 竖屏手机墙（很多 9:16 小屏在滚）+ 趋势榜大屏 + 达人卡片 + 一盏环形灯（社媒大师）
    const zw = backPanel(r, c, r.x0 + 0.8, r.x1 - 0.8, 2.6);
    box('L' + mix(c, '#141720', 0.7), 0.16, 2.6, 6.4, r.x1 - 0.42, 1.3, r.cz - 0.6); screen(trendTex, 3.4, 1.9, r.x1 - 0.51, 1.5, r.cz - 1.6, -Math.PI / 2, '#8fb2ff', 1.1);
    const feeds = [], pw = 0.5, ph = 0.89, x0 = r.cx - 6.5 * (pw + 0.17);
    for (let k = 0; k < 28; k++) {
      const col = k % 14, row = Math.floor(k / 14), ft = feedTex(k * 3 + row, false); ft.offset.y = (k * 0.37) % 1; feeds.push([ft, 0.04 + (k % 5) * 0.012]);
      const x = x0 + col * (pw + 0.17), y = 1.9 - row * (ph + 0.16);
      box('L#0b0d14', pw + 0.08, ph + 0.08, 0.06, x, y, zw + 0.03);
      mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: ft }), x, y, zw + 0.07, false);
    }
    mesh(new THREE.PlaneGeometry(11.5, 3.2), glowMat('#6aa8ff', 0.16, glowSoft), r.cx, 1.4, zw + 0.1, false);
    animated.push((t) => { feeds.forEach(([ft, v], k) => { ft.offset.y = (t * v + k * 0.37) % 1; }); });
    const lx = r.cx + 4.2, lz = r.cz + 1.9; tripod(lx, lz, 1.55); // 一盏环形灯
    const ring = mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 36), 'B#ffffff', lx, 1.95, lz, false); ring.rotation.y = 0.6;
    mesh(new THREE.PlaneGeometry(1.6, 1.6), glowMat('#ffffff', 0.3, glowSoft), lx, 1.95, lz, false).rotation.y = 0.6;
    person(lx - 1.0, lz - 1.3, 0.3, { room: i, master: '12' });
    const tx = r.cx + 0.8, tz = r.cz + 1.5; // 选达人的长桌，上面飘着几张达人卡片
    box(DESK, 3.4, 0.07, 1.0, tx, 0.74, tz); box(LEG, 0.06, 0.72, 0.9, tx - 1.6, 0.36, tz); box(LEG, 0.06, 0.72, 0.9, tx + 1.6, 0.36, tz);
    for (const dx of [-0.9, 0.9]) { box(DARK, 0.66, 0.42, 0.05, tx + dx, 1.0, tz - 0.25); box('B#ff9ad5', 0.58, 0.34, 0.02, tx + dx, 1.0, tz - 0.22); box(CHAIR, 0.52, 0.08, 0.52, tx + dx, 0.47, tz + 0.75); box(CHAIR, 0.52, 0.55, 0.07, tx + dx, 0.78, tz + 0.99); person(tx + dx, tz + 0.74, Math.PI, { seated: true, room: i }); }
    for (let k = 0; k < 4; k++) { const sz = r.cz + 0.55 + k * 0.62, sp = sprite(creatorTex(k), r.x1 - 0.75, 1.6, sz, 0.5, { aspect: 4 / 3 }); animated.push((t) => { sp.position.y = 1.6 + 0.06 * Math.sin(t * 1.4 + k * 1.3); }); }
    person(r.cx - 1.0, zw + 1.7, Math.PI, { room: i });
    plant(r.x0 + 0.9, r.z1 - 0.9);
  },
  '08'(r, c, i) { // 一面书架 + 放大的星空知识图谱（一直慢慢转）+ 悬浮的笔记卡片（知识库大师）
    box(WOODD, 0.55, 2.3, 4.6, r.x0 + 0.5, 1.15, r.cz - 0.2);
    for (let rr = 0; rr < 4; rr++) for (let k = 0; k < 8; k++) box('L' + ['#e25555', '#ffd166', '#4f8cff', '#2fbf9f', '#f4f4f4', '#8e6bff'][(k + rr) % 6], 0.06, 0.38, 0.3 + (k % 3) * 0.06, r.x0 + 0.8, 0.35 + rr * 0.52, r.cz - 2.0 + k * 0.5);
    const nx = r.cx + 0.3, ny = 1.85, nz = r.cz - 0.6;
    mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.18, 32), 'L#23252e', nx, 0.09, nz); mesh(new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2), glowMat('#ffb347', 0.55, glowSoft), nx, 0.19, nz, false);
    mesh(new THREE.CylinderGeometry(0.05, 0.6, 1.6, 24, 1, true), glowMat('#ffcf6a', 0.08), nx, 1.0, nz, false); // 投影光柱
    const net = new THREE.Group(); net.position.set(nx, ny, nz); net.scale.setScalar(1.3); scene.add(net);
    const N = 42, pts = [], cols = [];
    for (let k = 0; k < N; k++) {
      const a = k * 2.399, rad = 0.35 + 1.55 * Math.sqrt((k + 0.5) / N), y = Math.sin(k * 1.9) * 0.75 * (1 - rad / 2.2);
      pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
      cols.push(...new THREE.Color(k % 7 === 0 ? '#b08cff' : k % 5 === 0 ? '#7ff3ff' : '#ffd27a').toArray());
    }
    const pg = new THREE.BufferGeometry().setFromPoints(pts); pg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    net.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.6, map: glowSoft, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    net.add(new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.17, map: glowSoft, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    const seg = []; pts.forEach((p, k) => { const near = pts.map((q, j) => [p.distanceTo(q), j]).filter(([, j]) => j !== k).sort((a, b) => a[0] - b[0]).slice(0, 2); near.forEach(([, j]) => { if (j > k) seg.push(p, pts[j]); }); if (k % 6 === 0) seg.push(p, pts[0]); });
    net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })));
    animated.push((t) => { net.rotation.y = t * 0.18; });
    for (let k = 0; k < 5; k++) { const a0 = k * 1.256, sp = sprite(noteTex(k), nx, ny, nz, 0.5, { aspect: 1.3 }); animated.push((t) => { const a = a0 + t * 0.12; sp.position.set(nx + Math.cos(a) * 2.25, ny + 0.2 + 0.15 * Math.sin(t * 1.2 + k), nz + Math.sin(a) * 1.6); }); }
    person(nx - 1.6, nz + 1.6, 0.4, { room: i, master: '08' });
    const tx8 = r.cx + 0.2, tz8 = r.cz + 2.9; // 圆桌：围着真实任务整理资料
    mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 32), WOOD, tx8, 0.78, tz8); mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.74, 12), WOODD, tx8, 0.37, tz8);
    box(DARK, 0.5, 0.03, 0.34, tx8 + 0.3, 0.83, tz8 + 0.1); box('B#ffd27a', 0.46, 0.3, 0.02, tx8 + 0.3, 1.0, tz8 - 0.05); box('L#f4f0e6', 0.36, 0.12, 0.28, tx8 - 0.4, 0.88, tz8 - 0.2);
    box(CHAIR, 0.52, 0.08, 0.52, tx8 + 0.35, 0.47, tz8 + 0.95); person(tx8 + 0.35, tz8 + 0.92, Math.PI, { seated: true, room: i });
  },
  '06'(r, c, i) { // 圆形指挥台 + 墙上大屏 + 五色光带
    screen('06-screen', 4.2, 1.2, r.cx + 0.3, 1.5, backPanel(r, c, r.cx - 2.4, r.cx + 3.0), 0, '#ffcf6a', 1.1);
    const hx = wx(HUB[0]), hz = wz(HUB[1]);
    mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.85, 40), 'L#23252e', hx, 0.43, hz);
    mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 48).rotateX(Math.PI / 2), 'B#ffc24a', hx, 0.88, hz, false);
    const disc = mesh(new THREE.CircleGeometry(0.8, 40).rotateX(-Math.PI / 2), glowMat('#ffb347', 0.5, glowSoft), hx, 0.9, hz, false);
    ['#ffb547', '#ff8ad8', '#7bd96b', '#7ff3ff', '#b08cff'].forEach((col, k) => {
      const end = new THREE.Vector3(r.x1 - 0.6, 1.2 + k * 0.28, r.z0 + 1.6 + k * 1.1), a = new THREE.Vector3(hx, 1.0, hz), mid = a.clone().lerp(end, 0.5); mid.y += 1.4;
      mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, end), 40, 0.05, 6), glowMat(col, 0.8), 0, 0, 0, false);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSoft, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.copy(end); s.scale.setScalar(0.7); scene.add(s);
    });
    person(hx - 0.2, hz - 1.9, 0, { room: i, master: '06' }); person(hx - 1.6, hz + 1.2, Math.PI * 0.75, { room: i });
  },  '10'(r, c, i) { // 收件台大屏（一列列消息气泡）+ 四面飞进来的消息 + 戴耳机的客服 + 角落的小地球（客服大师：多渠道、AI 自动回复、转人工）
    box('L' + mix(c, '#141720', 0.7), 0.16, 2.6, 8.0, r.x1 - 0.42, 1.3, r.cz + 0.6); const ex = r.x1 - 0.51, iz = r.cz + 0.6;
    screen(inboxTex, 7.4, 2.1, ex, 1.45, iz, -Math.PI / 2, '#b08cff', 1.1);
    animated.push((t) => { inboxTex.offset.y = (t * 0.035) % 1; });
    const gx = r.x1 - 1.7, gz = r.z0 + 1.9; // 角落：缩小的全息地球
    mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.5, 28), 'L#2a2440', gx, 0.25, gz);
    const core = mesh(new THREE.SphereGeometry(0.5, 24, 18), glowMat('#9a6bff', 0.35), gx, 1.2, gz, false);
    const wire = mesh(new THREE.SphereGeometry(0.53, 16, 12), new THREE.MeshBasicMaterial({ color: '#d9c4ff', wireframe: true, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), gx, 1.2, gz, false);
    const orb = mesh(new THREE.TorusGeometry(0.72, 0.012, 6, 48), 'B#e0ccff', gx, 1.2, gz, false); orb.rotation.x = 1.2;
    glowDot('#a67bff', gx, 1.2, gz, 2.0);
    animated.push((t) => { wire.rotation.y = t * 0.3; orb.rotation.z = t * 0.5; core.material.opacity = 0.3 + 0.08 * Math.sin(t * 2); });
    for (let k = 0; k < 4; k++) { // 一排客服工位：都戴耳机；第三位没有光圈 = 转人工的真人
      const sp = deskAt(r.cx - 5.0 + k * 2.4, r.cz + 0.6, 0, ['#c8a8ff', '#8fd3ff', '#ffd166', '#b8f0ff'][k], DESK, 1.6, true);
      person(sp.x, sp.z, sp.yaw, { seated: true, room: i, headset: true, ai: k !== 2 });
    }
    person(r.x0 + 1.8, r.cz + 2.6, 0.7, { room: i, headset: true, master: '10' });
    const BCOL = ['#ff4d8d', '#3ecf6e', '#4f8cff', '#ffd166', '#b08cff'], btex = BCOL.map((cc) => bubbleTex(cc)); // 四面飞进来的彩色消息气泡，飞到大屏就收进去
    const span = (r.x1 - r.x0) * 0.42; // 从房间里四面飞起，不飞到别的房间上空
    for (let k = 0; k < 10; k++) {
      const sp = sprite(btex[k % 5], 0, 0, 0, 0.5, { aspect: 0.8 }), dur = 2.6 + (k % 4) * 0.5, off = k * 0.71;
      const from = new THREE.Vector3(), to = new THREE.Vector3();
      const reset = (n) => { const a = (n * 2.4 + k * 1.3) % (Math.PI * 2); from.set(r.cx + Math.cos(a) * span, 1.0 + ((n + k) % 3) * 0.7, r.cz + 0.8 + Math.abs(Math.sin(a)) * 2.6); to.set(ex - 0.25, 1.0 + ((n + k * 3) % 5) * 0.4, iz + (((n * 7 + k) % 9) - 4) * 0.75); };
      let cyc = -1;
      animated.push((t) => {
        const u = (t + off) / dur, n = Math.floor(u), f = u - n; if (n !== cyc) { cyc = n; reset(n); }
        sp.position.lerpVectors(from, to, f * f * (3 - 2 * f)); sp.position.y += Math.sin(f * Math.PI) * 0.6;
        const s = 0.5 * Math.min(1, f * 5) * (f > 0.85 ? (1 - f) / 0.15 : 1); sp.scale.set(s, s * 0.8, 1);
      });
    }
  },
  '07'(r, c, i) { // 保险柜 + 文件柜 + 图表板 + 两张办公桌 + 美元到人民币的收款流（财务）
    const zw = backPanel(r, c, r.x0 + 4.4, r.x0 + 10.4);
    screen('07-chart', 4.8, 1.2, r.x0 + 7.4, 1.5, zw, 0, '#ffe066', 1.0);
    box('L#5d626e', 1.3, 1.4, 1.1, r.x0 + 3.6, 0.7, r.z0 + 1.2); box('L#3b3f4a', 1.1, 1.2, 0.04, r.x0 + 3.6, 0.72, r.z0 + 1.76);
    mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 18).rotateX(Math.PI / 2), 'L#c8a25a', r.x0 + 3.85, 0.85, r.z0 + 1.8);
    for (let k = 0; k < 5; k++) { const x = r.x1 - 5.0 + k * 0.85; box('L#7b808c', 0.8, 1.7, 0.75, x, 0.85, r.z0 + 0.9); for (let d = 0; d < 4; d++) box('L#4a4f5a', 0.66, 0.02, 0.02, x, 0.35 + d * 0.4, r.z0 + 1.29); }
    for (let k = 0; k < 3; k++) box('L#7b808c', 0.75, 1.7, 0.8, r.x0 + 0.85, 0.85, r.z0 + 3.0 + k * 0.85);
    seat(deskAt(r.x0 + 6.2, r.cz + 0.8, 0, '#ffe9b0', WOOD, 2.2), i); seat(deskAt(r.x1 - 5.2, r.cz + 0.8, 0, '#ffe9b0', WOOD, 2.2, true), i);
    box('L#f4f2ee', 0.6, 0.05, 0.45, r.x0 + 6.0, 0.8, r.cz + 0.7);
    plant(r.x0 + 1.0, r.z1 - 1.0); plant(r.x1 - 0.9, r.z1 - 1.0, 0.9);
    person(r.x1 - 2.6, r.cz + 1.9, -0.5, { room: i, master: '07' });
    const fz = r.z1 - 1.15, fa = new THREE.Vector3(r.x0 + 2.3, 1.0, fz), fb = new THREE.Vector3(r.x1 - 2.3, 1.0, fz), fm = new THREE.Vector3((fa.x + fb.x) / 2, 1.0, fz); // 收款流：绿点（美元）进兑换器，出来变成红点（人民币）
    const curve = new THREE.CatmullRomCurve3([fa, new THREE.Vector3((fa.x + fm.x) / 2, 1.5, fz), fm, new THREE.Vector3((fm.x + fb.x) / 2, 1.5, fz), fb]);
    mesh(new THREE.TubeGeometry(curve, 80, 0.035, 6), glowMat('#ffffff', 0.3), 0, 0, 0, false);
    for (const [p, col] of [[fa, '#3ef08a'], [fb, '#ff4d4d']]) { box(LEG, 0.08, 0.8, 0.08, p.x, 0.4, p.z); mesh(new THREE.SphereGeometry(0.2, 18, 12), 'B' + col, p.x, 1.0, p.z, false); glowDot(col, p.x, 1.0, p.z, 1.3); }
    box('L#2a2d38', 0.7, 0.6, 0.5, fm.x, 1.0, fm.z); box('B#ffd166', 0.72, 0.06, 0.52, fm.x, 1.32, fm.z); box(LEG, 0.1, 0.7, 0.1, fm.x, 0.35, fm.z);
    const dots = Array.from({ length: 10 }, (_, k) => ({ sp: glowDot('#3ef08a', 0, 0, 0, 0.42), k }));
    animated.push((t) => { for (const d of dots) { const u = (t * 0.09 + d.k / 10) % 1; d.sp.position.copy(curve.getPointAt(u)); d.sp.material.color.set(u < 0.5 ? '#3ef08a' : '#ff4d4d'); d.sp.material.opacity = Math.abs(u - 0.5) < 0.04 ? 0 : 1; } });
  },
  '11'(r, c, i) { // 墙面大屏 + 多屏工作站
    screen('11-screens', 12.2, 1.3, r.cx + 0.65, 1.55, backPanel(r, c, r.x0 + 2.2, r.x1 - 0.9), 0, '#8fd3ff', 1.1); // 左边留门（2026-12-17）
    for (let k = 0; k < 3; k++) { const x = r.cx - 3.4 + k * 3.4; seat(deskAt(x, r.cz + 0.2, 0, '#9fdcff', DESK, 2.4, true), i, 0.9); seat(deskAt(x, r.cz + 1.15, Math.PI, '#9fdcff', DESK, 2.4, true), i, 0.9); }
    plant(r.x0 + 0.9, r.z1 - 1.0); plant(r.x1 - 0.9, r.z1 - 1.0);
    person(r.x1 - 2.0, r.cz - 1.6, -0.5, { room: i, master: '11' });
  },};
STATIONS.forEach((s, i) => {
  const def = ROOMS[s.no]; if (!def) return;
  const r = R(s.no); s.geo = roomGeo(s.no, s.c, { station: i });
  floorOf(def.r, s.c, FLOOR_KIND[s.no], FLOOR_TINT[s.no]); roomLight(r, s.c, s.empty ? 0.15 : s.no === '08' || s.no === '06' ? 0.75 : 1);
  if (def.wall !== false) s.glowM = walls(def, s.c, WALL_H, s);
  curRoom = i; BUILD[s.no]?.(r, s.c, i); curRoom = -1;
});
/* 人多一点（2026-12-17）：每间补一两排工位（坐着打字）、站在大屏前的、两三个人围着讨论的；都是合批的米色玩偶，不挡招牌道具 */
function crowd(no, f) {
  const i = SI(no); if (i < 0) return; const r = R(no), s = STATIONS[i], scr = mix(s.c, '#ffffff', 0.45), sp = f(r);
  curRoom = i;
  (sp.desks || []).forEach(([x, z, ry = 0], k) => { const st = deskAt(x, z, ry + (z > r.cz + 0.5 ? Math.PI : 0), scr, /* 前排工位转过来：人脸朝镜头 */ DESK, 1.5, k % 2 === 0); person(st.x, st.z, st.yaw, { seated: true, room: i, headset: no === '10', ai: !(sp.human || []).includes(k) }); });
  (sp.stand || []).forEach(([x, z, yaw]) => person(x, z, yaw, { room: i, headset: no === '10' }));
  (sp.groups || []).forEach(([gx, gz, n = 3]) => { for (let k = 0; k < n; k++) { const a = k * (6.283 / n) + gx, px = gx + Math.cos(a) * 0.62, pz = gz + Math.sin(a) * 0.62; person(px, pz, Math.atan2(gx - px, gz - pz), { room: i }); } });
  curRoom = -1;
}
crowd('15', (r) => ({ desks: [[r.cx - 4.0, r.cz + 2.6], [r.cx - 2.2, r.cz + 2.6], [r.cx + 2.2, r.cz + 2.6], [r.cx + 4.0, r.cz + 2.6]], stand: [[r.cx - 3.0, r.z0 + 1.6, Math.PI], [r.cx + 1.0, r.z0 + 1.7, Math.PI + 0.3]], groups: [[r.cx + 3.4, r.cz + 0.6]] }));
crowd('03', (r) => ({ desks: [[r.cx - 4.0, r.cz + 3.3], [r.cx - 2.4, r.cz + 3.3], [r.cx + 2.6, r.cz + 3.3], [r.cx + 4.2, r.cz + 3.3]], stand: [[r.cx - 3.2, r.z0 + 1.9, Math.PI], [r.cx + 3.6, r.cz - 0.4, Math.PI / 2]], groups: [[r.cx - 3.2, r.cz + 1.0]] }));
crowd('04', (r) => ({ desks: [[r.cx + 2.4, r.cz + 3.4], [r.cx + 4.0, r.cz + 3.4], [r.cx - 3.0, r.cz + 3.7]], stand: [[r.cx - 1.8, r.z0 + 1.6, Math.PI], [r.cx + 3.9, r.cz - 2.4, Math.PI / 2]], groups: [[r.cx + 2.3, r.cz + 1.5]] }));
crowd('05', (r) => ({ desks: [[r.cx - 3.9, r.cz + 3.3], [r.cx - 2.3, r.cz + 3.3], [r.cx + 2.3, r.cz + 3.3], [r.cx + 3.9, r.cz + 3.3]], stand: [[r.cx + 3.3, r.cz - 1.1, Math.PI + 0.5]], groups: [[r.cx - 1.2, r.cz + 1.2]] }));
crowd('12', (r) => ({ desks: [[r.cx - 5.6, r.cz + 3.6], [r.cx - 4.0, r.cz + 3.6], [r.cx - 2.4, r.cz + 3.6]], stand: [[r.cx - 4.6, r.z0 + 1.7, Math.PI], [r.cx + 2.6, r.z0 + 1.7, Math.PI]], groups: [[r.cx - 3.0, r.cz + 0.6]] }));
crowd('08', (r) => ({ desks: [[r.cx - 1.9, r.cz + 4.3], [r.cx + 2.1, r.cz + 4.3]], stand: [[r.x0 + 1.2, r.cz - 2.8, -Math.PI / 2], [r.x0 + 1.2, r.cz + 0.8, -Math.PI / 2], [r.cx - 1.1, r.cz + 2.7, 1.42]] }));
crowd('06', (r) => { const hx = wx(HUB[0]), hz = wz(HUB[1]), at = (dx, dz) => [hx + dx, hz + dz, Math.atan2(-dx, -dz)]; return { desks: [[r.cx - 2.3, r.z1 - 1.5], [r.cx + 2.3, r.z1 - 1.5]], stand: [at(1.8, 1.0), at(1.6, -1.5)], groups: [[r.cx + 2.5, r.cz - 2.6]] }; });
crowd('10', (r) => ({ desks: [[r.cx - 4.4, r.cz - 2.6], [r.cx - 2.0, r.cz - 2.6], [r.cx + 0.4, r.cz - 2.6], [r.cx - 4.4, r.cz + 3.2], [r.cx - 2.0, r.cz + 3.2], [r.cx + 0.4, r.cz + 3.2], [r.cx + 2.8, r.cz + 3.2]], human: [1, 5], stand: [[r.cx + 5.6, r.cz + 0.6, Math.PI / 2]], groups: [[r.cx + 4.4, r.cz + 3.0]] }));
crowd('07', (r) => ({ desks: [[r.x0 + 3.4, r.cz + 0.8], [r.x0 + 8.5, r.cz + 0.8], [r.x0 + 6.2, r.cz - 1.5], [r.x0 + 8.5, r.cz - 1.5], [r.x0 + 10.85, r.cz - 1.5], [r.x0 + 13.3, r.cz - 1.5]], stand: [[r.x0 + 7.4, r.z0 + 1.5, Math.PI]], groups: [[r.x0 + 2.4, r.cz + 2.2]] }));
crowd('11', (r) => ({ desks: [[r.cx - 5.0, r.cz + 3.0], [r.cx - 2.5, r.cz + 3.0], [r.cx, r.cz + 3.0], [r.cx + 2.5, r.cz + 3.0], [r.cx + 5.0, r.cz + 3.0]], stand: [[r.cx - 5.6, r.z0 + 1.5, Math.PI], [r.cx + 5.6, r.z0 + 1.6, Math.PI]], groups: [[r.cx - 6.0, r.cz + 0.7]] }));
PLACES.forEach((p) => { if (ROOMS[p.key]) p.geo = roomGeo(p.key, null, { place: p.key }); });
/* 案例展柜 */
{
  const r = R('cases'); floorOf(ROOMS.cases.r, '#ff8f4a'); walls({ r: ROOMS.cases.r, gap: ['n', 600, 700] }, '#ff9a4a', 0.9); roomLight(r, '#ffb070', 0.6);
  const glass = new THREE.MeshBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.12, depthWrite: false });
  for (let k = 0; k < 6; k++) {
    const x = r.cx + (k % 2 ? 1.25 : -1.25), z = r.z0 + 1.6 + Math.floor(k / 2) * 2.6;
    box('L#f2f0ec', 0.9, 0.9, 0.9, x, 0.45, z); mesh(new THREE.BoxGeometry(0.86, 0.75, 0.86), glass, x, 1.28, z, false);
    box('L' + ['#ff6fa8', '#ff7a59', '#4f8cff', '#ffd166', '#b08cff', '#ff5a4f'][k], 0.3, 0.42, 0.3, x, 1.12, z);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSoft, color: '#ffe0b0', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); g.position.set(x, 1.3, z); g.scale.setScalar(1.2); scene.add(g);
  }
}
/* 前台 */
{
  const r = R('door'), x = r.cx + 0.5, z = r.cz + 0.3, DR = 0.95; // 前台缩小、往右挪一点：左边让出一条去老板跟前的过道（2026-12-17 动线）
  const desk = mesh(new THREE.CylinderGeometry(DR, DR, 0.95, 28, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshLambertMaterial({ color: '#ece6dc', side: THREE.DoubleSide }), x, 0.48, z);
  mesh(new THREE.TorusGeometry(DR, 0.03, 6, 40, Math.PI * 0.9).rotateX(Math.PI / 2).rotateY(-Math.PI * 0.55 + Math.PI / 2), 'B#ffc87a', x, 0.97, z, false);
  person(x, z - 0.5, 0, { ai: false, kind: 'reception' });
  person(x + 0.45, z + 1.45, -0.3, { ai: false, pose: 'X', female: false, jacket: '#3a4256', pants: '#3a3e48', kind: 'boss' }); // 真人老板：西装抱胸
}
/* 海外仓：托盘、纸箱、叉车 */
{
  const r = R('warehouse');
  [[r.cx + 0.8, r.z0 + 1.6, 2], [r.cx - 1.2, r.cz + 1.6, 1], [r.cx + 1.0, r.cz + 1.4, 3]].forEach(([x, z, n]) => {
    box('L#8a6a43', 1.3, 0.14, 1.1, x, 0.07, z);
    for (let k = 0; k < n * 2; k++) box(k % 3 ? BOXC : 'L#b98a4b', 0.58, 0.5, 0.5, x - 0.3 + (k % 2) * 0.6, 0.39 + Math.floor(k / 4) * 0.5, z - 0.25 + (Math.floor(k / 2) % 2) * 0.5);
  });
  const fx = r.cx + 1.1, fz = r.z1 - 1.4;
  box('L#e8762a', 0.9, 0.75, 1.3, fx, 0.55, fz); box(DARK, 0.8, 0.5, 0.5, fx, 1.15, fz + 0.3); box(DARK, 0.06, 1.9, 0.06, fx - 0.3, 0.95, fz - 0.7); box(DARK, 0.06, 1.9, 0.06, fx + 0.3, 0.95, fz - 0.7);
  box('L#9a9fa8', 0.1, 0.05, 0.9, fx - 0.22, 0.12, fz - 1.1); box('L#9a9fa8', 0.1, 0.05, 0.9, fx + 0.22, 0.12, fz - 1.1);
  for (const [dx, dz] of [[-0.42, -0.4], [0.42, -0.4], [-0.42, 0.45], [0.42, 0.45]]) mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14).rotateZ(Math.PI / 2), 'L#15171e', fx + dx, 0.2, fz + dz);
  person(r.cx - 1.4, r.z0 + 1.0, 2.6, { ai: false });
}
/* 走廊里来回走的人 */
const CZ1 = wz(392), CZ2 = wz(791), CX1 = wx(548), CX2 = wx(1050);
walker([[wx(80), CZ1], [wx(1520), CZ1]], 1.1, true);
walker([[wx(1500), CZ2], [wx(100), CZ2]], 1.0, false);
walker([[CX1, CZ1], [CX1, CZ2], [CX2, CZ2], [CX2, CZ1]], 0.9, true);
walker([[wx(700), CZ2], [wx(1000), CZ2]], 0.8, false);
/* 更多走动的人：走廊里端着杯子来回走，前台和货盘边也有人；房间里只在空出来的过道走（10、07） */
{
  const r10 = R('10'), r07 = R('07');
  walker([[wx(300), CZ1], [wx(1250), CZ1]], 0.75, true, -1, true);
  walker([[wx(1200), CZ2], [wx(560), CZ2]], 0.85, false, -1, true);
  walker([[CX1, CZ2], [CX1, CZ1]], 0.7, true, -1, true);
  walker([[CX2, CZ1], [CX2, CZ2]], 0.8, true);
  walker([[wx(770), wz(905)], [wx(845), wz(905)], [wx(845), wz(945)], [wx(770), wz(945)]], 0.6, false, -1, true);
  walker([[wx(885), wz(1080)], [wx(1010), wz(1080)]], 0.7, false);
  walker([[r10.cx - 5.6, r10.cz - 0.85], [r10.cx + 3.6, r10.cz - 0.85]], 0.7, true, SI('10'), true);
  walker([[r07.x0 + 4.0, r07.cz + 2.6], [r07.x1 - 2.2, r07.cz + 2.6]], 0.7, true, SI('07'), true);
}

/* ===== 建筑（2026-12-17 用户：“那你区分开啊 在建筑方面好好下点功夫”）：像一栋真的办公楼，不是摆在一起的彩色盒子 =====
 * 船长室拆成两间（玻璃隔断）、知识库像图书室、总入口像指挥中心；每间门口有门框和门牌；走廊有导向线；房角立柱；外沿玻璃幕墙；前台大堂有大门、沙发和形象墙 */
{
  matCache.set('Q#glass', new THREE.MeshLambertMaterial({ color: '#a8d8ff', transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }));
  const GL = 'Q#glass', MET = 'L#3a3f4e', BASE = 'L#1d2029', NEON = 'B#ffcf6a', CAP = 'B#ffe2a8';

  /* 1. 08 和 06 之间：玻璃隔断（金属框、竖梃、顶上金色灯带）+ 中间一个门洞 */
  {
    const x = wx(PARTITION.x), z0 = wz(PARTITION.y0) + 0.2, z1 = wz(PARTITION.y1) - 0.2, d0 = wz(PARTITION.door[0]), d1 = wz(PARTITION.door[1]), H = 1.75;
    const run = (a, b) => {
      const len = b - a, m = (a + b) / 2, n = Math.max(1, Math.round(len / 1.3));
      box(BASE, 0.22, 0.14, len, x, 0.07, m);
      box(GL, 0.05, H - 0.2, len, x, 0.14 + (H - 0.2) / 2, m);
      box(MET, 0.14, 0.07, len, x, H, m); box('B#ffd27a', 0.07, 0.025, len, x, H + 0.045, m); box('G#ffd27a', 0.01, 0.45, len + 0.2, x, H, m);
      for (let k = 0; k <= n; k++) box(MET, 0.09, H, 0.09, x, H / 2, a + (k * len) / n);
    };
    run(z0, d0); run(d1, z1);
    box(MET, 0.16, 0.16, d1 - d0 + 0.2, x, H + 0.02, (d0 + d1) / 2); box(MET, 0.16, H, 0.14, x, H / 2, d0); box(MET, 0.16, H, 0.14, x, H / 2, d1);
  }

  /* 地贴大字：房间名印在地上 */
  const decal = (text, col, x, z, w) => {
    const t = canvasTex((g, cw, ch) => {
      g.font = `900 176px ${UIFONT}`; if (HQ) hqFit(g, text, 176, cw - 80 - text.length * 18, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '18px';
      g.shadowColor = col; g.shadowBlur = 26; g.fillStyle = col; g.fillText(text, cw / 2, ch / 2 + 6);
      g.shadowBlur = 0; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.strokeText(text, cw / 2, ch / 2 + 6);
    }, 1024, 256);
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const o = mesh(new THREE.PlaneGeometry(w, w / 4).rotateX(-Math.PI / 2), m, x, 0.022, z, false); o.renderOrder = 1; return o;
  };

  /* 2. 船长知识库 = 图书室：木地板（floorOf）、后墙和左墙整面书架、三盏阅读灯、图谱悬在中间（BUILD 里原有）、地贴 */
  {
    const r = R('08'), BOOK = ['#e25555', '#ffd166', '#4f8cff', '#2fbf9f', '#f4f4f4', '#8e6bff', '#c98a4a'];
    const bx0 = r.x0 + 0.55, bx1 = r.x1 - 0.5, bz = r.z0 + 0.45, bw = bx1 - bx0; // 后墙书架
    box(WOODD, bw, 2.3, 0.45, (bx0 + bx1) / 2, 1.15, bz);
    for (let rr = 0; rr < 4; rr++) {
      box(WOOD, bw, 0.05, 0.47, (bx0 + bx1) / 2, 0.12 + rr * 0.52, bz);
      let x = bx0 + 0.1; let k = rr * 3;
      while (x < bx1 - 0.12) { const tw = 0.1 + ((k * 7) % 4) * 0.025; if (k % 9 !== 4) box('L' + BOOK[k % BOOK.length], tw, 0.32 + ((k * 5) % 3) * 0.05, 0.3, x + tw / 2, 0.15 + rr * 0.52 + 0.17, bz + 0.05); x += tw + 0.025; k++; }
    }
    const sz0 = r.z0 + 0.72, sz1 = r.cz - 2.55; // 左墙书架往后接到墙角
    box(WOODD, 0.55, 2.3, sz1 - sz0, r.x0 + 0.5, 1.15, (sz0 + sz1) / 2);
    for (let rr = 0; rr < 4; rr++) { let z = sz0 + 0.08, k = rr * 2; while (z < sz1 - 0.1) { const tw = 0.1 + ((k * 3) % 4) * 0.025; box('L' + BOOK[(k + 2) % BOOK.length], 0.3, 0.32 + ((k * 7) % 3) * 0.05, tw, r.x0 + 0.8, 0.15 + rr * 0.52 + 0.17, z + tw / 2); z += tw + 0.025; k++; } }
    for (const [lx, lz] of [[r.cx - 2.0, r.cz + 2.1], [r.x1 - 0.75, r.z0 + 1.3], [r.x1 - 0.65, r.cz - 1.4]]) { // 阅读灯
      box(MET, 0.32, 0.04, 0.32, lx, 0.02, lz); box(MET, 0.04, 1.5, 0.04, lx, 0.77, lz); box('B#ffd9a0', 0.36, 0.2, 0.36, lx, 1.6, lz);
      glowDot('#ffcf80', lx, 1.5, lz, 1.7); mesh(new THREE.CircleGeometry(0.9, 24).rotateX(-Math.PI / 2), glowMat('#ffc070', 0.22, glowSoft), lx, 0.02, lz, false);
    }
    decal(HQ ? SN0('08').name : '船长知识库', HQ ? SN0('08').c : '#f5c451', r.cx + 0.98, r.cz + 0.95, 3.2);
  }

  /* 3. 船长总入口 = 指挥中心：近黑地坪 + 以调度台为圆心的发光同心圆（慢慢转）+ 地贴 */
  {
    const r = R('06'), hx = wx(HUB[0]), hz = wz(HUB[1]);
    const rings = canvasTex((g, n) => {
      const c = n / 2; g.translate(c, c);
      const gl = g.createRadialGradient(0, 0, 40, 0, 0, c); gl.addColorStop(0, 'rgba(255,180,80,0.35)'); gl.addColorStop(0.35, 'rgba(255,160,60,0.08)'); gl.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gl; g.fillRect(-c, -c, n, n);
      g.strokeStyle = '#ffc46a';
      [[150, 5, 0.9], [230, 3, 0.7], [310, 4, 0.75], [390, 2.5, 0.55], [470, 5, 0.85]].forEach(([rad, lw, a]) => { g.globalAlpha = a; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.stroke(); });
      g.globalAlpha = 0.6; g.lineWidth = 6; g.setLineDash([26, 22]); g.beginPath(); g.arc(0, 0, 270, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      for (let k = 0; k < 72; k++) { const a = (k / 72) * Math.PI * 2, l = k % 6 === 0 ? 34 : 14; g.globalAlpha = k % 6 === 0 ? 0.9 : 0.5; g.lineWidth = k % 6 === 0 ? 4 : 2; g.beginPath(); g.moveTo(Math.cos(a) * 470, Math.sin(a) * 470); g.lineTo(Math.cos(a) * (470 + l), Math.sin(a) * (470 + l)); g.stroke(); }
      g.globalAlpha = 0.28; g.lineWidth = 2; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 160, Math.sin(a) * 160); g.lineTo(Math.cos(a) * 460, Math.sin(a) * 460); g.stroke(); }
    }, 1024, 1024);
    const ring = mesh(new THREE.PlaneGeometry(6.3, 6.3).rotateX(-Math.PI / 2), glowMat('#ffb347', 0.9, rings), hx, 0.016, hz, false); ring.renderOrder = 1;
    animated.push((t) => { ring.rotation.y = t * 0.05; });
    decal(HQ ? SN0('06').name : '船长总入口', HQ ? SN0('06').c : '#ffa53a', r.cx, r.cz + 1.95, 3.0);
  }

  /* 4. 走廊：比房间外的地面亮一点 + 中间一条金色导向虚线；大堂到大门也有一条 */
  const dashes = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.floor(len / 1.1), ux = (bx - ax) / len, uz = (bz - az) / len, horiz = Math.abs(ux) > 0.5; for (let k = 0; k < n; k++) { const f = 0.55 + k * 1.1; box('B#d9a94e', horiz ? 0.5 : 0.06, 0.012, horiz ? 0.06 : 0.5, ax + ux * f, 0.016, az + uz * f); } };
  [[30, 378, 1568, 406], [25, 770, 1568, 813], [524, 408, 573, 768], [1024, 408, 1076, 768]].forEach(([a, b, c, d]) => {
    const x0 = wx(a), z0 = wz(b), x1 = wx(c), z1 = wz(d), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    box('L#272b36', x1 - x0, 0.012, z1 - z0, mx, 0.007, mz);
    if (x1 - x0 > z1 - z0) dashes(x0 + 0.4, mz, x1 - 0.4, mz); else dashes(mx, z0 + 0.3, mx, z1 - 0.3);
  });
  dashes(wx(807), wz(1000), wx(807), wz(1140));

  /* 5. 房角立柱：每间房四个角一根方柱，比矮墙高一点，顶上一圈暖白灯 */
  {
    const pts = [];
    for (const key of [...STATIONS.map((s) => s.no), 'cases']) {
      const def = ROOMS[key]; if (!def) continue; const [x0, z0, x1, z1] = rectW(def.r);
      for (const [x, z] of [[x0 + 0.2, z0 + 0.2], [x1 - 0.2, z0 + 0.2], [x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2]]) {
        const near = pts.find((p) => Math.hypot(p[0] - x, p[1] - z) < 0.7); if (near) { near[0] = (near[0] + x) / 2; near[1] = (near[1] + z) / 2; } else pts.push([x, z]);
      }
    }
    for (const [x, z] of pts) { box('L#2e313c', 0.46, 1.28, 0.46, x, 0.64, z); box(CAP, 0.5, 0.04, 0.5, x, 1.3, z); }
  }

  /* 6. 外墙：后面和两侧是玻璃幕墙（窗框、横档、顶上金色灯带），前面一侧放低不挡视线；转角和中间立柱 */
  {
    const XL = wx(10), XR = wx(1590), ZB = wz(12), ZF = wz(1148), EA = wx(768), EB = wx(846);
    const seg = (ax, az, bx, bz, H) => {
      const horiz = Math.abs(bx - ax) > Math.abs(bz - az), len = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      const B = (key, l, h, th, y) => box(key, horiz ? l : th, h, horiz ? th : l, mx, y, mz);
      B(BASE, len, 0.22, 0.34, 0.11); B(GL, len, H - 0.3, 0.05, 0.22 + (H - 0.3) / 2); B(MET, len, 0.08, 0.2, H - 0.04); B(NEON, len, 0.025, 0.06, H + 0.012);
      if (H > 1) B(MET, len, 0.04, 0.07, 1.12);
      const n = Math.max(1, Math.round(len / 1.6));
      for (let k = 0; k <= n; k++) { const f = k / n; box(MET, 0.07, H, 0.09, ax + (bx - ax) * f, H / 2, az + (bz - az) * f); }
    };
    seg(XL, ZB, XR, ZB, 1.8); seg(XL, ZB, XL, ZF, 1.8); seg(XR, ZB, XR, ZF, 1.8);
    seg(XL, ZF, EA - 0.2, ZF, 0.6); seg(EB + 0.2, ZF, XR, ZF, 0.6);
    const col = (x, z, s, h) => { box('L#262933', s, h, s, x, h / 2, z); box(NEON, s + 0.04, 0.05, s + 0.04, x, h + 0.02, z); };
    for (const [x, z] of [[XL, ZB], [XR, ZB], [XL, ZF], [XR, ZF]]) col(x, z, 0.75, 2.3);
    for (const x of [-12, 0, 12]) col(x, ZB, 0.5, 2.0);
    for (const z of [-6, 6]) { col(XL, z, 0.5, 2.0); col(XR, z, 0.5, 2.0); }

    /* 7. 大堂：入口大门（门框 + 两扇半开的玻璃门 + 地垫）、石材地面、前台（原有）、等候沙发、形象墙 */
    const em = (EA + EB) / 2, ew = EB - EA;
    box(MET, 0.2, 2.1, 0.4, EA - 0.1, 1.05, ZF); box(MET, 0.2, 2.1, 0.4, EB + 0.1, 1.05, ZF); box(MET, ew + 0.4, 0.2, 0.44, em, 2.1, ZF); box(NEON, ew, 0.03, 0.46, em, 1.98, ZF);
    box(GL, ew * 0.42, 1.85, 0.05, EA + ew * 0.2, 0.95, ZF - 0.05); box(GL, ew * 0.42, 1.85, 0.05, EB - ew * 0.2, 0.95, ZF + 0.05);
    box(MET, 0.03, 1.85, 0.07, EA + ew * 0.41, 0.95, ZF - 0.05); box(MET, 0.03, 1.85, 0.07, EB - ew * 0.41, 0.95, ZF + 0.05);
    box('L#15171e', ew - 0.2, 0.012, 1.0, em, 0.014, ZF - 0.85);
    { const lf = floorOf([752, 815, 862, 1148], '#000000', 'stone', '#6d675d'); LOBBY_M.floor = lf.material; LOBBY_M.floorC = lf.material.color.clone(); }
    const wxC = wx(815), wzC = wz(856); // 形象墙：前台后面，朝着大门（2026-12-17 收窄、往右挪：左边留出去前台的过道）
    box('L#14161e', 1.9, 2.75, 0.16, wxC, 1.375, wzC); box(MET, 2.02, 0.07, 0.22, wxC, 2.77, wzC); box(NEON, 1.9, 0.025, 0.05, wxC, 2.72, wzC + 0.1); // 字放高，前台的人挡不住
    const wallT = canvasTex((g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#171b27'); bg.addColorStop(1, '#0c0e15'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,207,106,0.55)'; g.lineWidth = 4; g.strokeRect(22, 22, w - 44, h - 44);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const gold = g.createLinearGradient(0, 120, 0, 300); gold.addColorStop(0, '#ffe7a8'); gold.addColorStop(1, '#f0a93a');
      g.shadowColor = '#ffb347'; g.shadowBlur = 24; g.font = `900 190px ${UIFONT}`; if (HQ) hqFit(g, HQ.logo, 190, w - 120, 900); g.fillStyle = gold; g.fillText(HQ ? HQ.logo : '船长 AI', w / 2, 175);
      g.font = `800 160px ${UIFONT}`; if (HQ) hqFit(g, HQ.slogan, 160, w - 120, 800); g.fillStyle = '#ffe9bf'; g.fillText(HQ ? HQ.slogan : '出海新航站', w / 2, 360);
      g.shadowBlur = 0; g.font = `500 40px ${UIFONT}`; if (HQ) hqFit(g, HQ.tagline, 40, w - 120, 500); g.fillStyle = '#9aa3b8'; g.fillText(HQ ? HQ.tagline : '每个OPC，都是一家跨国企业', w / 2, 495);
    }, 1024, 560);
    { const wm = mesh(new THREE.PlaneGeometry(1.78, 0.97), new THREE.MeshBasicMaterial({ map: wallT }), wxC, 2.08, wzC + 0.085, false); LOBBY_M.wall = wm.material; }
    plant(wx(807) + 1.45, wzC + 0.1, 0.75);
    const sx = wx(756), sz = wz(1030); // 等候沙发 + 茶几 + 一位等候的客人
    box('L#2f3b57', 0.72, 0.42, 1.9, sx + 0.36, 0.21, sz); box('L#2f3b57', 0.18, 0.8, 1.9, sx + 0.09, 0.4, sz);
    box('L#2f3b57', 0.72, 0.58, 0.16, sx + 0.36, 0.29, sz - 1.03); box('L#2f3b57', 0.72, 0.58, 0.16, sx + 0.36, 0.29, sz + 1.03);
    box('L#c9b28a', 0.5, 0.1, 0.78, sx + 0.42, 0.47, sz - 0.43); box('L#c9b28a', 0.5, 0.1, 0.78, sx + 0.42, 0.47, sz + 0.43);
    box(DARK, 0.5, 0.36, 0.8, sx + 1.25, 0.18, sz); box('L#e9e6e0', 0.62, 0.05, 0.92, sx + 1.25, 0.385, sz); box('L#ff7a70', 0.22, 0.014, 0.3, sx + 1.2, 0.42, sz - 0.15);
    person(sx + 0.5, sz + 0.45, Math.PI / 2, { seated: true, ai: false });
    plant(EA - 0.45, ZF - 0.6, 0.8); plant(EB + 0.45, ZF - 0.6, 0.8);
  }

  /* 8. 走廊尽头的绿植 */
  for (const [x, z] of [[wx(52), wz(392)], [wx(1548), wz(392)], [wx(50), wz(791)], [wx(1550), wz(791)]]) plant(x, z, 0.75);

  /* 9. 门牌：每间门楣两面各一块（房间号 + 名字）；十几块拼在一张图里，一次画完 */
  {
    const rows = DOORS.filter((d) => d.label), N = rows.length, RH = 128, PW = 2.0, PH = 0.25;
    if (N) {
      const atlas = canvasTex((g, w) => {
        rows.forEach((d, k) => {
          const y = k * RH, c = d.label.c;
          rrect(g, 6, y + 10, w - 12, RH - 20, 20, '#0b0e16'); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.roundRect(8, y + 12, w - 16, RH - 24, 18); g.stroke();
          rrect(g, 22, y + 24, 150, RH - 48, 12, c);
          g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `800 62px ui-monospace,Menlo,monospace`; g.fillStyle = '#10121a'; g.fillText(d.label.dn || d.label.no, 97, y + RH / 2 + 2);
          g.textAlign = 'left'; g.font = `700 62px ${UIFONT}`; if (HQ) hqFit(g, d.label.name, 62, w - 230, 700); g.fillStyle = '#ffffff'; g.fillText(d.label.name, 200, y + RH / 2 + 2);
        });
      }, 1024, RH * N);
      const pos = [], uv = [], NRM = { s: [0, 1, 0], n: [0, -1, Math.PI], e: [1, 0, Math.PI / 2], w: [-1, 0, -Math.PI / 2] };
      rows.forEach((d, k) => {
        const [nx, nz, ry] = NRM[d.k], horiz = d.k === 'n' || d.k === 's', bx = horiz ? d.M : d.L, bz = horiz ? d.L : d.M, off = T / 2 + 0.08;
        for (const sg of [1, -1]) {
          const g = new THREE.PlaneGeometry(PW, PH).toNonIndexed(), u = g.attributes.uv;
          for (let j = 0; j < u.count; j++) u.setY(j, 1 - (k + 1 - u.getY(j)) / N);
          g.rotateY(ry + (sg < 0 ? Math.PI : 0)); g.translate(bx + nx * off * sg, d.DH, bz + nz * off * sg);
          pos.push(...g.attributes.position.array); uv.push(...u.array);
        }
      });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: atlas })));
    }
  }
}

/* 合批：同一种材质的方块一次画完（受光的投阴影） */
{
  const unit = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  for (const [key, list] of boxes) {
    const im = new THREE.InstancedMesh(unit, mat(key), list.length);
    list.forEach((b, k) => { q.setFromAxisAngle(up, b[6]); m4.compose(v1.set(b[3], b[4], b[5]), q, v2.set(b[0], b[1], b[2])); im.setMatrixAt(k, m4); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.castShadow = key[0] === 'L'; im.receiveShadow = key[0] === 'L';
    if (key[0] === 'G') im.renderOrder = 2;
    scene.add(im);
  }
}
const instMeshes = {};
for (const [name, b] of insts) {
  const im = new THREE.InstancedMesh(b.geo, b.material, b.list.length);
  b.list.forEach((it, k) => { im.setMatrixAt(k, it.m); if (it.color) im.setColorAt(k, new THREE.Color(it.color)); });
  im.castShadow = b.cast && name !== 'halo' && name !== 'shadow'; im.receiveShadow = name !== 'shadow';
  im.computeBoundingSphere(); scene.add(im); instMeshes[name] = im;
}
renderer.shadowMap.needsUpdate = true;
applyStaff = () => { // 岗位改成真人后，那一间的人头顶不带光圈
  const im = instMeshes.halo; if (!im) return;
  for (const { h: [, k], room, ai } of halos) im.setMatrixAt(k, ai && !(room >= 0 && staffOf(STATIONS[room]).human) ? insts.get('halo').list[k].m : HIDE);
  im.instanceMatrix.needsUpdate = true;
};
if (!PPL) applyStaff();

/* ===== 动线（2026-12-17）：订单在各间之间流转，跑腿的人捧着任务卡沿走廊、从门进出 =====
 * 坐着的人：打字 → 交付（屏幕闪绿、举手）→ 歇一下（伸懒腰或喝水）→ 接着打字。
 * 跑腿的（每间 1–2 个）：只走走廊、从门进出，迎面碰到人往右让。大师：站在招牌道具旁指着讲，任务卡送到时转身接。
 * 前台老板（真人，没光圈）：审批时点头。四条线：派单、主线（15→03→04→11→05→10）、审批（04 报价、05 预算）、回流（10、05 → 08，07 收账单）。
 * 头顶小灯：绿 = 在干活，黄 = 等老板批，蓝 = 捧着任务卡。晚上（18 点到 6 点）老板下班、大堂暗下来，AI 照常干活，审批改成老板在手机上批。
 * 地址参数：?hour=10 按那个钟点显示；?run=1 打开就跑一单；&seek=lobby|04|10 快进到那一站；&freeze=1 停在那一刻（截图用）。 */
const QS = new URLSearchParams(location.search);
let simT = 0, simFrozen = false;
const srnd = (() => { let a = 20271217; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
const LOBBY_S = { name: '前台', c: '#ffc87a' };
const SN = (no) => STATIONS[SI(no)];
const isNight = () => { const h = QS.has('hour') ? +QS.get('hour') : new Date().getHours(); return h < 6 || h >= 18; };
/* 路网：走廊中线上的点 + 每扇门里外两个点 + 每间的待命位；只沿着连线走，不穿墙 */
const NV = { pos: {}, adj: {} };
const nv = (k, x, z) => { NV.pos[k] = [x, z]; NV.adj[k] = NV.adj[k] || []; return k; };
const link = (a, b) => { const [ax, az] = NV.pos[a], [bx, bz] = NV.pos[b], d = Math.hypot(ax - bx, az - bz); NV.adj[a].push([b, d]); NV.adj[b].push([a, d]); };
const ROOM_IN = {}, ROOM_HOME = {}, ROOM_INW = {};
if (PPL) {
  const C1 = 392, C2 = 791, V1 = 548, V2 = 1050, line = (keys) => keys.sort((a, b) => NV.pos[a][0] - NV.pos[b][0]).forEach((k, i, a) => i && link(a[i - 1], k));
  const c1 = [], c2 = [], v1 = [nv('c1:548', wx(V1), wz(C1))], v2 = [nv('c1:1050', wx(V2), wz(C1))];
  c1.push(v1[0], v2[0]); c2.push(nv('c2:548', wx(V1), wz(C2)), nv('c2:1050', wx(V2), wz(C2)));
  for (const [no, R0] of Object.entries(ROOMS)) {
    if (!R0.gap || !STATIONS[SI(no)]) continue;
    const [side, a, b] = R0.gap, m = (a + b) / 2, [x0, y0, x1, y1] = R0.r;
    let out, door, inw;
    if (side === 's') { out = [m, y1 < 600 ? C1 : C2]; door = [m, y1]; inw = [0, -1]; }
    else if (side === 'n') { out = [m, C2]; door = [m, y0]; inw = [0, 1]; }
    else if (side === 'e') { out = [V1, m]; door = [x1, m]; inw = [-1, 0]; }
    else { out = [V2, m]; door = [x0, m]; inw = [1, 0]; }
    const ok = nv('o:' + no, wx(out[0]), wz(out[1])), ik = nv('in:' + no, wx(door[0]) + inw[0] * 1.15, wz(door[1]) + inw[1] * 1.15);
    link(ok, ik); ROOM_IN[no] = ik; ROOM_INW[no] = inw;
    if (side === 's') (y1 < 600 ? c1 : c2).push(ok); else if (side === 'n') c2.push(ok); else if (side === 'e') v1.push(ok); else v2.push(ok);
    ROOM_HOME[no] = [-1, 1].map((sgn, k) => { const lat = [-inw[1], inw[0]], [ix, iz] = NV.pos[ik], m0 = 0.6; const hx = clamp(ix + inw[0] * 0.55 + lat[0] * sgn * 1.0, wx(x0) + m0, wx(x1) - m0), hz = clamp(iz + inw[1] * 0.55 + lat[1] * sgn * 1.0, wz(y0) + m0, wz(y1) - m0); const hk = nv(`h:${no}:${k}`, hx, hz); link(hk, ik); return hk; }); // 待命位不贴墙
  }
  c2.push(nv('L0', wx(770), wz(C2)));
  line(c1); line(c2);
  v1.push(nv('c2:548b', wx(V1), wz(C2))); link('c2:548b', 'c2:548'); v1.sort((a, b) => NV.pos[a][1] - NV.pos[b][1]).forEach((k, i, a) => i && link(a[i - 1], k));
  v2.push(nv('c2:1050b', wx(V2), wz(C2))); link('c2:1050b', 'c2:1050'); v2.sort((a, b) => NV.pos[a][1] - NV.pos[b][1]).forEach((k, i, a) => i && link(a[i - 1], k));
  // 大堂：从形象墙左边的过道下去，绕到前台南边，老板跟前
  nv('L1', wx(768), wz(875)); nv('L2', wx(772), wz(968)); link('L0', 'L1'); link('L1', 'L2');
  // 06 总入口：门里到调度台跟前
  const hx = wx(HUB[0]), hz = wz(HUB[1]); nv('hub', hx, hz + 1.55); link('hub', ROOM_IN['06']);
}
function navPath(from, to) {
  if (from === to) return [];
  const dist = { [from]: 0 }, prev = {}, todo = new Set(Object.keys(NV.pos));
  while (todo.size) {
    let u = null, best = Infinity; for (const k of todo) if ((dist[k] ?? Infinity) < best) { best = dist[k]; u = k; }
    if (u === null || u === to) break; todo.delete(u);
    for (const [v, d] of NV.adj[u]) if (best + d < (dist[v] ?? Infinity)) { dist[v] = best + d; prev[v] = u; }
  }
  const out = []; for (let k = to; k && k !== from; k = prev[k]) out.unshift(k);
  return out[0] && (prev[out[0]] === from || out.length === 1 && NV.adj[from].some(([v]) => v === out[0])) ? out : [];
}
/* 协程：订单、跑腿都写成一步步的脚本，每帧看等的条件到了没有 */
const COS = [];
const WT = (s) => ({ until: simT + s }), WU = (f) => ({ fn: f }); // 等几秒 / 等到某个条件
const ready = (w) => !w || (w.until != null ? simT >= w.until : w.fn());
function spawn(g) { const c = { g, w: null, done: false }; COS.push(c); adv(c); return c; }
function adv(c) { for (let n = 0; n < 50; n++) { const r = c.g.next(); if (r.done) { c.done = true; return; } if (!ready(r.value)) { c.w = r.value; return; } } c.w = WT(0); }
/* 一次性动作：借一副骨架，做完还回去 */
function takeRig() { let r = POOL.find((x) => !x.busy); if (!r && POOL.length < 30) POOL.push((r = makeRig())); if (r) r.busy = true; return r || null; }
function play(P, name, then) {
  if (!P || !CL[name]) { then?.(); return false; }
  if (P.shot) endShot(P, false);
  const r = takeRig(); if (!r) { then?.(); return false; }
  r.mixer.stopAllAction(); const a = r.mixer.clipAction(CL[name]); a.reset(); a.setLoop(name === 'point' ? THREE.LoopRepeat : THREE.LoopOnce, name === 'point' ? 2 : 1); a.clampWhenFinished = true; a.play(); r.mixer.update(0);
  P.shot = { r, start: simT, end: simT + CL[name].duration, then }; P.mesh.skeleton = skFor(r, P.model); return true;
}
function endShot(P, call = true) { const s = P.shot; if (!s) return; s.r.busy = false; P.shot = null; setLoopP(P, P.loop); if (call) s.then?.(); }
/* 跑腿的人 */
const RUN = {}, RUNNERS = [], MASTERS = {};
let BOSS = null, RECEP = null;
const CARD_C = { blue: '#7fd4ff', yellow: '#ffd23f', green: '#3ef08a', white: '#f4f1ea', purple: '#c9a8ff' };
const cardGeo = new THREE.BoxGeometry(0.36, 0.25, 0.03), cardGlow = radial('rgba(255,255,255,1)', 'rgba(255,255,255,0.3)');
const CARDS = [];
function mkCard(col = 'blue') {
  const m = new THREE.Mesh(cardGeo, new THREE.MeshBasicMaterial({ color: CARD_C[col] || col, toneMapped: false }));
  const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: cardGlow, color: CARD_C[col] || col, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.scale.setScalar(1.0); scene.add(m, g);
  const c = { m, g, holder: null, at: null, col }; CARDS.push(c); return c;
}
function cardCol(c, col) { if (!c) return; c.col = col; c.m.material.color.set(CARD_C[col] || col); c.g.material.color.set(CARD_C[col] || col); }
function dropCard(c) { if (!c) return; scene.remove(c.m, c.g); c.m.material.dispose(); c.g.material.dispose(); CARDS.splice(CARDS.indexOf(c), 1); }
const hold = (c, a) => { c.holder = a; c.at = null; a.card = c; };
function put(c, pos) { if (c.holder) c.holder.card = null; c.holder = null; c.at = pos; }
const inboxPos = (no) => { const [x, z] = NV.pos[ROOM_IN[no]], w = ROOM_INW[no]; return [x + w[0] * 0.5, 1.25, z + w[1] * 0.5]; };
{ // 每间门口一个收件架：卡放下时落在架子上，不悬空（两个合批，2 次绘制）
  const ks = Object.keys(ROOM_IN), top = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.05, 0.4), new THREE.MeshLambertMaterial({ color: '#2a2e3a' }), ks.length);
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 1.12, 8), new THREE.MeshLambertMaterial({ color: '#8a8f9c' }), ks.length * 2);
  const M = new THREE.Matrix4();
  ks.forEach((no, k) => { const [x, , z] = inboxPos(no); top.setMatrixAt(k, M.makeTranslation(x, 1.17, z)); pole.setMatrixAt(k * 2, M.makeTranslation(x, 0.58, z)); pole.setMatrixAt(k * 2 + 1, M.makeTranslation(x, 0.02, z).multiply(new THREE.Matrix4().makeScale(5, 0.035, 5))); });
  top.castShadow = pole.castShadow = false; scene.add(top, pole);
}
function* goTo(a, key) {
  const ks = navPath(a.at, key); if (!ks.length && a.at !== key) return;
  a.at = key; if (!ks.length) return;
  a.path = ks.map((k) => NV.pos[k]); a.seg0 = null; setLoopP(a, a.card ? 'walk' : 'stroll');
  yield WU(() => !a.path.length);
  setLoopP(a, 'idle');
}
function* goHome(a) { yield* goTo(a, a.home); a.face = a.homeYaw; a.busy = false; a.order = null; a.wait = false; }
function* acquire(no) { for (;;) { const a = (RUN[no] || []).find((x) => !x.busy); if (a) { a.busy = true; a.face = null; return a; } yield WT(0.4); } }
/* 头顶说话 */
const SAYS = [0, 1, 2, 3, 4].map(() => { const b = el('div', 'bubble rt'); labelsEl.append(b); return { el: b, at: null, until: 0 }; });
function say(pos, text, c = '#ffffff', dur = 3, pri = 0) { // 同一个人头上只冒一句；跑一单的话（pri 1）不被别的单盖掉
  if (simFast) return;
  const near = SAYS.find((x) => simT < x.until && x.at && Math.hypot(x.at.x - pos[0], x.at.z - pos[2]) < 0.4);
  if (near && (near.pri || 0) > pri) return;
  const b = near || SAYS.find((x) => simT > x.until) || SAYS.reduce((p, x) => (x.until < p.until ? x : p));
  b.pri = pri; b.at = new THREE.Vector3(...pos); b.el.textContent = text; b.el.style.setProperty('--c', c); b.until = simT + dur; b.el.classList.add('on');
}
const headOf = (P, up = 0.55) => [P.mesh.position.x, (P.seated ? SEAT_Y + 0.86 * PPL_S : PPL_S) + up, P.mesh.position.z];
/* 订单 */
const PRODUCTS = HQ ? HQ.products : ['手提包', '收纳盒', '宠物饮水机', '防晒衣'];
const ORDERS = [];
let orderN = 0, simFast = false, runO = null, follow = null;
const STEPS = HQ ? HQ.steps : ['前台接单', '送到总入口', '派给海关大师', '15 查市场', '送到 03 选品', '03 打分', '送到 04 素材', '04 报价 · 等老板批', '04 出图', '送到 11 建站', '11 上架', '送到 05 投流', '05 预算 · 等老板批', '05 开投', '送到 10 客服', '10 回复买家'];
function mark(o, k) { o.k = k; o.label = STEPS[k] || o.label; }
const ROOMLOG = {}; // 每间房过手的事（动线里实际发生的：哪一单、做了什么、什么时候），房间卡片的“进度 / 最近交付”读这里
function logRoom(no, o, text) { if (!no || /^派单|等老板批|审批通过/.test(text)) return; const L = (ROOMLOG[no] ||= []); L.unshift({ t: simT, text, o: o ? o.id : null, p: o ? o.p : null }); if (L.length > 30) L.length = 30; }
function feedO(o, text, s, arc = false) { logRoom(s?.no, o, text); pushFeed(text, s, false, 0, { o, arc: arc && !simFast }); }
function* stop(o, no, msg, k) {
  mark(o, k); o.hit[no] = simT;
  const m = MASTERS[no], s = SN(no), c = o.card;
  if (m) { m.face = Math.atan2(c.m.position.x - m.x, c.m.position.z - m.z); play(m, 'handover', () => { m.face = null; }); say(headOf(m, 0.95), msg, s.c, o.fast ? 2.4 : 3.2); }
  s.ping = 1; feedO(o, msg, s);
  yield WT(o.fast ? 1.0 : 1.5 + srnd() * 0.9);
}
function* carry(o, from, to, k) {
  mark(o, k);
  const r = yield* acquire(from); r.order = o;
  yield* goTo(r, ROOM_IN[from]); cardCol(o.card, 'blue'); hold(o.card, r);
  yield* goTo(r, ROOM_IN[to]); put(o.card, inboxPos(to));
  spawn(goHome(r));
}
function* approve(o, no, what, k) {
  mark(o, k); cardCol(o.card, 'yellow');
  const m = MASTERS[no], s = SN(no); if (m) { m.wait = true; say(headOf(m, 0.95), `${what} · 等老板批`, '#ffd23f', 2.6); }
  feedO(o, `${what} · 等老板批`, s);
  const r = yield* acquire(no); r.order = o;
  yield* goTo(r, ROOM_IN[no]); hold(o.card, r); r.wait = true;
  yield* goTo(r, 'boss'); r.face = BOSS ? Math.atan2(BOSS.x - r.mesh.position.x, BOSS.z - r.mesh.position.z) : null;
  o.hit.boss = simT;
  if (!isNight() && BOSS) { BOSS.face = Math.atan2(r.mesh.position.x - BOSS.x, r.mesh.position.z - BOSS.z); play(BOSS, 'nod', () => { BOSS.face = null; }); say(headOf(BOSS), '可以，批了', '#ffc87a', 2.2); yield WT(o.fast ? 1.2 : 1.7); }
  else { say(NV.pos.boss ? [NV.pos.boss[0], 2.2, NV.pos.boss[1]] : [0, 2, 0], '老板下班了 · 手机上批了', '#ffc87a', 2.4); yield WT(o.fast ? 1.4 : 2.2); }
  cardCol(o.card, 'green'); r.wait = false; if (m) m.wait = false;
  feedO(o, `审批通过 · ${what}`, LOBBY_S);
  yield* goTo(r, ROOM_IN[no]); put(o.card, inboxPos(no));
  spawn(goHome(r));
}
function* errand(from, to, what, col) { // 回流：把复盘、话术送进知识库
  const r = yield* acquire(from), c = mkCard(col);
  yield* goTo(r, ROOM_IN[from]); hold(c, r);
  yield* goTo(r, ROOM_IN[to]); put(c, inboxPos(to));
  const m = MASTERS[to]; if (m) { m.face = Math.atan2(r.mesh.position.x - m.x, r.mesh.position.z - m.z); play(m, 'handover', () => { m.face = null; }); say(headOf(m, 0.95), `存进知识库 · ${what}`, SN(to).c, 2.8); }
  feedO(null, `存进知识库 · ${what}`, SN(to)); SN(to).ping = 1;
  spawn(goHome(r));
  yield WT(2.2); dropCard(c);
}
function* orderGen(o) {
  const f = o.fast, p = o.p;
  mark(o, 0); o.card = mkCard('white');
  if (BOSS && !isNight()) { say(headOf(BOSS), `新单：${p}`, '#ffc87a', 2.4); play(BOSS, 'nod'); }
  feedO(o, `新单 · ${p}`, LOBBY_S);
  const a = yield* acquire('lobby'); a.order = o;
  yield* goTo(a, 'boss');
  if (BOSS && !isNight()) { a.face = Math.atan2(BOSS.x - a.mesh.position.x, BOSS.z - a.mesh.position.z); BOSS.face = Math.atan2(a.mesh.position.x - BOSS.x, a.mesh.position.z - BOSS.z); play(BOSS, 'handover', () => { BOSS.face = null; }); }
  put(o.card, [a.mesh.position.x, 1.15, a.mesh.position.z]);
  yield WT(f ? 0.8 : 1.4); a.face = null;
  cardCol(o.card, 'blue'); hold(o.card, a); o.hit.lobby = simT;
  mark(o, 1);
  yield* goTo(a, 'hub');
  put(o.card, [wx(HUB[0]), 2.0, wz(HUB[1])]); spawn(goHome(a));
  mark(o, 2); o.hit['06'] = simT;
  const m6 = MASTERS['06']; if (m6) { play(m6, 'handover'); say(headOf(m6, 0.95), `派给海关大师 · ${p}`, SN('06').c, 2.6); }
  SN('06').ping = 1; hubFlash = 1;
  feedO(o, `派单 · ${p} →`, SN('15'), true);
  yield WT(1.4);
  if (f) { put(o.card, inboxPos('15')); }
  else {
    const r = yield* acquire('15'); r.order = o;
    yield* goTo(r, 'hub'); hold(o.card, r);
    yield* goTo(r, ROOM_IN['15']); put(o.card, inboxPos('15')); spawn(goHome(r));
  }
  yield* stop(o, '15', `收到「${p}」· 查各国进口量`, 3);
  yield* carry(o, '15', '03', 4); yield* stop(o, '03', `「${p}」八环节打分 · 选出 3 款`, 5);
  yield* carry(o, '03', '04', 6); yield* stop(o, '04', '收到 3 款商品，先报价', 7);
  yield* approve(o, '04', '出图报价', 7);
  mark(o, 8); o.hit['04b'] = simT; { const m = MASTERS['04']; if (m) { play(m, 'nod'); say(headOf(m, 0.95), '收到 3 款商品，开始出图', SN('04').c, 3); } SN('04').ping = 1; feedO(o, `${p} · 开始出图`, SN('04')); yield WT(f ? 1.2 : 3.2); }
  yield* carry(o, '04', '11', 9); yield* stop(o, '11', `「${p}」商品页上架`, 10);
  yield* carry(o, '11', '05', 11); yield* stop(o, '05', `${p} · 出投放计划`, 12);
  yield* approve(o, '05', '投放预算', 12);
  mark(o, 13); { const m = MASTERS['05']; if (m) { play(m, 'nod'); say(headOf(m, 0.95), '预算批了，开投', SN('05').c, 2.6); } SN('05').ping = 1; feedO(o, `${p} · 开投`, SN('05')); yield WT(f ? 1.0 : 2.4); }
  if (!f) spawn(errand('05', '08', '投流复盘', 'purple'));
  yield* carry(o, '05', '10', 14); yield* stop(o, '10', `${p}的买家咨询 · AI 已回复`, 15);
  if (!f) spawn(errand('10', '08', '客服话术', 'purple'));
  o.label = '全流程跑完'; o.k = STEPS.length; feedO(o, `${p} · 全流程跑完`, SN('10'));
  yield WT(1.2); dropCard(o.card); o.card = null; o.done = true;
  ORDERS.splice(ORDERS.indexOf(o), 1);
}
function* runStop(o, no, msg, k) { // 跑一单：跑单员捧着卡到门口，大师转身接、说一句，房间亮一下
  mark(o, k); o.hit[no] = simT;
  const m = MASTERS[no], s = SN(no), a = o.card.holder;
  if (m && a) { m.face = Math.atan2(a.mesh.position.x - m.x, a.mesh.position.z - m.z); play(m, 'handover', () => { m.face = null; }); say(headOf(m, 0.95), msg, s.c, 2.4, 1); }
  s.ping = 1; feedO(o, msg, s); const g = s.geo; if (g) o.focus = [g.cx, g.cz]; yield WT(1.3); o.focus = null; // 停在这一站时镜头框住整间
}
function* runApprove(o, a, no, what, k, after) {
  mark(o, k); cardCol(o.card, 'yellow'); a.wait = true;
  const m = MASTERS[no]; if (m) { m.wait = true; say(headOf(m, 0.95), `${what} · 等老板批`, '#ffd23f', 2); }
  feedO(o, `${what} · 等老板批`, SN(no));
  yield* goTo(a, 'boss'); o.hit['boss' + no] = simT;
  if (!isNight() && BOSS) { a.face = Math.atan2(BOSS.x - a.mesh.position.x, BOSS.z - a.mesh.position.z); BOSS.face = Math.atan2(a.mesh.position.x - BOSS.x, a.mesh.position.z - BOSS.z); play(BOSS, 'nod', () => { BOSS.face = null; }); say(headOf(BOSS), '可以，批了', '#ffc87a', 1.8); yield WT(1.2); }
  else { say([NV.pos.boss[0], 2.2, NV.pos.boss[1]], '老板下班了 · 手机上批了', '#ffc87a', 2); yield WT(1.3); }
  cardCol(o.card, 'green'); a.wait = false; if (m) m.wait = false; feedO(o, `审批通过 · ${what}`, LOBBY_S);
  yield* goTo(a, ROOM_IN[no]); mark(o, k + 1);
  if (m) { m.face = Math.atan2(a.mesh.position.x - m.x, a.mesh.position.z - m.z); play(m, 'nod', () => { m.face = null; }); say(headOf(m, 0.95), after, SN(no).c, 2.2, 1); }
  SN(no).ping = 1; feedO(o, `${o.p} · ${after}`, SN(no)); yield WT(0.9);
}
function* runGen(o) { // 跑一单：前台的跑单员一个人捧着卡走完整条线（不等各间的跑腿），镜头一路跟着他
  const p = o.p, a = yield* acquire('run'); a.order = o; o.card = mkCard('white');
  mark(o, 0); if (BOSS && !isNight()) { say(headOf(BOSS), `新单：${p}`, '#ffc87a', 2); play(BOSS, 'nod'); }
  feedO(o, `新单 · ${p}`, LOBBY_S);
  yield* goTo(a, 'boss');
  if (BOSS && !isNight()) { a.face = Math.atan2(BOSS.x - a.mesh.position.x, BOSS.z - a.mesh.position.z); BOSS.face = Math.atan2(a.mesh.position.x - BOSS.x, a.mesh.position.z - BOSS.z); play(BOSS, 'handover', () => { BOSS.face = null; }); }
  put(o.card, [a.mesh.position.x, 1.15, a.mesh.position.z]); yield WT(0.7);
  cardCol(o.card, 'blue'); hold(o.card, a); o.hit.lobby = simT; a.face = null;
  mark(o, 1); yield* goTo(a, 'hub'); o.hit['06'] = simT;
  mark(o, 2); { const m6 = MASTERS['06']; if (m6) { play(m6, 'handover'); say(headOf(m6, 0.95), `派给海关大师 · ${p}`, SN('06').c, 2); } }
  SN('06').ping = 1; hubFlash = 1; feedO(o, `派单 · ${p} →`, SN('15'), true); yield WT(0.9);
  yield* goTo(a, ROOM_IN['15']); yield* runStop(o, '15', `收到「${p}」· 查各国进口量`, 3);
  mark(o, 4); yield* goTo(a, ROOM_IN['03']); yield* runStop(o, '03', `「${p}」八环节打分 · 选出 3 款`, 5);
  mark(o, 6); yield* goTo(a, ROOM_IN['04']); yield* runStop(o, '04', '收到 3 款商品，先报价', 7);
  yield* runApprove(o, a, '04', '出图报价', 7, '收到 3 款商品，开始出图'); cardCol(o.card, 'blue');
  mark(o, 9); yield* goTo(a, ROOM_IN['11']); yield* runStop(o, '11', `「${p}」商品页上架`, 10);
  mark(o, 11); yield* goTo(a, ROOM_IN['05']); yield* runStop(o, '05', `${p} · 出投放计划`, 12);
  yield* runApprove(o, a, '05', '投放预算', 12, '预算批了，开投'); cardCol(o.card, 'blue');
  mark(o, 14); yield* goTo(a, ROOM_IN['10']); yield* runStop(o, '10', `${p}的买家咨询 · AI 已回复`, 15);
  o.label = '全流程跑完'; o.k = STEPS.length; feedO(o, `${p} · 全流程跑完`, SN('10'));
  yield WT(1.0); dropCard(o.card); o.card = null; o.done = true; ORDERS.splice(ORDERS.indexOf(o), 1);
  spawn(goHome(a));
}
function startOrder(fast = false) {
  const o = { id: ++orderN, p: PRODUCTS[(orderN - 1) % PRODUCTS.length], fast, k: 0, label: STEPS[0], hit: {}, card: null, done: false };
  ORDERS.push(o); spawn(fast ? (HQ ? runGenC(o) : runGen(o)) : (HQ ? orderGenC(o) : orderGen(o))); return o;
}
function* spawner() { for (;;) { if (ORDERS.filter((o) => !o.fast).length < 3) startOrder(false); yield WT(30 + srnd() * 12); } }
function* bills() { // 07 收账单：去 04、05、11 门口收一圈，回来对账
  for (;;) {
    yield WT(38 + srnd() * 20);
    const r = yield* acquire('07'), c = mkCard('green');
    yield* goTo(r, ROOM_IN['07']); hold(c, r);
    for (const no of ['11', '05', '04']) { yield* goTo(r, ROOM_IN[no]); say([NV.pos[ROOM_IN[no]][0], 2.3, NV.pos[ROOM_IN[no]][1]], `收账单 · ${SN(no).name}`, SN('07').c, 1.8); yield WT(0.9); }
    yield* goTo(r, ROOM_IN['07']); put(c, inboxPos('07'));
    const m = MASTERS['07']; if (m) { play(m, 'handover'); say(headOf(m, 0.95), '账单收齐 · 对账', SN('07').c, 2.6); }
    feedO(null, '账单收齐 · 对账', SN('07')); SN('07').ping = 1;
    yield* goHome(r); dropCard(c);
  }
}
function* trends() { // 12 社媒：拆好的爆款结构送去 04 素材
  for (;;) {
    yield WT(50 + srnd() * 25);
    const r = yield* acquire('12'), c = mkCard('purple');
    yield* goTo(r, ROOM_IN['12']); hold(c, r);
    yield* goTo(r, ROOM_IN['04']); put(c, inboxPos('04'));
    const m = MASTERS['04']; if (m) { m.face = Math.atan2(r.mesh.position.x - m.x, r.mesh.position.z - m.z); play(m, 'handover', () => { m.face = null; }); say(headOf(m, 0.95), '收到爆款结构 · 照着出', SN('04').c, 2.6); }
    feedO(null, '爆款结构 → 素材', SN('12'));
    spawn(goHome(r)); yield WT(2.2); dropCard(c);
  }
}
/* 学员定制：跑一单、收账单、送爆款结构按公司配置走（空房间跳过；说法用学员岗位的话）。没有学员配置时不用这几段。 */
function* orderGenC(o) {
  const f = o.fast, p = o.p, I = HQ.idx, R0 = HQ.route;
  mark(o, 0); o.card = mkCard('white');
  if (BOSS && !isNight()) { say(headOf(BOSS), `新单：${p}`, '#ffc87a', 2.4); play(BOSS, 'nod'); }
  feedO(o, `新单 · ${p}`, LOBBY_S);
  const a = yield* acquire('lobby'); a.order = o;
  yield* goTo(a, 'boss');
  if (BOSS && !isNight()) { a.face = Math.atan2(BOSS.x - a.mesh.position.x, BOSS.z - a.mesh.position.z); BOSS.face = Math.atan2(a.mesh.position.x - BOSS.x, a.mesh.position.z - BOSS.z); play(BOSS, 'handover', () => { BOSS.face = null; }); }
  put(o.card, [a.mesh.position.x, 1.15, a.mesh.position.z]);
  yield WT(f ? 0.8 : 1.4); a.face = null;
  cardCol(o.card, 'blue'); hold(o.card, a); o.hit.lobby = simT;
  mark(o, 1);
  yield* goTo(a, 'hub');
  put(o.card, [wx(HUB[0]), 2.0, wz(HUB[1])]); spawn(goHome(a));
  mark(o, 2); o.hit['06'] = simT;
  const first = R0[0];
  if (first) {
    const m6 = MASTERS['06']; if (m6) { play(m6, 'handover'); say(headOf(m6, 0.95), `派给${HQ.call(first)} · ${p}`, SN('06').c, 2.6); }
    if (HQ.on('06')) SN('06').ping = 1; hubFlash = 1;
    feedO(o, `派单 · ${p} →`, SN(first), true);
    yield WT(1.4);
    if (f) put(o.card, inboxPos(first));
    else { const r = yield* acquire(first); r.order = o; yield* goTo(r, 'hub'); hold(o.card, r); yield* goTo(r, ROOM_IN[first]); put(o.card, inboxPos(first)); spawn(goHome(r)); }
  }
  let prev = null;
  for (const no of R0) {
    if (prev) yield* carry(o, prev, no, I.carry[no]);
    yield* stop(o, no, HQ.msg(no, p), I.stop[no]);
    if (HQ.approve[no]) {
      yield* approve(o, no, HQ.approve[no], I.appr[no]);
      mark(o, I.after[no]); const m = MASTERS[no]; if (m) { play(m, 'nod'); say(headOf(m, 0.95), HQ.after[no], SN(no).c, 2.6); }
      SN(no).ping = 1; feedO(o, `${p} · ${HQ.after[no]}`, SN(no)); yield WT(f ? 1.0 : 2.4);
    }
    if (!f && HQ.on('08') && (no === '05' || no === '10')) spawn(errandC(no, '08'));
    prev = no;
  }
  o.label = '全流程跑完'; o.k = STEPS.length; feedO(o, `${p} · 全流程跑完`, prev ? SN(prev) : LOBBY_S);
  yield WT(1.2); dropCard(o.card); o.card = null; o.done = true;
  ORDERS.splice(ORDERS.indexOf(o), 1);
}
function* runGenC(o) {
  const p = o.p, I = HQ.idx, R0 = HQ.route, a = yield* acquire('run'); a.order = o; o.card = mkCard('white');
  mark(o, 0); if (BOSS && !isNight()) { say(headOf(BOSS), `新单：${p}`, '#ffc87a', 2); play(BOSS, 'nod'); }
  feedO(o, `新单 · ${p}`, LOBBY_S);
  yield* goTo(a, 'boss');
  if (BOSS && !isNight()) { a.face = Math.atan2(BOSS.x - a.mesh.position.x, BOSS.z - a.mesh.position.z); BOSS.face = Math.atan2(a.mesh.position.x - BOSS.x, a.mesh.position.z - BOSS.z); play(BOSS, 'handover', () => { BOSS.face = null; }); }
  put(o.card, [a.mesh.position.x, 1.15, a.mesh.position.z]); yield WT(0.7);
  cardCol(o.card, 'blue'); hold(o.card, a); o.hit.lobby = simT; a.face = null;
  mark(o, 1); yield* goTo(a, 'hub'); o.hit['06'] = simT;
  const first = R0[0];
  mark(o, 2);
  if (first) { const m6 = MASTERS['06']; if (m6) { play(m6, 'handover'); say(headOf(m6, 0.95), `派给${HQ.call(first)} · ${p}`, SN('06').c, 2); } if (HQ.on('06')) SN('06').ping = 1; hubFlash = 1; feedO(o, `派单 · ${p} →`, SN(first), true); yield WT(0.9); }
  for (const no of R0) {
    mark(o, I.carry[no]); yield* goTo(a, ROOM_IN[no]); yield* runStop(o, no, HQ.msg(no, p), I.stop[no]);
    if (HQ.approve[no]) { yield* runApprove(o, a, no, HQ.approve[no], I.appr[no], HQ.after[no]); cardCol(o.card, 'blue'); }
  }
  const last = R0[R0.length - 1];
  o.label = '全流程跑完'; o.k = STEPS.length; feedO(o, `${p} · 全流程跑完`, last ? SN(last) : LOBBY_S);
  yield WT(1.0); dropCard(o.card); o.card = null; o.done = true; ORDERS.splice(ORDERS.indexOf(o), 1);
  spawn(goHome(a));
}
function* errandC(from, to) { // 回流：把这间的记录送进 08 那间
  const r = yield* acquire(from), c = mkCard('purple'), what = `${SN(from).name}的记录`;
  yield* goTo(r, ROOM_IN[from]); hold(c, r);
  yield* goTo(r, ROOM_IN[to]); put(c, inboxPos(to));
  const m = MASTERS[to]; if (m) { m.face = Math.atan2(r.mesh.position.x - m.x, r.mesh.position.z - m.z); play(m, 'handover', () => { m.face = null; }); say(headOf(m, 0.95), `收好 · ${what}`, SN(to).c, 2.8); }
  feedO(null, `收好 · ${what}`, SN(to)); SN(to).ping = 1;
  spawn(goHome(r));
  yield WT(2.2); dropCard(c);
}
function* billsC() { // 07 那间：去几间门口收单据，回来整理
  for (;;) {
    yield WT(38 + srnd() * 20);
    const r = yield* acquire('07'), c = mkCard('green');
    yield* goTo(r, ROOM_IN['07']); hold(c, r);
    for (const no of ['11', '05', '04'].filter(HQ.on)) { yield* goTo(r, ROOM_IN[no]); say([NV.pos[ROOM_IN[no]][0], 2.3, NV.pos[ROOM_IN[no]][1]], `来取单据 · ${SN(no).name}`, SN('07').c, 1.8); yield WT(0.9); }
    yield* goTo(r, ROOM_IN['07']); put(c, inboxPos('07'));
    const done = `单据收齐 · ${SN('07').inside[0]}`, m = MASTERS['07']; if (m) { play(m, 'handover'); say(headOf(m, 0.95), done, SN('07').c, 2.6); }
    feedO(null, done, SN('07')); SN('07').ping = 1;
    yield* goHome(r); dropCard(c);
  }
}
function* trendsC() { // 12 那间：把整理好的资料送去 04 那间
  for (;;) {
    yield WT(50 + srnd() * 25);
    const r = yield* acquire('12'), c = mkCard('purple');
    yield* goTo(r, ROOM_IN['12']); hold(c, r);
    yield* goTo(r, ROOM_IN['04']); put(c, inboxPos('04'));
    const m = MASTERS['04']; if (m) { m.face = Math.atan2(r.mesh.position.x - m.x, r.mesh.position.z - m.z); play(m, 'handover', () => { m.face = null; }); say(headOf(m, 0.95), `收到${SN('12').name}的资料`, SN('04').c, 2.6); }
    feedO(null, `${SN('12').name} → ${SN('04').name}`, SN('12'));
    spawn(goHome(r)); yield WT(2.2); dropCard(c);
  }
}
/* 场景里的人：每间的大师、前台老板；新加跑腿的人；屏幕闪光、头顶小灯、脚下影子 */
let hubFlash = 0, flashIM = null, lightIM = null, shadowIM = null;
const FLASH = [];
if (PPL) {
  for (const P of PP) { if (P.kind === 'master') MASTERS[P.master] = P; if (P.kind === 'boss') BOSS = P; if (P.kind === 'reception') RECEP = P; }
  if (BOSS) { const fx = Math.sin(BOSS.yaw), fz = Math.cos(BOSS.yaw); nv('boss', BOSS.x + fx * 0.9 - fz * 0.15, BOSS.z + fz * 0.9 + fx * 0.15); link('boss', 'L2'); }
  else { nv('boss', wx(812), wz(985)); link('boss', 'L2'); }
  nv('lh', wx(790), wz(948)); link('lh', 'L2'); link('lh', 'boss');
  const mkRunner = (no, home, homeYaw) => {
    const st = no === 'lobby' || no === 'run' ? null : SN(no), i = st ? SI(no) : -1, rc = st ? st.c : '#ffc87a';
    const d = { top: mix(rc, '#2a2f3a', 0.45), shirt: SHIRTS[(RUNNERS.length * 2) % SHIRTS.length], pants: PANTS[RUNNERS.length % PANTS.length], skin: SKINS[(RUNNERS.length * 3) % SKINS.length], hair: HAIRS[(RUNNERS.length * 5) % HAIRS.length] };
    const [x, z] = NV.pos[home], P = pplPerson(x, z, homeYaw, { room: i, kind: 'runner', ai: true }, d);
    people.pop(); // 跑腿的不参与随机冒泡
    Object.assign(P, { home, homeYaw, at: home, path: [], busy: false, card: null, order: null, wait: false, speed: 4.0, no });
    RUNNERS.push(P); (RUN[no] = RUN[no] || []).push(P); return P;
  };
  const RUNN = { '15': 2, '03': 2, '04': 2, '11': 2, '05': 2, '10': 1, '08': 1, '07': 1, '06': 1, '12': 1 };
  for (const [no, n] of Object.entries(RUNN)) {
    if (!ROOM_HOME[no] || SN(no)?.empty) continue;
    const w = ROOM_INW[no], yaw = Math.atan2(-w[0], -w[1]); // 面朝门口待命
    for (let k = 0; k < n; k++) mkRunner(no, ROOM_HOME[no][k], yaw);
  }
  mkRunner('lobby', 'lh', Math.PI * 0.5);
  nv('lh2', wx(842), wz(1040)); link('lh2', 'boss'); mkRunner('run', 'lh2', Math.PI); // 跑一单的跑单员：平时在大堂待命
  /* 工位屏幕：交付时闪绿 */
  const DS = DESKS.length;
  flashIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.6, 0.36), new THREE.MeshBasicMaterial({ color: '#3ef08a', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }), Math.max(1, DS));
  DESKS.forEach((dk, k) => { const off = dk.dual ? -0.36 : 0, c = Math.cos(dk.ry), s = Math.sin(dk.ry); FLASH[k] = new THREE.Matrix4().compose(new THREE.Vector3(dk.ox + off * c + -0.178 * s, 1.12, dk.oz - off * s + -0.178 * c), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, dk.ry, 0)), new THREE.Vector3(1, 1, 1)); flashIM.setMatrixAt(k, HIDE); });
  flashIM.frustumCulled = false; scene.add(flashIM);
  /* 头顶小灯、脚下影子（一种一次画完） */
  lightIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), PP.length);
  lightIM.frustumCulled = false; scene.add(lightIM);
  shadowIM = new THREE.InstancedMesh(gShadow, shadowMat, PP.length); shadowIM.frustumCulled = false; scene.add(shadowIM);
  PP.forEach((P, k) => { lightIM.setMatrixAt(k, HIDE); lightIM.setColorAt(k, PCOL.set('#ffffff')); shadowIM.setMatrixAt(k, P.seated ? HIDE : M4.compose(V4.set(P.mesh.position.x, 0.021, P.mesh.position.z), Q4.setFromEuler(E4.set(-Math.PI / 2, 0, 0)), S4.setScalar(0.9))); });
  /* 坐着的人约七成按“打字 → 交付 → 歇一下”循环；站着的偶尔点头 */
  for (const P of PP) {
    if (P.kind === 'staff' && P.seated) { P.cy = srnd() < 0.7 ? 'type' : 'still'; P.next = 3 + srnd() * 16; }
    else if (P.kind === 'staff' || P.kind === 'reception') P.next = 6 + srnd() * 14;
  }
  if (!QS.has('norun')) { spawn(spawner()); if (HQ) { if (HQ.on('07')) spawn(billsC()); if (HQ.on('12') && HQ.on('04')) spawn(trendsC()); } else { spawn(bills()); spawn(trends()); } }
}
applyStaff = () => { // 岗位改成真人后，那一间的人头顶不带光圈（跑腿的是 AI，一直带）
  for (const P of PP) { const off = !(P.ai && (P.kind === 'runner' || !(P.room >= 0 && staffOf(STATIONS[P.room]).human))); hideSlot(P, 'halo', off); if (!(P.kind === 'master' && P.master === '06')) hideSlot(P, 'glow', off); } // 全员模型的光圈在 glow 里（06 的指南针也发光，06 是 AI，不藏）
};
if (PPL) applyStaff();
function stepRunner(a, dt) {
  if (!a.path.length) return;
  if (!a.seg0) a.seg0 = [a.mesh.position.x, a.mesh.position.z];
  const [tx0, tz0] = a.path[0], px = a.mesh.position.x, pz = a.mesh.position.z;
  let sx = tx0 - a.seg0[0], sz = tz0 - a.seg0[1]; const L0 = Math.hypot(sx, sz); // 这一段路的方向（按段算，人走动时不变）
  if (L0 < 1e-4) { a.path.shift(); a.seg0 = null; if (!a.path.length) a.face = null; return; }
  sx /= L0; sz /= L0;
  // 靠右走：迎面有人就再往右让一点；同方向前面有人就慢下来
  let off = 0.2, slow = 1;
  for (const b of RUNNERS) {
    if (b === a || !b.path.length) continue;
    const dx = b.mesh.position.x - px, dz = b.mesh.position.z - pz, d = Math.hypot(dx, dz);
    if (d > 1.3 || dx * sx + dz * sz <= 0) continue;
    const [bx, bz] = b.path[0], bdx = bx - b.mesh.position.x, bdz = bz - b.mesh.position.z, bl = Math.hypot(bdx, bdz) || 1, dot = (bdx * sx + bdz * sz) / bl;
    if (dot < -0.3) off = 0.36; else if (d < 0.85) slow = Math.min(slow, 0.35);
  }
  if (a.path.length === 1) off *= 0.3; // 最后一个点基本站正
  const tx = tx0 - sz * off, tz = tz0 + sx * off, dx = tx - px, dz = tz - pz, d = Math.hypot(dx, dz);
  const step = a.speed * (a.order?.fast ? 3.0 : 1) * (a.no === 'run' ? 1 : slow) * dt, ahead = dx * sx + dz * sz;
  if (ahead <= step || d <= 0.05) { a.mesh.position.x = tx; a.mesh.position.z = tz; a.seg0 = [tx0, tz0]; a.path.shift(); if (!a.path.length) { a.face = null; a.seg0 = null; } return; }
  a.mesh.position.x += (dx / d) * step; a.mesh.position.z += (dz / d) * step; a.face = Math.atan2(dx, dz);
}
const turn = (P, goalYaw, dt, k = 8) => { let da = goalYaw - P.mesh.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); P.mesh.rotation.y += da * Math.min(1, dt * k); };
/* 一步模拟：协程、走路、一次性动作结束、坐着的人换状态 */
function simStep(dt) {
  simT += dt;
  for (const c of COS) if (!c.done && ready(c.w)) { c.w = null; adv(c); }
  for (let k = COS.length - 1; k >= 0; k--) if (COS[k].done) COS.splice(k, 1);
  for (const a of RUNNERS) { a.fast = !!a.order?.fast; stepRunner(a, dt); }
  for (const P of PP) {
    if (P.shot && simT >= P.shot.end) endShot(P);
    if (P.next == null || simT < P.next) continue;
    if (P.cy === 'type') { P.cy = 'rest'; P.next = simT + 8 + srnd() * 14; P.flash = simT + 1.6; play(P, 'raise'); }
    else if (P.cy === 'rest') { P.cy = 'type'; P.next = simT + 10 + srnd() * 16; play(P, srnd() < 0.5 ? 'stretch' : 'sdrink'); }
    else if (P.cy === 'still') P.next = null;
    else { P.next = simT + 8 + srnd() * 16; play(P, 'nod'); }
  }
  if (!PPL.sample) for (const m of Object.values(MASTERS)) { // 大师平时举着手持物，隔 6–10 秒指一下自己的招牌道具（两下）
    if (m.ptAt == null) m.ptAt = simT + 2 + (m.ph % 6);
    if (simT < m.ptAt || m.shot || m.wait) continue;
    m.ptAt = simT + 6 + (m.ph % 5); play(m, 'point'); if (m.shot) m.shot.end = simT + CL.point.duration * 2;
  }
}
function pplStep(dt) {
  if (!PPL) return;
  if (!simFrozen) {
    simStep(dt);
    for (const r of LOOPS.values()) r.mixer.update(dt);
    for (const r of POOL) if (r.busy) r.mixer.update(dt);
  }
  hubFlash = Math.max(0, hubFlash - dt * 0.8);
  for (const P of PP) { // 朝向：跑腿的看路，大师 / 老板接卡时转过去，平时回到原来的朝向
    if (P.kind === 'runner') { if (P.face != null) turn(P, P.face, dt, 10); }
    else if (P.face != null) turn(P, P.face, dt, 5); else if (P.kind === 'master' || P.kind === 'boss') turn(P, P.yaw0, dt, 3);
  }
  // 任务卡：捧在胸前，或者飘在收件处
  for (const c of CARDS) {
    if (c.holder) { const a = c.holder, y = a.mesh.rotation.y; c.m.position.set(a.mesh.position.x + Math.sin(y) * 0.34, 0.95, a.mesh.position.z + Math.cos(y) * 0.34); c.m.rotation.set(-0.55, y, 0, 'YXZ'); }
    else if (c.at) { c.m.position.set(c.at[0], c.at[1] + Math.sin(simT * 2.4) * 0.06, c.at[2]); c.m.rotation.set(-0.3, simT * 1.2, 0, 'YXZ'); }
    c.g.position.copy(c.m.position);
  }
  // 头顶小灯、屏幕闪光、走动的人的影子
  const night = isNight();
  PP.forEach((P, k) => {
    let col = null, big = false;
    if (P.kind === 'runner') { if (P.wait) { col = '#ffd23f'; big = true; } else if (P.card) { col = '#4fb8ff'; big = true; } }
    else if (P.kind === 'master') { if (P.wait) { col = '#ffd23f'; big = true; } }
    else if (P.cy === 'type' || P.cy === 'still') col = '#3ef08a';
    if (P.kind === 'boss' && night) col = null;
    if (!col) lightIM.setMatrixAt(k, HIDE);
    else { const h = headOf(P, P.kind === 'master' ? 0.95 : 0.42); lightIM.setMatrixAt(k, M4.compose(V4.set(h[0], h[1], h[2]), Q4.identity(), S4.setScalar(big ? 1.25 : 0.62))); lightIM.setColorAt(k, PCOL.set(col)); }
    if (P.kind === 'runner') shadowIM.setMatrixAt(k, M4.compose(V4.set(P.mesh.position.x, 0.021, P.mesh.position.z), Q4.setFromEuler(E4.set(-Math.PI / 2, 0, 0)), S4.setScalar(0.9)));
  });
  lightIM.instanceMatrix.needsUpdate = true; if (lightIM.instanceColor) lightIM.instanceColor.needsUpdate = true; shadowIM.instanceMatrix.needsUpdate = true;
  let fl = false;
  for (const P of PP) if (P.desk >= 0 && P.flash) { const on = simT < P.flash && (simT * 5) % 1 < 0.7; flashIM.setMatrixAt(P.desk, on ? FLASH[P.desk] : HIDE); if (simT >= P.flash) P.flash = 0; fl = true; }
  if (fl) flashIM.instanceMatrix.needsUpdate = true;
  // 晚上：老板下班，大堂暗下来
  if (BOSS) BOSS.mesh.visible = !night;
  if (LOBBY_M.floor) { const k = night ? 0.42 : 1; LOBBY_M.floor.color.copy(LOBBY_M.floorC).multiplyScalar(k); LOBBY_M.wall.color.setScalar(night ? 0.5 : 1); }
  // 跟着看：镜头跟着一张任务卡走
  if (follow) {
    const o = follow.o, c = o?.card;
    if (!o || o.done || !c) { const wasRun = follow.run; follow = null; if (wasRun) { runO = null; runBtn(); resetCam(); } }
    else { const fx = o.focus ? o.focus[0] : c.m.position.x, fz = o.focus ? o.focus[1] : c.m.position.z - 1.6; goal.tx = clamp(fx, -BW / 2, BW / 2); goal.tz = clamp(fz, -BD / 2, BD / 2); /* 卡放在画面视觉中间（四周面板让出来的空位） */ if (follow.run) runBtn(); }
  }
}
window.__pplDesks = (no) => { const i = SI(no); return { room: STATIONS[i].geo && [STATIONS[i].geo.x0, STATIONS[i].geo.z0, STATIONS[i].geo.x1, STATIONS[i].geo.z1].map((v) => +v.toFixed(2)), desks: DESKS.map((d, k) => [k, d.room, +d.ox.toFixed(2), +d.oz.toFixed(2), +d.ry.toFixed(2), d.dual]).filter((d) => d[1] === i).map((d) => { const v = new THREE.Vector3().setFromMatrixPosition(FLASH[d[0]]); const w = v.clone().project(camera); return d.concat([+v.y.toFixed(2), Math.round((w.x + 1) * 960), Math.round((1 - w.y) * 540)]); }), ppl: PP.filter((P) => P.room === i && P.desk >= 0).map((P) => [P.desk, +P.x.toFixed(2), +P.z.toFixed(2), P.flash ? 1 : 0]) }; };
window.__ppl = () => ({ simT, follow: follow && [follow.o.id, follow.run, +goal.tx.toFixed(1), +goal.tz.toFixed(1)], run: runO && runO.hit, orders: ORDERS.map((o) => [o.id, o.p, o.k, o.label]), runners: RUNNERS.filter((a) => a.busy).map((a) => [a.no, a.at, a.path.length, a.card ? 1 : 0, +a.mesh.position.x.toFixed(2), +a.mesh.position.z.toFixed(2), JSON.stringify(a.path[0])]), cos: COS.length, rigs: [LOOPS.size, POOL.length, POOL.filter((r) => r.busy).length], scr: RUNNERS.filter((a) => a.busy).map((a) => { const v = a.mesh.position.clone(); v.y = 1.2; v.project(camera); const b = canvas.getBoundingClientRect(); return [a.no, Math.round(b.left + (v.x + 1) / 2 * b.width), Math.round(b.top + (1 - v.y) / 2 * b.height)]; }) }); // 排查动线用
function pplPost() { // 画完之后：头顶说话、跑腿的小卡片跟着摆
  if (!PPL) return;
  for (const b of SAYS) { if (!b.at) continue; if (simT > b.until - 0.4) b.el.classList.remove('on'); place2d(b.el, b.at, '-50%', '-125%'); }
  if (rcard.who) { if (performance.now() > rcard.until) { rcard.el.hidden = true; rcard.who = null; } else place2d(rcard.el, tmp.set(...headOf(rcard.who, 0.6)), '-50%', '-100%'); }
}
/* 点跑腿的人：看他手上是哪一单、第几步 */
const rcard = { el: el('div', 'rcard'), who: null, until: 0 };
rcard.el.hidden = true; labelsEl.append(rcard.el);
rcard.el.addEventListener('pointerdown', (e) => e.stopPropagation());
function pplClick(x, y) {
  if (!PPL) return false;
  let best = null, bd = 30 * Math.max(1, W / 1920);
  for (const a of RUNNERS) { tmp.set(a.mesh.position.x, 1.1, a.mesh.position.z).project(camera); if (tmp.z >= 1) continue; const d = Math.hypot((tmp.x * 0.5 + 0.5) * W - x, (-tmp.y * 0.5 + 0.5) * H - y); if (d < bd) { bd = d; best = a; } }
  if (!best) { rcard.el.hidden = true; rcard.who = null; return false; }
  const o = best.order, home = best.no === 'lobby' ? '前台' : best.no === 'run' ? '跑一单' : `${SN(best.no).dn || best.no} ${SN(best.no).name}`;
  rcard.el.style.setProperty('--c', best.no === 'lobby' || best.no === 'run' ? '#ffc87a' : SN(best.no).c);
  rcard.el.innerHTML = o ? `<b>${esc(o.p)}</b><i>第 ${Math.min(o.k + 1, STEPS.length)}/${STEPS.length} 步</i><p>${esc(o.label)}</p><p class="w">${best.wait ? '等老板批' : best.card ? '捧着任务卡' : '去取卡'} · ${esc(home)} 的跑腿</p><button type="button">跟着看</button>`
    : `<b>待命</b><p>${esc(home)} 的跑腿</p><p class="w">有活来了就去送</p>`;
  rcard.el.querySelector('button')?.addEventListener('click', () => { startFollow(o); rcard.el.hidden = true; rcard.who = null; });
  rcard.el.hidden = false; rcard.who = best; rcard.until = performance.now() + 6000;
  return true;
}
function startFollow(o, run = false) {
  if (!o || o.done) return;
  if (follow?.run && !run && o !== runO) { runO = null; runBtn(); } // 跑一单途中改跟别的卡：跑一单那张照常走完，按钮复原
  follow = { o, run: run || o === runO }; state.tour = false; setGroup(null);
  goal.dist = clamp(overviewDist * (run ? 0.42 : 0.5), ...zoomRange()); goal.pol = Math.min(goal.pol, 0.86);
}
function stopFollow() { if (!follow) return; const wasRun = follow.run; follow = null; if (wasRun) { runO = null; runBtn(); } }
/* 跑一单：一张卡从前台出发走完整条线，镜头一路跟着，每到一间那位大师亮起来，跑完回全景 */
function runBtn() {
  const b = $('#btn-run'); if (!b) return;
  b.classList.toggle('on', !!runO); b.innerHTML = runO ? `跑单中 <b>${Math.min(runO.k + 1, STEPS.length)}/${STEPS.length}</b>` : '跑一单';
}
function runOne() {
  if (!PPL) return;
  if (runO) { stopFollow(); resetCam(); return; }
  runO = startOrder(true); startFollow(runO, true); runBtn();
}
$('#btn-run')?.addEventListener('click', runOne);
if (!PPL) $('#btn-run')?.remove();


/* 名称牌（HTML，跟着三维位置投影，始终正对屏幕）。2026-12-17：从后墙挪到自己房间门口里面的地上，牌子朝房间里面伸，不会看着像夹在两间中间 */
function tagSpot(s) {
  const def = ROOMS[s.no], g = s.geo; if (!def || !g) return;
  if (!def.gap) { s.anchor3 = new THREE.Vector3(g.cx, 0.1, g.cz); return; }
  const [k, a, b] = def.gap, m = k === 'n' || k === 's' ? wx((a + b) / 2) : wz((a + b) / 2);
  if (k === 's') s.anchor3 = new THREE.Vector3(m, 0.1, g.z1 - 1.05);
  else if (k === 'n') { s.anchor3 = new THREE.Vector3(m, 0.1, g.z0 + 0.8); s.tdx = '-12%'; s.tdy = '25%'; }
  else if (k === 'e') { s.anchor3 = new THREE.Vector3(g.x1 - 0.9, 0.1, m); s.tdx = '-100%'; s.tdy = '-50%'; }
  else { s.anchor3 = new THREE.Vector3(g.x0 + 0.9, 0.1, m); s.tdx = '0%'; s.tdy = '-50%'; }
  if (s.no === '08') s.tdx = '-90%'; else if (s.no === '06') s.tdx = '-10%'; /* 两间并排、门挨得近：名称牌字放大后会叠在一起，08 往左伸、06 往右伸 */
}
const tmp = new THREE.Vector3();
STATIONS.forEach((s, i) => {
  const b = el('button', s.empty ? 'tag empty' : 'tag', `<i>${s.dn || s.no}</i><b>${s.name}</b><em></em><s></s><u></u>`);
  b.type = 'button'; b.style.setProperty('--c', s.c); b.draggable = false;
  b.addEventListener('click', () => choose(i));
  b.addEventListener('pointerenter', () => peek(i)); b.addEventListener('pointerleave', () => peek(-1));
  labelsEl.append(b); s.tag = b; s.tagPc = b.querySelector('em'); s.tagWho = b.querySelector('s'); s.tagN = b.querySelector('u');
  tagSpot(s);
});
PLACES.forEach((p) => {
  const b = el(p.href ? 'a' : 'span', 'tag place', `<b>${p.name}</b>`);
  if (p.href) { b.href = p.href; if (p.blank) { b.target = '_blank'; b.rel = 'noopener noreferrer'; } }
  b.draggable = false; labelsEl.append(b); p.tag = b;
  if (p.geo) p.anchor3 = new THREE.Vector3(p.geo.cx, 0.6, p.geo.cz);
});
const bubbles = [0, 1, 2, 3, 4, 5].map(() => { const b = el('div', 'bubble'); labelsEl.append(b); return { el: b, at: null, until: 0 }; });

/* 悬停预览：房间图 + 一句话 */
const peekEl = el('div', 'peek', '<img alt=""><p class="pk-h"><i></i><b></b></p><p class="pk-s"></p><p class="pk-k">点房间进入 · 底部卡片进岗位页</p>');
peekEl.hidden = true; document.body.append(peekEl);
const peekImg = peekEl.querySelector('img');
peekImg.addEventListener('error', () => { peekImg.hidden = true; });
peekImg.addEventListener('load', () => { peekImg.hidden = false; });
let peekAt = -1;
let W = 1, H = 1, safe = { l: 0, r: 1, t: 0, b: 1 };
function screenBox(g, y1 = 2.3) { // 一间房在屏幕上的外框
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const x of [g.x0, g.x1]) for (const z of [g.z0, g.z1]) for (const y of [0, y1]) {
    tmp.set(x, y, z).project(camera); const px = (tmp.x * 0.5 + 0.5) * W, py = (-tmp.y * 0.5 + 0.5) * H;
    a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); d = Math.max(d, py);
  }
  return [a, b, c, d];
}
function peek(i) {
  peekAt = i; peekEl.hidden = true; return; // 用户：瞄准房间时不要弹卡片（只保留房间变亮）
  if (i < 0 || state.desk >= 0 || roomAt >= 0 || drag) { peekEl.hidden = true; return; }
  const s = STATIONS[i]; if (!s.geo) return;
  peekEl.style.setProperty('--c', s.c);
  const src = ART.room(s.no);
  if (peekImg.dataset.src !== src) { peekImg.dataset.src = src; cropRoom(peekImg, s.no); peekImg.src = src; }
  peekEl.querySelector('i').textContent = s.no; peekEl.querySelector('b').textContent = s.name;
  peekEl.querySelector('.pk-s').textContent = s.sum;
  peekEl.hidden = false;
  const [x0, y0, x1, y1] = screenBox(s.geo), w = peekEl.offsetWidth, h = peekEl.offsetHeight;
  let topY = y0 - h - 14; if (topY < 8) topY = Math.min(y1 + 14, H - h - 8);
  peekEl.style.left = clamp((x0 + x1) / 2 - w / 2, 8, W - w - 8) + 'px'; peekEl.style.top = Math.max(8, topY) + 'px';
}

/* 派单光弧：每条动态从船长室指挥台飞向那个岗位（三维弧线） */
var artReady; // 面板那段一开始就会推动态，场景还没建好时先不画
const arcs = [];
const dotTex = radial('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)');
function onFeed(s) {
  if (!artReady || !s?.geo || arcs.length > 5 || document.hidden) return;
  const a = new THREE.Vector3(wx(HUB[0]), 1.0, wz(HUB[1])), b = new THREE.Vector3(s.geo.cx, 0.3, s.geo.cz);
  if (a.distanceTo(b) < 2) return;
  const mid = a.clone().lerp(b, 0.5); mid.y = 3 + a.distanceTo(b) * 0.25;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b), SEG = 48, RAD = 6;
  const tube = add(new THREE.Mesh(new THREE.TubeGeometry(curve, SEG, 0.07, RAD, false), glowMat(s.c || GOLD, 0.95)));
  tube.geometry.setDrawRange(0, 0);
  const dot = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: s.c || GOLD, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  dot.scale.setScalar(1.1);
  arcs.push({ tube, dot, curve, SEG, RAD, t: 0, s });
}
function stepArcs(dt) {
  for (let k = arcs.length - 1; k >= 0; k--) {
    const A = arcs[k]; A.t += dt;
    const e = 1 - (1 - Math.min(1, A.t / 1.4)) ** 3;
    A.tube.geometry.setDrawRange(0, Math.floor(e * A.SEG) * A.RAD * 6);
    if (A.t <= 1.4) A.dot.position.copy(A.curve.getPoint(e));
    else if (A.dot.parent) { scene.remove(A.dot); A.dot.material.dispose(); A.s.ping = 1; }
    if (A.t > 1.4) A.tube.material.opacity = Math.max(0, 0.95 * (1 - (A.t - 1.4) / 0.9));
    if (A.t > 2.3) { scene.remove(A.tube); A.tube.geometry.dispose(); A.tube.material.dispose(); arcs.splice(k, 1); }
  }
}

/* 镜头 */
const POL_MIN = 0.17, POL_MAX = 1.18; // 离竖直方向的角度：约 10°–68°，也就是离地面约 80°–22°
const HOME = { tx: 0, tz: 0.9, az: 0, pol: 0.86, dist: 80 };
window.__hqInfo = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }); // 排查性能用
window.__hqBench = (n = 30) => { const gl = renderer.getContext(); renderer.render(scene, camera); gl.finish(); const t0 = performance.now(); for (let k = 0; k < n; k++) { roomLife(performance.now() / 1000); pplStep(1 / 60); renderer.render(scene, camera); } gl.finish(); return { ms: +((performance.now() - t0) / n).toFixed(2), perRoom: Object.fromEntries(STATIONS.map((st, k) => [st.no, people.filter((p) => p.room === k).length + chars.filter((c) => c.room === k).length])), people: people.length, walkers: chars.length, ppl: PP.length, runners: RUNNERS.length, rigs: LOOPS.size + POOL.length, orders: ORDERS.length, calls: renderer.info.render.calls }; }; // 排查性能：一帧要多少毫秒
const cam = { ...HOME }, goal = { ...HOME }, vel = { az: 0, pol: 0 };
let overviewDist = 80, needsFrame = true;
const setCam = (c3, p) => {
  const sp = Math.sin(p.pol);
  c3.position.set(p.tx + p.dist * sp * Math.sin(p.az), p.dist * Math.cos(p.pol), p.tz + p.dist * sp * Math.cos(p.az));
  c3.lookAt(p.tx, 0, p.tz); c3.updateMatrixWorld();
};
/* 画面中心：总部时是四周面板中间的空位，房间里是左边标题和右边面板中间；切换时平滑挪过去 */
const off = { x: 0, y: 0, gx: 0, gy: 0 };
let rArea = null;
const roomArea = () => { /* 房间放在左上大标题下面，或标题右边（矮屏时更大），取房间能更大的那种 */
  const pn = $('.rv-panel').getBoundingClientRect(), hd = $('.rv-head').getBoundingClientRect(), r = (pn.width ? pn.left : W - 340) - 24, t0 = Math.min(H * 0.17, 140), b = H - 36;
  const below = { l: 30, r, t: Math.max(t0, hd.height ? hd.bottom + 12 : 0), b }, beside = { l: hd.width ? hd.right + 16 : 30, r, t: t0, b };
  const sc = (a) => Math.min((a.r - a.l) / 1.55, a.b - a.t); return sc(beside) > sc(below) * 1.05 ? beside : below; }; /* 顶上让出左上大标题（字放大后会压到房间里的屏幕） */
function centerCam(c3, cx, cy) { c3.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); c3.updateProjectionMatrix(); }
const setOff = (c3, a) => centerCam(c3, a.cx ?? (a.l + a.r) / 2, a.cy ?? (a.t + a.b) / 2);
function offTo(snap) {
  const a = roomAt >= 0 && rArea ? rArea : safe; off.gx = a.cx ?? (a.l + a.r) / 2; off.gy = a.cy ?? (a.t + a.b) / 2;
  if (snap) { off.x = off.gx; off.y = off.gy; centerCam(camera, off.x, off.y); }
}
const TOPS = [[-BW / 2, 2.2, -BD / 2], [BW / 2, 2.2, -BD / 2], [BW / 2, 2.2, BD / 2], [-BW / 2, 2.2, BD / 2]]; /* 外圈玻璃幕墙顶（约 1.8 高，多留一点）：楼在屏幕上的轮廓要算上墙 */
function hull2d(pts) { const q = pts.map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const p of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of q.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
function polyHitsRect(poly, r) { /* 楼的轮廓（凸多边形）和一块面板有没有重叠 */
  const inR = ([x, y]) => x > r.l && x < r.r && y > r.t && y < r.b;
  if (poly.some(inR)) return true;
  const inP = (x, y) => { let s = 0; for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], c = (bx - ax) * (y - ay) - (by - ay) * (x - ax); if (c !== 0) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } } return true; };
  if ([[r.l, r.t], [r.r, r.t], [r.r, r.b], [r.l, r.b]].some(([x, y]) => inP(x, y))) return true;
  const cr = (a, b, c, d) => { const o = (p, q, s) => Math.sign((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
  const E = [[[r.l, r.t], [r.r, r.t]], [[r.r, r.t], [r.r, r.b]], [[r.r, r.b], [r.l, r.b]], [[r.l, r.b], [r.l, r.t]]];
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (E.some(([c, d]) => cr(a, b, c, d))) return true; }
  return false;
}
function fitDist(p, margin = 0) { // 整块底板刚好放进四周面板中间的空位
  setOff(probe, safe);
  const pts = [[-BW / 2, 0, -BD / 2], [BW / 2, 0, -BD / 2], [BW / 2, 0, BD / 2], [-BW / 2, 0, BD / 2], [-BW / 2, -BT, BD / 2], [BW / 2, -BT, BD / 2]];
  let lo = 6, hi = 400;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2; setCam(probe, { ...p, dist: mid });
    const P = pts.map(([x, y, z]) => { tmp.set(x, y, z).project(probe); return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H, tmp.z]; });
    const B = safe.box || safe, poly = hull2d(P.concat(TOPS.map(([x, y, z]) => { tmp.set(x, y, z).project(probe); return [(tmp.x * 0.5 + 0.5) * W, (-tmp.y * 0.5 + 0.5) * H, tmp.z]; })));
    const ok = P.every(([px, py, pz]) => pz < 1 && px >= B.l + margin && px <= B.r - margin && py >= B.t + margin && py <= B.b - margin) && !(safe.avoid || []).some((r) => polyHitsRect(poly, r));
    if (ok) hi = mid; else lo = mid;
  }
  return hi;
}
const zoomRange = () => (roomAt >= 0 ? [roomFit * 0.4, roomFit * 1.6] : [overviewDist * 0.32, overviewDist * 1.35]);
let roomFit = 20;
function resetCam() { const az = goal.az; Object.assign(goal, HOME, { dist: overviewDist }); goal.az = 0; cam.az = az - Math.round(az / (2 * Math.PI)) * 2 * Math.PI; vel.az = vel.pol = 0; }
function zoomStep(f) { const [a, b] = zoomRange(); goal.dist = clamp(goal.dist * f, a, b); }
function layoutAt(k, hh = 900) { /* 按文字倍数 k 摆一遍：量两栏 → 算楼能放的地方 → 找楼最大的中心高度；返回这一摆法下楼的大小和两栏是否放得下 */
  TXT = k; HUD_H = hh; const u = fitHud();
  const feedShown = getComputedStyle($('.feed')).display !== 'none';
  const R = (sel) => { const e = $(sel); if (!e || getComputedStyle(e).display === 'none') return null; const b = e.getBoundingClientRect(); return b.width ? b : null; };
  const pad = 10 * u, rb = R('.brand'), rt = R('.total'), rf = feedShown ? R('.feed') : null, rtop = R('.topbar'), rtl = R('.tools'), rbot = R('.bottom'), rcol = R('.rcol');
  /* 左右两栏：左栏岗位进度、右栏标题和数字加动态；楼放在两栏中间，顶上让出按钮条，底下一直到屏幕边 */
  const P = [rb, rt, rf, rbot].filter(Boolean), Lp = P.filter((b) => b.left + b.right < W), Rp = P.filter((b) => b.left + b.right >= W);
  const left = (Lp.length ? Math.max(...Lp.map((b) => b.right)) : 14 * u) + pad, right = (Rp.length ? Math.min(...Rp.map((b) => b.left)) : W - 14 * u) - pad;
  const top = (rtop ? rtop.bottom : 0) + pad, bot = H - 14 * u;
  safe = { l: left, r: right, t: top, b: bot, box: { l: 14 * u, r: W - 14 * u, t: top, b: bot }, avoid: [...P, rtl].filter(Boolean).map((b) => ({ l: b.left - pad, r: b.right + pad, t: b.top - pad, b: b.bottom + pad })) };
  const fits = (!rbot || rbot.bottom <= H - 8) && (!rcol || rcol.bottom <= H - 8) && (!rtop || ((!rtl || rtop.right <= rtl.left - 8) && rtop.left >= (rbot ? rbot.right : 0) + 8)) && right - left > W * 0.3;
  let best = null; /* 两栏只占上半截，楼往下放能更大：试几个中心高度，取楼最大的那个 */
  for (let i = 0; i <= 10; i++) { safe.cy = safe.t + (safe.b - safe.t) * (0.42 + i * 0.02); const d = fitDist(HOME, 4); if (!best || d < best.d - 1e-6) best = { d, cy: safe.cy }; }
  safe.cy = best.cy;
  setOff(probe, safe); setCam(probe, { ...HOME, dist: best.d });
  const x0 = tmp.set(-BW / 2, 0, BD / 2).project(probe).x, x1 = tmp.set(BW / 2, 0, BD / 2).project(probe).x;
  return { k, u, fits, d: best.d, bw: (x1 - x0) * 0.5 * W };
}
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  [camera, probe].forEach((c3) => { c3.aspect = W / H; c3.updateProjectionMatrix(); });
  /* 文字倍数：先量 1.5 倍时楼多大，再从 1.8 往下试，取两栏放得下、楼不小于那时八成五的最大倍数（2026-12-18 用户：“在不影响整体的情况下 再放大一些文字”） */
  const base = layoutAt(1.5, 1040); let L = null; /* base = 放大前那一版（1.5 倍、高度按 1040 算）的楼 */
  for (let k = 1.8; k > 1.5 - 1e-6; k -= 0.05) { const t = layoutAt(k); if (t.fits && t.bw >= base.bw * 0.8) { L = t; break; } /* base 用的是新两栏宽度，比真正放大前的楼略大；0.8 ≈ 放大前那一版楼的八成五（1920×870 实量名牌间距核对过） */ }
  if (!L) L = layoutAt(1.5, 1040);
  const u = L.u; window.__hqTxt = { k: +L.k.toFixed(2), font: +(10 * u * L.k).toFixed(1), bw: Math.round(L.bw), bw15: Math.round(base.bw) };
  const pr = clamp(Math.sqrt(4_600_000 / (W * H)), 1, Math.min(window.devicePixelRatio || 1, 2)); // 渲染像素封顶约 460 万（5K 屏也顺）
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
  if (typeof roomAt !== 'undefined' && roomAt >= 0) rArea = roomArea();
  offTo(true);
  const prev = overviewDist; overviewDist = L.d;
  /* 名称牌：跟着楼前沿在屏幕上的宽度走（楼大牌子大、楼小牌子小，四间并排的牌子不互相叠），不超过面板字号 */
  labelsEl.style.fontSize = clamp(L.bw / 74, 10, 10 * u * L.k) + 'px';
  if (goal.dist === HOME.dist || Math.abs(goal.dist - prev) < 0.01) { goal.dist = overviewDist; }
  else goal.dist = clamp(goal.dist * (overviewDist / prev), ...zoomRange());
  if (firstView) { Object.assign(cam, goal); cam.dist = goal.dist * 1.12; firstView = false; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  dust.width = Math.round(W * dpr); dust.height = Math.round(H * dpr); dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  needsFrame = true;
  if (typeof roomAt !== 'undefined' && roomAt >= 0) Object.assign(goal, roomHome(roomAt)); // 窗口变了：房间重新摆满
}
let firstView = true;

/* 鼠标：拖动转、右键 / Shift 拖动平移、滚轮缩放；按下后移动不到 5 像素才算点击 */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null, swallowClick = false, mouse = null;
function pickAt(x, y) {
  ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1); ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(pickables, false)[0]?.object.userData.pick || null;
}
window.addEventListener('pointerdown', (e) => {
  if (drag || state.desk >= 0 || !viewer.hidden || !account.hidden || (e.button !== 0 && e.button !== 2)) return;
  const onCanvas = e.target === canvas;
  if (!onCanvas && !labelsEl.contains(e.target)) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, pan: e.button === 2 || e.shiftKey, onCanvas };
  vel.az = vel.pol = 0;
});
window.addEventListener('pointermove', (e) => {
  mouse = { x: e.clientX, y: e.clientY, target: e.target };
  if (!drag || e.pointerId !== drag.id) return;
  if (e.pointerType === 'mouse' && e.buttons === 0) { drag = null; stage.classList.remove('dragging'); return; }
  const now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.t = now; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved < 5) return;
  if (!stage.classList.contains('dragging')) { stage.classList.add('dragging'); peek(-1); stopFollow(); }
  state.tour = false;
  if (drag.pan) {
    const per = (2 * goal.dist * Math.tan((camera.fov * Math.PI) / 360)) / H, f = per / Math.max(Math.cos(goal.pol), 0.35);
    goal.tx = clamp(goal.tx - Math.cos(goal.az) * dx * per - Math.sin(goal.az) * dy * f, -BW / 2, BW / 2);
    goal.tz = clamp(goal.tz + Math.sin(goal.az) * dx * per - Math.cos(goal.az) * dy * f, -BD / 2, BD / 2);
  } else {
    const daz = -dx * 0.0055, dpol = -dy * 0.004;
    goal.az += daz; goal.pol = clamp(goal.pol + dpol, POL_MIN, POL_MAX);
    vel.az = vel.az * 0.5 + (daz / dt) * 0.5; vel.pol = vel.pol * 0.5 + (dpol / dt) * 0.5;
  }
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag, wasClick = d.moved < 5; drag = null; stage.classList.remove('dragging');
  if (!wasClick) {
    if (performance.now() - d.t > 90 || d.pan) vel.az = vel.pol = 0; // 停住再松手：不滑
    vel.az = clamp(vel.az, -6, 6); vel.pol = clamp(vel.pol, -3, 3);
    swallowClick = true; setTimeout(() => { swallowClick = false; }, 60);
    return;
  }
  vel.az = vel.pol = 0;
  if (e.type === 'pointercancel' || !d.onCanvas || d.pan) return;
  if (pplClick(e.clientX, e.clientY)) return; // 点到跑腿的人：看他手上的任务卡
  const data = pickAt(e.clientX, e.clientY);
  if (roomAt >= 0) { if (data?.station !== undefined && data.station !== roomAt) openRoom(data.station); return; } // 房间里：点别的房间就走过去，点空白不动
  if (!data) { if (state.focus >= 0 || state.group || state.tour) setGroup(null); return; } // 点空白：回到公司全景
  if (data.station !== undefined) return choose(data.station);
  const place = PLACES.find((p) => p.key === data.place);
  if (place?.blank) window.open(place.href, '_blank', 'noopener'); else if (place?.href) window.location.assign(place.href);
}
window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
window.addEventListener('click', (e) => { if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('dblclick', (e) => { stopFollow(); if (roomAt >= 0) { Object.assign(goal, roomHome(roomAt)); return; } if (pickAt(e.clientX, e.clientY)?.station !== undefined) return; setGroup(null); resetCam(); });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault(); state.tour = false;
  const dy = clamp(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), -300, 300);
  zoomStep(Math.exp(dy * (e.ctrlKey ? 0.01 : 0.0012)));
}, { passive: false });
$('#btn-home').addEventListener('click', () => { stopFollow(); setGroup(null); resetCam(); });

applyView = function () {
  const f = state.focus;
  STATIONS.forEach((s, i) => {
    s.dim = f >= 0 ? i !== f : !!state.group && s.group !== state.group;
    s.tag?.classList.toggle('faded', s.dim);
  });
};

/* 漂浮的光尘（屏幕上的一层） */
const dctx = dust.getContext('2d');
const motes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.6, v: 0.004 + Math.random() * 0.012, a: 0.15 + Math.random() * 0.4, c: pick(['#f5c451', '#ffa53a', '#4fe3d0', '#b08cff', '#8fd3ff', '#ff8ad8']), ph: Math.random() * 6 }));

/* 每帧 */
const place2d = (node, pos, dx = '-50%', dy = '-100%') => {
  tmp.copy(pos).project(camera);
  if (tmp.z >= 1) { node.classList.add('gone'); return; }
  node.classList.remove('gone');
  const px = (tmp.x * 0.5 + 0.5) * W, py = (-tmp.y * 0.5 + 0.5) * H;
  node._px = px; node._py = py; if (node._dxs !== dx) { node._dxs = dx; node._dx = parseFloat(dx) / 100; } if (node._dys !== dy) { node._dys = dy; node._dy = parseFloat(dy) / 100; }
  node.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(${dx},${dy})`;
};
/* 名牌优先（2026-12-18）：头顶气泡不压任何房间名牌，气泡之间也不叠。压到了就往上 / 往旁边让开（平滑移过去），
   附近都没空位就暂时淡到很透明；名牌挪开了气泡自己回原位。只用缓存的位置和元素尺寸算矩形，不读 getBoundingClientRect。 */
const YIELD_C = (() => { const c = []; for (const oy of [0, -0.8, -1.6, -2.4, -3.2, 0.9, 1.8]) for (const ox of [0, -0.4, 0.4, -0.8, 0.8, -1.2, 1.2]) c.push([ox, oy, Math.abs(ox) * 3.2 + (oy < 0 ? -oy : oy * 1.8)]); return c.sort((a, b) => a[2] - b[2]); })();
const sizeOf = (n) => { const key = n.textContent + '|' + n.className.replace(/\b(on|yield|gone|faded)\b/g, '') + '|' + labelsEl.style.fontSize + '|' + W; if (n._sk !== key) { n._sk = key; n._sw = n.offsetWidth; n._sh = n.offsetHeight; } return n._sw; }; /* 尺寸按文字 / 样式 / 字号缓存，不每帧量 */
function avoidTags(dt, snap) {
  const R = [], hit = (x0, y0, x1, y1) => { for (const q of R) if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) return true; return false; };
  const addTag = (n) => { if (!n || n._px == null || n.classList.contains('gone') || n.hidden) return; const w = sizeOf(n), h = n._sh; if (!w) return; const x = n._px + n._dx * w, y = n._py + n._dy * h; R.push([x - 6, y - 5, x + w + 6, y + h + 5]); };
  STATIONS.forEach((s) => addTag(s.tag)); PLACES.forEach((p) => addTag(p.tag));
  const list = []; for (const b of SAYS) if (b.at) list.push([b, 3 + (b.pri || 0)]); for (const b of bubbles) if (b.at) list.push([b, 1]);
  list.sort((a, b) => b[1] - a[1] || (b[0].until - a[0].until));
  const k = snap ? 1 : 1 - Math.exp(-dt * 9);
  for (const [b] of list) {
    const n = b.el; if (n._px == null || n.classList.contains('gone')) continue;
    const on = n.classList.contains('on'), w = sizeOf(n), h = n._sh; if (!w) continue;
    const x0 = n._px + n._dx * w, y0 = n._py + n._dy * h;
    if (on || b._at !== b.at) { let tg = null; for (const c of YIELD_C) { const ox = c[0] * w, oy = c[1] * h; if (!hit(x0 + ox - 3, y0 + oy - 3, x0 + ox + w + 3, y0 + oy + h + 3)) { tg = [ox, oy]; break; } } b.tx = tg ? tg[0] : 0; b.ty = tg ? tg[1] : 0; b.fade = !tg; }
    if (b._at !== b.at) { b._at = b.at; b.ox = b.tx; b.oy = b.ty; } /* 新冒出来的直接出在空位上 */
    b.ox += (b.tx - b.ox) * k; b.oy += (b.ty - b.oy) * k;
    n.classList.toggle('yield', !!b.fade);
    if (b.ox || b.oy) n.style.transform = `translate(${(n._px + b.ox).toFixed(1)}px,${(n._py + b.oy).toFixed(1)}px) translate(${n._dxs},${n._dys})`;
    if (on && !b.fade) R.push([x0 + b.tx, y0 + b.ty, x0 + b.tx + w, y0 + b.ty + h]);
  }
}
window.__sayAt = (no, text = '收账单 · AI自动化独立站', y = 0, c = '#7fd4ff', dur = 30) => { const a = STATIONS[SI(no)].anchor3; say([a.x, a.y + y, a.z], text, c, dur, 1); }; /* 截图核对用：把一句话放到某间名牌位置 */
{ const q = new URLSearchParams(location.search).get('sayat'); if (q) setTimeout(() => window.__sayAt(q), 2500); } /* ?sayat=06：开页 2.5 秒后把一句话放到这间名牌上（截图核对气泡让名牌） */
const YMS = { n: 0, sum: 0, max: 0 }; window.__yieldMs = () => ({ avg: +(YMS.sum / Math.max(1, YMS.n)).toFixed(3), max: +YMS.max.toFixed(2), frames: YMS.n });
window.__yield = () => [...SAYS, ...bubbles].filter((b) => b.at && b.el.classList.contains('on')).map((b) => [b.el.textContent, Math.round(b.tx || 0), Math.round(b.ty || 0), !!b.fade]);
let hoverAt = -1;
let last = performance.now(), t = 0, nextBubble = 1.5;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)) || 0; last = now; // 打开时先跑了一会儿动线，第一帧的时间可能比 last 早
  if (document.hidden) return;
  t += dt;
  if (state.tour) { tourAt += dt; goal.az += dt * 0.06; if (tourAt > 6) { tourAt = 0; choose((state.focus + 1) % STATIONS.length, true); } }
  if (!drag && (Math.abs(vel.az) > 0.01 || Math.abs(vel.pol) > 0.01)) { // 松手后的惯性
    goal.az += vel.az * dt; goal.pol = clamp(goal.pol + vel.pol * dt, POL_MIN, POL_MAX);
    const f = Math.exp(-dt * 3.2); vel.az *= f; vel.pol *= f;
  }
  const k = 1 - Math.exp(-dt * 7);
  for (const key of ['tx', 'tz', 'az', 'pol', 'dist']) cam[key] += (goal[key] - cam[key]) * k;
  stepClip(k * 0.8);
  if (Math.abs(off.gx - off.x) + Math.abs(off.gy - off.y) > 0.3) { off.x += (off.gx - off.x) * k; off.y += (off.gy - off.y) * k; centerCam(camera, off.x, off.y); }
  setCam(camera, cam);
  // 悬停：鼠标下面是哪一间
  if (mouse && !drag && roomAt < 0) {
    const over = mouse.target === canvas ? pickAt(mouse.x, mouse.y) : null, i = over?.station ?? -1;
    canvas.style.cursor = over ? 'pointer' : '';
    if (i !== hoverAt) { hoverAt = i; if (!mouse.target.closest?.('.tag')) peek(i); }
    else if (i >= 0 && peekAt === i && !peekEl.hidden) peek(i);
  }
  // 房间光晕、霓虹：悬停 / 选中变亮，派单到达时闪一下，其余时候慢慢呼吸
  STATIONS.forEach((s, i) => {
    if (!s.geo) return;
    const hot = i === hoverAt || i === peekAt || i === state.focus;
    s.ping = Math.max(0, (s.ping || 0) - dt * 1.2);
    const breathe = 0.06 + 0.03 * Math.sin(t * 0.9 + i * 1.7);
    s.geo.glow.material.opacity = s.dim ? 0 : Math.max(hot ? 0.32 : breathe, s.ping * 0.45);
    s.hot = hot;
  });
  // 墙顶霓虹光晕：悬停 / 选中的那间变亮，派单到达时闪一下（船长室 08、06 合用一圈）
  for (const s of STATIONS) if (s.glowM) s.glowM.opacity = 0.32;
  for (const s of STATIONS) if (s.glowM && (s.hot || s.ping > 0.05)) s.glowM.opacity = Math.max(s.glowM.opacity, s.hot ? 0.85 : 0.32 + s.ping * 0.5);
  for (const s of STATIONS) if (s.glowM && s.dim && !STATIONS.some((o) => o.glowM === s.glowM && o.hot)) s.glowM.opacity = 0.1;
  for (const f of animated) f(t);
  if (DL.g) { for (const f of DL.anim) f(t); DL.dirty = false; } // 房间近景细节层
  roomLife(t);
  for (const c of chars) { // 走廊里的人来回走
    if (c.wait > 0) { c.wait -= dt; c.legL.rotation.x = c.legR.rotation.x = 0; continue; }
    const [gx, gz] = c.path[c.i], dx = gx - c.g.position.x, dz = gz - c.g.position.z, d = Math.hypot(dx, dz), step = c.speed * dt;
    if (d <= step) { c.g.position.x = gx; c.g.position.z = gz; c.i = (c.i + 1) % c.path.length; if (Math.random() < 0.3) c.wait = 0.6 + Math.random() * 2.4; }
    else {
      c.g.position.x += (dx / d) * step; c.g.position.z += (dz / d) * step;
      let da = Math.atan2(dx, dz) - c.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); c.g.rotation.y += da * Math.min(1, dt * 9);
      const sw = Math.sin(t * 9 + c.phase) * 0.55; c.legL.rotation.x = sw; c.legR.rotation.x = -sw;
    }
  }
  pplStep(dt);
  stepArcs(dt);
  renderer.render(scene, camera);
  STATIONS.forEach((s) => { if (s.anchor3) place2d(s.tag, s.anchor3, s.tdx, s.tdy); });
  PLACES.forEach((p) => { if (p.anchor3) place2d(p.tag, p.anchor3); });
  for (const h of DL.hs) place2d(h.el, h.at, '-50%', '-50%');
  if (t > nextBubble) {
    nextBubble = t + 1.8 + Math.random() * 1.8;
    const free = bubbles.find((b) => t > b.until), s = pick(STATIONS);
    if (roomAt >= 0) {
      nextBubble = t + 0.9 + Math.random() * 1.2;
      const here = people.filter((p) => roomSet.has(p.room)), who = here.length ? pick(here) : null, rs = STATIONS[roomAt];
      if (free && who) { free.at = new THREE.Vector3(who.x, who.top + 0.25, who.z); free.el.textContent = pick([...rs.inside, ...onHand(rs).map((x) => x.name), ...(WORK[rs.no] || []), ...PHRASES]); free.until = t + 2.8; free.el.classList.add('on'); }
    } else if (free) { nextBubble = t + 0.6 + Math.random() * 0.9; const who = pick(people.filter((p) => p.room >= 0)); if (who) { const ws = STATIONS[who.room]; free.at = new THREE.Vector3(who.x, who.top + 0.25, who.z); free.el.textContent = pick([...(WORK[ws.no] || []), ...PHRASES.slice(0, 4)]); free.until = t + 2.8; free.el.classList.add('on'); } }
  }
  for (const b of bubbles) { if (!b.at) continue; if (t > b.until - 0.4) b.el.classList.remove('on'); place2d(b.el, b.at, '-50%', '-120%'); }
  pplPost();
  { const t0 = performance.now(); avoidTags(dt, document.body.classList.contains('still')); const ms = performance.now() - t0; YMS.n++; YMS.sum += ms; if (ms > YMS.max) YMS.max = ms; }
  dctx.clearRect(0, 0, W, H);
  for (const m of motes) {
    m.y -= m.v * dt; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
    dctx.globalAlpha = m.a * (0.6 + 0.4 * Math.sin(t * 1.3 + m.ph)); dctx.fillStyle = m.c;
    dctx.beginPath(); dctx.arc(m.x * W + Math.sin(t * 0.4 + m.ph) * 14, m.y * H, m.r, 0, 6.283); dctx.fill();
  }
  dctx.globalAlpha = 1;
}

/* ------------------------------- 进房间：镜头飞进这间三维房间 ------------------------------- */
/* 点房间：镜头飞进这一间（就是总部里那间真的三维房间），里面的人在干活：坐着的敲键盘、点头，站着的转头，
 * 墙上屏幕一明一暗，头顶冒出这个岗位正在做的事。右边叠进度、谁来做、手上的活、派活、进岗位页。
 * 房间里也能拖动转视角、滚轮缩放；点别的房间直接走过去；双击回这间的初始角度；“← 返回总部”或 Esc 回到进来前的镜头。 */
const rv = $('#roomview');
let roomAt = -1, roomBack = null, roomSet = new Set();
const WORK = HQ ? HQ.work : {
  '15': ['目标市场需求在涨', '对比三个市场', '查各国进口量', '出调研报告'], '03': ['候选池 18 款', '八环节打分', '这款 86 分通过', '利润不够，淘汰', '算一下利润'],
  '04': ['A / B 两版出好了', '白底主图过了', '生成 5 秒视频', '混剪成片完成', '换个场景再出一张'], '05': ['ROI 拉上来了', '预算挪到这组', '看投放数据', '素材 A 跑赢'],
  '12': ['这个话题在涨', '拆了三个达人号', '评论里的买家原话', '找到合适的达人', '爆款结构拆完'], '08': ['存进知识库', '连上选品笔记', '图谱多了 3 个节点', '卡片索引更新'], '06': ['派给素材大师', '诉求挖清楚了', '分给三个岗位'],
  '10': ['新消息 · TikTok', 'AI 已自动回复', '这条转人工', '三个渠道都回了', '买家问物流'], '07': ['美元回款到了', '换成人民币', '对账完成', '这月成本'], '11': ['首页改好了', '上架 12 款', 'SEO 标题优化'],
};
const pairOf = (i) => [i]; // 08 知识库和 06 总入口隔开后，各进各的（2026-12-17）
function fitRoom(g, p) { // 这间房（连墙上的屏幕）刚好放进左边标题和右边面板中间
  const a = rArea || roomArea(), L = a.l, R = a.r, T = a.t, B = a.b; setOff(probe, a);
  const pts = [[g.x0, 0, g.z0], [g.x1, 0, g.z0], [g.x1, 0, g.z1], [g.x0, 0, g.z1], [g.x0, 3.2, g.z0], [g.x1, 3.2, g.z0]];
  let lo = 3, hi = 200;
  for (let k = 0; k < 22; k++) {
    const mid = (lo + hi) / 2; setCam(probe, { ...p, dist: mid });
    const ok = pts.every(([x, y, z]) => { tmp.set(x, y, z).project(probe); const px = (tmp.x * 0.5 + 0.5) * W, py = (-tmp.y * 0.5 + 0.5) * H; return tmp.z < 1 && px >= L && px <= R && py >= T && py <= B; });
    if (ok) hi = mid; else lo = mid;
  }
  return hi;
}
/* 进房间时只留这一间：四面裁切，房间外的东西都切掉，像一个单独摆出来的房间模型；进出时裁切框跟着镜头一起收放 */
const FULL = { x0: -BW / 2 - 3, x1: BW / 2 + 3, z0: -BD / 2 - 3, z1: BD / 2 + 3 };
const clipCur = { ...FULL }, clipGoal = { ...FULL };
const clipPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
function roomBox(i, m = 0) { // 贴着房间边裁：相邻房间（如 04 和 05 只隔 2 像素）的墙不会露进来
  const gs = pairOf(i).map((k) => STATIONS[k].geo);
  return { x0: Math.min(...gs.map((g) => g.x0)) - m, x1: Math.max(...gs.map((g) => g.x1)) + m, z0: Math.min(...gs.map((g) => g.z0)) - m, z1: Math.max(...gs.map((g) => g.z1)) + m };
}
function stepClip(k) {
  let d = 0;
  for (const key of ['x0', 'x1', 'z0', 'z1']) { clipCur[key] += (clipGoal[key] - clipCur[key]) * k; d += Math.abs(clipGoal[key] - clipCur[key]); }
  if (roomAt < 0 && d < 0.05) { if (renderer.clippingPlanes.length) { renderer.clippingPlanes = []; under.visible = true; } return; }
  under.visible = false; // 楼下的金色光晕在房间里会露出来
  clipPlanes[0].constant = -clipCur.x0; clipPlanes[1].constant = clipCur.x1; clipPlanes[2].constant = -clipCur.z0; clipPlanes[3].constant = clipCur.z1;
  if (!renderer.clippingPlanes.length) renderer.clippingPlanes = clipPlanes;
}
const ROOM_AZ = { '03': -0.22, '04': -0.2, '10': -0.38, '12': -0.28 }; // 右墙上有招牌屏幕的房间，镜头往左偏一点，屏幕不至于侧成一条线
function roomHome(i) {
  const g = roomBox(i, 0), az = Math.round(cam.az / (2 * Math.PI)) * 2 * Math.PI; // 船长室 08、06 当一整间
  g.cx = (g.x0 + g.x1) / 2; g.cz = (g.z0 + g.z1) / 2;
  const p = { tx: g.cx, tz: g.cz + 0.4, az: az + (ROOM_AZ[STATIONS[i].no] || 0), pol: 0.94, dist: 30 };
  p.dist = roomFit = fitRoom(g, p) * 0.9; // 比刚好放下再近一点：像走进了房间
  return p;
}
/* 房间里的人动起来（只动这一间，合批的实例逐个改矩阵） */
const QA = new THREE.Quaternion(), EA = new THREE.Euler(), VA = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
let lifeOn = new Set();
const SCL = new THREE.Vector3();
function setPart(pt, dy, dyaw, rx) { instMeshes[pt.name].setMatrixAt(pt.k, M4.compose(VA.set(pt.x, pt.y + dy, pt.z), QA.setFromEuler(EA.set(rx, pt.yaw + dyaw, 0, 'YXZ')), SCL.setScalar(pt.s || 1))); }
let lifeTick = 0;
function roomLife(t) {
  const touched = new Set(), all = !roomSet.size;
  if (all && (lifeTick = (lifeTick + 1) % 2)) return; // 全景：隔一帧更新一次，省一点
  for (const p of people) {
    const on = all || roomSet.has(p.room), was = lifeOn.has(p);
    if (!on && !was) continue;
    for (const pt of p.parts) {
      touched.add(pt.name);
      if (!on) { setPart(pt, 0, 0, 0); continue; }
      const a = t + p.ph;
      const bob = p.master ? 0 : p.seated ? Math.abs(Math.sin(a * 7)) * 0.02 : Math.sin(a * 1.6) * 0.02, sway = p.master || p.seated ? 0 : Math.sin(a * 0.6) * 0.18;
      if (!pt.h) setPart(pt, bob, sway, p.seated ? 0.03 : 0);
      else setPart(pt, bob, Math.sin(a * 0.8) * (p.master ? 0.35 : 0.5) + sway, p.seated ? 0.12 + Math.sin(a * 2.3) * 0.08 : Math.sin(a * 1.1) * 0.05);
    }
    if (on) lifeOn.add(p); else lifeOn.delete(p);
  }
  for (const n of touched) instMeshes[n].instanceMatrix.needsUpdate = true;
  roomScreens.forEach((sc, k) => {
    const on = roomSet.has(sc.room), f = on ? 0.88 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.2 + k * 1.7)) + (Math.sin(t * 17 + k) > 0.97 ? 0.12 : 0) : 1;
    sc.m.color.setScalar(sc.base * f); sc.g.opacity = on ? 0.22 + 0.14 * Math.sin(t * 2.2 + k * 1.7) : 0.22;
  });
}
/* ===== 房间右侧的“数字员工”卡（2026-12-17 用户：“点进去之后在右边有一个卡片介绍这个「数字员工」是极好的创意！现在我要你继续优化”）=====
 * 名字统一成“船长XX大师”（和 Cap-skill 一致；06 总入口还没有大师名，照旧叫 Cap-Skill 总入口），房间名做小字副标题。
 * 能做的事、试试这样派活：按这位大师在 Cap-skill 里的真实功能写；点一下直接打开派活框并填好任务名。
 * 提醒：价格只写“船长接口：XX 美元”，只有 04 出图和混剪是实测过的价格和时间，其余写 0（用本机 Claude 额度）和“没测过”。
 * 状态灯、进度、上下游里走的卡、最近交付：都读动线的实际状态（RUNNERS / MASTERS / ORDERS / ROOMLOG），没有就写“暂无数据”。 */
function roomState(no) { // 和动线状态机同步：有人等老板批 → 等你批准；这间的跑腿捧着卡在路上 → 正在送卡；否则在岗干活
  if (!PPL) return 'work';
  if (MASTERS[no]?.wait || RUNNERS.some((a) => a.no === no && a.wait)) return 'wait';
  if (RUNNERS.some((a) => a.card && (a.no === no || a.at === 'in:' + no) && a.busy)) return 'carry';
  return 'work';
}
function roomNow(no) { // 正在做哪件、第几步：主线上的单子，当前这一步在这间（或正送过来）
  if (HQ) { for (const o of ORDERS) { const a = HQ.stepAt[o.k]; if (a && a.no === no && a.here) return { o, l: STEPS[o.k], here: true }; } for (const o of ORDERS) { const a = HQ.stepAt[o.k]; if (a && a.no === no) return { o, l: STEPS[o.k], here: false }; } return null; }
  const lab = (o) => (STEPS[o.k] || '').replace('送到总入口', '送到 06 总入口').replace('派给海关大师', '06 派给海关大师');
  for (const o of ORDERS) { const l = lab(o); if (l.startsWith(no + ' ')) return { o, l: STEPS[o.k], here: true }; }
  for (const o of ORDERS) { const l = lab(o); if (l.startsWith('送到 ' + no)) return { o, l: STEPS[o.k], here: false }; }
  return null;
}
function renderRoom() {
  if (roomAt < 0) return;
  const s = STATIONS[roomAt], who = staffOf(s), list = onHand(s), C = RCARD[s.no] || {}, first = rv.dataset.no !== s.no;
  rv.style.setProperty('--c', s.c);
  if (first) {
    rv.dataset.no = s.no;
    const box = $('#rv-facebox'), face = $('#rv-face'), fsrc = HQ ? HQ.face[s.no] : `assets/masters/master-${s.no}.png?v=m1`;
    box.classList.remove('in'); void box.offsetWidth; face.onload = () => box.classList.add('in'); face.src = fsrc; if (face.complete) box.classList.add('in');
    $('#rv-no').textContent = s.dn || s.no; $('#rv-name').textContent = s.name; $('#rv-group').textContent = s.group; $('#rv-sum').textContent = s.sum;
    $('#rv-mname').textContent = masterOf(s.no); $('#rv-mini-name').textContent = masterOf(s.no);
    $('#rv-sub').textContent = masterOf(s.no) === s.name ? `${s.dn || s.no} · ${s.group}` : `${s.dn || s.no} · ${s.name} · ${s.group}`;
    $('#rv-intro').innerHTML = C.xx ? `这是${HQ ? esc(HQ.owner) : '船长'}的【<b>${esc(C.xx)}</b>】智能体，它的作用是${esc(C.act)}。` : esc(s.sum);
    $('#rv-can').innerHTML = (C.can || s.inside.map((x) => ['·', x, x])).map(([ic, t, task]) => `<button type="button" data-task="${esc(task)}"><i>${esc(ic)}</i>${esc(t)}</button>`).join('');
    $('#rv-try').innerHTML = (C.tryit || []).map((t) => `<button type="button" data-task="${esc(t)}">${esc(t)}<b>→</b></button>`).join('') || '<p class="none">暂无数据</p>';
    $('#rv-note').innerHTML = (C.note || ['暂无数据']).map((t) => `<li>${esc(t)}</li>`).join('');
    $('#rv-send').textContent = `派活 · 交给 ${masterOf(s.no)}`;
    const n = STATIONS.length, pv = STATIONS[(roomAt - 1 + n) % n], nx = STATIONS[(roomAt + 1) % n];
    $('#rv-prev span').textContent = masterOf(pv.no); $('#rv-next span').textContent = masterOf(nx.no);
    const F = RFLOW[s.no] || [[], []], chip = (k) => (k === '前台' ? '<span class="ch" style="--k:#ffc87a">前台老板</span>' : `<span class="ch" style="--k:${SN(k)?.c || '#fff'}">${esc(SN(k)?.dn || k)} ${esc(masterOf(k).replace(/^船长|大师$/g, ''))}</span>`);
    $('#rv-flow').innerHTML = `<div class="col">${F[0].map(chip).join('') || '<span class="ch dim">自己找活</span>'}</div><div class="trk" data-d="in"><i></i></div><div class="col me"><span class="ch" style="--k:${s.c}">${esc(C.xx || s.name)}</span>${RAPPROVE[s.no] ? `<em>${RAPPROVE[s.no]} · 老板批</em>` : ''}</div><div class="trk" data-d="out"><i></i></div><div class="col">${F[1].map(chip).join('') || '<span class="ch dim">存档</span>'}</div>`;
  }
  // 状态灯
  const st = roomState(s.no); $('#rv-lamps').querySelectorAll('span').forEach((x) => x.classList.toggle('on', x.dataset.s === st));
  // 进度：最近这段时间这间过手几件、正在做哪件
  const L = ROOMLOG[s.no] || [], mins = Math.max(1, Math.ceil(simT / 60)), n = new Set(L.map((x, i) => x.o ?? 'e' + i)).size;
  $('#rv-done').textContent = PPL ? (L.length ? `近 ${mins} 分钟 ${n} 件` : '暂无数据') : '暂无数据';
  const now = PPL ? roomNow(s.no) : null;
  $('#rv-now').innerHTML = now ? `${now.here ? '正在做' : '正送过来'}：<b>${esc(now.o.p)}</b> · ${esc(now.l)}<small>第 ${Math.min(now.o.k + 1, STEPS.length)}/${STEPS.length} 步</small>` : (who.human ? `真人 · ${esc(who.name)}` : '正在做：暂无数据');
  $('#rv-bar').style.setProperty('--p', now ? Math.round(((now.o.k + 1) / STEPS.length) * 100) + '%' : '0%');
  // 上下游：有卡正送进来 / 送出去时，轨道上有一张卡在走
  const inc = PPL && RUNNERS.some((a) => a.card && a.busy && a.at === 'in:' + s.no && a.no !== s.no), out = PPL && RUNNERS.some((a) => a.card && a.busy && a.no === s.no && a.at !== 'in:' + s.no && !String(a.at).startsWith('h:' + s.no));
  $('#rv-flow').querySelectorAll('.trk').forEach((t) => t.classList.toggle('go', t.dataset.d === 'in' ? inc : out));
  // 最近交付：04 用今天真实出的图；其余是动线里这间刚做完的事
  const rc = $('#rv-recent');
  if (HQ ? HQ.recent(s.no).length : false) { if (first) rc.innerHTML = `<div class="th">${(HQ ? HQ.recent(s.no) : RECENT_IMG.map((k) => `assets/close/${k}.jpg`)).map((u) => `<button type="button" data-img="${esc(u)}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>`; }
  else { const h = L.length ? L.slice(0, 3).map((x) => `<button type="button" class="ln" data-enter="1">${esc(x.text)}<small>${Math.max(0, Math.round(simT - x.t))} 秒前</small></button>`).join('') : '<p class="none">暂无数据</p>'; if (rc.innerHTML !== h) rc.innerHTML = h; } /* 没变就不重写，鼠标悬停和点击不被打断 */
  // 手上的活（派活面板派来的，登录后台时是后台的任务）
  $('#rv-count').textContent = list.length;
  $('#rv-tasks').innerHTML = list.length ? list.slice(0, 3).map((x) => `<li>${x.urgent ? '<b>加急</b> ' : ''}${esc(x.name)}<small>${esc(x.steps[x.at].label)} · 第 ${x.at + 1}/${x.steps.length} 步</small></li>`).join('') : '<li class="none">还没有活，点上面一件事或“派活”交给它。</li>';
}
function dispatchTo(i, task) { if (i < 0) return; openDesk(i); if (task) { mName.value = task; } mName.focus(); }
$('#rv-panel').addEventListener('click', (e) => {
  const t = e.target.closest('[data-task],[data-img],[data-enter]'); if (!t) return;
  if (t.dataset.task) dispatchTo(roomAt, t.dataset.task);
  else if (t.dataset.img) { const lb = $('#rv-lb'); lb.querySelector('img').src = t.dataset.img; lb.querySelector('p').textContent = HQ ? '成品图（点任意处关闭）' : '今天出的成品图（点任意处关闭）· 原图在 04 岗位页的成品墙'; lb.hidden = false; }
  else if (t.dataset.enter) enter(roomAt);
});
$('#rv-lb').addEventListener('click', () => { $('#rv-lb').hidden = true; });
$('#rv-mini').addEventListener('click', () => { const p = $('#rv-panel'); p.classList.toggle('mini'); $('#rv-mini b').textContent = p.classList.contains('mini') ? '展开' : '收起'; });
$('#rv-prev').addEventListener('click', () => { const n = STATIONS.length; openRoom((roomAt - 1 + n) % n); });
$('#rv-next').addEventListener('click', () => { const n = STATIONS.length; openRoom((roomAt + 1) % n); });

/* ===== 房间近景：拖动轻微 3D 倾斜 + 滚轮缩放 + 可点的热区 + 叠在图上的轻动态 =====
   坐标都按房间图缩成 1000×558 的像素写（和 assets/room-XX.jpg 同比例）。
   hs 热区：n 名称、t 这块在做什么（对应大师在 Cap-skill 里的真实功能）、task 点“交给它做”时预填的任务名、p 一个或几个多边形
   scan 屏幕扫光、neon 霓虹灯条呼吸、glow 呼吸光团 [x,y,r]、dots 闪烁小点、float 慢慢飘的消息气泡 [x,y,色]、fly 飞向屏幕的气泡 [x0,y0,x1,y1,色]、heads 小人头顶（冒工作气泡） */
const NEON2 = (a, b, c) => [[a, b], [500, c], [1000 - a, b]];
const PIC = {
  '04': {
    hs: [
      { n: '商品展台', t: '商品放上展台，按描述和场景出白底主图、带货场景图。', task: '出一组白底主图和场景图', p: [[437, 300, 470, 255, 530, 255, 563, 300, 563, 345, 500, 368, 437, 345]] },
      { n: 'A / B 对比屏', t: '同一件商品用两个模型各出一版，并排对比，挑效果好的那张。', task: '两个模型各出一版做 A/B 对比', p: [[333, 140, 476, 84, 477, 186, 338, 240], [518, 78, 660, 135, 657, 243, 518, 183]] },
      { n: '竖屏成片墙', t: '把商品图做成 5 秒 AI 视频，9:16 竖屏，直接能发。', task: '用商品图生成 5 秒竖屏视频', p: [[677, 130, 775, 155, 773, 370, 677, 345]] },
      { n: '剪辑台', t: '把几段素材剪成带中文字幕的带货成片。', task: '剪一条带字幕的带货成片', p: [[240, 325, 302, 262, 460, 300, 485, 400, 420, 455, 240, 365]] },
    ],
    scan: [[333, 140, 476, 84, 477, 186, 338, 240], [518, 78, 660, 135, 657, 243, 518, 183], [677, 130, 775, 155, 773, 370, 677, 345], [302, 265, 360, 275, 430, 300, 430, 335, 302, 300]],
    neon: [[[218, 157], [500, 35]], [[520, 77], [780, 157]]], glow: [[500, 318, 70]], dots: [[500, 262], [470, 300], [530, 300]],
    heads: [[578, 288], [683, 316], [340, 344]],
  },
  '10': {
    hs: [
      { n: '收件台大屏', t: 'TikTok、独立站、邮件等渠道的买家消息，收进同一个收件台。', task: '把各渠道买家消息接进收件台', p: [[527, 60, 800, 165, 797, 300, 528, 205]] },
      { n: '飞进来的消息', t: '新消息进来先分好类，常见问题由 AI 自动回复。', task: '整理常见问题，配好 AI 自动回复', p: [[440, 175, 615, 165, 628, 272, 450, 278]] },
      { n: '客服工位', t: 'AI 答不了的转给真人客服，接着处理到底。', task: '设置转人工的规则和客服分组', p: [[270, 320, 330, 284, 680, 284, 750, 320, 700, 420, 500, 450, 300, 400]] },
      { n: '角落地球', t: '各国买家都在这里接待，按渠道和团队分派。', task: '按地区和渠道给客服团队分派消息', p: [[375, 190, 410, 170, 445, 190, 445, 225, 410, 255, 375, 225]] },
    ],
    scan: [[527, 60, 800, 165, 797, 300, 528, 205], [322, 240, 385, 255, 385, 300, 322, 285], [420, 282, 480, 295, 480, 345, 420, 330], [528, 300, 590, 285, 590, 330, 528, 350], [625, 255, 690, 240, 690, 285, 625, 300]],
    neon: [[[155, 178], [500, 25]], [[500, 25], [845, 178]]], glow: [[410, 205, 46]], dots: [[395, 190], [425, 200], [405, 222]],
    float: [[468, 192, '#b08cff'], [520, 190, '#ff6b8a'], [563, 205, '#4fe3d0'], [456, 226, '#5fe07a'], [515, 230, '#ffb347'], [543, 256, '#5fa8ff'], [476, 262, '#ff6b8a'], [602, 228, '#ff8a5c']],
    fly: [[470, 240, 600, 120, '#5fe07a'], [520, 255, 650, 160, '#ffb347'], [560, 230, 700, 200, '#5fa8ff']],
    heads: [[297, 290], [390, 328], [612, 336], [713, 288]],
  },
  '03': {
    hs: [
      { n: '候选商品卡片墙', t: '候选池里的商品一张张过，硬性条件不达标的先淘汰。', task: '建一个候选池，先做硬性淘汰', p: [[230, 178, 490, 70, 490, 240, 232, 342]] },
      { n: '八环节评分屏', t: '按需求增长、生命周期、价格利润、竞争、内容适配、供应履约等八个环节打分，满分 100。', task: '按八环节给候选商品打分', p: [[552, 92, 738, 172, 735, 285, 552, 210]] },
      { n: '样品桌', t: '算清利润，样品到了再核一遍，出小批量测试方案。', task: '做利润测算和小批量测试方案', p: [[372, 345, 525, 262, 640, 288, 470, 398]] },
    ],
    scan: [[552, 92, 738, 172, 735, 285, 552, 210], [300, 190, 358, 166, 358, 215, 300, 240], [366, 160, 425, 138, 425, 188, 366, 212]],
    neon: [[[220, 157], [500, 35]], [[500, 35], [780, 157]]], glow: [[330, 208, 30], [395, 182, 30]], dots: [],
    heads: [[400, 232], [648, 290], [540, 333]],
  },
  '12': {
    hs: [
      { n: '竖屏手机墙', t: '刷同类爆款短视频，找正在涨的趋势和内容结构。', task: '找这个品类正在涨的爆款视频', p: [[226, 172, 488, 68, 488, 250, 228, 370]] },
      { n: '趋势榜', t: '看话题和商品需求的走势，判断值不值得做。', task: '看这个商品的需求走势', p: [[585, 105, 705, 165, 703, 282, 585, 222]] },
      { n: '达人卡', t: '拆竞品和达人账号，挑合适的达人来合作。', task: '拆三个竞品达人号，挑合适的达人', p: [[712, 168, 763, 190, 760, 305, 710, 285]] },
      { n: '评论气泡', t: '挖评论区里买家的原话，找出卖点和痛点。', task: '挖评论区里买家的原话', p: [[505, 98, 612, 100, 615, 292, 500, 282]] },
    ],
    scan: [[226, 172, 488, 68, 488, 250, 228, 370], [585, 105, 705, 165, 703, 282, 585, 222], [712, 168, 763, 190, 760, 305, 710, 285]],
    neon: [[[212, 180], [500, 40]], [[500, 40], [790, 180]]], glow: [[372, 210, 34], [640, 350, 26]], dots: [[475, 155], [410, 118], [305, 300]],
    float: [[535, 120, '#7fc8ff'], [552, 160, '#7fc8ff'], [530, 190, '#7fc8ff'], [528, 262, '#7fc8ff'], [590, 268, '#7fc8ff']],
    heads: [[430, 232], [630, 293], [480, 362]],
  },
  '08': {
    hs: [
      { n: '星空知识图谱', t: '资料存进 Obsidian，连成星空知识图谱，一眼看到哪些笔记互相关联。', task: '把这批资料存进知识库并连好关系', p: [[400, 215, 440, 150, 500, 125, 565, 150, 600, 215, 560, 280, 500, 300, 440, 280]] },
      { n: '笔记卡片', t: '选品记录、爆款拆解、投流复盘整理成卡片索引，随时查得到。', task: '把复盘整理成卡片索引', p: [[412, 95, 445, 88, 445, 128, 412, 135], [334, 150, 356, 135, 357, 180, 335, 192], [583, 105, 613, 115, 613, 155, 583, 145], [633, 140, 657, 152, 657, 195, 633, 183], [380, 275, 410, 265, 410, 322, 380, 330], [593, 268, 623, 256, 623, 302, 593, 312]] },
      { n: '圆桌', t: '围绕真实任务加工资料、设计结构，先做个小样试用。', task: '围绕一个真实任务设计知识库结构', p: [[412, 355, 445, 325, 500, 315, 560, 325, 590, 355, 560, 385, 500, 395, 445, 385]] },
      { n: '书架', t: '已有的资料归档进库，按主题分好。', task: '把已有资料归档进知识库', p: [[625, 262, 715, 250, 768, 300, 765, 355, 735, 395, 625, 330]] },
    ],
    scan: [[412, 95, 445, 88, 445, 128, 412, 135], [583, 105, 613, 115, 613, 155, 583, 145], [380, 275, 410, 265, 410, 322, 380, 330], [512, 320, 556, 330, 556, 362, 512, 352]],
    neon: [[[218, 157], [500, 35]], [[500, 35], [780, 157]]], glow: [[498, 220, 60]],
    dots: [[455, 140], [533, 147], [565, 160], [410, 215], [440, 240], [532, 245], [588, 240], [550, 288], [512, 297], [465, 268], [425, 267], [572, 222], [470, 168], [520, 185]],
    heads: [[343, 284], [588, 352]],
  },
  '15': {
    hs: [
      { n: '世界地图墙', t: '看目标市场的需求、竞品和进入门槛。', task: '看三个目标市场的需求和竞品', p: [[232, 175, 655, 30, 657, 255, 240, 410]] },
      { n: '调研桌', t: '对比几个市场，出调研报告，存进知识库。', task: '对比三个市场出调研报告', p: [[370, 385, 600, 290, 695, 330, 500, 460]] },
      { n: '地球仪', t: '查各国的进口量和走势，看清盘子有多大。', task: '查这个商品在各国的进口量', p: [[505, 320, 530, 298, 555, 320, 550, 355, 528, 362, 505, 350]] },
    ],
    scan: [[232, 175, 655, 30, 657, 255, 240, 410], [605, 290, 645, 282, 645, 312, 605, 322], [442, 340, 488, 330, 488, 362, 442, 372]],
    neon: [[[232, 175], [652, 32]]], glow: [[312, 255, 22], [450, 200, 18], [530, 200, 18]], dots: [[312, 255], [450, 200], [530, 200], [580, 225], [400, 230]],
    heads: [[470, 308], [565, 278], [660, 318]],
  },
  '05': {
    hs: [
      { n: '数据主屏', t: '看广告花了多少、带来多少成交，ROI 怎么走。', task: '出今天的投放数据和 ROI', p: [[338, 112, 655, 95, 658, 250, 340, 262]] },
      { n: '两侧小屏', t: '按广告组拆开看，找出该加预算的和该止损的。', task: '找出该加预算和该止损的广告组', p: [[228, 130, 325, 125, 330, 300, 230, 320], [672, 100, 770, 105, 770, 265, 672, 262]] },
      { n: '投手工位', t: '调整 GMV Max / Smart+ 的投放，给出今天的建议。', task: '给出今天的投放调整建议', p: [[305, 300, 695, 295, 695, 410, 305, 410]] },
    ],
    scan: [[338, 112, 655, 95, 658, 250, 340, 262], [228, 130, 325, 125, 330, 300, 230, 320], [672, 100, 770, 105, 770, 265, 672, 262]],
    neon: [[[215, 128], [350, 75], [500, 52], [650, 55], [785, 72]]], glow: [], dots: [[640, 120], [545, 210], [600, 200]],
    heads: [[365, 340], [498, 345], [620, 340]],
  },
  '07': {
    hs: [
      { n: '报表墙', t: '经营体检、现金流、预算差异，一眼看清赚了多少。', task: '出这个月的经营体检和现金流', p: [[237, 184, 350, 140, 352, 222, 238, 282], [358, 132, 475, 82, 477, 165, 360, 224], [520, 82, 660, 140, 658, 232, 520, 175]] },
      { n: '保险柜', t: '海外的钱合规收回来、换成人民币。', task: '规划海外回款怎么收、怎么换汇', p: [[245, 300, 300, 278, 340, 295, 340, 370, 300, 390, 245, 365]] },
      { n: '财务桌', t: '对账月结、成本核算，一笔一笔对清。', task: '做这个月的对账月结', p: [[372, 345, 540, 255, 615, 280, 610, 320, 470, 417, 372, 370]] },
      { n: '文件柜', t: '合同、发票和凭证归档，合同先做合规初审。', task: '把合同和发票归档并做初审', p: [[655, 215, 720, 207, 775, 230, 775, 365, 720, 390, 655, 365]] },
    ],
    scan: [[237, 184, 350, 140, 352, 222, 238, 282], [358, 132, 475, 82, 477, 165, 360, 224], [520, 82, 660, 140, 658, 232, 520, 175], [535, 230, 608, 255, 608, 300, 535, 278]],
    neon: [[[215, 157], [500, 34]], [[500, 34], [785, 157]]], glow: [], dots: [],
    heads: [[440, 252], [538, 345]],
  },
  '11': {
    hs: [
      { n: '网页屏墙', t: '搭独立站的页面结构、主题和商品页。', task: '搭独立站首页和商品页', p: [[210, 157, 470, 82, 472, 195, 212, 292]] },
      { n: '地面蓝图', t: '页面先在本地出候选，预览检查过了再上线。', task: '出一版本地候选页面给我预览', p: [[360, 405, 500, 347, 645, 405, 500, 477]] },
      { n: '建站工位', t: '配广告像素，做 SEO 和 AI 搜索优化，让商品页被搜到。', task: '给商品页做 SEO 和 AI 搜索优化', p: [[215, 300, 450, 215, 525, 240, 520, 290, 300, 387, 215, 350]] },
    ],
    scan: [[210, 157, 470, 82, 472, 195, 212, 292], [508, 62, 795, 150, 795, 332, 508, 250]],
    neon: [[[190, 157], [500, 37]], [[500, 37], [805, 157]]], glow: [[500, 410, 60]], dots: [], crop: [0.17, 0, 0.07, 0.09],
    heads: [[322, 255], [485, 232]],
  },
  '06': {
    hs: [
      { n: '总入口控制台', t: '先听懂你的真实诉求，再派给对应的船长智能体。', task: '帮我判断这件事该交给哪位大师', p: [[410, 370, 500, 334, 600, 370, 590, 440, 500, 464, 410, 440]] },
      { n: '五组光带', t: '起步准备、开店选品、内容运营、流量变现、公司成长，五组智能体分头干活。', task: '按五组列出我现在能用的智能体', p: [[200, 290, 300, 190, 420, 145, 600, 145, 760, 190, 800, 250, 650, 280, 520, 330, 450, 330, 330, 300]] },
    ],
    scan: [[130, 300, 130, 165, 350, 120, 350, 260], [520, 85, 605, 95, 605, 215, 520, 205]],
    neon: [[[110, 162], [500, 34]], [[500, 34], [890, 162]]], glow: [[500, 350, 70]],
    dots: [[410, 207], [432, 200], [455, 240], [585, 210], [610, 172], [640, 200], [705, 215], [745, 240], [770, 280], [270, 245], [300, 260], [240, 285]],
    heads: [[380, 344], [600, 364]],
  },
};
const rvCam = $('#rv-cam'), rvPic = $('#rv-pic'), rvSvg = $('#rv-svg'), rvFx = $('#rv-fx'), rvCard = $('#rv-card'), rvDust = $('#rv-dust');
const pv = { z: 1, x: 0, y: 0, vx: 0, vy: 0, W: 0, H: 0, drag: null, moved: 0, raf: 0, lastT: 0 };
const SVGNS = 'http://www.w3.org/2000/svg';
const poly = (pts) => pts.reduce((s, v, k) => s + (k % 2 ? ',' : ' ') + v, '').trim();
function centroid(p) { let x = 0, y = 0; for (let k = 0; k < p.length; k += 2) { x += p[k]; y += p[k + 1]; } return [x / (p.length / 2), y / (p.length / 2)]; }
function layoutPic() { // 图按“铺满屏幕”算尺寸；11 号图按裁切范围铺满
  const vw = innerWidth, vh = innerHeight, d = PIC[STATIONS[roomAt]?.no] || {}, [l, t, r, b] = d.crop || [0, 0, 0, 0];
  const s = Math.max(vw / (1000 * (1 - l - r)), vh / (558 * (1 - t - b))), W = 1000 * s, H = 558 * s;
  const cx = (l + (1 - l - r) / 2) * W, cy = (t + (1 - t - b) / 2) * H;
  Object.assign(rvPic.style, { width: W + 'px', height: H + 'px', left: vw / 2 - cx + 'px', top: vh / 2 - cy + 'px', transformOrigin: `${cx}px ${cy}px` });
  pv.W = W * (1 - l - r); pv.H = H * (1 - t - b);
  rvDust.width = vw; rvDust.height = vh;
}
const lim = () => { const vw = innerWidth, vh = innerHeight, base = 1.05; return [Math.max(vw * 0.05, (pv.W * base * pv.z - vw) / 2), Math.max(vh * 0.05, (pv.H * base * pv.z - vh) / 2)]; };
function applyPic() {
  const [lx, ly] = lim(), ry = Math.max(-12, Math.min(12, (pv.x / lx) * 10)), rx = Math.max(-7, Math.min(7, -(pv.y / ly) * 6));
  rvPic.style.transform = `translate3d(${pv.x.toFixed(1)}px,${pv.y.toFixed(1)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(1.05 * pv.z).toFixed(4)})`;
}
function picStep(now) { // 惯性 + 越界回弹 + 尘埃
  pv.raf = requestAnimationFrame(picStep);
  const dt = Math.min(0.05, (now - (pv.lastT || now)) / 1000); pv.lastT = now;
  if (!pv.drag) {
    const [lx, ly] = lim();
    pv.x += pv.vx * dt; pv.y += pv.vy * dt; const f = Math.exp(-dt * 5); pv.vx *= f; pv.vy *= f;
    const over = (v, L) => (v > L ? v - L : v < -L ? v + L : 0), ox = over(pv.x, lx), oy = over(pv.y, ly), k = 1 - Math.exp(-dt * 10);
    if (ox) { pv.x -= ox * k; pv.vx *= 0.8; } if (oy) { pv.y -= oy * k; pv.vy *= 0.8; }
  }
  applyPic(); pvDust(dt);
}
const pvMotes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.6, v: 0.006 + Math.random() * 0.014, ph: Math.random() * 6.28 }));
function pvDust(dt) {
  const g = rvDust.getContext('2d'), w = rvDust.width, h = rvDust.height, c = STATIONS[roomAt]?.c || '#ffffff', tt = performance.now() / 1000;
  g.clearRect(0, 0, w, h); g.fillStyle = c; g.globalCompositeOperation = 'lighter';
  for (const m of pvMotes) {
    m.y -= m.v * dt; m.x += Math.sin(tt * 0.3 + m.ph) * 0.0006; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
    g.globalAlpha = 0.16 + 0.14 * Math.sin(tt * 1.3 + m.ph); g.beginPath(); g.arc(m.x * w, m.y * h, m.r, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
let sayTimer = 0;
function buildPic(no) { // 按房间号画热区和动态
  const d = PIC[no] || { hs: [] }, s = STATIONS[roomAt], c = s.c;
  rv.style.setProperty('--rc', c); hideCard();
  let h = `<defs><linearGradient id="rv-scan" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="rv-glow"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
    <filter id="rv-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
    <filter id="rv-hsglow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g class="fx">`;
  (d.scan || []).forEach((p, k) => {
    const xs = p.filter((_, j) => !(j % 2)), x0 = Math.min(...xs), x1 = Math.max(...xs), ys = p.filter((_, j) => j % 2), y0 = Math.min(...ys), y1 = Math.max(...ys), bw = (x1 - x0) * 0.35, dur = 3.2 + (k % 3) * 0.9;
    h += `<clipPath id="rv-c${k}"><polygon points="${poly(p)}"/></clipPath><rect clip-path="url(#rv-c${k})" class="scan" y="${y0}" height="${y1 - y0}" width="${bw}" fill="url(#rv-scan)"><animate attributeName="x" values="${x0 - bw};${x1}" dur="${dur}s" begin="${(k * 0.7).toFixed(1)}s" repeatCount="indefinite"/></rect>`;
  });
  (d.neon || []).forEach((l, k) => { h += `<polyline class="neon" style="animation-delay:${k * 1.3}s" points="${l.map((q) => q.join(',')).join(' ')}" stroke="${c}" filter="url(#rv-blur)"/>`; });
  (d.glow || []).forEach(([x, y, r], k) => { h += `<circle class="glow" style="animation-delay:${k * 0.8}s" cx="${x}" cy="${y}" r="${r}" fill="url(#rv-glow)"/>`; });
  (d.dots || []).forEach(([x, y], k) => { h += `<circle class="dot" style="animation-delay:${((k * 0.37) % 2.4).toFixed(2)}s" cx="${x}" cy="${y}" r="3.2" fill="#fff"/>`; });
  h += '</g><g class="hs">';
  d.hs.forEach((z, k) => { h += `<g data-hs="${k}">${z.p.map((p) => `<polygon points="${poly(p)}"/>`).join('')}</g>`; });
  h += '</g><g class="marks">';
  d.hs.forEach((z, k) => { const [x, y] = centroid(z.p[0]); h += `<g class="mark" data-hs="${k}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><circle r="9" class="ring" style="animation-delay:${k * 0.5}s"/><circle r="3.4" class="core"/></g>`; });
  rvSvg.innerHTML = h + '</g>';
  const pct = (x, y) => `left:${(x / 10).toFixed(2)}%;top:${(y / 5.58).toFixed(2)}%`;
  let f = '';
  (d.float || []).forEach(([x, y, col], k) => { f += `<i class="rv-float" style="${pct(x, y)};--bc:${col};animation-delay:-${(k * 0.9).toFixed(1)}s"><b></b></i>`; });
  (d.fly || []).forEach(([x0, y0, x1, y1, col], k) => { f += `<i class="rv-fly" style="${pct(x0, y0)};--x0:${(x0 / 10).toFixed(2)}%;--y0:${(y0 / 5.58).toFixed(2)}%;--x1:${(x1 / 10).toFixed(2)}%;--y1:${(y1 / 5.58).toFixed(2)}%;--bc:${col};animation-delay:-${(k * 1.1).toFixed(1)}s"><b></b></i>`; });
  (d.heads || []).forEach(([x, y], k) => { f += `<p class="rv-say" data-k="${k}" style="${pct(x, y)}"></p>`; });
  rvFx.innerHTML = f;
  startSay(no);
}
function startSay(no) { // 小人头顶轮流冒工作气泡
  clearInterval(sayTimer);
  const says = [...rvFx.querySelectorAll('.rv-say')], words = WORK[no] || PHRASES; if (!says.length) return;
  let n = 0;
  const tick = () => { says.forEach((el) => el.classList.remove('on')); const el = says[n % says.length]; el.textContent = words[n % words.length]; void el.offsetWidth; el.classList.add('on'); n++; };
  tick(); sayTimer = setInterval(tick, 2600);
}
function resetPic() { pv.z = 1; pv.x = pv.y = pv.vx = pv.vy = 0; }
function picOn(no) { resetPic(); layoutPic(); buildPic(no); applyPic(); if (!pv.raf) { pv.lastT = 0; pv.raf = requestAnimationFrame(picStep); } }
function picOff() { cancelAnimationFrame(pv.raf); pv.raf = 0; clearInterval(sayTimer); hideCard(); }
// 拖动 / 点击
rvCam.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  pv.drag = { x: e.clientX, y: e.clientY, px: pv.x, py: pv.y, t: performance.now(), lx: e.clientX, ly: e.clientY }; pv.moved = 0; pv.vx = pv.vy = 0;
  rvCam.setPointerCapture(e.pointerId); rvCam.classList.add('grab');
});
rvCam.addEventListener('pointermove', (e) => {
  const d = pv.drag; if (!d) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y; pv.moved = Math.max(pv.moved, Math.hypot(dx, dy));
  if (pv.moved < 5) return;
  const [lx, ly] = lim(), rub = (v, L) => (Math.abs(v) <= L ? v : Math.sign(v) * (L + (Math.abs(v) - L) * 0.35));
  pv.x = rub(d.px + dx, lx); pv.y = rub(d.py + dy, ly);
  const now = performance.now(), dt = Math.max(8, now - d.t) / 1000; pv.vx = (e.clientX - d.lx) / dt; pv.vy = (e.clientY - d.ly) / dt; d.t = now; d.lx = e.clientX; d.ly = e.clientY;
  hideCard();
});
const picEnd = (e) => {
  const d = pv.drag; if (!d) return; pv.drag = null; rvCam.classList.remove('grab');
  if (performance.now() - d.t > 90) pv.vx = pv.vy = 0;
  if (pv.moved < 5 && e.type === 'pointerup') {
    const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.closest?.('[data-hs]'))?.closest('[data-hs]');
    if (hit) showCard(Number(hit.dataset.hs), e.clientX, e.clientY); else hideCard();
  }
};
rvCam.addEventListener('pointerup', picEnd); rvCam.addEventListener('pointercancel', picEnd);
rvCam.addEventListener('wheel', (e) => { // 以鼠标位置为中心缩放 1–2.5 倍
  e.preventDefault(); hideCard();
  const z0 = pv.z, z1 = Math.max(1, Math.min(2.5, z0 * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)))); if (z1 === z0) return;
  const cx = e.clientX - innerWidth / 2, cy = e.clientY - innerHeight / 2;
  pv.x = cx - (cx - pv.x) * (z1 / z0); pv.y = cy - (cy - pv.y) * (z1 / z0); pv.z = z1;
}, { passive: false });
rvCam.addEventListener('dblclick', (e) => { e.preventDefault(); hideCard(); resetPic(); });
// 热区悬停发光（指针在热区或它的圆点上）
rvSvg.addEventListener('pointerover', (e) => { const g = e.target.closest('[data-hs]'); rvSvg.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); if (g) rvSvg.querySelectorAll(`[data-hs="${g.dataset.hs}"]`).forEach((x) => x.classList.add('on')); });
rvSvg.addEventListener('pointerleave', () => rvSvg.querySelectorAll('.on').forEach((x) => x.classList.remove('on')));
let cardHs = -1;
function showCard(k, x, y) {
  const s = STATIONS[roomAt], z = PIC[s.no]?.hs[k]; if (!z) return;
  cardHs = k; rvCard.innerHTML = `<b>${esc(z.n)}</b><p>${esc(z.t)}</p><button class="btn solid" type="button">交给它做 →</button>`;
  rvCard.hidden = false;
  const pr = $('.rv-panel').getBoundingClientRect(), cw = rvCard.offsetWidth, ch = rvCard.offsetHeight;
  rvCard.style.left = Math.max(12, Math.min(pr.left - cw - 16, x + 18)) + 'px'; rvCard.style.top = Math.max(80, Math.min(innerHeight - ch - 60, y - ch / 2)) + 'px';
  rvSvg.querySelectorAll('.pick').forEach((g) => g.classList.remove('pick')); rvSvg.querySelectorAll(`[data-hs="${k}"]`).forEach((g) => g.classList.add('pick'));
  rvCard.querySelector('button').addEventListener('click', () => { const i = roomAt, task = z.task; hideCard(); openDesk(i); mName.value = task; mName.focus(); });
}
function hideCard() { cardHs = -1; rvCard.hidden = true; rvSvg.querySelectorAll('.pick').forEach((g) => g.classList.remove('pick')); }
rvCard.addEventListener('pointerdown', (e) => e.stopPropagation());
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !rvCard.hidden && modal.hidden) { hideCard(); e.stopImmediatePropagation(); } }, true);

/* ===== 同场景近景（2026-12-17 用户：“大盘看上去是什么样，点进去就是大盘场景的缩小版，而且有更多细节”）=====
   点房间 = 同一个 3D 场景，镜头飞进这一间（其他房间裁掉）；进去后只给这一间生成“近景细节层”：
   屏幕上的真实画面、带中文的看板、桌上的杂物、可点的热区；飞走就整层卸掉，全景不多画一笔。
   旧的房间大图近景（room-XX.jpg + 上面的 PIC 热区）不再使用，文件和代码先留着。 */
const DL = { g: null, anim: [], hs: [], tex: [], vids: [], shared: new Set() };
const hsLayer = el('div', 'hs3-layer'); rv.append(hsLayer);
const dAdd = (o) => { DL.g.add(o); return o; };
const dm = (k) => { const m = mat(k); DL.shared.add(m); return m; };
const dTex = (draw, w, h) => { const t = canvasTex(draw, w, h); t.anisotropy = 8; DL.tex.push(t); return t; };
const ufont = (g, px, w = 500) => { g.font = `${w} ${px}px ${UIFONT}`; };
function liveTex(w, h, draw, fps = 4) { // 会动的画布：每秒重画几次
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; DL.tex.push(t);
  let next = -1; const run = (tm) => { if (tm < next && !DL.dirty) return; next = tm + 1 / fps; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; draw(g, w, h, tm); t.needsUpdate = true; };
  run(t0Detail); DL.anim.push(run); return t;
}
let t0Detail = 0;
const IMGS = {};
const img = (src) => { if (!IMGS[src]) { const i = new Image(); i.onload = () => { DL.dirty = true; }; i.src = src; IMGS[src] = i; } return IMGS[src]; }; // 图到了：所有画布马上重画一次
function drawImg(g, im, x, y, w, h, cover = true) {
  if (!im.complete || !im.naturalWidth) { rrect(g, x, y, w, h, 10, '#1b1e2a'); return false; }
  const iw = im.naturalWidth, ih = im.naturalHeight, s = cover ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih), dw = iw * s, dh = ih * s;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); g.restore(); return true;
}
const CLOSE_PH = {};
const CLOSE = (n) => (HQ ? HQ.close(n) : (CLOSE_PH[n] ||= phURL(n.startsWith('3view') ? '三视图放这里' : '成品图放这里', SN0('04').c)));
function dPanel(map, w, h, x, y, z, ry = 0, { glow = null, frame = '#0b0d14', tilt = 0, holo = false } = {}) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.set(tilt, ry, 0, 'YXZ');
  if (frame && !holo) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05), dm('L' + frame)); f.position.z = -0.035; grp.add(f); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(holo ? { map, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, toneMapped: false } : { map, toneMapped: false }));
  m.renderOrder = holo ? 3 : 0; grp.add(m);
  if (glow) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.4, h * 1.6), glowMat(glow, holo ? 0.14 : 0.2, glowSoft)); gl.position.z = -0.05; grp.add(gl); }
  if (holo) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), new THREE.LineBasicMaterial({ color: glow || '#ffffff', transparent: true, opacity: 0.9 })); grp.add(e); }
  return dAdd(grp);
}
const measure = document.createElement('canvas').getContext('2d');
function dLabel(text, x, y, z, { c = '#ffffff', size = 0.26, px = 40, bg = '#0b0d14e0' } = {}) { // 一直正对镜头的中文小牌子
  ufont(measure, px, 600); const pad = px * 0.6, W = Math.ceil(measure.measureText(text).width + pad * 2 + px * 0.5), H = Math.round(px * 1.6);
  const t = dTex((g) => { rrect(g, 3, 3, W - 6, H - 6, (H - 6) / 2, bg); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, (H - 6) / 2); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(pad * 0.75, H / 2, px * 0.16, 0, 7); g.fill(); g.fillStyle = '#ffffff'; ufont(g, px, 600); g.textBaseline = 'middle'; g.fillText(text, pad * 0.75 + px * 0.4, H / 2 + 1); }, W, H);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); sp.position.set(x, y, z); sp.scale.set((size * W) / H, size, 1); sp.renderOrder = 5;
  return dAdd(sp);
}
function dMerge(list) { // [[几何体, '#颜色'], ...] → 一个网格（顶点颜色），一次画完
  const ps = [], ns = [], cs = [], col = new THREE.Color();
  for (const [g0, hex] of list) { const g = g0.index ? g0.toNonIndexed() : g0; col.set(hex); for (const v of g.attributes.position.array) ps.push(v); for (const v of g.attributes.normal.array) ns.push(v); for (let k = 0; k < g.attributes.position.count; k++) cs.push(col.r, col.g, col.b); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  const m = new THREE.Mesh(o, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; return dAdd(m);
}
function mergeUV(list) {
  const ps = [], ns = [], uv = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; for (const v of g.attributes.position.array) ps.push(v); for (const v of g.attributes.normal.array) ns.push(v); for (const v of g.attributes.uv.array) uv.push(v); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return o;
}
/* 可点的热区：一个会闪的圆点（悬停显示名字），点了弹说明 + “交给它做” */
function dHs(n, t, task, x, y, z) {
  const b = el('button', 'hs3'); b.type = 'button'; b.innerHTML = `<i></i><span>${esc(n)}</span>`; hsLayer.append(b);
  const h = { n, t, task, at: new THREE.Vector3(x, y, z), el: b };
  b.addEventListener('click', (e) => { e.stopPropagation(); showCard3(h, e.clientX, e.clientY); });
  DL.hs.push(h); return h;
}
function showCard3(h, x, y) {
  rvCard.innerHTML = `<b>${esc(h.n)}</b><p>${esc(h.t)}</p><button class="btn solid" type="button">交给它做 →</button>`; rvCard.hidden = false;
  const pr = $('.rv-panel').getBoundingClientRect(), cw = rvCard.offsetWidth, ch = rvCard.offsetHeight;
  rvCard.style.left = Math.max(12, Math.min(pr.left - cw - 16, x + 18)) + 'px'; rvCard.style.top = Math.max(80, Math.min(innerHeight - ch - 60, y - ch / 2)) + 'px';
  DL.hs.forEach((o) => o.el.classList.toggle('pick', o === h));
  rvCard.querySelector('button').addEventListener('click', () => { const i = roomAt; hideCard(); openDesk(i); mName.value = h.task; mName.focus(); });
}
canvas.addEventListener('pointerdown', () => { if (roomAt >= 0) { hideCard(); DL.hs.forEach((o) => o.el.classList.remove('pick')); } });

/* 画布界面的小零件 */
const BG = '#0a0d16';
function uiHead(g, w, title, c, sub, px = 34) {
  g.fillStyle = BG; g.fillRect(0, 0, w, 4000); g.fillStyle = c; g.fillRect(0, 0, w, 6);
  ufont(g, px, 700); g.fillStyle = '#ffffff'; g.textBaseline = 'top'; g.fillText(title, px * 0.7, px * 0.55);
  if (sub) { ufont(g, px * 0.62, 500); g.fillStyle = '#9aa3b8'; g.textAlign = 'right'; g.fillText(sub, w - px * 0.7, px * 0.75); g.textAlign = 'left'; }
}
function pill(g, x, y, text, c, px = 22, fill = false) {
  ufont(g, px, 700); const w = g.measureText(text).width + px * 1.2, h = px * 1.55;
  rrect(g, x, y, w, h, h / 2, fill ? c : c + '26'); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.stroke();
  g.fillStyle = fill ? '#0b0d14' : c; g.textBaseline = 'middle'; g.fillText(text, x + px * 0.6, y + h / 2 + 1); return w;
}
function stamp(g, x, y, text, c, rot = -0.18, px = 30) {
  g.save(); g.translate(x, y); g.rotate(rot); ufont(g, px, 800); const w = g.measureText(text).width + px * 0.9, h = px * 1.5;
  g.strokeStyle = c; g.lineWidth = 4; g.globalAlpha = 0.92; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 6); g.stroke();
  g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 2); g.restore();
}
function spark(g, x, y, w, h, vals, c, fillA = 0.18) {
  const n = vals.length, mx = Math.max(...vals), mn = Math.min(...vals), py = (v) => y + h - ((v - mn) / (mx - mn || 1)) * h;
  g.beginPath(); vals.forEach((v, k) => { const px = x + (k / (n - 1)) * w; k ? g.lineTo(px, py(v)) : g.moveTo(px, py(v)); });
  g.strokeStyle = c; g.lineWidth = 3; g.stroke();
  g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.globalAlpha = fillA; g.fillStyle = c; g.fill(); g.globalAlpha = 1;
}
const wave = (n, seed, tm, amp = 1, rise = 0.6) => Array.from({ length: n }, (_, k) => 1 + rise * (k / n) + 0.25 * amp * Math.sin(k * 0.9 + seed + tm * 0.8) + 0.12 * amp * Math.sin(k * 2.3 + seed * 2));

/* 工位：显示器放画面，桌上摆杂物（杯子、一叠纸、便签、鼠标、小盆栽） */
function monTex(no, c) {
  const words = HQ ? HQ.mon(no) : { '15': ['市场调研', '需求 · 竞品 · 门槛'], '03': ['候选池', '八环节打分'], '04': ['素材工位', '出图 · 剪片'], '05': ['投放数据', '花费 · 成交'], '12': ['趋势监测', '爆款拆解'], '08': ['知识库', '笔记整理'], '06': ['总入口', '派活中'], '10': ['收件台', '消息 · 回复'], '07': ['对账', '回款 · 月结'], '11': ['建站', '页面 · SEO'] }[no] || ['工作中', ''];
  return liveTex(512, 300, (g, w, h, tm) => {
    uiHead(g, w, words[0], c, words[1], 30);
    for (let k = 0; k < 5; k++) { const y = 74 + k * 40, on = (Math.floor(tm * 1.5) % 5) === k; rrect(g, 22, y, w - 44, 30, 6, on ? c + '44' : '#ffffff10'); rrect(g, 34, y + 10, 30 + ((k * 53) % 90), 10, 5, on ? c : '#ffffff55'); rrect(g, w - 120, y + 10, 70 + ((k * 31) % 30), 10, 5, '#ffffff30'); }
    rrect(g, 22, h - 22, (w - 44) * ((tm * 0.12) % 1), 8, 4, c);
  }, 2);
}
function deskDetail(no, c) {
  const parts = [], scr = [];
  for (const d of DESKS) {
    if (!roomSet.has(d.room)) continue;
    const cs = Math.cos(d.ry), sn = Math.sin(d.ry), P = (lx, lz) => [d.ox + lx * cs + lz * sn, d.oz - lx * sn + lz * cs];
    const put = (geo, lx, y, lz, hex, rot = 0) => { const [x, z] = P(lx, lz); parts.push([geo.rotateY(d.ry + rot).translate(x, y, z), hex]); };
    const hw = d.w / 2, kk = Math.abs(Math.round(d.ox * 37 + d.oz * 91)), R1 = (n) => ((Math.sin(kk * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    put(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10), hw - 0.18, 0.825, 0.14, ['#f4f1ea', '#ff8a5c', '#4fe3d0', '#ffd166'][Math.floor(R1(1) * 4)]); // 杯子
    const ph = 0.025 + R1(2) * 0.05; put(new THREE.BoxGeometry(0.24, ph, 0.32), -hw + 0.24, 0.775 + ph / 2, 0.06, '#f2f0ea', R1(3) - 0.5); // 一叠纸
    if (R1(4) > 0.45) put(new THREE.BoxGeometry(0.16, 0.014, 0.21), -hw + 0.3, 0.79 + ph, 0.1, ['#ffd166', '#ff8ad8', '#8fd3ff'][Math.floor(R1(5) * 3)], 0.35); // 便签本
    put(new THREE.BoxGeometry(0.07, 0.022, 0.11), 0.34, 0.786, 0.14, '#2c3040'); // 鼠标
    if (R1(6) > 0.55) { put(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 8), hw - 0.4, 0.815, -0.12, '#c9784a'); put(new THREE.SphereGeometry(0.09, 8, 6), hw - 0.4, 0.93, -0.12, '#4fae5a'); } // 小盆栽
    if (R1(7) > 0.6) put(new THREE.BoxGeometry(0.2, 0.012, 0.14), 0.05, 0.782, 0.24, '#f7f4ec', 0.2); // 一张单子
    for (const off of d.dual ? [-0.36, 0.36] : [0]) { const [x, z] = P(off, -0.168); scr.push(new THREE.PlaneGeometry(0.56, 0.32).rotateY(d.ry).translate(x, 1.12, z)); }
  }
  if (parts.length) dMerge(parts);
  if (scr.length) dAdd(new THREE.Mesh(mergeUV(scr), new THREE.MeshBasicMaterial({ map: monTex(no, c), toneMapped: false })));
}

/* 每间房的近景细节：内容对应这位船长大师的真实功能（屏幕上不出现接口供应商名字、钥匙） */
const ZW = (r) => r.z0 + 0.51; // 后墙板正面
const DETAIL = {
  '04'(r, c) { // 素材大师：A/B 两版成品图、三视图、9:16 成片、剪辑台、出图进度（报价 → 确认 → 出图）
    const zw = ZW(r), A = img(CLOSE('main-nano')), B = img(CLOSE('scene-nano')), G = img(CLOSE('scene-gpt')), V3v = img(CLOSE('3view-nano'));
    dPanel(liveTex(1240, 820, (g, w, h) => {
      uiHead(g, w, 'A / B 对比 · 同一件商品出两版', c, '挑效果好的那张', 40);
      for (const [k, im, tag] of [[0, A, 'A 版 · 白底主图'], [1, B, 'B 版 · 带货场景图']]) { const x = 40 + k * 600, y = 100; rrect(g, x - 4, y - 4, 568, 668, 14, k ? '#ff7a7044' : '#ffffff22'); drawImg(g, im, x, y, 560, 660, k === 1); pill(g, x + 16, y + 16, tag, k ? '#ff9a8a' : '#ffffff', 26, true); }
    }, 1), 3.1, 2.05, r.cx - 0.8, 1.45, zw + 0.068, 0, { frame: null });
    dPanel(liveTex(1240, 820, (g, w, h) => { uiHead(g, w, '正侧背三视图', c, '同一个包，三个角度', 40); drawImg(g, V3v, 30, 96, w - 60, h - 126, false); }, 1), 3.1, 2.05, r.x1 - 0.51 - 0.068, 1.45, r.cz - 2.5, -Math.PI / 2, { frame: null });
    const vsrc = HQ ? HQ.video('04') : '', vid = document.createElement('video'); if (vsrc) { Object.assign(vid, { src: vsrc, muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous', preload: 'auto' }); vid.play().catch(() => {}); DL.vids.push(vid); }
    const vt = vsrc ? new THREE.VideoTexture(vid) : liveTex(288, 512, (g, w, h) => drawImg(g, img(phURL('成片放这里', c)), 0, 0, w, h), 0.5); vt.colorSpace = THREE.SRGBColorSpace; DL.tex.push(vt);
    [vt, liveTex(288, 512, (g, w, h) => drawImg(g, G, 0, 0, w, h), 0.5), liveTex(288, 512, (g, w, h) => drawImg(g, B, 0, 0, w, h), 0.5), vt].forEach((map, k) => dPanel(map, 0.66, 1.17, r.x1 - 0.51 - 0.068, 1.4, r.cz - 0.2 + k * 0.84, -Math.PI / 2, { frame: null }));
    dLabel('9:16 成片 · 直接能发', r.x1 - 0.7, 2.35, r.cz + 1.06, { c, size: 0.22 });
    const ex = r.x0 + 2.6, ez = r.cz + 2.0; // 剪辑台：左边小预览屏在放成片，时间线一直往前走
    dPanel(vt, 0.36, 0.64, ex - 0.78, 1.2, ez - 0.12, 0.25, { glow: c }); dLabel('混剪成片 · 中文字幕', ex, 1.95, ez - 0.28, { c, size: 0.2 });
    dPanel(liveTex(920, 470, (g, w, h, tm) => { // 出图进度：报价 → 确认 → 出图，轮流亮
      g.clearRect(0, 0, w, h); rrect(g, 0, 0, w, h, 26, '#0b0e18e8'); g.fillStyle = c; g.fillRect(0, 0, w, 6);
      ufont(g, 40, 700); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText('出图进度', 36, 30);
      ufont(g, 26, 500); g.fillStyle = '#9aa3b8'; g.textAlign = 'right'; g.fillText('成品 5 张 · 成片 1 条', w - 36, 40); g.textAlign = 'left';
      const st = Math.floor(tm / 1.6) % 4, steps = ['报价', '确认', '出图'];
      steps.forEach((s, k) => { const x = 60 + k * 290, on = k <= st - (st === 3 ? 0 : 0) && k < st + 1; rrect(g, x, 120, 200, 86, 43, k < st ? c : k === st ? c + '66' : '#ffffff14'); ufont(g, 36, 700); g.fillStyle = k < st ? '#11131a' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((k < st ? '✓ ' : '') + s, x + 100, 164); g.textAlign = 'left'; if (k < 2) { g.fillStyle = '#ffffff55'; g.fillText('→', x + 238, 164); } });
      rrect(g, 60, 250, w - 120, 16, 8, '#ffffff14'); rrect(g, 60, 250, (w - 120) * Math.min(1, ((tm / 1.6) % 4) / 3), 16, 8, c);
      ufont(g, 34, 700); g.fillStyle = '#ffd7a8'; g.textBaseline = 'top'; g.fillText('船长接口：0.02 美元/张', 60, 300);
      ufont(g, 26, 500); g.fillStyle = '#9aa3b8'; g.fillText('先报价，你点头才出图', 60, 356); g.fillText('出一张约 33–58 秒', 60, 396);
    }, 4), 2.9, 1.48, r.cx + 2.7, 2.9, zw + 0.3, 0, { holo: true, glow: c });
    dLabel('商品展台', r.cx, 1.75, r.cz - 0.3, { c, size: 0.2 });
    deskDetail('04', c);
    dHs('商品展台', '商品放上展台，按描述和场景出白底主图、带货场景图。', '出一组白底主图和场景图', r.cx, 1.25, r.cz - 0.3);
    dHs('A / B 对比屏', '同一件商品用两个模型各出一版，并排对比，挑效果好的那张。', '两个模型各出一版做 A/B 对比', r.cx - 0.8, 2.25, zw + 0.1);
    dHs('竖屏成片墙', '把商品图做成 5 秒 AI 视频，9:16 竖屏，直接能发。', '用商品图生成 5 秒竖屏视频', r.x1 - 0.6, 1.4, r.cz + 1.06);
    dHs('剪辑台', '把几段素材剪成带中文字幕的带货成片。', '剪一条带字幕的带货成片', ex, 1.4, ez - 0.28);
    dHs('出图进度', '会花钱的动作先报价，你点头才出图；价格写“船长接口：XX 美元”。', '给这件商品出图前先报个价', r.cx + 2.7, 3.45, zw + 0.3);
  },
  '03'(r, c) { // 选品大师：16 张候选品卡片（盖章：优先测试 / 备选 / 暂不测试）+ 八环节评分（75 分、65 分两条线）+ 利润测算
    const zw = ZW(r);
    const ITEMS = [['宠物饮水机', 82], ['颈部按摩仪', 78], ['折叠收纳箱', 61], ['硅胶厨具套装', 69], ['LED 化妆镜', 74], ['车载手机支架', 55], ['瑜伽弹力带', 66], ['儿童保温杯', 88], ['蓝牙小音箱', 58], ['防晒冰袖', 71], ['香薰机', 63], ['猫抓板', 76], ['便携榨汁杯', 68], ['筋膜枪', 52], ['宠物吊坠', 80], ['桌面风扇', 59]];
    const verdict = (s) => (s >= 75 ? ['优先测试', '#3ef08a'] : s >= 65 ? ['备选', '#ffd166'] : ['暂不测试', '#8a90a0']);
    const PC = ['#ff8ab0', '#5fd0ff', '#ffd166', '#b08cff', '#7bd96b', '#ff7a59', '#4fe3d0', '#ffb547'];
    dPanel(liveTex(2460, 816, (g, w, h, tm) => {
      g.clearRect(0, 0, w, h); const scan = Math.floor(tm / 1.1) % 16;
      for (let k = 0; k < 18; k++) {
        const col = k % 6, row = Math.floor(k / 6), x = col * 420, y = row * 288, cw = 360, ch = 240;
        if (k >= 16) { rrect(g, x, y, cw, ch, 14, '#10131d'); g.strokeStyle = '#ffffff33'; g.setLineDash([10, 8]); g.lineWidth = 3; g.beginPath(); g.roundRect(x + 8, y + 8, cw - 16, ch - 16, 12); g.stroke(); g.setLineDash([]); ufont(g, 30, 600); g.fillStyle = '#ffffff66'; g.textAlign = 'center'; g.fillText('+ 新候选', x + cw / 2, y + ch / 2 + 10); g.textAlign = 'left'; continue; }
        const [name, sc] = ITEMS[k], [vt, vc] = verdict(sc);
        rrect(g, x, y, cw, ch, 14, '#f3f1ec'); rrect(g, x + 14, y + 14, 120, 150, 10, PC[k % 8] + '55'); bottle(g, x + 74, y + 158, 2.0, PC[k % 8]);
        ufont(g, 30, 700); g.fillStyle = '#1b1e28'; g.textBaseline = 'top'; g.fillText(name, x + 148, y + 22);
        ufont(g, 22, 500); g.fillStyle = '#6a7080'; g.fillText('八环节总分', x + 148, y + 66);
        ufont(g, 56, 800); g.fillStyle = vc === '#8a90a0' ? '#5b6170' : vc === '#ffd166' ? '#c8920a' : '#13a35a'; g.fillText(String(sc), x + 148, y + 92); ufont(g, 24, 600); g.fillText('分', x + 148 + g.measureText(String(sc)).width * 2.4, y + 122);
        rrect(g, x + 14, y + 184, cw - 28, 14, 7, '#00000014'); rrect(g, x + 14, y + 184, (cw - 28) * sc / 100, 14, 7, vc === '#8a90a0' ? '#a7acb8' : vc);
        stamp(g, x + cw - 92, y + 132, vt, vc === '#8a90a0' ? '#7b8191' : vc === '#ffd166' ? '#d69a00' : '#12a85a', -0.2, 28);
        if (k === scan) { g.strokeStyle = c; g.lineWidth = 8; g.beginPath(); g.roundRect(x + 2, y + 2, cw - 4, ch - 4, 14); g.stroke(); }
      }
    }, 2), 8.2, 2.72, r.cx, 1.19, zw + 0.078, 0, { frame: null });
    dLabel('候选池 16 款 · 逐张打分', r.cx, 2.78, zw + 0.2, { c, size: 0.24 });
    const sg = new THREE.Group(); sg.position.set(r.x1 - 0.62, 0.25, r.cz - 0.4); sg.rotation.y = -Math.PI / 2; sg.scale.setScalar(1.3); dAdd(sg); // 八环节评分屏
    const STEPS = [['候选池', 0.92], ['硬性淘汰', 1], ['需求增长', 0.82], ['生命周期', 0.7], ['价格利润', 0.78], ['竞争', 0.62], ['内容适配', 0.88], ['供应履约', 0.75]];
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: liveTex(760, 760, (g, w, h, tm) => {
      const k0 = Math.floor(tm / 1.1) % 16, [name, sc] = ITEMS[k0], [vt, vc] = verdict(sc);
      uiHead(g, w, '八环节评分', c, name, 36);
      STEPS.forEach(([s, v], k) => { const y = 86 + k * 58, vv = Math.min(1, v * (0.75 + sc / 400) + 0.04 * Math.sin(tm + k)); ufont(g, 26, 600); g.fillStyle = '#dfe3ee'; g.textBaseline = 'middle'; g.fillText(s, 30, y + 16); rrect(g, 170, y + 6, 450, 20, 10, '#ffffff12'); rrect(g, 170, y + 6, 450 * vv, 20, 10, PC[k]); ufont(g, 22, 600); g.fillStyle = '#9aa3b8'; g.fillText(Math.round(vv * 100), 640, y + 16); });
      const by = 580, bx = 30, bw = w - 60, X = (v) => bx + (bw * v) / 100; // 总分条：65 分、75 分两条线
      rrect(g, bx, by, bw, 34, 17, '#ffffff12'); rrect(g, bx, by, (bw * sc) / 100, 34, 17, vc);
      for (const [v, col, tx] of [[65, '#ffd166', '65 分 · 备选线'], [75, '#3ef08a', '75 分 · 优先测试线']]) { g.strokeStyle = col; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(X(v), by - 26); g.lineTo(X(v), by + 60); g.stroke(); g.setLineDash([]); ufont(g, 20, 600); g.fillStyle = col; g.textAlign = v === 65 ? 'right' : 'left'; g.fillText(tx, X(v) + (v === 65 ? -8 : 8), by - 14); g.textAlign = 'left'; }
      ufont(g, 52, 800); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText(sc + ' 分', 30, 650); stamp(g, w - 150, 690, vt, vc, -0.12, 34);
    }, 3), toneMapped: false }));
    pm.position.set(0, 1.5, 0.075); sg.add(pm);
    dPanel(liveTex(700, 360, (g, w, h, tm) => { // 利润测算：售价拆成几块，剩下的是利润
      g.clearRect(0, 0, w, h); rrect(g, 0, 0, w, h, 22, '#0b0e18e8'); g.fillStyle = c; g.fillRect(0, 0, w, 5);
      ufont(g, 34, 700); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText('利润测算', 28, 22);
      const segs = [['成本', 0.34, '#8a90a0'], ['运费', 0.14, '#5fd0ff'], ['佣金', 0.08, '#b08cff'], ['广告', 0.16, '#ff7a59'], ['利润', 0.28, '#3ef08a']]; let x = 28;
      segs.forEach(([s, v, col], k) => { const ww = (w - 56) * v * (k === 4 ? 0.9 + 0.1 * Math.sin(tm) : 1); rrect(g, x, 110, ww - 4, 70, 8, col); ufont(g, 24, 700); g.fillStyle = '#0b0d14'; g.textBaseline = 'middle'; g.fillText(s, x + 10, 145); x += ww; });
      ufont(g, 24, 500); g.fillStyle = '#9aa3b8'; g.textBaseline = 'top'; g.fillText('售价 − 成本 − 运费 − 佣金 − 广告 = 利润', 28, 210); g.fillText('样品到了再核一遍，出小批量测试方案', 28, 252);
    }, 3), 1.5, 0.77, r.cx + 0.6, 2.05, r.cz + 1.2, 0, { holo: true, glow: c });
    deskDetail('03', c);
    dHs('候选商品卡片墙', '候选池里的商品一张张过：硬性条件不达标的先淘汰，按课程 100 分标准盖章。', '建一个候选池，先做硬性淘汰', r.cx - 2.0, 2.3, zw + 0.2);
    dHs('八环节评分屏', '按需求增长、生命周期、价格利润、竞争、内容适配、供应履约等八个环节打分，75 分以上优先测试，65 分以上备选。', '按八环节给候选商品打分', r.x1 - 0.7, 3.0, r.cz - 0.4);
    dHs('利润测算', '算清售价、成本、运费、佣金、广告之后还剩多少，样品到了再核一遍。', '做利润测算和小批量测试方案', r.cx + 0.6, 2.55, r.cz + 1.2);
    dHs('样品桌', '样品到了逐件核对，出小批量测试方案。', '出一份小批量测试方案', r.cx + 0.6, 1.15, r.cz + 1.2);
  },
  '10'(r, c) { // 客服大师：三列收件台（TikTok / 独立站 / 邮件）、带字的消息气泡飞进来、一条“转人工”、地球上的客户点位
    const ex = r.x1 - 0.51, iz = r.cz + 0.6;
    const COLS = [['TikTok 私信', '#ff4d8d'], ['独立站在线客服', '#4fe3d0'], ['邮件', '#ffd166']];
    const ASK = ['物流到哪了？', '有没有优惠码？', '尺码偏大还是偏小？', '可以开发票吗？', '能寄到我们这里吗？', '什么时候补货？', '退货怎么操作？', '收到的颜色不对', '可以改地址吗？', '两件能便宜点吗？'];
    const ANS = ['包裹已到转运中心，预计 3 天送达', '新客首单可以用优惠码', '建议按平时尺码选', '可以，下单时填抬头', '可以寄，运费结算时显示', '下周补货，到货通知您', '在订单页点“申请退货”', '已转给真人客服处理', '发货前可以改', '两件有满减'];
    const st = dTex((g, w, h) => { // 一张很长的消息流，贴图往上滚
      g.fillStyle = '#0c0a16'; g.fillRect(0, 0, w, h);
      COLS.forEach(([nm, col], ci) => {
        const x0 = ci * (w / 3) + 18, cw = w / 3 - 36;
        for (let k = 0; k < 14; k++) {
          const y = 20 + k * 128, q = (k * 3 + ci * 5) % ASK.length, human = ci === 1 && k % 7 === 3;
          ufont(g, 26, 500); const qw = Math.min(cw * 0.78, g.measureText(ASK[q]).width + 40);
          rrect(g, x0, y, qw, 48, 16, '#2a2d3c'); g.fillStyle = '#e6e9f2'; g.textBaseline = 'middle'; g.fillText(ASK[q], x0 + 20, y + 25);
          const at = human ? '转人工 · ' + ANS[7] : 'AI 已回复 · ' + ANS[q]; ufont(g, 24, 500); const aw = Math.min(cw * 0.9, g.measureText(at).width + 40);
          rrect(g, x0 + cw - aw, y + 56, aw, 46, 16, human ? '#ff4d4d' : '#6a45c8'); g.fillStyle = '#ffffff'; g.fillText(at, x0 + cw - aw + 20, y + 80, aw - 36);
        }
        g.fillStyle = col + '22'; g.fillRect(ci * (w / 3), 0, 3, h);
      });
    }, 2220, 1800);
    st.wrapT = THREE.RepeatWrapping; st.repeat.y = 0.33;
    const inbox = dPanel(st, 7.4, 1.82, ex - 0.07, 1.31, iz, -Math.PI / 2, { frame: null });
    DL.anim.push((tm) => { st.offset.y = (tm * 0.03) % 1; });
    dPanel(dTex((g, w, h) => { g.fillStyle = '#0c0a16'; g.fillRect(0, 0, w, h); COLS.forEach(([nm, col], ci) => { const x = ci * (w / 3) + 18; rrect(g, x, 14, 14, 56, 7, col); ufont(g, 34, 700); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(nm, x + 30, 44); pill(g, ci * (w / 3) + w / 3 - 170, 22, ci === 1 ? '1 条转人工' : 'AI 在回', ci === 1 ? '#ff6b6b' : col, 22); }); }, 2220, 84), 7.4, 0.28, ex - 0.07, 2.37, iz, -Math.PI / 2, { frame: null });
    const gx = r.x1 - 1.7, gz = r.z0 + 1.9, pts = new THREE.Group(); pts.position.set(gx, 1.2, gz); dAdd(pts); // 地球上的客户点位，跟着地球转
    [[38, -97], [40, -75], [3, 101], [13, 100], [-6, 107], [14, 121], [51, 0], [35, 139], [-33, 151], [21, 105]].forEach(([la, lo], k) => { const a = (la * Math.PI) / 180, b = (lo * Math.PI) / 180, R0 = 0.55; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSoft, color: ['#ff6bd5', '#7ff3ff', '#ffd166'][k % 3], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(R0 * Math.cos(a) * Math.sin(b), R0 * Math.sin(a), R0 * Math.cos(a) * Math.cos(b)); sp.scale.setScalar(0.16); pts.add(sp); });
    DL.anim.push((tm) => { pts.rotation.y = tm * 0.3; });
    dLabel('客户分布 · 各目标市场', gx, 2.05, gz, { c, size: 0.2 });
    const hd = DESKS.filter((d) => d.room === roomAt && Math.abs(d.oz - iz) < 0.05).sort((a, b) => a.ox - b.ox)[2]; // 收件台前那排第三张：转人工的真人
    if (hd) dLabel('转人工 · 真人接手', hd.ox, 2.32, hd.oz + 0.74, { c: '#ff6b6b', size: 0.22 });
    const BCOL = ['#ff4d8d', '#3ecf6e', '#4f8cff', '#ffd166', '#b08cff'], from = DESKS.filter((d) => d.room === roomAt); // 带字的消息气泡：从工位飞向收件台
    for (let k = 0; k < 6; k++) {
      const sp = dLabel(ASK[(k * 3) % ASK.length], 0, 0, 0, { c: BCOL[k % 5], size: 0.2, bg: BCOL[k % 5] + 'd0' }); const s0 = sp.scale.clone(), dur = 3.2 + (k % 3) * 0.6, off = k * 1.07, A0 = new THREE.Vector3(), B0 = new THREE.Vector3(); let cyc = -1;
      DL.anim.push((tm) => { const u = (tm + off) / dur, n = Math.floor(u), f = u - n; if (n !== cyc) { cyc = n; const d = from[(n * 5 + k) % Math.max(1, from.length)] || { ox: r.cx, oz: r.cz }; A0.set(d.ox, 1.6, d.oz); B0.set(ex - 0.3, 1.0 + ((n + k) % 4) * 0.35, iz + (((n * 7 + k) % 9) - 4) * 0.7); } sp.position.lerpVectors(A0, B0, f * f * (3 - 2 * f)); sp.position.y += Math.sin(f * Math.PI) * 0.7; const s = Math.min(1, f * 6) * (f > 0.85 ? (1 - f) / 0.15 : 1); sp.scale.set(s0.x * s, s0.y * s, 1); });
    }
    deskDetail('10', c);
    dHs('收件台大屏', 'TikTok、独立站、邮件三个渠道的买家消息收进同一个收件台，常见问题 AI 自动回复。', '把各渠道买家消息接进收件台', ex - 0.1, 2.0, iz - 1.2);
    if (hd) dHs('转人工', 'AI 答不了的转给真人客服，接着处理到底。', '设置转人工的规则和客服分组', hd.ox, 1.75, hd.oz + 0.74);
    dHs('客户地球', '各国买家都在这里接待，按渠道和团队分派。', '按地区和渠道给客服团队分派消息', gx, 1.85, gz);
    dHs('客服工位', '一排客服戴着耳机在回消息；没光圈的是真人。', '整理常见问题，配好 AI 自动回复', r.cx - 3.0, 1.55, r.cz + 1.3);
  },
  '12'(r, c) { // 社媒大师：手机墙竖屏在播、趋势榜曲线、达人卡、评论区买家原话往上飘
    const zw = ZW(r);
    const TOP = ['#居家好物', '#开箱测评', '#通勤穿搭', '#宠物日常', '#厨房神器'];
    dPanel(liveTex(1020, 570, (g, w, h, tm) => {
      uiHead(g, w, '趋势榜 · 本周上升', c, '话题热度走势', 36);
      TOP.forEach((tp, k) => { const y = 92 + k * 92; ufont(g, 34, 800); g.fillStyle = k < 3 ? c : '#9aa3b8'; g.textBaseline = 'middle'; g.fillText(String(k + 1), 34, y + 34); ufont(g, 30, 600); g.fillStyle = '#fff'; g.fillText(tp, 80, y + 34); spark(g, 420, y + 6, 440, 56, wave(16, k * 1.7, tm, 1, 0.9 - k * 0.12), k < 3 ? c : '#7f8aa3'); ufont(g, 26, 700); g.fillStyle = '#3ef08a'; g.fillText('↑', 900, y + 34); });
    }, 3), 3.4, 1.9, r.x1 - 0.51 - 0.068, 1.5, r.cz - 1.6, -Math.PI / 2, { frame: null });
    dLabel('同类爆款 · 竖屏短视频', r.cx, 2.86, zw + 0.2, { c, size: 0.24 });
    dPanel(liveTex(640, 560, (g, w, h, tm) => { // 达人筛选
      g.clearRect(0, 0, w, h); rrect(g, 0, 0, w, h, 22, '#0b0e18e8'); g.fillStyle = c; g.fillRect(0, 0, w, 5);
      ufont(g, 34, 700); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText('达人筛选', 26, 22);
      [['家居好物达人', '#ff8ad8', 0.82], ['开箱测评达人', '#7ff3ff', 0.66], ['宠物日常达人', '#ffd166', 0.74], ['穿搭分享达人', '#b08cff', 0.58]].forEach(([n, col, v], k) => { const y = 92 + k * 112, on = Math.floor(tm / 1.5) % 4 === k; rrect(g, 20, y, w - 40, 96, 14, on ? col + '33' : '#ffffff0c'); g.fillStyle = col; g.beginPath(); g.arc(70, y + 48, 30, 0, 7); g.fill(); ufont(g, 28, 600); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(n, 118, y + 32); ufont(g, 20, 500); g.fillStyle = '#9aa3b8'; g.fillText('匹配度', 118, y + 68); rrect(g, 200, y + 60, 300, 14, 7, '#ffffff14'); rrect(g, 200, y + 60, 300 * v, 14, 7, col); if (on) stamp(g, w - 74, y + 48, '合适', '#3ef08a', -0.15, 24); });
    }, 2), 1.3, 1.14, r.x1 - 0.6, 2.62, r.cz + 1.35, -Math.PI / 2, { holo: true, glow: c });
    const SAY = ['这个颜色好看', '求链接', '多少钱？', '已下单', '质量怎么样', '有大码吗'];
    for (let k = 0; k < 6; k++) { const x = r.cx - 5.2 + k * 1.9, sp = dLabel(SAY[k], x, 1.5, zw + 0.35, { c: '#7fc8ff', size: 0.2 }), s0 = sp.scale.clone(), off = k * 0.9; DL.anim.push((tm) => { const f = ((tm + off) / 5.4) % 1; sp.position.y = 1.0 + f * 1.9; const a = Math.min(1, f * 5) * (f > 0.8 ? (1 - f) / 0.2 : 1); sp.material.opacity = a; sp.scale.set(s0.x, s0.y, 1); }); }
    dLabel('拍摄位 · 补光灯', r.cx + 4.2, 2.55, r.cz + 1.9, { c, size: 0.2 });
    deskDetail('12', c);
    dHs('竖屏手机墙', '刷同类爆款短视频，找正在涨的趋势和内容结构。', '找这个品类正在涨的爆款视频', r.cx - 2.0, 2.4, zw + 0.2);
    dHs('趋势榜', '看话题和商品需求的走势，判断值不值得做。', '看这个商品的需求走势', r.x1 - 0.6, 2.2, r.cz - 1.6);
    dHs('达人筛选', '拆竞品和达人账号，挑合适的达人来合作。', '拆三个竞品达人号，挑合适的达人', r.x1 - 0.65, 3.3, r.cz + 1.35);
    dHs('评论区原话', '挖评论区里买家的原话，找出卖点和痛点。', '挖评论区里买家的原话', r.cx + 1.5, 1.9, zw + 0.4);
  },
  '08'(r, c) { // 知识库大师：图谱节点带名字、写着标题的笔记卡片飘着、最近存入
    const nx = r.cx + 0.3, ny = 1.85, nz = r.cz - 0.6;
    const NAMES = ['选品复盘', '投流复盘', '客服话术', '上架 SOP', '爆款拆解', '课程笔记', '市场调研', '供应商清单'];
    const ring = new THREE.Group(); ring.position.set(nx, ny, nz); dAdd(ring);
    NAMES.forEach((n, k) => { const a = k * 0.785 + 0.3, sp = dLabel(n, 0, 0, 0, { c: ['#ffd27a', '#7ff3ff', '#b08cff'][k % 3], size: 0.2 }); ring.add(sp); sp.position.set(Math.cos(a) * 1.75, 0.25 + Math.sin(k * 1.9) * 0.5, Math.sin(a) * 1.75); });
    DL.anim.push((tm) => { ring.rotation.y = tm * 0.18; });
    const NOTES = ['选品复盘 · 宠物用品', '投流复盘 · 第 3 周', '客服话术 · 退换货', 'SOP · 上架检查'];
    NOTES.forEach((n, k) => {
      const t = dTex((g, w, h) => { rrect(g, 0, 0, w, h, 16, '#f3efe6'); rrect(g, 0, 0, w, 22, 8, ['#ffb547', '#7ff3ff', '#b08cff', '#7bd96b'][k]); ufont(g, 30, 700); g.fillStyle = '#1b1e28'; g.textBaseline = 'top'; g.fillText(n.split(' · ')[0], 20, 40); ufont(g, 22, 500); g.fillStyle = '#6a7080'; g.fillText(n.split(' · ')[1], 20, 84); for (let j = 0; j < 4; j++) rrect(g, 20, 130 + j * 26, (w - 40) * (j % 2 ? 0.6 : 0.9), 10, 5, '#00000022'); }, 320, 250);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false })); sp.scale.set(0.64, 0.5, 1); dAdd(sp); const a0 = k * 1.57;
      DL.anim.push((tm) => { const a = a0 - tm * 0.1; sp.position.set(nx + Math.cos(a) * 2.9, 2.5 + 0.12 * Math.sin(tm * 1.1 + k), nz + Math.sin(a) * 2.0); });
    });
    dPanel(liveTex(620, 460, (g, w, h, tm) => {
      g.clearRect(0, 0, w, h); rrect(g, 0, 0, w, h, 22, '#0b0e18e8'); g.fillStyle = c; g.fillRect(0, 0, w, 5);
      ufont(g, 34, 700); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText('最近存入', 26, 22);
      ['爆款拆解 · 手提包', '投流复盘 · 第 3 周', '客服话术 · 物流', '市场调研 · 目标市场', '上架 SOP'].forEach((n, k) => { const y = 88 + k * 70, on = Math.floor(tm / 1.3) % 5 === k; rrect(g, 20, y, w - 40, 56, 10, on ? c + '33' : '#ffffff0a'); ufont(g, 26, 500); g.fillStyle = '#e6e9f2'; g.textBaseline = 'middle'; g.fillText(n, 40, y + 29); g.fillStyle = on ? c : '#ffffff44'; g.fillText(on ? '已连上' : '●', w - 120, y + 29); });
    }, 2), 1.4, 1.04, r.x0 + 0.9, 2.75, r.cz - 0.2, Math.PI / 2, { holo: true, glow: c });
    deskDetail('08', c);
    dHs('星空知识图谱', '资料存进 Obsidian，连成星空知识图谱，一眼看到哪些笔记互相关联。', '把这批资料存进知识库并连好关系', nx, 3.25, nz);
    dHs('笔记卡片', '选品记录、爆款拆解、投流复盘整理成卡片索引，随时查得到。', '把复盘整理成卡片索引', nx + 2.6, 2.1, nz + 0.6);
    dHs('书架', '已有的资料归档进库，按主题分好。', '把已有资料归档进知识库', r.x0 + 0.7, 1.5, r.cz - 0.2);
    dHs('圆桌', '围绕真实任务加工资料、设计结构，先做个小样试用。', '围绕一个真实任务设计知识库结构', r.cx + 0.2, 1.25, r.cz + 2.9);
  },
  '06'(r, c) { // Cap-Skill 总入口：调度台射线连到各房间，任务卡片沿射线飞出去
    const hx = wx(HUB[0]), hz = wz(HUB[1]), zw = ZW(r);
    STATIONS.forEach((s, k) => {
      if (s.no === '06' || s.no === '08' || !s.geo) return;
      const a = new THREE.Vector3(hx, 1.0, hz), dir = new THREE.Vector3(s.geo.cx - hx, 0, s.geo.cz - hz).normalize(), b = a.clone().addScaledVector(dir, 4.2); b.y = 1.6; const mid = a.clone().lerp(b, 0.5); mid.y = 2.8;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      dAdd(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.025, 5), glowMat(s.c, 0.75)));
      const nm = MASTER_NAME[s.no] || s.name, sp = dLabel('派给 ' + nm, 0, 0, 0, { c: s.c, size: 0.18 }), s0 = sp.scale.clone(), off = k * 0.43;
      DL.anim.push((tm) => { const f = ((tm + off) / 3.2) % 1; sp.position.copy(curve.getPoint(f)); sp.position.y += 0.15; const q = Math.min(1, f * 6) * (f > 0.85 ? (1 - f) / 0.15 : 1); sp.scale.set(s0.x * q, s0.y * q, 1); });
    });
    dPanel(liveTex(1260, 360, (g, w, h, tm) => {
      uiHead(g, w, '总入口 · 先听懂真实诉求，再派给对应的大师', c, '', 40);
      ['起步准备', '开店选品', '内容运营', '流量变现', '公司成长'].forEach((n, k) => { const col = ['#ffb547', '#ff8ad8', '#7bd96b', '#7ff3ff', '#b08cff'][k], on = Math.floor(tm / 1.2) % 5 === k; pill(g, 40 + k * 240, 150, n, col, 34, on); });
      ufont(g, 28, 500); g.fillStyle = '#9aa3b8'; g.textBaseline = 'top'; g.fillText('26 个智能体分五组，一句话说清要做什么就行', 40, 262);
    }, 2), 4.2, 1.2, r.cx + 0.3, 1.5, zw + 0.068, 0, { frame: null });
    dLabel('调度台', hx, 1.55, hz, { c, size: 0.22 });
    deskDetail('06', c);
    dHs('总入口调度台', '先听懂你的真实诉求，再派给对应的船长智能体。', '帮我判断这件事该交给哪位大师', hx, 1.3, hz);
    dHs('五组智能体', '起步准备、开店选品、内容运营、流量变现、公司成长，五组智能体分头干活。', '按五组列出我现在能用的智能体', r.cx + 0.3, 2.35, zw + 0.1);
  },
  '05'(r, c) { // 投流大师：花费 / 成交 / ROAS 曲线、预算仪表、“加预算等老板批准”的待办卡
    dPanel(liveTex(1400, 380, (g, w, h, tm) => {
      g.clearRect(0, 0, w, h); rrect(g, 0, 0, w, h, 22, '#081312e8'); g.fillStyle = c; g.fillRect(0, 0, w, 5);
      [['花费', '#ff7a59', 0.4], ['成交', '#3ef08a', 0.9], ['ROAS', '#4fe3d0', 0.6]].forEach(([n, col, rise], k) => { const x = 30 + k * 456; ufont(g, 32, 700); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText(n, x, 26); ufont(g, 22, 500); g.fillStyle = '#9aa3b8'; g.fillText('近 14 天走势', x + 110, 34); spark(g, x, 100, 410, 230, wave(14, k * 2.1, tm, 1, rise), col); });
    }, 3), 4.6, 1.25, r.cx, 2.95, r.z0 + 1.45, 0, { holo: true, glow: c, tilt: -0.08 });
    const gx = r.x1 - 2.2, gz = r.cz + 1.7, ga = -0.45, at = (lx, ly) => [gx + lx * Math.cos(ga), ly, gz - lx * Math.sin(ga)];
    dLabel('预算', ...at(-0.75, 2.05), { c: '#3ef08a', size: 0.18 }); dLabel('止损', ...at(0.75, 2.05), { c: '#ff6b6b', size: 0.18 });
    const card = dPanel(liveTex(620, 330, (g, w, h, tm) => {
      g.clearRect(0, 0, w, h); const p = 0.5 + 0.5 * Math.sin(tm * 3); rrect(g, 0, 0, w, h, 22, '#14100ae8'); g.strokeStyle = `rgba(255,209,102,${0.5 + 0.5 * p})`; g.lineWidth = 6; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 20); g.stroke();
      pill(g, 26, 24, '待审批', '#ffd166', 24, true); ufont(g, 38, 800); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText('加预算', 26, 96); ufont(g, 26, 500); g.fillStyle = '#d8c79a'; g.fillText('素材 A 跑赢，建议把预算挪过来', 26, 160); g.fillText('等老板批准后才执行', 26, 204);
      rrect(g, 26, 258, 160, 46, 23, '#ffd166'); ufont(g, 24, 700); g.fillStyle = '#14100a'; g.textBaseline = 'middle'; g.fillText('批准', 76, 282); rrect(g, 204, 258, 160, 46, 23, '#ffffff1a'); g.fillStyle = '#fff'; g.fillText('再看看', 238, 282);
    }, 6), 1.3, 0.7, gx - 0.4, 2.75, gz + 0.3, ga, { holo: true, glow: '#ffd166' });
    DL.anim.push((tm) => { card.position.y = 2.75 + 0.05 * Math.sin(tm * 1.4); });
    deskDetail('05', c);
    dHs('数据主屏', '看广告花了多少、带来多少成交，ROAS 怎么走。', '出今天的投放数据和 ROAS', r.cx, 3.7, r.z0 + 1.45);
    dHs('预算 / 止损仪表', '找出该加预算的和该止损的广告组。', '找出该加预算和该止损的广告组', gx, 1.25, gz);
    dHs('待老板批准', '加预算这类会花钱的动作，先等老板点头才执行。', '整理一份加预算的申请给我批', gx - 0.4, 3.25, gz + 0.3);
    dHs('投手工位', '调整 GMV Max / Smart+ 的投放，给出今天的建议。', '给出今天的投放调整建议', r.cx, 1.55, r.z0 + 3.0);
  },
  '07'(r, c) { // 财务：现金流曲线、对账清单逐条打勾、回款换汇
    const zw = ZW(r);
    dPanel(liveTex(1440, 360, (g, w, h, tm) => {
      uiHead(g, w, '现金流', c, '收入 · 支出 · 结余', 36);
      for (let k = 0; k < 18; k++) { const x = 60 + k * 74, a = 40 + 50 * (0.5 + 0.5 * Math.sin(k * 1.3 + 1)), b = 30 + 40 * (0.5 + 0.5 * Math.sin(k * 0.9 + 2)); rrect(g, x, 300 - a, 24, a, 4, '#3ef08a'); rrect(g, x + 28, 300 - b, 24, b, 4, '#ff6b6b'); }
      spark(g, 60, 90, w - 120, 110, wave(18, 0.7, tm, 0.8, 0.8), '#ffe066', 0.12);
      ufont(g, 22, 600); g.fillStyle = '#3ef08a'; g.textBaseline = 'top'; g.fillText('■ 收入', w - 330, 70); g.fillStyle = '#ff6b6b'; g.fillText('■ 支出', w - 220, 70); g.fillStyle = '#ffe066'; g.fillText('— 结余', w - 110, 70);
    }, 2), 4.8, 1.2, r.x0 + 7.4, 1.5, zw + 0.068, 0, { frame: null });
    dPanel(liveTex(560, 520, (g, w, h, tm) => {
      g.clearRect(0, 0, w, h); rrect(g, 0, 0, w, h, 22, '#0b0e18e8'); g.fillStyle = c; g.fillRect(0, 0, w, 5);
      ufont(g, 34, 700); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText('本月对账', 26, 22);
      const done = Math.floor(tm / 1.2) % 8;
      ['平台结算单', '银行流水', '退款', '广告费', '物流费', '汇率差'].forEach((n, k) => { const y = 90 + k * 68, ok = k < done; rrect(g, 22, y, 44, 44, 10, ok ? '#3ef08a' : '#ffffff14'); if (ok) { g.strokeStyle = '#0b0d14'; g.lineWidth = 6; g.beginPath(); g.moveTo(32, y + 22); g.lineTo(42, y + 33); g.lineTo(58, y + 12); g.stroke(); } ufont(g, 28, 500); g.fillStyle = ok ? '#e6e9f2' : '#8a90a0'; g.textBaseline = 'middle'; g.fillText(n, 84, y + 23); });
    }, 4), 1.2, 1.12, r.x1 - 5.2, 2.35, r.cz + 0.8, 0, { holo: true, glow: c });
    dLabel('回款 · 美元 → 人民币', r.x0 + 3.6, 1.85, r.z0 + 1.3, { c, size: 0.2 });
    dLabel('收款流', (r.x0 + r.x1) / 2, 1.95, r.z1 - 1.15, { c: '#3ef08a', size: 0.18 });
    deskDetail('07', c);
    dHs('现金流屏', '经营体检、现金流、预算差异，一眼看清赚了多少。', '出这个月的经营体检和现金流', r.x0 + 7.4, 2.3, zw + 0.1);
    dHs('本月对账', '对账月结、成本核算，一笔一笔对清。', '做这个月的对账月结', r.x1 - 5.2, 3.0, r.cz + 0.8);
    dHs('保险柜', '海外的钱合规收回来、换成人民币。', '规划海外回款怎么收、怎么换汇', r.x0 + 3.6, 1.2, r.z0 + 1.3);
    dHs('文件柜', '合同、发票和凭证归档，合同先做合规初审。', '把合同和发票归档并做初审', r.x1 - 3.3, 1.6, r.z0 + 1.0);
  },
  '11'(r, c) { // 建站大师：大屏上网页一块块拼起来（首页、商品页、结账页）、上线检查
    const zw = ZW(r);
    dPanel(liveTex(3000, 300, (g, w, h, tm) => {
      g.fillStyle = '#07111c'; g.fillRect(0, 0, w, h);
      const PAGES = [['首页', [['导航', 0, 0, 1, 0.12], ['主图横幅', 0, 0.16, 1, 0.38], ['爆款', 0, 0.58, 0.32, 0.36], ['新品', 0.34, 0.58, 0.32, 0.36], ['好评', 0.68, 0.58, 0.32, 0.36]]], ['商品页', [['导航', 0, 0, 1, 0.12], ['商品图', 0, 0.16, 0.46, 0.78], ['标题 · 价格', 0.5, 0.16, 0.5, 0.22], ['选规格', 0.5, 0.42, 0.5, 0.2], ['加入购物车', 0.5, 0.66, 0.5, 0.16]]], ['结账页', [['导航', 0, 0, 1, 0.12], ['收货地址', 0, 0.16, 0.6, 0.3], ['配送方式', 0, 0.5, 0.6, 0.2], ['订单摘要', 0.64, 0.16, 0.36, 0.5], ['去支付', 0.64, 0.7, 0.36, 0.16]]]];
      const cyc = (tm % 10) / 10;
      PAGES.forEach(([nm, blocks], p) => {
        const x0 = 60 + p * 1000, y0 = 22, ww = 880, hh = 256; rrect(g, x0, y0, ww, hh, 12, '#0d1b2b'); rrect(g, x0, y0, ww, 30, 12, '#16283d'); for (let j = 0; j < 3; j++) { g.fillStyle = ['#ff6b6b', '#ffd166', '#3ef08a'][j]; g.beginPath(); g.arc(x0 + 22 + j * 22, y0 + 15, 6, 0, 7); g.fill(); }
        ufont(g, 20, 600); g.fillStyle = '#9fdcff'; g.textBaseline = 'middle'; g.fillText(nm, x0 + 100, y0 + 16);
        const n = Math.floor(cyc * 7 * 1.4) - p; blocks.forEach(([bn, bx, by, bw, bh], k) => { if (k > n) return; const X = x0 + 14 + bx * (ww - 28), Y = y0 + 40 + by * (hh - 52), W2 = bw * (ww - 28) - 8, H2 = bh * (hh - 52) - 6; rrect(g, X, Y, W2, H2, 8, k === n ? c + '88' : '#8fd3ff2a'); ufont(g, 20, 600); g.fillStyle = '#e8f6ff'; g.fillText(bn, X + 12, Y + H2 / 2); });
      });
    }, 3), 12.2, 1.3, r.cx + 0.65, 1.55, zw + 0.068, 0, { frame: null });
    dPanel(liveTex(600, 420, (g, w, h, tm) => {
      g.clearRect(0, 0, w, h); rrect(g, 0, 0, w, h, 22, '#07111ce8'); g.fillStyle = c; g.fillRect(0, 0, w, 5);
      ufont(g, 34, 700); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText('上线前检查', 26, 22);
      const done = Math.floor(tm / 1.3) % 6;
      ['本地候选页预览', '广告像素已装', 'SEO 标题', 'AI 搜索优化', '结账测试'].forEach((n, k) => { const y = 88 + k * 64, ok = k < done; pill(g, 24, y, ok ? '✓' : '…', ok ? '#3ef08a' : '#8a90a0', 22, ok); ufont(g, 26, 500); g.fillStyle = ok ? '#e6f4ff' : '#8a90a0'; g.textBaseline = 'middle'; g.fillText(n, 96, y + 18); });
    }, 3), 1.3, 0.91, r.cx + 4.6, 2.55, r.cz + 0.7, 0, { holo: true, glow: c });
    deskDetail('11', c);
    dHs('网页屏墙', '搭独立站的页面结构、主题和商品页：首页、商品页、结账页一块块拼起来。', '搭独立站首页和商品页', r.cx - 3.5, 2.4, zw + 0.1);
    dHs('上线前检查', '页面先在本地出候选，预览检查过了再上线。', '出一版本地候选页面给我预览', r.cx + 4.6, 3.15, r.cz + 0.7);
    dHs('建站工位', '配广告像素，做 SEO 和 AI 搜索优化，让商品页被搜到。', '给商品页做 SEO 和 AI 搜索优化', r.cx, 1.6, r.cz + 0.7);
  },
  '15'(r, c) { // 市场分析（海关大师）：世界地图热点、市场卡片、各国进口量
    const zw = ZW(r), mx = r.cx - 0.6, my = 1.32, MW = 6.6, MH = 1.75, P = (u, v) => [mx + (u - 0.5) * MW, my + (0.5 - v) * MH, zw + 0.12];
    [['美国', 0.21, 0.42], ['英国', 0.445, 0.3], ['泰国', 0.715, 0.52], ['越南', 0.74, 0.5], ['马来西亚', 0.725, 0.62], ['印尼', 0.77, 0.69], ['菲律宾', 0.785, 0.54]].forEach(([n, u, v], k) => {
      const [x, y, z] = P(u, v), dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSoft, color: '#ffe3a0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); dot.position.set(x, y, z); dAdd(dot);
      DL.anim.push((tm) => { dot.scale.setScalar(0.28 + 0.14 * Math.sin(tm * 3 + k)); });
      dLabel(n, x + (k % 2 ? 0.25 : -0.05), y + 0.2 + (k % 3) * 0.08, z + 0.02, { c, size: 0.16, px: 34 });
    });
    [['美国', '需求大 · 竞争强', [0.9, 0.85, 0.6]], ['马来西亚', '增长快 · 门槛低', [0.65, 0.4, 0.35]], ['泰国', '内容电商活跃', [0.6, 0.5, 0.4]]].forEach(([n, d, v], k) => {
      dPanel(dTex((g, w, h) => { rrect(g, 0, 0, w, h, 20, '#140d06e8'); g.fillStyle = c; g.fillRect(0, 0, w, 5); ufont(g, 38, 800); g.fillStyle = '#fff'; g.textBaseline = 'top'; g.fillText(n, 24, 20); ufont(g, 24, 500); g.fillStyle = '#e6c9a0'; g.fillText(d, 24, 72); ['需求', '竞争', '门槛'].forEach((s, j) => { const y = 124 + j * 44; ufont(g, 22, 600); g.fillStyle = '#c9b8a0'; g.textBaseline = 'middle'; g.fillText(s, 24, y + 10); rrect(g, 90, y + 2, 300, 16, 8, '#ffffff14'); rrect(g, 90, y + 2, 300 * v[j], 16, 8, ['#3ef08a', '#ff7a59', '#ffd166'][j]); }); }, 420, 260), 1.1, 0.68, r.cx - 1.5 + k * 1.5, 2.55, r.cz - 0.4, 0, { holo: true, glow: c });
    });
    dLabel('各国进口量', r.cx + 3.75, 2.35, zw + 0.45, { c, size: 0.2 });
    deskDetail('15', c);
    dHs('世界地图墙', '看目标市场的需求、竞品和进入门槛。', '看三个目标市场的需求和竞品', mx - 1.8, 2.05, zw + 0.15);
    dHs('市场卡片', '几个市场放在一起比：需求、竞争、门槛。', '对比三个市场出调研报告', r.cx, 3.0, r.cz - 0.4);
    dHs('各国进口量', '按 HS 编码查这个商品在各国海关的进出口数据，看清盘子有多大。', '查这个商品在各国的进口量', r.cx + 3.75, 1.6, zw + 0.45);
    dHs('调研桌', '对比几个市场，出调研报告，存进知识库。', '出一份市场调研报告存进知识库', r.cx, 1.1, r.cz - 0.6);
  },
};
function genDetail(r, c, no) { // 学员自己的岗位：两块悬浮屏（每天做的事轮流亮 / 交付成果或成品图）+ 工位上的杂物和屏幕
  const s = SN(no), rl = s.role || {}, duties = s.inside, outs = (Array.isArray(rl.outputs) ? rl.outputs : []).filter((x) => typeof x === 'string').slice(0, 4), shots = HQ.recent(no);
  const zw = ZW(r), wd = Math.max(2.2, Math.min(3.4, (r.x1 - r.x0) / 2 - 0.7)), x1 = r.cx - wd / 2 - 0.15, x2 = r.cx + wd / 2 + 0.15, y = 2.2, z = zw + 0.9;
  dPanel(liveTex(1240, 820, (g, w, h, tm) => {
    uiHead(g, w, s.name, c, '每天在做的事 · 模拟', 44);
    const n = Math.min(5, duties.length), at = Math.floor(tm / 1.6) % Math.max(1, n);
    duties.slice(0, 5).forEach((d, k) => { const yy = 120 + k * 136; rrect(g, 40, yy, w - 80, 108, 18, k === at ? c + '55' : '#ffffff12'); ufont(g, 46, 700); g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.fillText((k < at ? '✓ ' : k === at ? '▶ ' : '· ') + d, 72, yy + 54); });
  }, 2), wd, wd * 0.66, x1, y, z, 0, { glow: c, holo: true });
  dPanel(liveTex(1240, 820, (g, w, h, tm) => {
    if (shots.length) { uiHead(g, w, '最近交付', c, '你放进来的成品', 44); shots.slice(0, 2).forEach((u, k) => drawImg(g, img(u), 40 + k * 600, 110, 560, 670)); return; }
    uiHead(g, w, '交付成果', c, '模拟', 44);
    (outs.length ? outs : ['今日小结']).forEach((o, k) => { const yy = 130 + k * 160, p = ((tm * 0.18 + k * 0.27) % 1); ufont(g, 44, 700); g.fillStyle = '#ffffff'; g.textBaseline = 'top'; g.fillText(o, 60, yy); rrect(g, 60, yy + 70, w - 120, 22, 11, '#ffffff14'); rrect(g, 60, yy + 70, (w - 120) * p, 22, 11, c); });
  }, 2), wd, wd * 0.66, x2, y, z, 0, { glow: c, holo: true });
  deskDetail(no, c);
  duties.slice(0, 2).forEach((d, k) => dHs(d, `${s.name}每天做的事：${d}。`, d, k ? x2 : x1, y + wd * 0.33 + 0.3, z));
}
function buildDetail(i) {
  clearDetail(); t0Detail = t;
  DL.g = new THREE.Group(); scene.add(DL.g);
  for (const k of pairOf(i)) { const s = STATIONS[k]; (HQ ? HQ.detail(s.no) : DETAIL[s.no])?.(R(s.no), s.c, s.no); }
}
function clearDetail() {
  if (!DL.g) return;
  scene.remove(DL.g);
  DL.g.traverse((o) => { o.geometry?.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach((m) => { if (!DL.shared.has(m)) m.dispose(); }); });
  DL.tex.forEach((tx) => tx.dispose()); DL.vids.forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); });
  DL.hs.forEach((h) => h.el.remove());
  Object.assign(DL, { g: null, anim: [], hs: [], tex: [], vids: [] });
}

/* 点房间：同一个 3D 场景，镜头约 0.8 秒平滑飞进这一间，其他房间裁掉；直接打开 ?room=XX 时一步到位 */
function openRoom(i, now = false) {
  const s = STATIONS[i]; if (!s || !s.geo) return openDesk(i);
  const switching = roomAt >= 0, snap = now || document.body.classList.contains('still');
  if (!switching) roomBack = { ...goal };
  stopFollow(); state.tour = false; roomAt = i; peek(-1); drag = null; vel.az = vel.pol = 0; stage.classList.remove('dragging');
  hideCard(); renderRoom();
  rv.hidden = false; document.body.classList.add('in-room');
  rArea = roomArea(); offTo();
  roomSet = new Set(pairOf(i)); Object.assign(goal, roomHome(i)); Object.assign(clipGoal, roomBox(i));
  for (const b of bubbles) { b.until = 0; b.el.classList.remove('on'); }
  buildDetail(i);
  if (snap) { Object.assign(cam, goal); Object.assign(clipCur, clipGoal); offTo(true); stepClip(0); rv.classList.add('snap', 'open'); setTimeout(() => rv.classList.remove('snap'), 600); }
  else setTimeout(() => rv.classList.add('open'), 30); // 不用 requestAnimationFrame：后台标签页里它不跑
  setTimeout(() => $('#rv-back').focus({ preventScroll: true }), 50);
}
function closeRoom() {
  if (roomAt < 0) return;
  hideCard(); clearDetail();
  roomAt = -1; roomSet = new Set(); Object.assign(clipGoal, FULL);
  if (roomBack) Object.assign(goal, roomBack);
  offTo();
  vel.az = vel.pol = 0;
  rv.classList.remove('open', 'img'); document.body.classList.remove('in-room');
  for (const b of bubbles) { b.until = 0; b.el.classList.remove('on'); }
  setTimeout(() => { if (roomAt < 0) rv.hidden = true; }, 420);
}
$('#rv-back').addEventListener('click', closeRoom);
$('#rv-send').addEventListener('click', () => { if (roomAt >= 0) openDesk(roomAt); });
$('#rv-enter').addEventListener('click', () => { if (roomAt >= 0) enter(roomAt); });
// Esc / 回退键：派活面板开着时先关面板（原来的逻辑）；否则从房间回总部；← → 换房间
window.addEventListener('keydown', (e) => {
  if (roomAt < 0) return;
  const typing = e.target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
  const up = e.key === 'Escape' || (e.key === 'Backspace' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey);
  if (state.desk >= 0 || !viewer.hidden || !account.hidden) return;
  if (up || e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); }
  if (up) closeRoom();
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = STATIONS.length; openRoom((roomAt + (e.key === 'ArrowRight' ? 1 : -1) + n) % n); }
}, true);
setInterval(() => { if (roomAt >= 0 && !document.hidden) renderRoom(); }, 1000);

window.addEventListener('resize', resize);
resize();
{ /* 两栏内容后到（字体、动态、分组说明）会把栏撑高：栏的大小变了就重算楼的位置 */
  let rt = 0, last = '';
  const ro = new ResizeObserver(() => { const k = ['.bottom', '.rcol'].map((q) => { const b = $(q).getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height); }).join(); if (k === last) return; last = k; clearTimeout(rt); rt = setTimeout(resize, 120); });
  ['.bottom', '.rcol'].forEach((q) => ro.observe($(q)));
  document.fonts?.ready?.then(() => resize());
}
{ // ?az=1.2&pol=1.1&zoom=0.6&look=03 打开时就是那个角度（截图核对用）
  const q = new URLSearchParams(location.search), n = (k) => (q.has(k) ? +q.get(k) : NaN);
  if (!isNaN(n('az'))) cam.az = goal.az = n('az');
  if (!isNaN(n('pol'))) cam.pol = goal.pol = clamp(n('pol'), POL_MIN, POL_MAX);
  if (!isNaN(n('zoom'))) cam.dist = goal.dist = clamp(overviewDist * n('zoom'), ...zoomRange());
  const lk = STATIONS.find((st) => st.no === q.get('look'))?.geo; if (lk) { cam.tx = goal.tx = lk.cx; cam.tz = goal.tz = lk.cz; } // ?look=03 镜头对准那一间（截图核对用）
} applyView(); renderHud(); renderTasks(); renderSelection();
setCam(camera, cam); renderer.render(scene, camera); // 先同步画一帧（后台打开也不黑），名称牌也先摆好
STATIONS.forEach((s) => { if (s.anchor3) place2d(s.tag, s.anchor3, s.tdx, s.tdy); }); PLACES.forEach((p) => { if (p.anchor3) place2d(p.tag, p.anchor3); });
requestAnimationFrame(frame);
setTimeout(() => stage.classList.add('ready'), 1500);
artReady = true;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
canvas.addEventListener('webglcontextrestored', () => window.location.reload());

/* 打开时先让场景跑一会儿：一进来就有两三单在路上 */
if (PPL) {
  simFast = true; const pre = QS.has('nopre') ? 0 : 60;
  for (let k = 0; k < pre * 20; k++) simStep(0.05);
  simFast = false;
  for (const P of PP) if (P.shot) endShot(P, false);
  if (QS.has('freeze') && !QS.has('run')) { // ?freeze=1 不跑单：再走 4 秒（冒出头顶的话）后停住，同步画一帧（截图用）
    for (let k = 0; k < 80; k++) simStep(0.05);
    for (const r of LOOPS.values()) r.mixer.update(0.3);
    for (const P of PP) if (P.shot) P.shot.r.mixer.update(Math.max(0, simT - P.shot.start));
    simFrozen = true; document.body.classList.add('still'); pplStep(0); setCam(camera, cam); renderer.render(scene, camera); pplPost();
    STATIONS.forEach((s) => { if (s.anchor3) place2d(s.tag, s.anchor3, s.tdx, s.tdy); }); PLACES.forEach((p) => { if (p.anchor3) place2d(p.tag, p.anchor3); });
  }
  if (QS.has('run')) {
    runO = startOrder(true); startFollow(runO, true); runBtn();
    const sk = QS.get('seek');
    if (sk) { const key = sk === 'lobby' ? 'lobby' : sk; for (let k = 0; k < 4000 && !(runO.hit[key] != null && simT > runO.hit[key] + (key === 'lobby' ? 0.3 : 0.7)); k++) simStep(0.025); }
    for (const r of LOOPS.values()) r.mixer.update(0.3);
    for (const P of PP) if (P.shot) P.shot.r.mixer.update(Math.max(0, simT - P.shot.start));
    if (QS.has('freeze')) { simFrozen = true; document.body.classList.add('still'); }
    pplStep(0); Object.assign(cam, goal); setCam(camera, cam); renderer.render(scene, camera); pplPost(); // 快进完：镜头直接摆到那一站，先画一帧（截图不等动画）
    STATIONS.forEach((s) => { if (s.anchor3) place2d(s.tag, s.anchor3, s.tdx, s.tdy); }); PLACES.forEach((p) => { if (p.anchor3) place2d(p.tag, p.anchor3); });
  }
}

// 地址带 ?still=1 关掉过渡动画（截图核对用）；?room=03 直接打开那一间
if (new URLSearchParams(location.search).has('still')) document.body.classList.add('still');
{ const no = new URLSearchParams(location.search).get('room'); const i = STATIONS.findIndex((x) => x.no === no); if (i >= 0) openRoom(i, true); } // 直接打开那一间：马上显示，不等镜头和渐变
