# 接入目录

核对日期：2026-11-28。资料来自各平台官方开发者站、官方 GitHub、官方帮助中心和 Claude 连接器目录；只有第三方或搜索摘要来源的标“二手”或“未核实”，没查到的写“未查到”。老板问“能不能接”时，只用下面的“一句话回答”表答；后面各平台的细节是给 AI 写 SOP 时查的，不念给老板听。这份目录只回答“这个平台能接什么、要什么条件”；先接什么由[接入需求深挖](connect-discovery.md)定，怎么带着做见[接入 SOP](connect-sop.md)，接的规矩见[接接口](connect-guide.md)。生成工作台时，本文件会复制一份到工作台文件夹的 `给AI看的说明/`。

## 老板问“能不能接”时

1. **先说能还是不能。** 第一句只用这四种说法之一：“能”“能一部分”“只能导表”“暂时不能”，以下面的“一句话回答”表为准。
2. **再说边界，一两句。** 能看到什么、能让 AI 做什么、不能做什么、要什么条件（付费、地区、套餐）；会花钱、发给买家或退款的，点明“Cap 规定每次都要你确认”。
3. **不讲技术。** 不说 MCP、API、OAuth、令牌、接口文档这些词；非说不可时用[接接口](connect-guide.md#跟老板解释时这样说)里的白话。
4. **不主动展开步骤。** 最后只问一句“要我带你接吗？”（能一部分的，问“要我带你接哪一块？”）。正在按接入 SOP 做某一项时被问到：不问这句，改说“我先记进清单的‘以后再接’，我们接着第 x 步”，免得一条回复留两个出口。他说要，再按[接入需求深挖](connect-discovery.md)和[接入 SOP](connect-sop.md) 一步一步带，交给表里“交给谁”那一列的大师。
5. **拿不准就直说。** 表里写着“待核实”的、或平台不在表里的，说“这个我还没核实，先帮你查一下官方说明”；能上网就查，查不到就说不确定，不说能。

示例：

> 老板：TikTok Shop 能接吗？
> 船长：能一部分。投流能接：AI 能看广告花了多少、带来多少成交，也能帮你开和调 GMV Max，每次花钱都要你点头。店铺订单：美国、墨西哥、欧洲站可以经第三方 AfterShip 看（要付费），其他站要每天从卖家中心导一次表。要我带你接哪一块？

### 四档怎么定（维护者和 AI 都按这个判）

| 档位 | 标准 |
|---|---|
| 能 | Claude 连接器目录里能直接添加，或粘贴一个官方连接器网址再登录授权就能用；平台官方的，或 Claude 目录里认证过的第三方（如 Buffer、Metricool、AfterShip） |
| 能一部分 | 只有一部分功能能接；或者要在电脑上装官方工具、建应用、在连接器里填钥匙、自己拿钥匙让 AI 写小脚本（AI 带着做，偏难） |
| 只能导表 | 官方接口要资质审核、公司材料、IP 白名单或回调服务器，新手做不了；后台能导出表格 |
| 暂时不能 | 没有可用的办法，或平台规则禁止 |

- **按 Cap 现在会做的事答。** 平台有官方入口、但 Cap 对应大师明确不接的，按 Cap 的做法答，并说一句“平台另有官方入口，Cap 暂未接”（例如投流大师只直连 TikTok，Meta、Google、亚马逊广告只用导出报表）。
- **平台不拦，Cap 拦。** 花钱、发给买家、退款、群发这些动作，很多平台本身不会再问一次；Cap 的规定是每次都要老板确认（[共用交接约定 §4](../../cap-skill/references/shared-contracts.md#4-授权与执行)），边界里写成“Cap 规定每次都要你确认”。
- **第三方认证连接器可以用，要说清是第三方。** Buffer、Metricool、AfterShip Channels 这类不是平台官方，数据经它们处理，多半收费。社区维护的工具不算，不默认推荐。
- **Claude 自身的限制。** Claude 免费版只能加 1 个“粘贴网址”的自定义连接器；Team、Enterprise 版要组织所有者先开启。要装命令行工具或读本机文件夹的（如 Chatwoot 命令行、飞书 lark-cli、Obsidian），只能在 Claude Code 这类能跑命令的环境里用，网页版不行。

## 一句话回答：能不能接

### 店铺与独立站

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| TikTok Shop | 能一部分 | 投流：AI 能看广告花费、成交、ROI，能开、调 GMV Max 和 Smart+。店铺订单：美国、墨西哥、欧洲站可经 AfterShip Channels 看订单、商品、店铺 GMV | TikTok 没有给新手的店铺官方接入；AfterShip Channels 是第三方，要付费，东南亚站不支持，它也能发商品但 Cap 上架不走它；其他情况订单要导表；平台不拦花钱，Cap 规定每次花钱都要你确认 | 投流：投流大师；订单：工作台 |
| TikTok Shop 买家站内信、评论 | 暂时不能 | 用卖家中心自带的自动回复、快捷回复 | 没有给外部 AI 的接入 | 店铺篇 |
| Shopify | 能 | AI 能看订单、商品、库存、客户、销售数据，能改商品、库存、商品集合，能建折扣码 | 连接时在店铺后台选一次“只看”还是“能改”，给高了只能卸载重装；不能退款、取消订单，不能改套餐、收款、税费、域名，不能发布正式主题 | 看数据：工作台；页面：建站大师；推商品：上架大师 |
| SHOPLINE 全球版 | 能 | AI 能看订单和销售，能批量改商品、库存 | 先确认是全球版；店主或管理员授权；每个工具可设“允许 / 需批准 / 禁止”，改动类设“需批准” | 工作台 |
| SHOPLINE 台港版 | 能一部分 | AI 能看订单、商品、库存、顾客，能建优惠（满额满件、免运费）、发券 | 要有开放接口功能（方案自带或加购），找顾问开通；店长不能给自己开，要另建管理员；优惠建好默认下架，要你回后台上架 | 工作台 |
| Wix | 能 | AI 能看和管理站点、订单、商品，能建站、改站、发布 | 官方工具默认全开，改动和发布直接生效；在 Claude 里把写操作设成“需批准” | 工作台 |
| BigCommerce | 能一部分 | AI 能看订单摘要，能改商品价格库存、建商品、建促销、退款 | 还在测试，只有店主能开；要粘贴连接器网址；每项权限默认“无”，要逐项给；给了订单“可修改”就能真实退款、撤不回，只给“只看” | 工作台 |
| WooCommerce | 能一部分 | AI 能看订单、改订单状态、加备注，能建改删商品 | 官方还是开发者预览版：要装插件、建应用密码、网站用 HTTPS、电脑装 Node.js；先导表最稳 | 工作台 |
| 店匠 | 能一部分 | AI 能看和管理商品、订单、折扣、顾客 | 只能在 Claude Code 里用：装 Node.js 和店匠官方命令行工具，再浏览器授权；退款、取消订单官方要求先预演再确认 | 工作台 |

### 第三方电商平台

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| 亚马逊 | 能一部分 | 美国站：AI 能看销售、刊登、价格、库存、费用、订单，改刊登、改价要你批准 | 只开放美国站、还在测试，要专业销售计划；其他站导表；广告数据另接（见亚马逊广告） | 工作台 |
| 沃尔玛、Ozon | 能一部分 | 你在卖家后台自己拿钥匙，AI 写小脚本把订单等数据接进工作台 | 偏难；Ozon 钥匙 3 个月要换一次 | 工作台 |
| eBay、Etsy、美客多 | 只能导表 | 后台导订单、商品 | 官方接口要开发者注册和授权回调地址；它们的官方 AI 工具只能查文档或要本机运行，接不了店铺 | 工作台 |
| Shopee、Lazada、Temu、SHEIN、速卖通 | 只能导表 | 后台导订单、收入、对账（位置以后台为准） | 官方接口要资质审核、IP 白名单 | 工作台 |

### 广告与数据分析

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| TikTok 广告（含 GMV Max） | 能 | AI 能看花费、成交、ROI，能开、改 Smart+ 和 GMV Max、调预算 | 授权 30 天要重做；可用工具因地区和账户不同；平台不拦花钱，Cap 规定每次花钱都要你确认 | 投流大师 |
| Meta、Google Ads、亚马逊广告、微软广告、Snapchat | 只能导表 | 导出报表给投流大师分析、出计划 | 这几家平台有官方 AI 入口，但 Cap 投流大师目前只直连 TikTok，不连这几家账户；改广告你在后台操作 | 投流大师 |
| Pinterest、Reddit 广告 | 只能导表 | 导出报表给投流大师分析 | 没有对外开放的官方 AI 入口 | 投流大师 |
| GA4（网站流量） | 能一部分 | AI 能看网站流量（只看） | 要在电脑上装官方工具、在 Google 云后台配置，偏难 | 流量大师 |
| Google Search Console | 只能导表 | 导出搜索报表（最多约 1,000 行）给流量大师 | 没有官方 AI 入口 | 流量大师 |
| Google Merchant Center | 能一部分 | AI 能看商品状态、问题、报表 | 官方标为实验性测试版；要 Google 云配置，只给了 Claude Code 的接法 | 工作台 |

### 选品

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| FastMoss | 能 | AI 能查 TikTok 商品销量、达人、店铺、视频、榜单 | 付费：每月 $16 起（Basic 每月 500 次额度），有 3 天试用；要粘贴连接器网址；数据是估算 | 选品大师 |
| Kalodata | 能一部分 | 装官方 Kalodata Skill、填钥匙后，AI 能查 TikTok Shop 商品、店铺、达人、视频、直播、榜单；网页端能导商品表和达人表 | 按次扣积分，会花钱；要在 Claude Code 这类能跑命令的环境里用，安装前按 GitHub 侦察三道关审；数据是估算 | 选品大师（参考） |
| EchoTik | 能一部分 | AI 能查 TikTok 视频、热搜、商品；官方说也能查达人、店铺、直播 | 要单独的 Open API 账号（Pro 及以上会员才带调用）；要在连接器里填账号密码，偏难，别外发；数据是估算 | 选品大师（参考） |
| Helium 10 | 能 | AI 能查亚马逊关键词、竞品、排名、利润、库存、广告数据；你同意后能改广告出价和预算 | 要 Diamond 套餐（年付每月 $279），含 1,000 次调用，超出另买；利润和广告数据要先把亚马逊卖家账号接进 Helium 10；改广告会花钱，Cap 规定每次都要你确认 | 选品大师（参考） |
| Jungle Scout、Keepa | 能一部分 | 你拿钥匙后，AI 写小脚本查亚马逊销量估算、关键词、价格历史 | Jungle Scout 接口只给 Growth Accelerator、Brand Owner 会员另买调用包（1,000 次 $29），它的 AI 直连只给企业版；Keepa 接口单独按月订阅 | 选品大师（参考） |
| Google Trends | 只能导表 | 网页上每张图都能下载 CSV | 官方接口还在内测、要申请 | 选品大师（参考） |

### 货源代发

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| DSers | 能 | AI 能从速卖通、阿里巴巴、1688 找货，改商品和定价，发布到店铺，看订单物流，能下单付款 | 要 Advanced 套餐（$19.9/月）以上；要粘贴连接器网址再登录；下单付款 Cap 规定每次要你确认；上架大师的说明目前按社区版写，正在评估换成这个官方版 | 上架大师 |
| CJ | 能 | AI 能查商品、库存、运费、物流，能建订单、用余额付款、发起纠纷 | 要粘贴连接器网址，网址里带钥匙，别外发；Cap 没有 CJ 下单的专门流程，下单付款每次要你确认 | 工作台 |
| AutoDS | 能一部分 | AI 能找品、看报表和订单物流，能导入商品、改价、发布 | 要付费订阅（有 $1 试用）；官方说能在 Claude 连接器里搜到，但公开目录没找到，接入前先在 AutoDS 后台确认 | 工作台 |
| Zendrop | 能一部分 | AI 能看订单、物流、营收、退款，能触发发货、改收货地址 | 要粘贴连接器网址，并在 Zendrop 生成钥匙（可限只读）；改地址、发货要你确认 | 工作台 |
| 速卖通代发、1688 | 暂时不能 | 要从这两处找货，用 DSers | 官方接口门槛高；没找到官方的订单导出说明 | 上架大师 |

### ERP

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| 领星 | 能一部分 | 官方 MCP：AI 能看订单、FBA 库存、利润、广告、采购、物流，也能改广告、发货 | 只给付费用户，管理员在后台“开放接口”里开启；钥匙填在连接器里，别外发；写操作要你确认 | 岗位大师 |
| 易仓 | 能一部分 | 官方 2026-08 发布“万多 MCP”，称能查销量、订单、库存、利润、广告 | 待核实：是否支持 Claude、怎么收费，官方没写 | 岗位大师 |
| 积加、马帮、店小秘 | 只能导表 | 后台导订单、库存、利润报表 | 没有官方 AI 入口；“店小秘”和阿里的“店小蜜”不是一个产品 | 岗位大师 |

### 物流

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| AfterShip | 能 | 官方连接器：AI 能批量查自家运单、找异常件、查退货；你确认后能改运单、审批退货 | 要付费套餐（Tracking $49/月起）；审批过的退货撤不回；它的公开查件工具只能查单个快递、只限个人用 | 工作台 |
| Shippo | 能 | AI 能比价、查轨迹，能买面单 | 买面单真扣钱，要你确认；折扣承运商主要覆盖美国发货，从中国直发基本用不上 | 工作台 |
| 17TRACK、ShipStation | 能一部分 | 你拿钥匙后，AI 写小脚本批量查轨迹 | 17TRACK 新号一次性送 200 单，之后付费；ShipStation 要 $29.99/月 以上套餐 | 工作台 |
| 云途、燕文、递四方 | 只能导表 | 物流商后台查和导出 | 接口只给签约客户（燕文已核实，另两家待核实）；不是签约客户的用 17TRACK 或 AfterShip 查轨迹 | 工作台 |

### 客服

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| Chatwoot | 能一部分 | 在 Claude Code 里装 Chatwoot 官方命令行工具后，AI 能看会话、回消息、改状态、指派、打标签 | 要装工具、填网址、钥匙、账户 ID，网页版 Claude 用不了；回复买家看得见、撤不回，Cap 规定发前给你看全文确认 | 客服大师 |
| Instagram 私信、Facebook 主页私信 | 能一部分 | 接进 Chatwoot 后，AI 能看消息、起草回复 | Chatwoot 云版要 Startups 起的付费套餐（每坐席每月 $19）；Instagram 要商业账号；买家先发，24 小时内才能自由回复 | 客服大师 |
| TikTok 企业号私信 | 能一部分 | 接进 Chatwoot 后，AI 能看消息、起草回复 | 要 TikTok 商业账号；欧洲经济区、瑞士、英国用不了；买家先发，48 小时内能回；不含 TikTok Shop 买家站内信和评论 | 客服大师 |
| WhatsApp | 能一部分 | 接进 Chatwoot（有快速注册） | 偏难：Chatwoot 付费套餐，先办好 Meta 企业资料和付款方式；24 小时外只能发审核过的模板；按条收费，客服回复每号每月前 1,000 条免费 | 客服大师 |
| Telegram、LINE、邮件 | 能一部分 | 接进 Chatwoot 统一收件箱 | 各自要官方账号或邮箱设置 | 客服大师 |
| Gorgias | 能 | AI 能看工单、回复、加备注、改状态和标签 | 要付费 Helpdesk 套餐；回复买家 Cap 规定要你确认；Cap 的客服流程按 Chatwoot 写，Gorgias 没有专门流程 | 工作台 |
| Zendesk | 能一部分 | 写程序能读写工单 | 官方 AI 接入宣布在测试，还没找到公开入口；旧的钥匙接法 2027-04-30 全部停用；要付费套餐 | 客服大师（迁移） |

### 邮件营销

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| Klaviyo、Omnisend | 能 | AI 能看订阅者和活动数据，能建活动；Klaviyo 还能直接群发、改订阅状态 | 授权时先选只读（Omnisend 有只读预设）；群发、改订阅 Cap 规定要你确认 | 营销大师 |
| Mailchimp | 能一部分 | 官方连接器能做营销计划、写邮件、存成草稿 | 不能发送，读不到受众数据 | 营销大师 |

### 社媒

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| TikTok、Instagram、YouTube、Pinterest、Facebook、X 排期发帖 | 能 | 经 Buffer 或 Metricool 连接器：AI 能起草、排期发帖，看发布数据 | 两家是 Claude 目录认证的第三方，不是平台官方；要你在 Buffer 里确认才发；免费版有限额（Buffer 3 个频道、每频道排 10 条）；TikTok 经它发用不了音乐库和特效 | 社媒大师 |
| 自己写程序直接发 TikTok | 暂时不能 | — | TikTok 官方不接受“只给自己账号上传”的工具，没审核只能发仅自己可见 | — |
| Instagram、YouTube 看账号数据 | 能一部分 | 截图或后台导出给社媒大师分析；会配置的可以写小脚本接官方接口 | 偏难 | 社媒大师 |
| X 官方接口 | 能一部分 | AI 能读帖子、发帖 | 要建 X 开发者应用并预充值；发一条 $0.015，带链接 $0.20 | 社媒大师 |

### 评价

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| Judge.me、Loox | 能一部分 | 后台导评价表；你拿钥匙后，AI 写小脚本读评价（Judge.me 还能建评价、发索评邮件） | Loox 接口只有 Convert、Unlimited 套餐有；Judge.me 钥匙是全权限，泄露只能找客服换；数据里有买家邮箱，只用汇总 | 工作台 |
| Trustpilot | 能一部分 | 写小脚本能读评价 | 要有 API 模块（付费，问销售） | 工作台 |

### 设计与素材

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| Canva | 能 | 官方连接器：AI 能生成、修改、导出设计 | 部分功能要更高套餐；Cap 没有专门的 Canva 流程 | — |
| APIMart（出图出视频） | 能一部分 | 船长素材大师已经封装好 | 素材大师在 Cap-skill 安装包里，第一次用时它自己装好素材程序；要填自己的钥匙；按量付费 | 素材大师 |

### 办公与自动化

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| Google 表格 | 能 | Claude 官方 Google 表格连接器：AI 能读、改、新建表格 | 用 Google 账号授权；公司账号要管理员先信任 Claude | 工作台 |
| Notion、Airtable | 能 | AI 能读写页面、数据库、表格 | 写之前跟你确认；Airtable 免费版每个工作区每月 1,000 次 | 工作台 |
| Obsidian | 能 | AI 直接读写你的笔记 | 只在 Claude Code 或能读本地文件夹时可用，网页版不行 | 船长知识库大师 |
| 飞书、钉钉、企业微信 | 能一部分 | 装官方命令行工具或 MCP 后，AI 能读写飞书多维表格和文档、企业微信文档和智能表格；钉钉主要是通讯录、待办、日程 | Claude 目录里没有，只能在 Claude Code 里装；飞书要建自建应用、管理员审核；钉钉要成为开发者、建应用；企业微信扫码绑机器人；群通知 Cap 暂不做（工作台脚本只读、不发消息） | 工作台 |
| Zapier、Make | 能 | AI 能调用 Zapier、Make 已支持的应用，建自动化把数据汇进表格 | 平台本身没接口的，它们也拿不到；按任务次数收费，免费版额度很小 | 工作台 |
| n8n | 能一部分 | AI 能搜索、新建、测试、运行工作流 | 要 n8n 云版（付费）或自己搭；管理员先打开实例级 MCP | 工作台 |

### 收款与财务

| 平台 | 能不能 | 能接什么 | 边界 | 交给谁 |
|---|---|---|---|---|
| Wise | 能 | AI 能看余额、转账记录、收款人、汇率和费用 | 只读，动不了钱 | 岗位大师 |
| Airwallex | 能 | AI 能看余额、流水、汇率；还能开卡、加收款人、开发票 | 不会转账换汇付款，但不是只读：授权时只勾需要的，关掉自动批准；别连成带 Developer 的沙盒版 | 岗位大师 |
| Stripe | 能 | AI 能看交易、余额，能建发票、收款链接、订阅 | 中国大陆不在 Stripe 支持国家里（香港可以）；退款要在 Stripe 后台人工批准；授权 14 天要重做 | 岗位大师 |
| PayPal | 能 | AI 能看交易、订单、争议；也能开发票、收款、退款 | 要商家账号；PayPal 没有只读模式，在 Claude 里把写入类工具关掉或设成每次批准 | 岗位大师 |
| QuickBooks | 能 | AI 能看报表，能建、改、发发票和报价 | 官方连接器目前只对美国客户开放；建的发票马上进账，发出前要你审 | 岗位大师 |
| Xero | 能 | AI 能看账（只读） | 要 Xero 订阅 | 岗位大师 |
| PingPong、连连、万里汇、Payoneer | 只能导表 | 后台导交易明细给岗位大师对账 | 没有给 AI 用的官方入口 | 岗位大师 |

## 怎么用

1. 找到老板用的平台，先看“官方接口门槛”：他现在的条件做不到的，放进接入清单的“以后再接”。
2. 按“建议起步”定第一步：多数平台先用导出表（1 级）；有官方 Claude 连接器或官方 MCP、门槛又低的，可以从 2 级开始。
3. 写 SOP 前打开对应的官方入口核对一遍；离核对日期超过 3 个月、或标着“未核实”“二手”的，必须先核对，查不到就照实说，不编。
4. 难度 1–5：1 = 导出表就够；2 = 官方连接器或官方 MCP，点授权就能用；3 = 自助拿钥匙、写简单脚本；4 = 要资质审核、签名或 IP 白名单；5 = 要公司主体、多轮审核和较复杂的代码。

## 通用规矩

- **官方 MCP**只算平台自己出的或官方合作的；Claude 连接器目录里认证过的第三方连接器（Buffer、Metricool、AfterShip Channels 等）也可以用，但要说清是第三方、数据经它处理、多半收费。社区维护的 MCP、插件、抓取服务不默认推荐；老板点名要用时说清不是官方的，按 [GitHub 侦察](github-scout.md)的三道关处理。
- **从只读开始。** 很多官方 MCP 能写：建广告、改预算、改价、下单付款、退款、买面单。写入不交给工作台和连接脚本，回到对话里交给对应的 Cap 大师，按[共用交接约定 §4](../../cap-skill/references/shared-contracts.md#4-授权与执行)逐项批准；会花钱的先说清花多少、怎么停。
- **授权由老板本人做。** 在平台官方页面登录、点同意、填店铺主账号（例如 Lazada 加白名单、Temu 和 SHEIN 授权、亚马逊自我授权），都由老板本人操作；AI 不代填密码，不代点授权。
- **有的地址本身就是钥匙。** 飞书远程 MCP、钉钉 MCP 广场、CJ 远程 MCP 的接入地址，群机器人 webhook 地址，EchoTik 写在配置里的账号密码，都等同密码：不发群、不截图外发、不写进页面和 `data/`。
- **第三方数据是估算。** FastMoss、EchoTik、Helium 10、Jungle Scout、Keepa 等的销量、GMV 是估算，不是平台官方数据，写进工作台和汇报时标来源。
- **中国大陆主体**：多数平台官方没写限制，目录里写“未查到”的，不当成可以，也不当成不行；按平台当前入驻要求核对。

## 快速索引：按老板想要的效果

| 老板想要 | 先试 | 再升级 |
|---|---|---|
| 看今日订单、今日成交 | 店铺后台导出订单表（1 级） | Shopify、SHOPLINE 全球版、Wix 有官方 Claude 连接器；亚马逊美国站有官方连接器；TikTok Shop 美国、墨西哥、欧洲站可经第三方 AfterShip Channels（付费），其他站只能导表 |
| 看广告花费、ROAS | 广告后台导出报表（1 级） | TikTok 广告（含 GMV Max）交投流大师直连；Meta、Google、亚马逊等导出报表给投流大师分析（Cap 暂不连这几家账户） |
| 让 AI 帮着投流（TikTok Shop 的 GMV Max、普通广告） | 先让投流大师只读看现有计划 | 投流大师用 TikTok 官方广告 MCP 出计划，老板确认后建计划、改预算（4 级，每次花钱先说清） |
| 选品数据 | 选品工具网页导出 | FastMoss 官方 MCP（付费）交选品大师 |
| 代发订单、物流 | DSers、CJ 后台 | DSers、CJ 官方 MCP（默认只读） |
| 物流轨迹 | 物流商后台查 | AfterShip 官方连接器（付费）；17TRACK 接口；签约物流商的接口 |
| 收款、回款 | 收款平台后台导出交易表 | Wise、Airwallex 官方 MCP（只读部分） |
| 记表格、做日报 | 飞书或 Excel 手工表 | Google 表格、Notion、Airtable 官方连接器；飞书 lark-cli（只能在 Claude Code 里） |
| 待回消息、差评数 | 客服、评价工具后台导出 | Gorgias 官方 MCP；Chatwoot 官方命令行（只读起步） |
| 邮件营销数据 | 后台导出活动报表 | Klaviyo、Omnisend 官方 MCP（先开只读） |
| 群里收通知 | — | Cap 暂不做：工作台的连接脚本只读、不发消息 |
| 平台没有接口、又不想写代码 | 导出表 | Zapier、Make、n8n 只对它们已支持的平台有效，能把数据搬进在线表格 |

## TikTok Shop 与独立站

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 官方接口门槛 | 难度 |
|---|---|---|---|---|
| TikTok Shop | 投流（普通广告、Smart+、GMV Max）：TikTok 官方广告 MCP，交投流大师；全店订单、商品、结算：卖家中心导出表（美国、墨西哥、欧洲站也可经第三方 AfterShip Channels 看，付费） | 投流：**有**，TikTok for Business MCP Server（广告账号授权即可，能读能写，见“广告与数据分析”）；店铺后台：**没有店铺 MCP**，官方 TTS Open Toolkit CLI 只辅助开发，读不到店铺订单 | 投流：店铺已绑定广告账户、GMV Max 可用；店铺开放接口：已开店并通过 KYB/KYC，跨境卖家注册自研开发者要有平台分配的客户经理（AM、SKM 或 GKA）资格，美国、英国还要合规审核 3 周以上 | 投流 MCP 2 / 导出 1 / 店铺接口 5 |
| Shopify | 官方 Claude 连接器（只读起步） | 有：Shopify connector for Claude（Made by Shopify）；Dev MCP（只查文档）；CLI `store execute` | 有店铺，店主或员工在后台批准；2026-01-01 起自定义应用只能在 Dev Dashboard 建 | 连接器 2 / 写接口 4 |
| SHOPLINE 全球版 | 官方 Claude 连接器 | 有：SHOPLINE Connector for Claude；Developer MCP（只查文档） | 店主授权，所有方案可用 | 2 |
| SHOPLINE 台港版 | 后台导出 | 有：官方零售 MCP（台湾、香港） | 要有 OpenAPI 功能（方案自带或加购），顾问开通 | 3 |
| Wix | 官方 Wix MCP | 有：`https://mcp.wix.com/mcp`，Claude 内置连接器 | Wix 账号；API key 只有所有者能建 | 2 |
| BigCommerce | Store Management MCP 只读 | 有：Store Management MCP（Early access）、Storefront MCP | 店主开启，再按用户逐项授权 | MCP 2 / 接口 3 |
| WooCommerce | 后台导出 CSV | 有（开发者预览）：WordPress MCP Adapter | 自托管站点，管理员自己开；要 HTTPS | 3 |
| 店匠 Shoplazza | 后台导出 .xlsx，或后台内置 AI 助手 Athena | 未查到 MCP；有官方 AI Toolkit（CLI 加 Agent Skills） | 有店铺；私有应用后台直接建，不用审核 | 导出 1 / CLI 3 |

### TikTok Shop
- **分两块看。** 投流这块（普通广告、Smart+、Product / LIVE GMV Max）走 TikTok 官方广告 MCP：用 TikTok for Business 广告账号在官方页面授权就能接，不用开发者资质，也不用写代码；能读广告报表和 GMV Max 的花费、成交、ROI，能建计划、改预算和 ROI 目标，也就是自动投流。真实读取和任何写入都交给[投流大师](../../cap-tiktok-ads/SKILL.md)：开投前先过它的第 0 步（在售商品、素材、成交信号、亏损停止线），每次花钱的写入都附花钱说明、等老板回“确认执行”。前提是店铺已和广告账户绑定、GMV Max 对这家店可用，以投流大师读到的当前工具和资格为准。
- GMV Max 报的总成交只算计划覆盖的商品、而且含自然流量，不等于全店订单；工作台的“今日订单”“今日成交”要全店数字，仍用卖家中心导出表。
- 店铺后台这块（全店订单、商品、结算、客服）没有 TikTok 官方给新手的店铺 MCP，开放接口门槛高，新手先导出表。
- 第三方路线：Claude 目录里有 AfterShip Channels for TikTok Shop（Anthropic 认证的第三方连接器），能看订单同步、商品刊登、店铺 GMV，也能发布商品、找达人；支持美国、墨西哥和 14 个欧洲站，不支持东南亚，达人功能只限美国，可能收费。它不是 TikTok 官方；Cap 上架大师不走它发商品。入口 `https://www.aftership.com/docs/channels-mcp/overview`。
- 能读（开放平台）：商品、订单、履约物流、退货退款、财务结算、促销、联盟、店铺与商品表现、客服会话。能写：商品上下架与库存、发货、退货退款处理、促销、客服发消息。
- 官方入口：Partner Center 开发者指南 `https://partner.tiktokshop.com/docv2/page/developer-onboarding`；开发者类型 `https://partner.tiktokshop.com/docv2/page/tts-developer-types`；自研开发者资格 `https://partner.tiktokshop.com/docv2/page/seller-developer-onboarding-onepager`；TTS Open Toolkit `https://partner.tiktokshop.com/docv2/page/tts-open-toolkit-ai-agents`。
- 门槛要点：自研应用（Custom App）只能绑自己的一家店；已有卖家账号的不能再注册服务商（ISV）。跨境新手没有客户经理资格会报错 36010071，注册不了，大多数卡在这里。泰国、新加坡、菲律宾、越南、印尼、马来西亚的本地卖家走普通资质审核。安全审核表单用英文填，连续 3 次被拒会被拉黑。
- 官方地区表 16 国（美、英、爱尔兰、法、德、意、西、墨、巴西、日、印尼、马来、泰、越、菲、新）；美国本土账号用 partner.us.tiktokshop.com，其他用 partner.tiktokshop.com，两边凭证不通用。
- 授权：OAuth，授权码 30 分钟有效，access_token 默认 7 天；请求要签名。限流是动态配额。
- 没有接口时：订单、财务结算、数据罗盘都能导出（菜单名来自第三方资料，未核实，以后台为准）。
- 交给谁：投流和 GMV Max 交[投流大师](../../cap-tiktok-ads/SKILL.md)；店铺经营看[店铺篇](../../cap-tiktok-shop/SKILL.md)。Zapier、n8n 未查到 TikTok Shop 集成。

### Shopify
- 官方 Claude 连接器能做：查订单、商品增改与批量改状态（每次最多 50 个）、系列、按地点看和设库存、查客户、建折扣码、分析问答（只读）、只改未发布的主题副本。不能做：退款、取消订单、处理退货、礼品卡、改套餐支付税域名、发布线上主题。默认只读，批准写权限后才能改。Shopify 不额外收费。
- 官方入口：连接器说明 `https://help.shopify.com/en/manual/ai-powered-tools/connecting-ai-tools/shopify-connector-for-claude`；AI Toolkit `https://shopify.dev/docs/apps/build/ai-toolkit`；Admin GraphQL `https://shopify.dev/docs/api/admin-graphql`。
- 写接口：REST 已是旧版，新应用用 GraphQL；2026-01-01 起后台不能再建自定义应用，改在 Dev Dashboard 建（员工要有 App developer 角色），令牌 24 小时有效。CLI 的 `store execute` 默认禁止写，要加 `--allow-mutations`。
- 自动刷新（3 级）条件：官方 Claude 连接器只在对话里读，不能让工作台在后台定时刷新；要定时刷新得在 Dev Dashboard 建应用（员工要有 App developer 角色，Plus 店铺要有 “Build and manage apps” 权限），只勾读订单的权限；用 client credentials 拿的令牌 24 小时有效，连接脚本要每次自动换新令牌（应用和店铺要在同一个组织里），老板不用每天重填。以 `https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant` 为准。
- 没有接口时：订单 → 导出（CSV，可带交易记录，超过 50 单发邮件）；商品 → 导出；分析 → 报表 → 导出（CSV 等）。
- 注意：AI 连接器做的操作 Shopify 不审核，后果由商家负责。Storefront MCP、UCP 系列是买家侧的，不是后台工具。中国大陆主体限制未查到。
- 交给谁：建站看[建站大师](../../cap-tiktok-site/SKILL.md)，商品推送看[上架大师](../../cap-tiktok-listing/SKILL.md)。

### SHOPLINE（先问清是哪一套）
- 全球版（myshopline.com，中国跨境卖家常用）：Claude 连接器在 Claude → Customize → Connectors 里搜 SHOPLINE 授权安装，所有方案可用，要店主权限，可按工具设“允许 / 需要批准 / 拒绝”；完整工具清单未查到。私有应用在后台 Apps → Develop Apps 建，令牌有效期 3 年。导出：订单可导出发货单、拣货单、订单明细、订单报表；分析有 70 多个预置报表。2026-12-28 起销售订单财务数据只保留 5 年、流量行为数据只保留 3 年，旧数据要提前导出。入口 `https://help.shopline.com/hc/en-001/articles/62226581616153-Connecting-Claude-to-Your-SHOPLINE-Store`。
- 台港版（shoplineapp.com）：官方零售 MCP 可查订单、商品、库存、顾客、优惠，可建顾客标签、优惠活动、发券；活动建好默认下架，要人工回后台上架。要有 OpenAPI 功能，店长不能给自己开，要另建管理员账号，伺服器网址由顾问提供。入口 `https://blog.shopline.tw/shopline-mcp-launch/`。

### Wix
- Wix MCP 能列站点、管理站点、对站点调任意接口、建站和发布；官方工具默认全部开启，改动和发布直接生效，Wix 自己没有确认这一步，在 Claude 里把写操作设成“需批准”。每个站点自带的 Site MCP 只有访客权限，读不到后台。
- 入口：`https://dev.wix.com/docs/api-reference/articles/ai-tools/wix-mcp/about-the-wix-mcp`；Claude Code 添加：`claude mcp add --transport http wix-mcp-remote https://mcp.wix.com/mcp`。
- 没有接口时：订单页选中订单 → Export（CSV）。限流和套餐要求未查到。

### BigCommerce
- Store Management MCP：店主在 Settings → API and MCP 打开，再给每个用户逐项授权（无 / 只读 / 可修改）。可查改商品价格文案、库存、促销（新建默认停用）、订单；新用户每项权限默认“无”，要逐项分配；“订单可修改”会允许真实退款、退出去撤不回，只给只读。还在 Early access，只有店主能开，Claude 目录里没有，要粘贴连接器网址。
- 入口：`https://docs.bigcommerce.com/developer/api-reference/mcp/store-management`；Claude Code：`claude mcp add --transport http bigcommerce https://api.bigcommerce.com/mcp`。
- 没有接口时：Orders → Export Orders（CSV 或 XML），要有导出订单权限。

### WooCommerce
- 接口：WooCommerce REST API v3，后台 WooCommerce → Settings → Advanced → REST API 生成密钥，可选只读；固定链接不能是 Plain。MCP 走 WordPress MCP Adapter 插件，要 WordPress 7.0，仍是开发者预览，接口可能变；用 WordPress 应用密码登录。
- 入口：`https://developer.woocommerce.com/docs/features/mcp/`；`https://woocommerce.com/document/woocommerce-rest-api/`。
- 没有接口时：商品导出 CSV；Analytics 各报表点 Download 下载 CSV。
- 注意：MCP 会暴露订单里的顾客个人信息，只取汇总数字。

### 店匠 Shoplazza
- 接口：Open API（版本 2026-07），能读商品、库存、订单、退款、履约、折扣、数据分析（按 SPU、SKU、UTM、流量渠道）。私有应用在后台 Apps → Manage Private Apps 建，自动生成令牌，不用审核；公开应用要审核 7 个工作日。
- 官方 AI Toolkit：`shoplazza-cli` 加 Agent Skills，只给 `read_*` 权限就是只读；删除、批量、涉及资金的操作先预演再确认。后台内置 AI 助手 Athena 能对话查询和导出订单，但不能接外部 AI。
- 入口：`https://www.shoplazza.dev/docs/app/developer-tools/ai-toolkit.md`。
- 没有接口时：订单 → 导出订单（.xlsx，可选字段）；商品 → 导出；分析 → 报表。

## 第三方电商平台

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 官方接口门槛 | 难度 |
|---|---|---|---|---|
| 亚马逊 | 美国站：官方 Amazon Selling Partner 连接器；其他站：卖家后台下载报告 | 有：Amazon Selling Partner 连接器（Made by Amazon，美国站 beta）；Amazon Ads MCP（只给有接口凭证的广告合作伙伴） | 专业卖家账号的主账号用户注册私有开发者、选角色；受限角色另审；接口免费 | 连接器 2 / 接口 4 |
| 沃尔玛 Walmart | Seller Center 报告下载 | 未查到 | 已获批卖家在 Seller Center 自助拿 Client ID 和 Secret，不另审 | 3 |
| eBay | Seller Hub → Reports 下载 | eBay 官方 GitHub 有一个只读 MCP，无支持承诺 | 开发者会员免费，约 1 个工作日审核 | 3 |
| Etsy | 店铺后台下载数据 CSV | 只有文档型 Dev MCP，不碰店铺数据 | Seller App 只管自家店，几分钟自动通过 | 3 |
| Shopee | 后台导出订单、收入报表 | 未查到 | 卖家认证后建应用；中国卖家中心（CNSC）要主账号授权；官方站无法抓取，细节未核实 | 4 |
| Lazada | 后台导出订单、对账单 | 未查到 | 营业登记文件，3 个工作日内审核；自研应用走白名单，最多 60 家店 | 4 |
| Temu | 后台导出（官方说明未查到） | 未查到 | 绑定卖家中心主账号，过合规与安全问卷审核，登记服务器 IP | 4 |
| SHEIN | 后台导出（官方说明未查到） | 无 MCP；有官方开发者 AI 工具包（Skills 加命令行，偏开发调试和测试店铺） | 卖家自研资质认证，应用审核，IP 白名单 | 4 |
| 速卖通 AliExpress | 后台导出（官方说明未查到） | 未查到 | 自研型开发者；跨境站要企业资料和支付宝认证，类目要审批 | 4 |
| 美客多 Mercado Libre | 后台导出（官方说明未查到） | 有，但只能查文档 | 有账号就能建应用；阿根廷、墨西哥、巴西、智利要先验证账号持有人 | 3 |
| Ozon | 后台报表（菜单未核实） | 未查到 | 卖家后台自助生成 API Key，不用审核；2026-09-03 起每个 key 只有 3 个月有效期 | 3 |

### 亚马逊
- 官方连接器：Claude 连接器目录标“Made by Amazon”，2026-09 上架，目前只开放美国站卖家（beta），专业卖家免费。能读销售、刊登、价格、库存、费用、FBA、订单；改刊登、建货件、改价要卖家先批准，有审计记录。入口 `https://claude.com/connectors/amazon-selling-partner`、`https://developer.amazonservices.com/amazon-selling-partner-plugin`。
- SP-API：能读订单、商品目录和刊登、FBA 库存、财务、报表、销售与流量；能写刊登改价、发货、买家消息、求评、促销。19 个角色，其中 5 个涉及个人信息的受限角色要额外审核。文档 `https://developer-docs.amazon/sp-api/`（原 developer-docs.amazon.com 已跳转）。
- 门槛：私有开发者要专业卖家账号，由主账号用户在 Seller Central → Apps and Services → Develop Apps 注册；Amazon 要补材料时 5 天内要回复。自我授权生成 refresh token 也只能主账号做。中国大陆主体限制未核实。2025-11 宣布的开发者年费和调用费已在 2026-05 取消（二手报道），自用私有开发者本来就免费。
- 没有接口时：后台报告菜单名未核实；可对照的报告类型有全部订单、全部在售商品、结算、FBA 库存、销售与流量、卖家反馈。
- 官方示例仓库里的 SP-API MCP 是教学示例，不算受支持的产品；社区版不默认推荐。

### 沃尔玛 Walmart
- 能读写：商品、库存、价格、促销、订单、退货、WFS 履约、付款与对账报告、Insights、评价；没有买家消息接口。美国站用 US Marketplace API，加拿大、墨西哥、智利用 Global Marketplace API。
- 拿 key：Seller Center → API Integration（`seller.walmart.com/api-key`）→ API Key Management，复制带锁图标的那组。入口 `https://developer.walmart.com/us-marketplace/docs/get-started-as-a-seller`。
- 没有接口时：Seller Center Reports（销售、商品、价格、订单、履约等），Statements 页下载对账报告。
- 注意：Delegated Access key 已不能新建，现有的 2027-04-30 后失效。中国卖家可入驻来自招商营销页（二手）。

### eBay
- 能读：订单、库存与刊登、财务、店铺表现、消息、退货。能写：上架改价、营销、给买家发报价、回复议价。
- 入口：`https://developer.ebay.com/develop/guides/get-started-with-ebay-apis.md`；官方只读 MCP `https://github.com/eBay/npm-public-api-mcp`（不支持沙箱，无支持承诺）。
- 门槛：企业邮箱注册，约 1 个工作日审核；用生产 key 前要先订阅或选择退出“账号删除通知”。
- 没有接口时：Seller Hub → Reports → Download，可选订单、刊登、营销，1–90 天，可设定时报告。
- 注意：旧接口在陆续下线（2026 年有多批），按官方迁移指南用新接口。

### Etsy
- 能读写：刊登、订单、店铺、地址（按授权范围）；没看到消息类权限。
- 门槛：Seller App 给“有活跃店铺、还没有应用”的卖家，几分钟自动通过，只能管自己的店。入口 `https://developers.etsy.com/documentation/`。
- 授权：每个请求带 API Key，动店铺数据还要 OAuth（access token 1 小时，refresh token 90 天）。
- 没有接口时：Shop Manager → Settings → Options → Download Data，下载在售商品和按月或按年的订单 CSV。
- 官方 Dev MCP 只提供文档知识，不调接口；`mcp.etsy.com` 用途未核实。中国大陆卖家能否用未核实。

### Shopee
- 能读写（二手资料）：店铺、商品、订单、物流面单、退货退款、折扣优惠券。授权用 partner_id 和 partner_key 签名，access_token 约 4 小时。
- 入口：`https://open.shopee.com/developer-guide`（拒绝自动抓取，本条大部分未核实，写 SOP 前要人工打开复核）。
- 门槛（二手）：完成卖家认证，开发者类型选注册企业卖家、应用类目选自研系统；中国卖家中心店铺要主账号授权，子账号不行。
- 没有接口时（二手）：My Orders 导出订单；Finance → My Income 收入报表。

### Lazada
- 能读写：自研应用（Seller In-house APP）覆盖几乎所有店铺接口：订单、商品、财务、履约、退货；客服另有 IM 接口。覆盖新、马、泰、越、印尼、菲，授权时可选跨境。入口 `https://open.lazada.com/apps/doc/doc`。
- 门槛：注册时选自研或商用，上传营业登记文件，3 个工作日内审核；中国大陆主体可以。自研应用走白名单授权，最多 60 家店；加白名单要在应用后台填店铺登录邮箱和密码，必须学员本人操作。
- 授权：OAuth，refresh token 不能续期，到期要重新授权。
- 没有接口时（二手）：Orders → Export；批量管理导出商品；Finance → Account Statement（已改日结）。

### Temu
- 能读写：商品（上新、更新、库存、上下架、价格）、订单、发货、Webhook。美国、欧洲、全球三个区域请求地址不同；中国卖家另有入口 `partner.kuajingmaihuo.com`。入口 `https://partner.temu.com/documentation`。
- 门槛：注册 Partner Platform 选“自研应用卖家”（选错不能改），绑定卖家中心主账号，每个卖家中心只能有 1 个自研应用；过合规与安全问卷审核，每阶段最快 1 个工作日；通过后登记服务器 IP。服务商只接受线下合作。
- 授权：卖家中心 → 系统管理 → 授权管理，勾选权限得到令牌，学员本人操作。
- 没有接口时：后台导出官方说明未查到。

### SHEIN
- 能读写：商品发布编辑、库存、订单履约、备货单、售后、营销活动报名、Webhook；覆盖自运营、半托管、全托管等模式，每个应用只对应一种模式。入口 `https://open.sheincorp.com/`。
- 官方开发者 AI 工具包（2026-08）：Skills 加 `shein-open-cli`，支持 Claude Code；答疑不用注册，调试默认用测试店铺。
- 门槛：开发者类型（卖家自研 / ISV / 平台特邀）审核后不能改；建应用后过应用审核，上线前加 IP 白名单。授权要店铺主账号点授权链接，学员本人操作。
- 没有接口时：官方导出说明未查到。

### 速卖通 AliExpress
- 能读写：商品发布编辑库存价格、订单、退货纠纷、物流发货面单。跨境站 `https://open.aliexpress.com`（中文，面向中国卖家），海外站 `https://openservice.aliexpress.com`。
- 门槛：自研型开发者给自家店用；跨境站要完善企业资料和支付宝认证；类目要审批，每个类目只能建 1 个应用。
- 没有接口时：官方导出说明未查到。

### 美客多 Mercado Libre
- 能读写：刊登、订单、物流、问答、售后消息、退货、账单报表、促销、指标。跨境卖家文档 `https://global-selling.mercadolibre.com/devsite`；中国卖家是否走 Global Selling 未核实。
- 官方 MCP 只能查文档、帮写对接代码，不能操作店铺。
- 门槛：DevCenter 建应用，回调地址要 HTTPS；阿根廷、墨西哥、巴西、智利要先验证账号持有人。refresh token 只能用一次，6 个月过期。

### Ozon
- 能读写：商品、价格、库存、各类订单、财务、分析、退货、客户聊天、促销；广告另有 Performance API。
- 拿 key：卖家后台右上角 → 设置 → Seller API → 生成密钥，选角色，即时生成，可限制 IP。入口 `https://seller-edu.ozon.ru/libra/api-ozon/how-to-api`。
- 注意：2026-09-03 起 key 只有 3 个月有效期，要定期换。中国卖家入驻和接口情况未核实。

## 广告与数据分析

广告平台的官方 MCP 大多能建广告、改预算，一写就可能开始花钱。Cap 里只有 TikTok 广告（含 GMV Max）由[投流大师](../../cap-tiktok-ads/SKILL.md)直连读取和写入，按它的授权和“花钱说明”规则走；Meta、Google、亚马逊、微软、Snapchat、Pinterest、Reddit 投流大师只用导出报表分析、出计划，不连这些账户，改广告由老板在后台操作。下面写的这些平台官方入口，是平台事实，供以后扩展参考。工作台只收只读汇总。

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 官方接口门槛 | 难度（导出 / MCP / 接口） |
|---|---|---|---|---|
| TikTok 广告 | 广告后台自定义报表下载；接 MCP 交投流大师 | 有：TikTok for Business MCP Server（官方托管，能读能写，含 GMV Max、Smart+），Claude 连接器目录有 | 接口：公司域名邮箱和公司官网，不收个人开发者，开发者资料 3 个工作日、应用 2–3 个工作日审核；MCP：广告账号授权即可 | 1 / 2 / 5 |
| Meta（Facebook、Instagram） | 广告管理工具导出报表 | 有：Ads MCP Server（官方托管，能读能写，新建默认暂停） | 只管自己的账户用 Limited 访问即可；管别人的要 Full 访问和 App Review | 1 / 2–3 / 4 |
| Google Ads | 报表下载 | 有：googleads/google-ads-mcp（开源，本地运行，以只读为主，只能写素材和标签） | 2026-09-09 起不再要开发者令牌，按 Cloud 项目授予访问级别；免费 | 1 / 4 / 4 |
| 亚马逊广告 | 后台报表（菜单未核实） | 有：Amazon Ads MCP Server（公开测试，能读能写，含删除） | 申请 Ads API 获批（最长约 1 个工作日）并建 LwA 应用；直接广告主也能申请；免费 | — / 4 / 4–5 |
| 微软广告 | 后台报表（菜单未核实） | 有：Microsoft Advertising MCP Server（开放试点，只读） | 开发者令牌（Super Admin 申请）加 OAuth | — / 3 / 4 |
| Snapchat | 后台报表（菜单未核实） | 有：Snap Ads MCP（只读） | 组织 Admin 批准即可，不用自建应用 | — / 2 / 3–4 |
| Pinterest | 后台报表（菜单未核实） | 未对外开放（只和点名合作方做 Alpha） | 商业账号，应用审核；升 Standard 要交 OAuth 演示视频 | — / — / 4 |
| Reddit | Reports → Saved Reports 导出 | 未查到 | 账号已验证的企业管理员建开发者应用 | 1 / — / 3–4 |
| GA4 | 报告下载 CSV（最多 10 万行） | 有：googleanalytics/google-analytics-mcp（开源，本地运行，默认只读） | Cloud 项目启用两个接口、给账号查看权限；免费 | 1 / 3 / 3 |
| Google Merchant Center | 后台导出（未核实） | 有：Merchant API MCP（实验性 alpha，只读加少量低风险写入） | Merchant Center 账号、Cloud 项目、开发者注册 | — / 4 / 4 |
| Google Search Console | 报表导出（最多约 1,000 行） | 未查到官方的 | Cloud 项目加 OAuth，免费 | 1 / — / 3 |

### TikTok 广告
- TikTok Shop 卖家投 GMV Max 也走这里：广告账号授权即可接，不用 TikTok Shop 开放平台的开发者资质。
- 能读：报表、花费、转化、受众、商品目录、素材；GMV Max 有单独的报表接口。能写：推广系列、广告组、广告、预算、素材、受众、GMV Max 创建与更新、Smart+。
- 官方 MCP：地址有全量版和分层版，Claude 连接器目录标“Made by TikTok”。用 TikTok for Business 账号授权，不用开发者凭证；授权 30 天过期，要重新授权；每个工具每个用户 6 次/秒。能直接改预算和启动广告，没有“新建默认暂停”的保护。入口 `https://business-api.tiktok.com/portal/docs/tiktok-ads-mcp-server/v1.3`、`https://ads.tiktok.com/resources/help/article/about-tiktok-for-business-mcp-server`。
- 接口门槛：官方写明不接受个人开发者；中国大陆的出海开发者可以选中国为主要开发地点，但同样要公司邮箱和公司官网。沙盒账户 2026-12-01 前停用。
- 没有接口时：广告管理平台 → 分析 → 自定义报表，可下载 xlsx 或 csv，也能定时发邮件。
- 交给谁：[投流大师](../../cap-tiktok-ads/SKILL.md)。

### Meta（Facebook、Instagram）
- 官方 MCP：`https://mcp.facebook.com/ads`，能建推广系列、广告组、广告、受众，写工具建出来的都是暂停状态，启用前客户端会要求确认；有 ROAS 趋势、异常等报表工具。授权用 Facebook 登录，最低权限 `ads_mcp_management` 加读或管理权限。官方说不一定要有自己的 Meta 应用，但 Claude Code 的官方配置示例要填自己的 App ID。发布时间和公开测试状态来自第三方报道。入口 `https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview`。
- 接口：只管自己的广告账户用 Limited 访问，不用 App Review；管别人的账户要 Full 访问、App Review，碰敏感数据还要 Business 验证。
- 没有接口时：广告管理工具报表导出 XLSX、CSV；账单导出 CSV。
- 中国大陆主体限制未查到。

### Google Ads
- 官方 MCP：`https://github.com/googleads/google-ads-mcp`，能跑查询读所有报表；写只限素材、视频、标签，不能建改暂停广告和预算，可在配置里关掉写工具。要本机装 Python、pipx、gcloud，或自己部署。
- 接口门槛：2026-09-09 起不再需要开发者令牌和经理账号；新项目默认 Test（只能动测试账户），Explorer 多数自动审核（生产账户每天 2,880 次），Basic 要品牌验证，Standard 人工审核约 10 个工作日；免费。已知问题：之后升级的项目操作真实账户可能报授权错误，官方建议新建项目重新申请。入口 `https://developers.google.com/google-ads/api/docs/developer-toolkit/mcp-server`、`https://developers.google.com/google-ads/api/docs/api-policy/access-levels`。
- 没有接口时：统计表格可下载 CSV、XLSX、Google 表格等，也能定时发邮件。

### 亚马逊广告
- 官方 MCP：2026-02 起公开测试，能建改删推广系列；北美、欧洲、远东各一个地址；前提是有一个已获批、能访问 Ads API 的应用。有删除工具，默认在客户端里禁用。入口 `https://advertising.amazon.com/API/docs/en-us/mcp/mcp-overview`。
- 门槛：建 LwA 应用（免费）→ 填 Ads API 访问申请 → 分配权限，审批最长约 1 个工作日；直接广告主可以申请，不另收费。
- 后台报表导出菜单未核实。

### 微软广告
- 官方 MCP：开放试点，只读，能看花费、CTR、CPC、转化、ROAS、素材、变更历史。Claude 要先用 Azure CLI 注册一个 Entra 应用。入口 `https://learn.microsoft.com/en-us/advertising/guides/mcp-setup?view=bingads-13`。
- 接口：开发者令牌由 Super Admin 在开发者门户申请，接口是 SOAP。

### Snapchat
- 官方 MCP：`https://mcp.snapchat.com/ads`，当前只读，写入以后再开；Claude 用 Snap 预先注册好的客户端，组织 Admin 第一次批准即可。入口 `https://developers.snap.com/api/marketing-api/Ads-MCP/Introduction`。

### Pinterest
- 官方 MCP 只和点名合作方做 Alpha，没有公开文档。接口要商业账号和应用审核；Trial 级别每天共 1,000 次请求。只在部分国家开放广告。入口 `https://developers.pinterest.com/docs/key-concepts/access-tiers/`。

### Reddit
- 接口对所有开发者开放，由账号已验证的企业管理员建开发者应用；官方 MCP 未查到；接口文档站本次打不开，未核实。没有接口时：Reports → Saved Reports → Create Report，可一次性导出或定时发邮件。入口 `https://business.reddithelp.com/s/article/Reddit-Ads-API`。

### GA4
- 官方 MCP：`https://github.com/googleanalytics/google-analytics-mcp`，包名 `analytics-mcp`，默认只读（加参数和编辑权限才开 3 个写工具）。名字相近的社区包很多，要认准官方包。要本机 Python 3.10 以上。
- 门槛：Cloud 项目启用 analyticsadmin、analyticsdata 两个接口，给账号属性查看权限，配好本机凭证；不用审核。
- 没有接口时：报告 → 分享 → 下载文件（PDF、CSV、Google 表格，CSV 最多 10 万行）；管理员可设定时邮件。

### Google Merchant Center
- 官方 MCP：`https://merchantapi.googleapis.com/mcp`，实验性 alpha，只读加少量低风险写入，官方不建议用在要求高可靠的地方；另有只查文档的 MCP。入口 `https://developers.google.com/merchant/api/guides/agentic-tools/merchant-data-mcp`。
- 注意：Content API for Shopping 已于 2026-08-18 停用，旧集成要迁到 Merchant API v1。

### Google Search Console
- 官方 MCP 未查到。接口只读权限是 `webmasters.readonly`，免费。没有接口时：大多数报表能导出 Google 表格、Excel、CSV，最多约 1,000 行。独立站 SEO 交给[流量大师](../../cap-tiktok-traffic/SKILL.md)。

## 选品数据

第三方选品工具的销量、GMV 都是估算，不是平台官方数据；结果里写清来源。真实选品判断交给[选品大师](../../cap-tiktok-selection/SKILL.md)，工作台只收它算好的汇总（如候选商品数）。

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 门槛和价格 | 难度 |
|---|---|---|---|---|
| FastMoss（TikTok Shop） | 官方 MCP | 有：`https://mcp.fastmoss.com/mcp`，另有官方命令行和 Skill | 付费：MCP、命令行每月 $16 起（有 3 天试用）；接口每次 $0.01 起 | 2 |
| EchoTik（TikTok） | 官方 MCP | 有：`https://mcp.echotik.live/mcp` | Open API 账号按套餐付费，送 100 次测试；账号密码要写进配置 | 3 |
| Kalodata（TikTok） | 网页端导出商品表、达人表 | 有官方 Kalodata Skill（装好、填钥匙后 AI 能查商品、店铺、达人、视频、直播、榜单） | 按次扣积分（1 积分约 0.1 美元）；要能跑命令的环境 | Skill 3 / 导出 1 |
| Helium 10（亚马逊等） | 官方 MCP（贵） | 有：Diamond 套餐自带，Platinum 可加购 | Diamond 年付每月 $279 起 | 2 |
| Jungle Scout（亚马逊） | 官方接口 | 有，但只给 Cobalt 企业客户 | 接口要 Growth Accelerator 或 Brand Owner 套餐再加购（每月 $29 起） | 接口 3 / MCP 4 |
| Keepa（亚马逊价格历史） | 官方接口 | 无，只有社区版 | 付费订阅按 token 计费；官方价格页读不到 | 3 |
| Google Trends | 网页图表下载 CSV | 无 | 官方接口仍是 alpha，要申请 | 导出 1 / 接口 4 |

- FastMoss：能读商品销量趋势、达人带货、店铺 GMV 构成、视频直播带货、类目榜；纯读取。空结果、失败、被限流不扣额度；基础套餐没有价格历史和达人联系方式。入口 `https://developers.fastmoss.com/docs/home.html`、`https://developers.fastmoss.com/mcp/pricing.html`。
- EchoTik：能读达人、视频、直播、商品、店铺、评论、广告；MCP 要在配置里写 Open API 用户名和密码（明文），配置文件不能截图外发。入口 `https://echotik.live/en/api/mcp`。
- Helium 10：能读关键词、反查、选品、广告、利润；广告工具能改出价预算（经批准后执行，会产生真实花费），不能直接访问 Seller Central。入口 `https://www.helium10.com/tools/mcp/`。
- Jungle Scout：接口能读关键词、商品库、销量估算、声量份额；前 100 次免费，超出每次 $0.05；官方有 Zapier 集成和 Google 表格脚本。入口 `https://developer.junglescout.com`、`https://www.junglescout.com/products/jungle-scout-mcp/`。
- Keepa：官方框架 `https://github.com/keepacom/api_backend`；价格和接口清单来自第三方，未核实。
- Google Trends：网页上每张图都能导出 CSV（`https://support.google.com/trends/answer/4365538`）；官方接口入口 `https://developers.google.com/search/apis/trends`，仍是 alpha；数据是相对热度。
- Kalodata：官方 Skill 说明 `https://www.kalodata.com/knowledge.html`、`https://www.kalodata.com/open-center/skill`；按次扣积分，会花钱；安装第三方 Skill 前按 GitHub 侦察三道关审。

## 货源代发

代发平台的官方 MCP 都能“写”：下单、付款、发布商品、触发履约。默认只读；写入交给[上架大师](../../cap-tiktok-listing/SKILL.md)按它的规则逐项批准。

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 门槛 | 难度 |
|---|---|---|---|---|
| DSers | 官方 MCP | 有：`https://ai.dsers.com/mcp`（远程，OAuth 登录，60 个工具分读、写、高风险三类；不在 Claude 目录，要粘贴网址） | Advanced 套餐（$19.9/月）及以上才有，免费 Basic 没有 | 2 |
| CJdropshipping | 官方 MCP 或接口 | 有：CJ MCP Server（本地版或远程版） | 有 CJ 账号就能建 API Key；按会员等级限流 | MCP 2 / 接口 3 |
| AutoDS | 官方 MCP（接入地址待核实） | 有：官方博客说能在 Claude 连接器里搜到，但公开目录没找到 | AutoDS 付费订阅（有 $1 试用）；接口要申请审批并交激活费 | MCP 2–3 / 接口 4 |
| Zendrop | 官方 MCP | 有：以自定义连接器添加，token 可限定只读 | 可免费起步，部分功能付费 | 2 |
| 速卖通代发接口 | 不推荐新手 | 未查到 | 开发者注册加应用审核，细节未核实 | 5 |
| 1688 开放平台 | 不推荐新手 | 未查到 | 主体要求、审核流程未核实 | 5 |

- DSers：能读店铺、供应商商品、运费、订单、物流单号；能改待发布商品、发布、映射供应商、订单下单付款取消。官方要求只填地址、在浏览器登录，不把密码和 Key 写进配置。Claude Code：`claude mcp add dsers https://ai.dsers.com/mcp --transport http`，再 `claude mcp login dsers`。上游结果不确定的写操作不能自动重试。入口 `https://github.com/dsers/dsers-mcp-server`。社区版 dsers-mcp-product 已被标为弃用。
- CJdropshipping：能读商品、库存、运费时效、订单、物流、账单；能建订单、发起纠纷、用余额付款；建单时传沙盒参数不会真付款。远程版的 token 写在地址里，地址泄露就等于权限泄露。入口 `https://developers.cjdropshipping.com/en/api/api2/mcp.html`。
- AutoDS：能找品、看报表、订单物流状态，能导入商品、批量改价、发布更新；官方页没写端点地址。入口 `https://www.autods.com/features/autods-claude-mcp/`。
- Zendrop：能读商品、订单、物流、运费时效、店铺利润；能触发履约、改收货地址（发货前确认）。入口 `https://www.zendrop.com/mcp-server/`。
- 速卖通、1688：旧教程多已过时；要从 1688 找货，可以走 DSers 官方 MCP。

## ERP

| 平台 | 建议起步 | 官方接口 | 门槛 | 难度 |
|---|---|---|---|---|
| 领星 ERP | 后台导出 | 有：`https://apidoc.lingxing.com/` | 超级管理员开通，必须配固定公网 IP 白名单，要签名 | 4 |
| 积加 ERP | 后台导出 | 有开放平台，部分接口按调用收费 | 申请条件未核实 | 4 |
| 易仓 | 后台导出 | 有：`https://open.eccang.com/` | 企业或个人资质认证（1–3 个工作日），应用要审核 | 4 |
| 马帮 ERP | 后台导出 | 开放平台目前只接受海外仓服务商注册 | 联系马帮开通 | 5 |
| 店小秘 | 后台导出 | 未查到面向卖家的公开文档 | — | 1 |

- 领星有官方 MCP（约 300 个工具，覆盖订单、FBA 库存、利润、广告、采购、物流，也能执行写操作），只给付费用户，管理员在“业务配置 → 开放接口 → MCP”里开启，钥匙放在请求头里，入口 `https://www.lingxing.com/help/article/mcp`。易仓 2026-08 发布“万多 MCP”（`https://www.eccang.com/news/4950`），是否支持 Claude、怎么收费待核实。积加、马帮、店小秘没查到官方 MCP，新手先走导出表。领星的开放接口（非 MCP）要固定公网 IP 白名单，本机工作台通常没有固定 IP；拿到 AppID 和 AppSecret 就能访问企业全部数据，人员离职要重置；2027-01-01 起不再支持把令牌放在网址里。
- 积加、易仓的能力来自开放平台页面的界面文字，接口清单未核实。

## 物流追踪与面单

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 门槛和价格 | 难度 |
|---|---|---|---|---|
| 17TRACK | 官方接口 | 未查到 | 注册接口账号；2026-01-07 后注册的一次性送 200 单 | 3 |
| AfterShip | 官方连接器（付费） | 有：AfterShip Post-purchase 官方连接器（Claude 目录，Anthropic 认证），能批量查自家运单、异常件、退货，确认后能改运单、审批退货；另有免登录公开查件 MCP（只查单个件、只限个人非商用） | Tracking 套餐 $49/月起，Returns $205/月起；没有套餐时工具只返回订阅链接 | 连接器 2 / 公开查件 1 |
| Shippo | 官方 MCP | 有：`https://mcp.shippo.com`（OAuth，能买面单，会真实扣费） | Starter 免费每月 30 单 | MCP 2 / 接口 3 |
| ShipStation | 官方接口 | 只有查文档的 MCP，读不到账户 | Standard 每月 $29.99 起才有接口 | 3 |
| 云途 | 官方接口 | 未查到 | 要是云途客户（客户代码加密钥），要审核 | 4 |
| 燕文 | 官方接口 | 未查到 | 燕文客户号加 apitoken，要签名 | 4 |
| 递四方 4PX | 官方接口 | 未查到 | 分商户接入和服务商接入，细节未核实 | 4 |

- 17TRACK：覆盖 3,500 多家承运商；注册单号后拉轨迹，可用 Webhook 推送；每秒 3 次、每次最多 40 个单号；同一单号删除后重新注册会再扣额度。入口 `https://api.17track.net/en/doc`。
- AfterShip：官方连接器说明 `https://www.aftership.com/docs/post-purchase-mcp/overview`（写操作先确认，审批过的退货撤销不了）；公开查件 MCP `https://github.com/AfterShip/tracking-and-returns-mcp` 只有查件和退货演示两个工具，禁止批量查询和自动化脚本。
- Shippo：MCP 连正式账户，比价、买面单、追踪、地址校验；买面单真实扣费，按“花钱先说清楚”处理。入口 `https://docs.goshippo.com/guides/mcp-server.md`。
- ShipStation：入口 `https://docs.shipstation.com/getting-started`。
- 云途 `https://open.yunexpress.cn/`、燕文 `https://opendocs.yw56.com.cn/webfile/6993833547773513728/`、递四方 `https://open.4px.com/v2/`：要是签约客户才有密钥；不是签约客户的，查轨迹改走 17TRACK 或 AfterShip（是否覆盖某家承运商要在它们的承运商列表里确认）。

## 客服

客服工具一接上就能直接回买家。工作台只收汇总（待回消息数、差评数），回复和发送交给[客服大师](../../cap-tiktok-service/SKILL.md)，按它的规则逐条确认。

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 门槛 | 难度 |
|---|---|---|---|---|
| Chatwoot | 报表导出 CSV；已在用的走官方命令行只读 | 无 MCP；官方命令行 chatwoot-cli，文档写明 Claude Code 可直接调用 | 不用审核；云版用接口读逐条会话要 Startups 版及以上；自托管社区版免费 | 2（自托管 4） |
| Gorgias | 官方 MCP | 有：`https://mcp.gorgias.com/mcp`（2026-05 公测，所有 Helpdesk 套餐免费） | 付费账号 | 2 |
| Zendesk | 视图导出 CSV | 官方 MCP Server 在抢先体验阶段（经 Zendesk Bridge，要报名，入口以官方 FAQ 为准） | 付费账号；API token 正在退役，要改用 OAuth | 3 |
| WhatsApp Cloud API | 交给客服大师接进 Chatwoot；自己直连不推荐新手 | 有：WhatsApp Business Tools MCP（beta，官方说是给开发测试用） | Meta 应用、业务组合、号码、付款方式；模板要审核 | 5 |
| TikTok 企业号私信 | 交给客服大师接进 Chatwoot | 无专用 MCP；Chatwoot 有 TikTok 渠道 | 要 TikTok 商业账号；欧洲经济区、瑞士、英国用不了；买家先发，48 小时内能回，买家回复前最多发 10 条 | 2 |
| Messenger、Instagram 私信 | 交给客服大师接进 Chatwoot；自己直连不推荐新手 | 无专用 MCP | 只给自己主页收发不用审核；要公网服务收 webhook | 4 |

- Chatwoot：能读会话、消息、联系人、报表、标签；能发消息、分配、解决会话。命令行安装 `curl -fsSL https://chwt.app/install-cli | sh`，登录要填地址、API key、账号 ID，key 存在系统钥匙串。令牌和本人权限一样，能直接给买家发消息。报表 CSV 只有汇总、没有逐条会话，日期太长可能失败，官方建议按周导。入口 `https://developers.chatwoot.com/cli`。
- Gorgias：MCP 能读工单、客户、统计，能回复买家、加备注、改状态和标签、管宏和规则；帮助中心文章和 AI 指引默认存草稿，新建规则默认关闭。一个连接对应一个品牌。导出：视图里批量选中 → Export tickets（下载链接 14 天有效）。入口 `https://docs.gorgias.com/en-US/connect-your-ai-assistant-to-gorgias-6310546`。
- Zendesk：API token 2026-10-27 起不能新建，2027-04-30 全部停用，网上旧教程的写法会失效。导出：管理中心 → Workspaces → Agent tools → Views 导 CSV。入口 `https://support.zendesk.com/hc/en-us/articles/11458059060250-Zendesk-Bridge-FAQ-EAP`。
- WhatsApp：24 小时客服窗口外只能发审核过的模板；按条计费，2026-10-01 起每个号码每月前 1,000 条服务消息免费，没绑付款方式的超出就发不出去；通用型 AI 助手禁止接入（媒体报道）。入口 `https://developers.facebook.com/docs/whatsapp/cloud-api/overview`。
- Messenger、Instagram 私信：必须买家先发消息，标准窗口 24 小时；本机工作台收不了 webhook。入口 `https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/messaging-api`。

## 邮件短信营销

营销工具的官方 MCP 多数能直接群发。第一次连接先开只读；发送交给[营销大师](../../cap-tiktok-marketing/SKILL.md)按规则确认。

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 门槛 | 难度 |
|---|---|---|---|---|
| Klaviyo | 官方 MCP 只读 | 有：`https://mcp.klaviyo.com/mcp`（可加 `read-only=true`）；本地版 klaviyo-mcp-server | Owner、Admin、Manager 角色 | 2 |
| Omnisend | 官方 MCP 只读 | 有：`https://mcp.omnisend.com/mcp`，Claude 连接器目录有，授权时可选只读 | Owner、Admin、Manager、Partner 角色 | 2 |
| Mailchimp | Intuit Mailchimp 官方连接器 | 有：Claude、ChatGPT 官方连接器（只能计划、编辑、存草稿，不能发送，读不到受众数据）；文档 MCP（不连账号） | Owner 或 Admin | 连接器 2 / 接口 3 |

- Klaviyo：能读档案、列表、分群、活动、流程、报表、商品目录、评价；能建活动、群发、建流程、改订阅。Claude 目录里的官方连接器设不了只读参数，要只读得用自定义连接器加 `read-only=true`。导出：Audience → Lists & segments → Export to CSV；活动报表 → Export analytics。美国营销短信要书面同意。入口 `https://developers.klaviyo.com/en/docs/klaviyo_mcp_server`。
- Omnisend：只暴露 4 个元工具（搜索、查结构、查文档、执行），能直接发送活动。导出：Audience → Export；Reports → Exports。入口 `https://api-docs.omnisend.com/reference/mcp-server`。
- Mailchimp：连接器做营销计划、生成邮件、改文案，存成草稿，不直接发送。2026-06-22 起新建的 API key 一年后过期。导出：Audience → Export audience；活动报表 Export CSV。入口 `https://mailchimp.com/help/use-mailchimp-connector-claude`。

## 社媒内容

社媒发布交给[社媒大师](../../cap-tiktok-social/SKILL.md)；工作台只收汇总（今日内容条数、播放）。排期发帖可以用 Claude 目录里认证过的第三方连接器 Buffer、Metricool（支持 TikTok、Instagram、YouTube、Pinterest、Facebook、X）：要老板在 Buffer 里确认才发，免费版有限额（Buffer 3 个频道、每频道排 10 条、数据留 30 天；Metricool 免费版每月排 20 条），经 Buffer 发 TikTok 用不了音乐库和特效（`https://support.buffer.com/articles/using-tiktok-with-buffer-oGEroY9Of2`）。自己写程序直接发 TikTok 不行，见下表。

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 门槛 | 难度 |
|---|---|---|---|---|
| Instagram | 发帖：经 Buffer、Metricool 排期；看数据：截图或导出给社媒大师 | Instagram Business MCP 已列进官方文档索引，正文未发布，地址未核实 | IG 专业账号；只管自己账号用 Standard Access 不用审核 | 4（自用 3–4） |
| YouTube | YouTube 工作室手动看 | 未查到 | Cloud 项目，免费配额每天 10,000 单位 | 3 |
| TikTok 内容（Display、Content Posting） | 经 Buffer 排期，或在 App、TikTok Studio 手动发 | 内容侧无官方 MCP | 自己写程序发布要正式官网、隐私政策、演示视频并过审核；官方写明“给自己团队账号上传的工具”不可接受 | 自建 5 / Buffer 2 |
| Pinterest | 经 Buffer、Metricool 排期，或手动 | 官方 MCP 2026-06 公布，偏广告数据，看起来要邀请；另有官方 Agent Skills | 商业账号，试用权限要审核，升级要录屏 | 4 |
| X | 手动 | 有：`https://api.x.com/mcp`（可加 `read_only=true`），要先自建 X 应用 | 自助开通，按量付费要绑卡 | 3 |

- Instagram：能读媒体、洞察（`impressions`、`plays` 已停用，改用 `views`）、评论；能发图、视频、Reels、快拍、轮播；媒体要放在公网地址。入口 `https://developers.facebook.com/docs/instagram-platform/overview`。
- YouTube：能读频道、视频、评论、分析报表；能上传、改信息、回复评论。**上传时不设隐私状态默认是公开的。**2026-06-01 起上传和搜索各自默认每天 100 次。入口 `https://developers.google.com/youtube/v3`。
- TikTok 内容：没过审核的客户端只能发“仅自己可见”，每 24 小时最多 5 个用户；研究 API 只给学术和非营利机构，商家申请不了。广告数据走 TikTok 广告 MCP（见“广告与数据分析”）。入口 `https://developers.tiktok.com/doc/content-sharing-guidelines`。
- Pinterest：升级到标准权限要录屏演示授权流程，自己用也要录。入口 `https://developers.pinterest.com/docs/getting-started/connect-app/`。
- X：读帖子每条 $0.005，发帖每次 $0.015，带链接发帖每次 $0.20；程序回复只能在被 @ 或被引用时发；余额可能扣成负数，建议设消费上限。入口 `https://docs.x.com/x-api/getting-started/pricing`。

## 评价

| 平台 | 建议起步 | 官方接口 | 门槛 | 难度 |
|---|---|---|---|---|
| Judge.me | Reviews → Export（CSV，免费版可用） | 有，后台直接拿令牌；评价产品无 MCP | 私有令牌能读写 | 2 |
| Loox | Manage Reviews → Export（CSV） | 有，只读 | 后台 Settings → API Keys | 2 |
| Trustpilot | — | 有 | API 是付费加购项 | 4 |

- Judge.me：令牌在 Settings → Integrations → View API tokens；私有令牌不能自己重置，泄露要找客服；导出和接口数据里有买家邮箱，只取汇总（差评数、平均分）。它的邮件产品 Judge.me Email 另有官方 MCP。入口 `https://judge.me/help/en/articles/8409180-using-judge-me-api`。
- Loox：Merchant API 返回评论者个人数据；key 丢了找不回。入口 `https://developers.loox.app/documentation`。
- Trustpilot：入口 `https://developers.trustpilot.com/`。

## 设计与 AI 素材

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 门槛 | 难度 |
|---|---|---|---|---|
| Canva | 官方 Canva MCP | 有：`https://api.canva.com/connect/v1/mcp`（所有套餐能生成、编辑、导出；改尺寸、品牌模板要 Pro 及以上） | 有 Canva 账号就行 | MCP 2 / 接口 4 |
| APIMart | Cap 素材大师 | 无 MCP；接口兼容 OpenAI 格式 | 注册、预充值，不用审核 | 2 |

- Canva：AI 生成消耗用户自己的 AI 额度；Connect API 已改名 Canva REST APIs。入口 `https://www.canva.dev/docs/apps/mcp`。
- APIMart：出图出视频都是异步任务，结果链接大多 24 小时有效，要及时保存；余额不够会失败；它是聚合平台，同一模型分普通通道和官方通道。出图出视频交给船长素材大师（`cap-tiktok-creative`，在 Cap-skill 安装包里）。入口 `https://docs.apimart.ai/`。

## 办公协作与知识库

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 官方接口门槛 | 难度 |
|---|---|---|---|---|
| 飞书 | 只发通知：群自定义机器人（Cap 工作台暂不做群通知）；读写多维表格：官方 lark-cli 或 lark-openapi-mcp | 有：lark-openapi-mcp（本地，Beta）；远程 MCP（新版内测，只支持云文档）；官方 lark-cli | 飞书账号和组织；企业自建应用要管理员审核发布；大陆主体可用 | 机器人 1 / CLI、MCP 2 / API 3 |
| 钉钉 | 只发通知：群自定义机器人（Cap 工作台暂不做群通知）；AI 表格：MCP 服务广场 | 有：MCP 服务广场；open-dingtalk/dingtalk-mcp（本地）；官方 dws 命令行（共创期） | 开放平台注册开发者、建应用；dws 要企业管理员开启 | 机器人 1 / MCP 2–3 / API 3–4 |
| 企业微信 | 只发通知：群消息推送 webhook（Cap 工作台暂不做群通知） | 有：5.0.10 版起向所有企业开放 CLI 和 MCP（智能机器人开 API 模式） | 每项能力要成员单独授权 | webhook 1 / MCP 3 |
| Google 表格 / 云端硬盘 | Claude 官方 Google 表格连接器 | 有：Claude 自带的 Google Workspace 连接器（用 Google 账号授权）；另有 Google 官方远程 MCP（2026-11 正式发布，要 Cloud 项目和 OAuth） | 连接器：Google 账号即可，公司账号要管理员先信任 Claude；远程 MCP 要 Cloud 配置 | 连接器 2 / 远程 MCP 3 |
| Notion | 官方 MCP | 有：mcp.notion.com，可读可写 | 有账号就行 | 2 |
| Airtable | 官方 MCP | 有：mcp.airtable.com，所有套餐可用 | 有账号就行；免费版每月 1,000 次接口调用 | 2 |
| Obsidian | 直接读写本机笔记文件夹 | 无官方 MCP；有官方命令行（1.12 版起） | 无 | 1 |

### 飞书
- 能读：多维表格（表、视图、字段、记录、仪表盘）、云文档；lark-cli 还覆盖日历、消息、云盘、电子表格、任务、知识库、审批、OKR 等。
- 能写：多维表格记录增删改（批量一次最多 1,000 条，全成或全败）；发消息、建群；群自定义机器人只能往所在群发通知，不能读消息。
- 官方入口：开放平台 `https://open.feishu.cn/`；多维表格 API `https://open.feishu.cn/document/server-docs/docs/bitable-v1/bitable-overview`；自定义机器人 `https://open.feishu.cn/document/client-docs/bot-v3/add-custom-bot`；lark-openapi-mcp `https://github.com/larksuite/lark-openapi-mcp`；lark-cli `https://github.com/larksuite/cli`。
- 注意：飞书（open.feishu.cn）和 Lark 国际版（open.larksuite.com）的应用不能互用。远程 MCP 的服务地址就是个人密钥，2026-02-24 起新建地址 7 天有效，官方推荐改用 lark-cli。用应用身份读多维表格前，要先把应用加为这张表的协作者。机器人限流 100 次/分钟、5 次/秒；webhook 地址泄露谁都能往群里发，建议开签名校验或关键词。后台导出菜单未核实。

### 钉钉
- 能读：通讯录、待办、日程、审批、考勤、AI 表格、文档、知识库等（看用哪种接入）。
- 能写：机器人消息、待办、日程、工作通知；AI 表格记录增删改（第三方教程）。
- 官方入口：开放平台 `https://open.dingtalk.com/`；dingtalk-mcp `https://github.com/open-dingtalk/dingtalk-mcp`；dws `https://github.com/DingTalk-Real-AI/dingtalk-workspace-cli`。
- 注意：开发者文档要浏览器脚本才显示，本次部分内容来自官方页面的搜索摘要。MCP 服务广场给的接入地址带访问令牌，等同密码。dws 在共创期，命令可能会变。机器人每分钟最多 20 条（来源是阿里云帮助文档，钉钉官方页未核实）。

### 企业微信
- 能读：智能机器人开 API 模式、成员授权后，可读消息、文档、表格、待办、日程、通讯录等；群消息推送 webhook 不能读。
- 能写：群消息推送支持文本、markdown、图片、图文、文件、语音、模板卡片；授权后可写在线文档和表格、发邮件。
- 官方入口：开发者中心 `https://developer.work.weixin.qq.com/`；消息推送 `https://developer.work.weixin.qq.com/document/path/91770`；官方技能包 `https://github.com/WecomTeam/wecom-unified`。
- 注意：“5.0.10 版向所有企业开放 CLI 和 MCP”来自 2026-08 的媒体报道和官方文档摘要；文档能力目前只能用 MCP 调用。每个消息推送最多 20 条/分钟，webhook 地址要保密。

### Google 表格 / 云端硬盘
- 能读：表格数值、搜索和读取云端硬盘文件。
- 能写：表格接口可读写；官方 MCP 里表格、云端硬盘的写工具名未核实。
- 官方入口：`https://developers.google.com/workspace/guides/configure-mcp-servers`；政策 `https://developers.google.com/workspace/tools-safety`。
- 注意：要 Cloud 项目和 OAuth 客户端（建客户端时勾选给 AI 代理用）；个人用可以走快速设置，只限自己的账号。官方页写明在 Claude 里用要 Pro、Max、Team 或 Enterprise 套餐。2027-02-01 起 AI 代理必须走官方 MCP 或官方命令行，直连接口的只给最低档配额；2027-04-01 起执行用量限制。中国大陆能否使用未核实。

### Notion
- 能读：搜索工作区、读页面和数据库。能写：建改页面、评论、建改数据库、上传文件（单个最大 20 MiB）。
- 官方入口：`https://developers.notion.com/docs/get-started-with-mcp`。
- 注意：访客不能连接；本地开源版 notion-mcp-server 已停止维护；旧的 SSE 接入点 2027-02-23 下线。普通套餐平均 3 次/秒。没有接口时：页面可导出 PDF、HTML、Markdown，数据库可导出 CSV。MCP 能写，建议在客户端开“每次调用前确认”。

### Airtable
- 能读：记录、表结构、界面、自动化。能写：记录（每次最多 10 条）、建表和字段、表单；自动化只能建草稿，启用要回界面上点。
- 官方入口：`https://support.airtable.com/docs/using-the-airtable-mcp-server`；Claude Code 添加：`claude mcp add --transport http airtable https://mcp.airtable.com/mcp`。
- 注意：权限和你在 Airtable 里的权限一致，只给只读就是只读。MCP 调用计入接口额度，免费版每月 1,000 次很容易用完。导出菜单未核实。

### Obsidian
- 笔记库就是本机的 Markdown 文件夹，AI 编程工具直接读写文件即可，不需要授权；知识库怎么搭见「船长知识库大师」。
- 官方命令行：1.12 版起，在设置里打开，Obsidian 要开着（`https://obsidian.md/help/cli`）。
- 注意：Local REST API 插件（自带 MCP）是社区插件，不是官方的；能改任何笔记、执行命令，API key 要保管好。

## 无代码中转

平台没有官方 MCP、老板又不想写代码时用：中转平台把数据定时搬进一张在线表格，再由工作台读表格。三家的官方 MCP 也能让 AI 直接调用中转平台里已经搭好的动作。

| 平台 | 官方 MCP | 收费要点 | 难度 |
|---|---|---|---|
| Zapier | 有：Zapier MCP，免费版也能用 | 免费版每月 100 tasks，只能做两步；2026-11-23 至 2027-01-05 为 MCP 免费期，之后成功调用扣 task 额度 | 2 |
| Make | 有：`https://mcp.make.com/v2` | 免费版每月 1,000 credits；运行场景所有套餐可用，管理类工具要付费套餐 | 2 |
| n8n | 有：实例级 MCP、MCP Server Trigger 节点、MCP Client Tool 节点 | 自托管内部使用免费，但要自己有服务器、域名和 HTTPS；Cloud 收费（价格未核实） | Cloud 3 / 自托管 4 |

- Zapier：连接 9,000 多个应用，只支持 Streamable HTTP；AI 连续调用容易把免费额度一下用完（`https://docs.zapier.com/mcp/home`、`https://zapier.com/pricing`）。
- Make：场景要设成 active 和 on-demand 才会作为工具出现；运行超时后场景还会继续跑（`https://developers.make.com/mcp-server/`）。
- n8n：实例级 MCP 在 Settings 里打开，要 owner 或 admin；2.13.0 版起能建改工作流（`https://docs.n8n.io/connect/connect-to-n8n-mcp-server`）。

## 收款与财务

资金类平台普遍是“AI 可以读，出钱不让 AI 做”。SOP 默认只给只读；退款、扣款、转账、换汇一律不交给工作台和连接脚本。

| 平台 | 建议起步 | 官方 MCP / AI 接入 | 官方接口门槛 | 难度 |
|---|---|---|---|---|
| PingPong | 后台导出交易表 | 未查到 | 申请开发者账号并审核；沙箱要联系专人 | 导出 1 / 接口 4–5 |
| 连连支付 | 后台导出（路径未查到） | 未查到 | 申请细则未查到；2026-06 推出面向开发者的 Open API 集成 Skill（媒体报道） | 接口 4–5 |
| 万里汇 WorldFirst | 账单管理中心 → 交易明细 → 下载查询结果（XLS、PDF、CSV） | 未查到 | 企业级：公司管理员邀请开通开发者中心，过完沙箱用例再审批上线 | 导出 1 / 接口 5 |
| Payoneer | 交易页筛选后导出 CSV 或 PDF | 未查到 | 面向平台和合作方，要联系销售 | 导出 1 / 接口 5 |
| Airwallex 空中云汇 | 官方连接器，只勾需要的权限 | 有：AgentOS MCP（正式账户，不发起转账换汇付款，但能开卡、加收款人、开发票和订阅）；Developer MCP（沙箱，别连错） | 要 Owner、Admin 或 Developer 角色 | MCP 2–3 / 接口 3 |
| Wise | 官方 MCP（只读） | 有：`https://mcp.wise.com/mcp`，目前完全只读 | 有 Wise 账户就行；接口付款和对账单只支持部分国家账户 | MCP 2 / 接口 3 |
| Stripe | 后台下载余额和提现对账报表 | 有：`https://mcp.stripe.com`，可读可写，退款要人工确认 | 中国大陆主体不支持，香港可以 | MCP 2 / 接口 3 |
| PayPal | 官方连接器，关掉写入类工具 | 有：远程 `https://mcp.paypal.com` 和本地 `@paypal/mcp`，含开发票、收款、退款工具；没有只读模式 | 商家账户；中国账户可能没有沙箱（未核实） | 2–3 |
| QuickBooks Online | 官方 Claude 连接器（只对美国客户） | 有：Claude 连接器（看报表，能建改发发票和报价）；intuit/quickbooks-online-mcp-server（本地） | QBO 订阅；连接器目前只对美国客户开放；本地版正式环境回调要公网 HTTPS | 连接器 2 / 本地 MCP 4 |
| Xero | 官方 Claude 连接器（只读） | 有：Claude 连接器（只读看账）；@xeroapi/xero-mcp-server（本地，能写） | Xero 订阅；2026-03 起接口分档收费，Starter 免费（最多 5 个连接） | 连接器 2 / 本地 MCP 3–4 |

- PingPong：开放平台 `https://api.pingpongx.com/`；收单接口另有对账单下载（`https://acquirer-api-docs-v4.pingpongx.com/notes/zh/guide/APIUsage/`）。中文后台导出路径未核实。
- 连连支付：开发者站 developer.lianlianglobal.com 正文抓不到，未核实；集成 Skill 的报道未提商户资质，也未提 MCP。
- 万里汇：开放文档 `https://idocs.alipay.com/worldfirst-open`；导出说明 `https://www.worldfirst.com/tw/help-center/account-management/query-and-download-transaction-details.md`，只能查 5 年内。
- Payoneer：`https://www.payoneer.com/developers-docs/`；导出说明 `https://payoneer.custhelp.com/app/answers/detail/a_id/33168/`（CSV 比 PDF 多出 Store Name 等列）。新手只用导出表。
- Airwallex：`https://www.airwallex.com/docs/developer-tools/ai/agentos.md`；官方要求关闭客户端的自动执行，写操作在 App 里复核。导出：交易明细一次最多 10,000 条，余额流水可导 CSV、Excel、PDF。中国大陆主体能否用接口未核实。
- Wise：`https://docs.wise.com/mcp/wise-mcp`；起草转账标为“即将推出”，上线后也要在 Wise 里确认。
- Stripe：`https://docs.stripe.com/mcp`；2027-01-11 起 MCP 不再接受全权限密钥，要用 OAuth 或 agent key；退款审批链接 24 小时失效。导出：余额、提现对账报表可下载 CSV（`https://docs.stripe.com/reports`）。
- PayPal：`https://developer.paypal.com/ai-tools/mcp-server`；MCP 里能直接开发票、收款、退款，PayPal 没有只读模式，要在 Claude 里把写入类工具关掉或设成每次批准；“中国账户没有沙箱”来自已下线页面的搜索摘要，未核实。
- QuickBooks：`https://developer.intuit.com/`；官方 Claude 连接器目前只对美国客户开放，建的发票马上进账，发出前要老板审；本地 MCP 可用开关关掉写入工具；托管 MCP 只对受邀合作方试点（第三方报道）。
- Xero：`https://developer.xero.com/pricing`；官方建议先用 Demo Company 练手；远程 mcp.xero.com 未在官方页核实。
