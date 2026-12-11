'use strict';

// AA 榜 6 大分类顺序与通俗说明（默认选中「编程与开发」）
const AA_CATEGORIES = [
  { id: 'coding', label: '编程与开发', desc: '写代码、改项目、终端干活、运维排障、省额度等程序员常用榜单' },
  { id: 'office', label: '办公交付与智能体', desc: '按规矩交成品、读长 PDF、数据分析、日程安排、客服与企业办公' },
  { id: 'honesty', label: '防瞎编与听指令', desc: '专门抓爱胡说八道、不懂装懂，以及能否严格按规矩照做' },
  { id: 'science', label: '科研与硬核推理', desc: '博士级难题、看图推理、物理推导、科研实验与前沿高难推理' },
  { id: 'cyber', label: '网络安全与攻防', desc: '找代码安全漏洞、网络攻防实战与安全综合指数' },
  { id: 'vertical', label: '专业行业（医疗/法律/3D）', desc: '律师级法律合同审查、医生级临床诊疗、实验看图与 3D 建模' }
];

// 首次访问默认勾选的主力模型（含最新 GPT-6.3 Astra 常规 5 档，不含天价 Persistent；Claude Fable 5.2 只含 Low/Medium/High）
const DEFAULT_STARTER_RULES = {
  gpt63astra: new Set(['low', 'medium', 'high', 'xhigh', 'max']),
  gpt62astra: null,
  gpt62sol: null,
  claudefable52: new Set(['low', 'medium', 'high']),
  claudeopus55: null,
  claudesonnet55: null,
  gemini4neon: null,
  gemini4hydrogen: null,
  gemini4carbon: null,
  grok47: null,
  deepseekv41flash1017: null,
  glm53: null,
  qwen4max: null,
  kimik31pro: null
};

// ============================================================
// 双数据源榜单定义（AA 榜：2 个综合总榜 + 5 大分类；ModelDial：6 个编程专榜）
// ============================================================
const SOURCE_BENCHMARKS = {
  aa: [
    {
      key: 'iiTask', pinned: true, cat: 'overall',
      nameEn: 'AA Intelligence Index', shortZh: '综合智商·单任务',
      desc: 'AA 榜最权威的综合智力总分，按「单个任务平均花多少钱」对比，适合衡量平时零散提问、日常干活的综合性价比。',
      xLabel: '单任务平均花费（美元）', yLabel: '综合智商评分', isTokens: false, isTotalTime: false, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'iiTotal', pinned: true, cat: 'overall',
      nameEn: 'AA Intelligence Index', shortZh: '综合智商·总任务',
      desc: '同样看综合智力总分，但横轴换成「跑完一整套评测的总账单」，适合衡量重度高频使用时哪个模型更省钱包。',
      xLabel: '全套评测总花费（美元）', yLabel: '综合智商评分', isTokens: false, isTotalTime: true, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    // —— 编程与开发（按程序员日常频率排序） ——
    {
      key: 'fc20', cat: 'coding',
      nameEn: 'FrontierCode-AA 2.0', shortZh: '多文件真实改代码',
      desc: '程序员日常最核心的考验：在几十个互相牵连的代码文件里稳稳加新功能、修毛病，而且不把原本好好的旧功能改坏（做插件、改项目必看）。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'tb41', cat: 'coding',
      nameEn: 'Terminal-Bench 4.1', shortZh: '电脑终端实操干活',
      desc: '测 AI 直接上手操作电脑命令行装软件、配环境、看报错修系统毛病、把项目跑起来的真实动手能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '任务解决率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'auto', cat: 'coding',
      nameEn: 'AutomationBench', shortZh: '多步骤自动办事',
      desc: '测 AI 连续调用各种工具、一步步把一整套复杂流程稳稳办完的能力，看它会不会中途跑偏或者越改越乱。',
      xLabel: '单任务平均花费（美元）', yLabel: '任务完成率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'tokens', cat: 'coding',
      nameEn: 'Output Efficiency', shortZh: '省字不烧额度',
      desc: '专门揪出“看着单价便宜、实际思考和回复动不动写几万字废话、把你套餐额度瞬间烧光”的话痨模型，越靠左上角越省字又聪明。',
      xLabel: '单任务平均输出字数（千字）', yLabel: '综合智商评分', isTokens: true, isTotalTime: false, yUnit: '分',
      greenLabel: '省字高效绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'scicode', cat: 'coding',
      nameEn: 'SciCode', shortZh: '科研与算法编程',
      desc: '测 AI 编写数学推导、数据处理、物理仿真等硬核算法与专业计算代码的准确度。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'itbench', cat: 'coding',
      nameEn: 'ITBench-AA', shortZh: 'IT运维与系统排障',
      desc: '测 AI 像运维工程师一样排查服务器故障、修线上事故、恢复系统正常运转的实战能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '解决率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'code2video', cat: 'coding',
      nameEn: 'Code2Video-AA', shortZh: '代码做科普动画',
      desc: '测 AI 写代码生成可视化教学动画与动态视频的画面质量、节奏与还原度（ELO 评分）。',
      xLabel: '单任务平均花费（美元）', yLabel: '动画质量评分', isTokens: false, isTotalTime: false, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: null, yClampMax: null
    },
    {
      key: 'tbHard', cat: 'coding',
      nameEn: 'Terminal-Bench Hard', shortZh: '高难终端实操',
      desc: 'Terminal-Bench 精选高难子集，专门测复杂命令行环境下的硬骨头排障与动手能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '任务解决率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'fc11', cat: 'coding',
      nameEn: 'FrontierCode 1.1', shortZh: '多文件改代码 1.1',
      desc: 'FrontierCode 上一代真实多文件项目开发评测，适合把新老模型拉到同一条起跑线对比。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'tb40', cat: 'coding',
      nameEn: 'Terminal-Bench 4.0', shortZh: '电脑终端实操 4.0',
      desc: 'Terminal-Bench 4.0 版本，覆盖大量历史主力模型，方便跨代对比终端干活性价比。',
      xLabel: '单任务平均花费（美元）', yLabel: '任务解决率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'tb21', cat: 'coding',
      nameEn: 'Terminal-Bench 2.1', shortZh: '电脑终端实操 2.1',
      desc: 'Terminal-Bench 2.1 经典版本，测常规命令行、脚本和系统操作任务。',
      xLabel: '单任务平均花费（美元）', yLabel: '任务解决率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    // —— 办公交付与长文档 ——
    {
      key: 'brief', cat: 'office',
      nameEn: 'AA-Briefcase', shortZh: '按规矩完整交付',
      desc: '测 AI 能不能老老实实听懂一大堆复杂要求，按规矩把完整方案或成品漂漂亮亮交出来，不偷工减料、不自作主张。',
      xLabel: '单任务平均花费（美元）', yLabel: '交付质量评分', isTokens: false, isTotalTime: false, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: null, yClampMax: null
    },
    {
      key: 'gdpval', cat: 'office',
      nameEn: 'GDPval-AA', shortZh: '高阶职场办公',
      desc: '测 AI 干金融分析、写商业报告、做专业表格与咨询方案等真实白领办公工作的成色（分数越高越接近资深员工）。',
      xLabel: '单任务平均花费（美元）', yLabel: '职场交付评分', isTokens: false, isTotalTime: false, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: null, yClampMax: null
    },
    {
      key: 'gdpPdf', cat: 'office',
      nameEn: 'GDP.pdf', shortZh: '精读复杂长 PDF',
      desc: '测 AI 看懂几十页带图表、表格和密密麻麻数字的复杂 PDF 文件，精准提取信息并一次性全部答对的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '全对通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'lcr', cat: 'office',
      nameEn: 'AA-LCR', shortZh: '超长文档找细节',
      desc: '测 AI 在几万字超长合同、财报或厚厚说明书里大海捞针的能力，看它能不能精准找对细节、不漏看也不瞎编。',
      xLabel: '单任务平均花费（美元）', yLabel: '准确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mlcr', cat: 'office',
      nameEn: 'MLCR-AA', shortZh: '长图文混合理解',
      desc: '测 AI 同时阅读超长文章和一大堆配图截图，跨页把文字和图片里的信息汇总到一起的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '综合得分（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mka', cat: 'office',
      nameEn: 'MKA-AA', shortZh: '多领域查资料办事',
      desc: '测 AI 面对陌生复杂问题时，一边查资料一边把多个领域的专业常识串起来解决实际问题的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '完成率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'analyst', cat: 'office',
      nameEn: 'AA-AnalystAgent', shortZh: '数据分析智能体',
      desc: '测 AI 自己查表、算数据、找异常并给出准确商业分析结论的数据分析师实战能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '准确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'enterpriseOps', cat: 'office',
      nameEn: 'EnterpriseOps-Gym', shortZh: '企业流程办公',
      desc: '模拟真实大公司内部工单、审批与业务系统操作，测 AI 处理复杂企业后台事务的稳妥度。',
      xLabel: '单任务平均花费（美元）', yLabel: '完成率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'apexAgents', cat: 'office',
      nameEn: 'APEX-Agents-AA', shortZh: '顶尖专业多步智能体',
      desc: '测 AI 在金融、咨询、法律等高端专业岗位上，独立连续完成多步骤复杂任务的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'calendar', cat: 'office',
      nameEn: 'AA-CalendarBench', shortZh: '日程安排助理',
      desc: '测 AI 当私人助理协调多人时间、改期、避开冲突并精准安排复杂日程的靠谱程度。',
      xLabel: '单任务平均花费（美元）', yLabel: '完成率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'tau3Bank', cat: 'office',
      nameEn: 'τ³-Banking', shortZh: '银行金融多轮实操',
      desc: '模拟真实银行客服与金融业务系统，测 AI 在多轮对话里严格遵守风控规矩、正确调用工具办事的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'tau2', cat: 'office',
      nameEn: 'τ²-Bench Telecom', shortZh: '客服工具多轮交互',
      desc: '测 AI 在电信客服场景下边跟用户沟通、边查系统调工具解决实际问题的真实交互能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    // —— 防瞎编与听指令 ——
    {
      key: 'omni', cat: 'honesty',
      nameEn: 'AA-Omniscience', shortZh: '防瞎编诚实度',
      desc: '专门抓爱胡说八道、不懂装懂、瞎编结果或假装改好的模型；分数和悬浮卡片里的「不胡说率」越高，平时干活越老实靠谱、不会坑你。',
      xLabel: '单任务平均花费（美元）', yLabel: '诚实度净分', isTokens: false, isTotalTime: false, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: null, yClampMax: 100
    },
    {
      key: 'ifbench', cat: 'honesty',
      nameEn: 'IFBench', shortZh: '严格按指令照做',
      desc: '专门考 AI 能不能老老实实照着你的字数、格式、禁用词等各种细碎要求去做，不偷懒也不擅自发挥。',
      xLabel: '单任务平均花费（美元）', yLabel: '遵守率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    // —— 科研与硬核推理 ——
    {
      key: 'tbScience', cat: 'science',
      nameEn: 'Terminal-Bench-Science', shortZh: '科研终端实操',
      desc: '测 AI 在生物、物理、数学、工程等科研电脑环境里写分析脚本、跑实验和算数据的真实动手能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'hleDiamond', cat: 'science',
      nameEn: 'HLE-Diamond', shortZh: '博士级极限难题',
      desc: '测 AI 攻克跨学科顶尖博士级超难推理与冷门深度知识的极限智力天花板。',
      xLabel: '单任务平均花费（美元）', yLabel: '正确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'critptHard', cat: 'science',
      nameEn: 'CritPt v2 Hard', shortZh: '前沿硬核科研推理',
      desc: '测 AI 借助工具一步步攻克超高难度前沿科学研究难题的硬核逻辑实力。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'critptV2', cat: 'science',
      nameEn: 'CritPt v2', shortZh: '前沿工具推理',
      desc: '测 AI 结合工具完成综合前沿科学推理任务的整体稳定度。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'physics', cat: 'science',
      nameEn: 'FrontierPhysics', shortZh: '前沿物理推导',
      desc: '测 AI 解决研究生和科研级复杂物理学公式推导与计算难题的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '正确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'hle', cat: 'science',
      nameEn: 'HLE', shortZh: '人类最后考试全集',
      desc: '测 AI 在 2000 多道覆盖全学科的超高难度学术题上的综合知识边界。',
      xLabel: '单任务平均花费（美元）', yLabel: '正确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'gpqa', cat: 'science',
      nameEn: 'GPQA Diamond', shortZh: '博士级科学问答',
      desc: '经典的物理、化学、生物博士级高难选择题榜，测模型扎实的基础科学推理底子。',
      xLabel: '单任务平均花费（美元）', yLabel: '正确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mmmuPro', cat: 'science',
      nameEn: 'MMMU-Pro', shortZh: '多模态看图推理',
      desc: '测 AI 看懂各学科专业插图、电路图、统计图表并结合知识做复杂推理的看图实力。',
      xLabel: '单任务平均花费（美元）', yLabel: '正确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'critpt', cat: 'science',
      nameEn: 'CritPt', shortZh: '前沿科研推理经典版',
      desc: 'CritPt 经典版科研推理评测，覆盖 400 个模型档位，适合做长跨度对比。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    // —— 网络安全与攻防 ——
    {
      key: 'cyberIndex', cat: 'cyber',
      nameEn: 'AA Cyber Index', shortZh: '网络安全综合指数',
      desc: 'AA 综合打包了漏洞修复、攻防实战等三大安全测试的总榜单，一眼看谁的网络安全实战能力最强。',
      xLabel: '单任务平均花费（美元）', yLabel: '安全综合分', isTokens: false, isTotalTime: false, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'cweBench', cat: 'cyber',
      nameEn: 'CWE-Bench-AA', shortZh: '代码安全漏洞修复',
      desc: '测 AI 在真实开源代码库里精准定位高危安全漏洞并安全修补好的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '修复率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'cybergym', cat: 'cyber',
      nameEn: 'CyberGym-E2E-AA', shortZh: '端到端安全攻防',
      desc: '在真实隔离环境里测 AI 端到端发现并验证软件安全隐患的实战动手水平。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'deepsec', cat: 'cyber',
      nameEn: 'DeepsecBench-AA', shortZh: '深度安全攻防对抗',
      desc: '测 AI 面对高难度复杂系统安全攻防场景时的深度分析与处置能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '通过率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    // —— 专业行业 ——
    {
      key: 'harvey', cat: 'vertical',
      nameEn: 'Harvey Lab-AA', shortZh: '专业法律实务',
      desc: '测 AI 像专业律师一样审查复杂法律合同、查法条和写严谨法律意见书的实务能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '得分（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'healthPro', cat: 'vertical',
      nameEn: 'HealthBench Pro', shortZh: '医生级临床诊疗',
      desc: '测 AI 面对复杂临床病例、给出专业医学诊断与治疗建议的医生级专业水准。',
      xLabel: '单任务平均花费（美元）', yLabel: '专业得分（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'health', cat: 'vertical',
      nameEn: 'HealthBench', shortZh: '日常医疗健康咨询',
      desc: '测 AI 回答日常看病咨询、症状分析与健康科普建议的准确度和安全性。',
      xLabel: '单任务平均花费（美元）', yLabel: '综合得分（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'vials', cat: 'vertical',
      nameEn: 'VIALS-AA', shortZh: '科研实验看图分析',
      desc: '测 AI 看懂显微镜照片、实验曲线图和数据图表并做出科学分析的能力。',
      xLabel: '单任务平均花费（美元）', yLabel: '正确率（%）', isTokens: false, isTotalTime: false, yUnit: '%',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'aa3d', cat: 'vertical',
      nameEn: 'AA-3D', shortZh: '3D 建模与空间生成',
      desc: '测 AI 写代码生成精细 3D 物体与立体场景的空间想象力和建模审美（ELO 评分）。',
      xLabel: '单任务平均花费（美元）', yLabel: '3D 质量评分', isTokens: false, isTotalTime: false, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: null, yClampMax: null
    }
  ],
  modeldial: [
    {
      key: 'mdOverall',
      nameEn: 'Overall', shortZh: '编程实战总分',
      desc: 'ModelDial 编程综合总分，把写后端、做前端、页面审美、代码好不好维护和工程常识打包一起打分，直观看出写代码综合性价比。',
      xLabel: '评测总花费（美元）', yLabel: '编程综合总分', isTokens: false, isTotalTime: true, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mdBackend',
      nameEn: 'Backend', shortZh: '后端写接口与逻辑',
      desc: '测 AI 写服务器接口、操作数据库、处理复杂业务逻辑和修线上报错的硬核后端实力。',
      xLabel: '后端评测花费（美元）', yLabel: '后端得分', isTokens: false, isTotalTime: true, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mdFrontend',
      nameEn: 'Frontend', shortZh: '前端做网页交互',
      desc: '测 AI 做网页按钮交互、表单弹窗、页面联动和还原复杂界面的真实前端手艺。',
      xLabel: '前端评测花费（美元）', yLabel: '前端得分', isTokens: false, isTotalTime: true, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mdAesthetic',
      nameEn: 'Aesthetic', shortZh: '网页颜值与审美',
      desc: '专门评 AI 做出来的网页好不好看：排版清不清爽、配色高不高级、像不像专业设计师做的。',
      xLabel: '前端评测花费（美元）', yLabel: '审美得分', isTokens: false, isTotalTime: true, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mdMaintain',
      nameEn: 'Maintainability', shortZh: '代码干净好维护',
      desc: '测 AI 写的代码是不是结构清晰、不乱堆屎山，以后你想继续加功能或别人接手时好不好改。',
      xLabel: '工程评测花费（美元）', yLabel: '可维护性得分', isTokens: false, isTotalTime: true, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    },
    {
      key: 'mdKnowledge',
      nameEn: 'Knowledge', shortZh: '编程基础与排错常识',
      desc: '测 AI 对各种编程语言特性、框架用法、系统原理和常见报错排查的掌握准不准。',
      xLabel: '知识评测花费（美元）', yLabel: '工程知识得分', isTokens: false, isTotalTime: true, yUnit: '分',
      greenLabel: '高性价比绿区', yClampMin: 0, yClampMax: 100
    }
  ]
};

const MODEL_PALETTE = [
  '#2563eb', '#0d9488', '#d97706', '#7c3aed', '#e11d48',
  '#0284c7', '#4f46e5', '#ea580c', '#0891b2', '#9333ea',
  '#65a30d', '#be185d', '#334155'
];
const MODEL_SHAPES = ['circle', 'square', 'diamond', 'triangle'];
const LOCAL_PREFS_KEY = 'ai_value_analyzer_prefs_v7';
const LOCAL_GUIDE_SEEN_KEY = 'ai_value_guide_seen_v4';
const IS_LOCAL_HOST = ['127.0.0.1', 'localhost'].includes(window.location.hostname);

function canonicalFamilyKey(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function canonicalEffortKey(eff) {
  const s = String(eff || '').toLowerCase().trim();
  if (s === 'reasoning' || s === 'default') return 'default';
  return s;
}

function createSourceState(sourceKey) {
  const benches = SOURCE_BENCHMARKS[sourceKey];
  const hiddenByBench = {};
  const undoByBench = {};
  for (const b of benches) {
    hiddenByBench[b.key] = new Set();
    undoByBench[b.key] = [];
  }
  return {
    models: [],
    updatedAt: null,
    totalModels: 0,
    benchCounts: {},
    activeBench: benches[0].key,
    selectedIds: new Set(),
    compareIds: [],
    mutedBrands: new Set(),
    hiddenByBench,
    undoByBench,
    expandedBrands: new Set(),
    expandedFamilies: new Set(),
    familyVisuals: new Map(),
    emphasizedFamilies: new Set(), // 左侧「已选」单击强调的模型系列
    emphasizedIds: new Set(),      // 左侧「已选」单击强调的具体档位
    lockedPair: null               // { aId, bId } 切换榜单时保留
  };
}

// ============================================================
// 全局状态
// ============================================================
const state = {
  activeSource: 'aa',
  bySource: {
    aa: createSourceState('aa'),
    modeldial: createSourceState('modeldial')
  },
  showOlderModels: false,
  showOtherBrands: false,
  labelMode: 'concise',
  searchQuery: '',
  aaCategory: 'coding',
  sidebarTab: 'all',
  sidebarCollapsed: false,
  greenMode: 'p40',       // 'p15' | 'p25' | 'p40' | 'custom'（默认宽松模式前 40%，等比横矩形 + 渐变深浅区分）
  customGreenByBench: {}, // { benchKey: { maxX, minY } }
  deleteScopePref: null,  // null | 'this' | 'all'
  pendingDelete: null,    // { ids, label }
  contextTarget: null,
  touchTarget: null,
  touchPairStart: null,   // 手机端 2-tap 连线起点
  renderedPoints: [],
  currentAxisDomain: null,
  currentGreenZone: null,
  dragPair: null
};

function curSource() {
  return state.bySource[state.activeSource];
}

function otherSourceKey() {
  return state.activeSource === 'aa' ? 'modeldial' : 'aa';
}

function curBenchmarks() {
  return SOURCE_BENCHMARKS[state.activeSource];
}

function getBenchDef(key) {
  const list = curBenchmarks();
  return list.find(b => b.key === key) || list[0];
}

// DOM 引用
const els = {
  sourceSwitcher: document.getElementById('sourceSwitcher'),
  metaUpdatedAt: document.getElementById('metaUpdatedAt'),
  metaModelCount: document.getElementById('metaModelCount'),
  btnOpenGuide: document.getElementById('btnOpenGuide'),
  btnOpenCompare: document.getElementById('btnOpenCompare'),
  compareCountBadge: document.getElementById('compareCountBadge'),
  btnRefresh: document.getElementById('btnRefresh'),
  refreshSpinner: document.getElementById('refreshSpinner'),
  refreshBtnText: document.getElementById('refreshBtnText'),
  btnShutdown: document.getElementById('btnShutdown'),
  benchTabs: document.getElementById('benchTabs'),
  sidebar: document.getElementById('sidebar'),
  sidebarBackdrop: document.getElementById('sidebarBackdrop'),
  sidebarTabs: document.getElementById('sidebarTabs'),
  btnToggleSidebar: document.getElementById('btnToggleSidebar'),
  btnMobileModels: document.getElementById('btnMobileModels'),
  btnCloseMobileSidebar: document.getElementById('btnCloseMobileSidebar'),
  selectedCounter: document.getElementById('selectedCounter'),
  btnClearSelected: document.getElementById('btnClearSelected'),
  modelSearch: document.getElementById('modelSearch'),
  btnClearSearch: document.getElementById('btnClearSearch'),
  filterTogglesRow: document.getElementById('filterTogglesRow'),
  chkShowOlder: document.getElementById('chkShowOlder'),
  chkShowOtherBrands: document.getElementById('chkShowOtherBrands'),
  emphasisBar: document.getElementById('emphasisBar'),
  emphasisHint: document.getElementById('emphasisHint'),
  btnClearEmphasis: document.getElementById('btnClearEmphasis'),
  modelTree: document.getElementById('modelTree'),
  benchTitle: document.getElementById('benchTitle'),
  benchDesc: document.getElementById('benchDesc'),
  btnGreenConfig: document.getElementById('btnGreenConfig'),
  greenPopover: document.getElementById('greenPopover'),
  customGreenInputs: document.getElementById('customGreenInputs'),
  customGreenXLabel: document.getElementById('customGreenXLabel'),
  customGreenYLabel: document.getElementById('customGreenYLabel'),
  inpGreenMaxX: document.getElementById('inpGreenMaxX'),
  inpGreenMinY: document.getElementById('inpGreenMinY'),
  btnResetDeleteHabit: document.getElementById('btnResetDeleteHabit'),
  btnApplyGreen: document.getElementById('btnApplyGreen'),
  labelModeGroup: document.getElementById('labelModeGroup'),
  btnUndoHide: document.getElementById('btnUndoHide'),
  btnRestoreAll: document.getElementById('btnRestoreAll'),
  hiddenCountBadge: document.getElementById('hiddenCountBadge'),
  visibleStat: document.getElementById('visibleStat'),
  chartStage: document.getElementById('chartStage'),
  brandFocusBar: document.getElementById('brandFocusBar'),
  touchPairBanner: document.getElementById('touchPairBanner'),
  touchPairBannerText: document.getElementById('touchPairBannerText'),
  btnCancelTouchPair: document.getElementById('btnCancelTouchPair'),
  scatterSvg: document.getElementById('scatterSvg'),
  pairDock: document.getElementById('pairDock'),
  emptyState: document.getElementById('emptyState'),
  emptyTitle: document.getElementById('emptyTitle'),
  emptySub: document.getElementById('emptySub'),
  tooltipCard: document.getElementById('tooltipCard'),
  contextMenu: document.getElementById('contextMenu'),
  ctxHeader: document.getElementById('ctxHeader'),
  ctxToggleCompare: document.getElementById('ctxToggleCompare'),
  ctxToggleCompareText: document.getElementById('ctxToggleCompareText'),
  ctxHideOne: document.getElementById('ctxHideOne'),
  ctxHideFamily: document.getElementById('ctxHideFamily'),
  ctxHideFamilyText: document.getElementById('ctxHideFamilyText'),
  ctxHideRight: document.getElementById('ctxHideRight'),
  ctxHideRightText: document.getElementById('ctxHideRightText'),
  deleteConfirmModal: document.getElementById('deleteConfirmModal'),
  deleteConfirmDesc: document.getElementById('deleteConfirmDesc'),
  chkRememberDeleteScope: document.getElementById('chkRememberDeleteScope'),
  btnDeleteThisBench: document.getElementById('btnDeleteThisBench'),
  btnDeleteAllBenches: document.getElementById('btnDeleteAllBenches'),
  btnCancelDelete: document.getElementById('btnCancelDelete'),
  touchSheet: document.getElementById('touchSheet'),
  touchSheetTitle: document.getElementById('touchSheetTitle'),
  touchSheetSub: document.getElementById('touchSheetSub'),
  touchSheetMetrics: document.getElementById('touchSheetMetrics'),
  btnCloseTouchSheet: document.getElementById('btnCloseTouchSheet'),
  btnTouchPair: document.getElementById('btnTouchPair'),
  btnTouchCompare: document.getElementById('btnTouchCompare'),
  btnTouchDelete: document.getElementById('btnTouchDelete'),
  compareModal: document.getElementById('compareModal'),
  compareBody: document.getElementById('compareBody'),
  btnClearCompare: document.getElementById('btnClearCompare'),
  btnCloseCompare: document.getElementById('btnCloseCompare'),
  guideModal: document.getElementById('guideModal'),
  chkDontShowGuide: document.getElementById('chkDontShowGuide'),
  btnCloseGuide: document.getElementById('btnCloseGuide'),
  btnCloseGuideX: document.getElementById('btnCloseGuideX'),
  toast: document.getElementById('toast')
};

// ============================================================
// 双源打通同步（在 AA 选/取消模型，自动同步到 ModelDial，反之亦然）
// ============================================================
function syncModelsToOtherSource(changedModels, isSelected) {
  const target = state.bySource[otherSourceKey()];
  if (!target || !target.models.length || !changedModels.length) return;

  // 按 family 聚合本次改动
  const famEfforts = new Map();
  for (const m of changedModels) {
    const fk = canonicalFamilyKey(m.releaseName);
    if (!famEfforts.has(fk)) famEfforts.set(fk, new Set());
    famEfforts.get(fk).add(canonicalEffortKey(m.effortZh));
  }

  for (const tm of target.models) {
    const tfk = canonicalFamilyKey(tm.releaseName);
    if (!famEfforts.has(tfk)) continue;
    const effSet = famEfforts.get(tfk);
    const teff = canonicalEffortKey(tm.effortZh);
    // 精确匹配档位；若某源只有 Default 档位（如 ModelDial 的部分模型），只要该系列有改动就联动
    if (effSet.has(teff) || teff === 'default' || effSet.has('default')) {
      if (isSelected) target.selectedIds.add(tm.id);
      else target.selectedIds.delete(tm.id);
    }
  }
}

function setModelsSelected(ids, isSelected) {
  const src = curSource();
  const byId = new Map(src.models.map(m => [m.id, m]));
  const changed = [];
  for (const id of ids) {
    const m = byId.get(id);
    if (!m) continue;
    if (isSelected) src.selectedIds.add(id);
    else src.selectedIds.delete(id);
    changed.push(m);
  }
  syncModelsToOtherSource(changed, isSelected);
  persistPrefs();
}

// ============================================================
// 偏好记忆
// ============================================================
let savePrefsTimer = null;
function persistPrefs() {
  const payload = {
    version: 6,
    activeSource: state.activeSource,
    aaCategory: state.aaCategory,
    showOlderModels: state.showOlderModels,
    showOtherBrands: state.showOtherBrands,
    labelMode: state.labelMode,
    greenMode: state.greenMode,
    customGreenByBench: state.customGreenByBench,
    deleteScopePref: state.deleteScopePref,
    bySource: {
      aa: {
        selectedIds: [...state.bySource.aa.selectedIds],
        compareIds: [...state.bySource.aa.compareIds],
        activeBench: state.bySource.aa.activeBench
      },
      modeldial: {
        selectedIds: [...state.bySource.modeldial.selectedIds],
        compareIds: [...state.bySource.modeldial.compareIds],
        activeBench: state.bySource.modeldial.activeBench
      }
    }
  };
  try { localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(payload)); } catch {}
  if (!IS_LOCAL_HOST) return;
  clearTimeout(savePrefsTimer);
  savePrefsTimer = setTimeout(() => {
    fetch('/api/prefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  }, 250);
}

async function loadSavedPrefs() {
  let local = null;
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (raw) local = JSON.parse(raw);
  } catch {}
  if (!IS_LOCAL_HOST) return local;
  try {
    const res = await fetch('/api/prefs');
    const json = await res.json();
    if (json && json.ok && json.prefs && json.prefs.version === 6) return json.prefs;
  } catch {}
  return local;
}

// ============================================================
// 工具函数
// ============================================================
let toastTimer = null;
function showToast(msg, type = 'info', duration = 3000) {
  els.toast.textContent = msg;
  els.toast.className = `toast ${type}`;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, duration);
}

function isMobileViewport() {
  return window.innerWidth <= 768;
}

function formatDateTime(iso) {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  const pad = n => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isWithinSixMonths(releaseDate) {
  if (!releaseDate) return true;
  const rd = new Date(releaseDate);
  if (Number.isNaN(rd.getTime())) return true;
  const cutoff = Date.now() - 183 * 24 * 3600 * 1000;
  return rd.getTime() >= cutoff;
}

function formatTimeSec(sec) {
  if (sec == null || !Number.isFinite(sec) || sec <= 0) return '--';
  if (sec < 60) return sec < 10 ? `${sec.toFixed(1)} 秒` : `${Math.round(sec)} 秒`;
  if (sec < 3600) {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return s > 0 ? `${m} 分 ${s} 秒` : `${m} 分钟`;
  }
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return m > 0 ? `${h} 小时 ${m} 分` : `${h} 小时`;
}

function formatPctGain(higher, lower) {
  if (!lower || lower <= 0 || higher == null) return null;
  const pct = ((higher / lower) - 1) * 100;
  if (!Number.isFinite(pct)) return null;
  return pct >= 100 ? Math.round(pct) : Number(pct.toFixed(1));
}

function formatTimeFasterPct(fastSec, slowSec) {
  if (!slowSec || slowSec <= 0 || !fastSec || fastSec <= 0) return null;
  const pct = ((slowSec - fastSec) / slowSec) * 100;
  if (!Number.isFinite(pct) || pct <= 0) return null;
  return pct >= 10 ? Math.round(pct) : Number(pct.toFixed(1));
}

function percentile(sortedAsc, p) {
  if (!sortedAsc.length) return 0;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const idx = (sortedAsc.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

// 统一左上角性价比引擎（绿区边界、绿区颜色深浅、双点虚线对比、全榜横评 100% 共用同一套距离公式）
// 数学不变量：任何位于绿区内的点，其性价比得分严格大于任何位于绿区外的点，绝不可能出现自相矛盾！
function buildUnifiedValueModel(points, domX, domY) {
  const xMin = domX.min;
  const xSpanDom = Math.max(1e-9, domX.max - xMin);
  const priced = points.filter(p => !p.costUnknown && p.x != null && Number.isFinite(p.x));
  const xs = priced.map(p => p.x).sort((a, b) => a - b);

  // 抗极端天价污染的横向参考标尺：
  // 常规模型下与画幅宽度相近（横扁形绿区），混入 $40+ 天价模型时标尺锚定在主流区间，绿区自动向左收缩不被撑爆
  let xRef = xSpanDom;
  if (xs.length >= 3) {
    const p50 = percentile(xs, 0.50);
    const p80 = percentile(xs, 0.80);
    const robust = Math.max(p80 * 1.9, p50 * 3.5);
    if (robust > 1e-9) xRef = Math.min(xSpanDom, robust);
  }

  const ys = points.map(p => p.y).filter(y => y != null && Number.isFinite(y));
  const idealY = ys.length ? Math.max(...ys) : domY.max;
  const yRef = Math.max(1e-9, idealY - domY.min);

  const VALUE_EXP = 2.5;
  const COST_FLOOR = 0.04;

  const calcScore = (x, y) => {
    if (x == null || !Number.isFinite(x) || y == null || !Number.isFinite(y)) return null;
    const safeY = Math.max(0.01, y) / Math.max(1e-9, idealY);
    const normX = Math.max(0, x - xMin) / xRef;
    return (Math.pow(safeY, VALUE_EXP) / (COST_FLOOR + normX)) * 10;
  };

  const calcDist = (x, y) => {
    const s = calcScore(x, y);
    if (s == null || s <= 0) return Infinity;
    return 10 / s;
  };

  const boundaryYAt = (x, sCut) => {
    const normX = Math.max(0, x - xMin) / xRef;
    const inner = Math.max(0, (sCut / 10) * (COST_FLOOR + normX));
    return idealY * Math.pow(inner, 1 / VALUE_EXP);
  };

  const boundaryXAtTop = (sCut) => {
    const normX = Math.max(0, (10 / Math.max(1e-9, sCut)) - COST_FLOOR);
    return xMin + xRef * normX;
  };

  return { xMin, xRef, idealY, yRef, calcDist, calcScore, boundaryYAt, boundaryXAtTop };
}

function formatValueIndexDisplay(rawVal) {
  if (rawVal == null || !Number.isFinite(rawVal)) return '--';
  if (rawVal >= 100) return `${Math.round(rawVal)}`;
  return rawVal.toFixed(1);
}

function formatX(val, bench) {
  if (val == null) return '--';
  if (bench.isTokens) {
    if (val >= 100) return `${val.toFixed(0)}k 字`;
    if (val >= 10) return `${val.toFixed(1)}k 字`;
    return `${val.toFixed(2)}k 字`;
  }
  if (val >= 1000) return `$${Math.round(val).toLocaleString()}`;
  if (val >= 10) return `$${val.toFixed(1)}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  if (val >= 0.1) return `$${val.toFixed(3)}`;
  return `$${val.toFixed(4)}`;
}

function formatXAxisTick(val, bench) {
  if (bench.isTokens) {
    if (val === 0) return '0';
    return val >= 10 ? `${Math.round(val)}k` : `${Number(val.toFixed(1))}k`;
  }
  if (val === 0) return '$0';
  if (val >= 1000) return `$${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k`;
  if (val >= 10) return `$${Number(val.toFixed(1))}`;
  if (val >= 1) return `$${Number(val.toFixed(2))}`;
  if (val >= 0.01) return `$${Number(val.toFixed(3))}`;
  return `$${Number(val.toFixed(4))}`;
}

function formatY(val, bench) {
  if (val == null) return '--';
  if (bench.yUnit === '%') return `${val.toFixed(1)}%`;
  if (bench.key === 'brief') return `${Math.round(val)}`;
  return `${val.toFixed(1)}`;
}

function formatYAxisTick(val, bench) {
  if (bench.yUnit === '%') return `${Number(val.toFixed(1))}%`;
  if (bench.key === 'brief') return `${Math.round(val)}`;
  return `${Number(val.toFixed(1))}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFamilyVisuals(srcState) {
  const byBrand = new Map();
  for (const m of srcState.models) {
    if (!byBrand.has(m.brandRaw)) byBrand.set(m.brandRaw, new Map());
    const famMap = byBrand.get(m.brandRaw);
    const prev = famMap.get(m.releaseSlug) || -1;
    famMap.set(m.releaseSlug, Math.max(prev, m.intelligenceIndex ?? -1));
  }
  srcState.familyVisuals.clear();
  let brandOffset = 0;
  for (const [, famMap] of byBrand) {
    const sorted = [...famMap.entries()].sort((a, b) => b[1] - a[1]);
    sorted.forEach(([slug], idx) => {
      const color = MODEL_PALETTE[(idx + brandOffset * 2) % MODEL_PALETTE.length];
      const shape = MODEL_SHAPES[idx % MODEL_SHAPES.length];
      srcState.familyVisuals.set(slug, { color, shape });
    });
    brandOffset++;
  }
}

function shapeSvgMarkup(shape, cx, cy, r, fill, stroke = '#ffffff', strokeWidth = 1.5) {
  if (shape === 'square') {
    const s = r * 1.7;
    return `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
  }
  if (shape === 'diamond') {
    const d = r * 1.2;
    return `<polygon points="${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
  }
  if (shape === 'triangle') {
    const h = r * 1.2;
    const w = r * 1.2;
    return `<polygon points="${cx},${cy - h} ${cx + w},${cy + h * 0.85} ${cx - w},${cy + h * 0.85}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
}

// 首次访问默认加载你的 12 款主力模型（严格不含 Fable 5.2 的 Xhigh / Max）
function selectDefaultStarterModels(srcState) {
  const matched = srcState.models.filter(m => {
    const fk = canonicalFamilyKey(m.releaseName);
    if (!(fk in DEFAULT_STARTER_RULES)) return false;
    const allowEfforts = DEFAULT_STARTER_RULES[fk];
    if (!allowEfforts) return true;
    return allowEfforts.has(canonicalEffortKey(m.effortZh));
  });
  if (matched.length > 0) {
    srcState.selectedIds = new Set(matched.map(m => m.id));
    return;
  }
  const byBrand = new Map();
  for (const m of srcState.models) {
    if (!m.isCoreBrand || m.deprecated || !isWithinSixMonths(m.releaseDate)) continue;
    if (!byBrand.has(m.brandRaw)) byBrand.set(m.brandRaw, new Map());
    const fm = byBrand.get(m.brandRaw);
    const prev = fm.get(m.releaseSlug) || -1;
    fm.set(m.releaseSlug, Math.max(prev, m.intelligenceIndex ?? -1));
  }
  const starterFams = new Set();
  for (const [, fm] of byBrand) {
    const top1 = [...fm.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top1) starterFams.add(top1[0]);
  }
  srcState.selectedIds = new Set(srcState.models.filter(m => starterFams.has(m.releaseSlug)).map(m => m.id));
}

// ============================================================
// 顶层数据源 & 榜单分类标签
// ============================================================
function renderSourceHeader() {
  const src = curSource();
  els.sourceSwitcher.querySelectorAll('.source-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-source') === state.activeSource);
  });
  els.metaUpdatedAt.textContent = `更新于 ${formatDateTime(src.updatedAt)}`;
  els.metaModelCount.textContent = `${src.totalModels} 个档位`;
}

function renderBenchTabs() {
  const src = curSource();
  const benches = curBenchmarks();
  const cur = getBenchDef(src.activeBench);

  if (state.activeSource === 'aa') {
    if (!cur.pinned && cur.cat && AA_CATEGORIES.some(c => c.id === cur.cat)) {
      state.aaCategory = cur.cat;
    }
    const pinnedBenches = benches.filter(b => b.pinned);
    const catBenches = benches.filter(b => !b.pinned && b.cat === state.aaCategory && (src.benchCounts[b.key] || 0) > 0);
    const activeCatObj = AA_CATEGORIES.find(c => c.id === state.aaCategory) || AA_CATEGORIES[0];

    const renderTabBtn = b => {
      const active = b.key === src.activeBench ? 'active' : '';
      return `
        <button class="bench-tab ${active}" data-bench="${b.key}" type="button">
          <span>${b.nameEn}</span>
          <span class="bench-tab-zh">（${b.shortZh}）</span>
        </button>
      `;
    };

    els.benchTabs.innerHTML = `
      ${pinnedBenches.map(renderTabBtn).join('')}
      <span class="bench-divider" aria-hidden="true"></span>
      <div class="cat-picker-wrap">
        <button id="btnCatPicker" class="cat-picker-btn" type="button">分类：${activeCatObj.label} ▾</button>
      </div>
      ${catBenches.map(renderTabBtn).join('')}
    `;

    const catBtn = document.getElementById('btnCatPicker');
    if (catBtn) {
      catBtn.addEventListener('click', e => {
        e.stopPropagation();
        toggleCategoryMenu(catBtn);
      });
    }
  } else {
    els.benchTabs.innerHTML = benches.map(b => {
      const active = b.key === src.activeBench ? 'active' : '';
      return `
        <button class="bench-tab ${active}" data-bench="${b.key}" type="button">
          <span>${b.nameEn}</span>
          <span class="bench-tab-zh">（${b.shortZh}）</span>
        </button>
      `;
    }).join('');
  }

  els.benchTitle.textContent = `${cur.nameEn}（${cur.shortZh}）`;
  els.benchDesc.textContent = cur.desc;
}

let activeMoreMenu = null;
function closeMoreBenchMenu() {
  if (activeMoreMenu) {
    activeMoreMenu.remove();
    activeMoreMenu = null;
  }
}

function toggleCategoryMenu(anchorBtn) {
  if (activeMoreMenu) {
    closeMoreBenchMenu();
    return;
  }
  const src = curSource();
  const benches = SOURCE_BENCHMARKS.aa;
  const menu = document.createElement('div');
  menu.className = 'more-bench-menu';

  menu.innerHTML = AA_CATEGORIES.map(cat => {
    const active = cat.id === state.aaCategory ? 'active' : '';
    const count = benches.filter(b => b.cat === cat.id && (src.benchCounts[b.key] || 0) > 0).length;
    return `
      <button class="more-bench-item ${active}" data-cat-id="${cat.id}" type="button">
        <div class="more-bench-item-head">
          <span class="more-bench-item-title">${cat.label}</span>
          <span class="brand-meta">${count} 个榜</span>
        </div>
        <div class="more-bench-item-desc">${cat.desc}</div>
      </button>
    `;
  }).join('');

  document.body.appendChild(menu);
  const r = anchorBtn.getBoundingClientRect();
  const mRect = menu.getBoundingClientRect();
  let left = r.left;
  if (left + mRect.width > window.innerWidth - 12) left = window.innerWidth - mRect.width - 12;
  menu.style.left = `${Math.max(12, left)}px`;
  menu.style.top = `${r.bottom + 4}px`;

  menu.addEventListener('click', e => {
    const item = e.target.closest('[data-cat-id]');
    if (!item) return;
    const catId = item.getAttribute('data-cat-id');
    closeMoreBenchMenu();
    if (catId) {
      state.aaCategory = catId;
      const firstInCat = benches.find(b => b.cat === catId && (src.benchCounts[b.key] || 0) > 0);
      if (firstInCat) {
        src.activeBench = firstInCat.key;
      }
      persistPrefs();
      renderBenchTabs();
      renderModelTree();
      renderChart();
    }
  });

  activeMoreMenu = menu;
}

// ============================================================
// 左侧极简模型树（隐藏本榜无数据档位 + 清晰「X款·Y档」+ 已选区单击多选强调）
// ============================================================
function countSelectedModelsAndTiers(src) {
  const fams = new Set();
  let tiers = 0;
  for (const m of src.models) {
    if (src.selectedIds.has(m.id)) {
      tiers++;
      fams.add(m.releaseSlug);
    }
  }
  return { famCount: fams.size, tierCount: tiers };
}

function updateEmphasisBar() {
  const src = curSource();
  const totalEmph = src.emphasizedFamilies.size + src.emphasizedIds.size;
  if (state.sidebarTab === 'selected') {
    els.emphasisBar.hidden = false;
    if (totalEmph > 0) {
      els.emphasisHint.textContent = `已强调 ${totalEmph} 项（可继续多选）`;
      els.btnClearEmphasis.hidden = false;
      els.emphasisBar.classList.add('active-emph');
    } else {
      els.emphasisHint.textContent = '👆 单击模型或档位高亮强调（可多选）';
      els.btnClearEmphasis.hidden = true;
      els.emphasisBar.classList.remove('active-emph');
    }
  } else {
    els.emphasisBar.hidden = true;
  }
}

function renderModelTree() {
  const src = curSource();
  const q = state.searchQuery.trim().toLowerCase();
  const bench = getBenchDef(src.activeBench);

  const { famCount, tierCount } = countSelectedModelsAndTiers(src);
  els.selectedCounter.textContent = `${famCount}款·${tierCount}档`;
  if (els.btnMobileModels) {
    els.btnMobileModels.textContent = `选模型 (${famCount}款)`;
  }
  updateCompareBadge();
  updateEmphasisBar();

  if (els.sidebarTabs) {
    els.sidebarTabs.querySelectorAll('.sidebar-tab').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-stab') === state.sidebarTab);
    });
  }
  if (els.filterTogglesRow) {
    els.filterTogglesRow.hidden = state.sidebarTab === 'selected';
  }

  // —— 独立「已选模型」标签视图（支持单击模型行强调一条线 / 单击档位行强调单个点，可多选！） ——
  if (state.sidebarTab === 'selected') {
    const selectedModels = src.models.filter(m => {
      if (!src.selectedIds.has(m.id)) return false;
      if (!m.benchmarks[src.activeBench]) return false; // 只列出本榜有数据的已选档位，不占地方
      if (q) {
        const hay = `${m.brandRaw} ${m.brandZh} ${m.releaseName} ${m.shortName} ${m.effortZh}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (selectedModels.length === 0) {
      els.modelTree.innerHTML = `<div class="tree-loading">${src.selectedIds.size === 0 ? '还没有勾选任何模型，切回「全部模型」勾选吧' : '本榜暂无匹配的已选模型'}</div>`;
      return;
    }

    const famMap = new Map();
    for (const m of selectedModels) {
      if (!famMap.has(m.releaseSlug)) {
        famMap.set(m.releaseSlug, {
          releaseSlug: m.releaseSlug,
          releaseName: m.releaseName,
          brandZh: m.brandZh,
          brandOrder: m.brandOrder,
          maxIQ: -1,
          tiers: []
        });
      }
      const f = famMap.get(m.releaseSlug);
      f.tiers.push(m);
      if (m.intelligenceIndex != null && m.intelligenceIndex > f.maxIQ) f.maxIQ = m.intelligenceIndex;
    }

    const sortedFams = [...famMap.values()].sort((a, b) => a.brandOrder - b.brandOrder || b.maxIQ - a.maxIQ);
    const compareSet = new Set(src.compareIds);
    const frag = document.createDocumentFragment();

    for (const fam of sortedFams) {
      fam.tiers.sort((a, b) => a.effortOrder - b.effortOrder);
      const visual = src.familyVisuals.get(fam.releaseSlug) || { color: '#2563eb', shape: 'circle' };
      const famEmph = src.emphasizedFamilies.has(fam.releaseSlug);

      const famBlock = document.createElement('div');
      famBlock.className = 'brand-section';

      const famRow = document.createElement('div');
      famRow.className = `family-row selected-clickable ${famEmph ? 'emphasized' : ''}`;
      famRow.addEventListener('click', () => {
        if (src.emphasizedFamilies.has(fam.releaseSlug)) {
          src.emphasizedFamilies.delete(fam.releaseSlug);
        } else {
          src.emphasizedFamilies.add(fam.releaseSlug);
        }
        renderModelTree();
        applyEmphasisVisuals();
      });

      const shapeIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      shapeIcon.setAttribute('viewBox', '0 0 12 12');
      shapeIcon.setAttribute('class', 'family-shape');
      shapeIcon.innerHTML = shapeSvgMarkup(visual.shape, 6, 6, 4.2, visual.color, '#ffffff', 0.8);

      const fName = document.createElement('span');
      fName.className = 'family-name';
      fName.style.fontWeight = '600';
      fName.textContent = fam.releaseName;

      const fBrand = document.createElement('span');
      fBrand.className = 'family-iq';
      fBrand.textContent = fam.brandZh;

      const rmFamBtn = document.createElement('button');
      rmFamBtn.type = 'button';
      rmFamBtn.className = 'selected-remove-btn';
      rmFamBtn.title = '移除该模型全部已选档位';
      rmFamBtn.textContent = '×';
      rmFamBtn.addEventListener('click', e => {
        e.stopPropagation();
        src.emphasizedFamilies.delete(fam.releaseSlug);
        fam.tiers.forEach(t => src.emphasizedIds.delete(t.id));
        setModelsSelected(fam.tiers.map(t => t.id), false);
        renderModelTree();
        renderChart();
      });

      famRow.append(shapeIcon, fName, fBrand, rmFamBtn);
      famBlock.appendChild(famRow);

      const tierList = document.createElement('div');
      tierList.className = 'tier-list';
      for (const tier of fam.tiers) {
        const bm = tier.benchmarks[src.activeBench];
        const tierEmph = src.emphasizedIds.has(tier.id);
        const row = document.createElement('div');
        row.className = `tier-row selected-clickable ${tierEmph ? 'emphasized' : ''}`;
        row.addEventListener('click', () => {
          if (src.emphasizedIds.has(tier.id)) src.emphasizedIds.delete(tier.id);
          else src.emphasizedIds.add(tier.id);
          renderModelTree();
          applyEmphasisVisuals();
        });

        const chip = document.createElement('span');
        chip.className = `effort-chip ${tier.effortOrder >= 40 ? 'strong' : ''}`;
        chip.textContent = tier.effortZh;

        const cost = document.createElement('span');
        cost.className = 'tier-cost';
        cost.textContent = bm && bm.x != null ? formatX(bm.x, bench) : '无报价';

        const inCmp = compareSet.has(tier.id);
        const cmpBtn = document.createElement('button');
        cmpBtn.type = 'button';
        cmpBtn.className = `tier-cmp-btn ${inCmp ? 'active' : ''}`;
        cmpBtn.textContent = inCmp ? '✓对比' : '+对比';
        cmpBtn.addEventListener('click', e => {
          e.stopPropagation();
          toggleCompareId(tier.id);
        });

        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'selected-remove-btn';
        rmBtn.title = '移除该档位';
        rmBtn.textContent = '×';
        rmBtn.addEventListener('click', e => {
          e.stopPropagation();
          src.emphasizedIds.delete(tier.id);
          setModelsSelected([tier.id], false);
          renderModelTree();
          renderChart();
        });

        row.append(chip, cost, cmpBtn, rmBtn);
        tierList.appendChild(row);
      }

      famBlock.appendChild(tierList);
      frag.appendChild(famBlock);
    }

    els.modelTree.innerHTML = '';
    els.modelTree.appendChild(frag);
    return;
  }

  // —— 「全部模型」视图：自动过滤掉当前榜单完全没有数据的档位与模型 ——
  const brandMap = new Map();

  for (const m of src.models) {
    if (!m.benchmarks[src.activeBench]) continue; // 本榜无数据的档位直接不列出！
    if (!state.showOtherBrands && !m.isCoreBrand) continue;
    if (!state.showOlderModels && !isWithinSixMonths(m.releaseDate)) continue;

    if (q) {
      const hay = `${m.brandRaw} ${m.brandZh} ${m.releaseName} ${m.shortName} ${m.effortZh}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    if (!brandMap.has(m.brandRaw)) {
      brandMap.set(m.brandRaw, {
        brandRaw: m.brandRaw,
        brandZh: m.brandZh,
        brandOrder: m.brandOrder,
        families: new Map(),
        allIds: []
      });
    }
    const bObj = brandMap.get(m.brandRaw);
    bObj.allIds.push(m.id);

    if (!bObj.families.has(m.releaseSlug)) {
      bObj.families.set(m.releaseSlug, {
        releaseSlug: m.releaseSlug,
        releaseName: m.releaseName,
        maxIQ: -1,
        maxBenchScore: -1,
        tiers: []
      });
    }
    const fObj = bObj.families.get(m.releaseSlug);
    fObj.tiers.push(m);
    if (m.intelligenceIndex != null && m.intelligenceIndex > fObj.maxIQ) fObj.maxIQ = m.intelligenceIndex;
    const bm = m.benchmarks[src.activeBench];
    if (bm && bm.y > fObj.maxBenchScore) fObj.maxBenchScore = bm.y;
  }

  const sortedBrands = [...brandMap.values()].sort((a, b) => {
    if (a.brandOrder !== b.brandOrder) return a.brandOrder - b.brandOrder;
    return b.allIds.length - a.allIds.length;
  });

  if (sortedBrands.length === 0) {
    els.modelTree.innerHTML = '<div class="tree-loading">当前榜单没有符合条件的模型，可尝试开启上方开关或换个榜单</div>';
    return;
  }

  const compareSet = new Set(src.compareIds);
  const frag = document.createDocumentFragment();

  for (const brand of sortedBrands) {
    const isBrandOpen = q.length > 0 || src.expandedBrands.has(brand.brandRaw);
    let selFamCnt = 0;
    let selTierCnt = 0;
    for (const fam of brand.families.values()) {
      const s = fam.tiers.filter(t => src.selectedIds.has(t.id)).length;
      if (s > 0) {
        selFamCnt++;
        selTierCnt += s;
      }
    }

    const section = document.createElement('div');
    section.className = 'brand-section';

    const brandRow = document.createElement('div');
    brandRow.className = 'brand-row';

    const caret = document.createElement('span');
    caret.className = `tree-caret ${isBrandOpen ? 'open' : ''}`;
    caret.textContent = '▶';

    const bLabel = document.createElement('span');
    bLabel.className = 'brand-label';
    bLabel.textContent = brand.brandZh;

    const bMeta = document.createElement('span');
    bMeta.className = `brand-meta ${selTierCnt > 0 ? 'has-sel' : ''}`;
    bMeta.textContent = selTierCnt > 0 ? `已选 ${selFamCnt}款·${selTierCnt}档` : `${brand.families.size} 款`;

    brandRow.append(caret, bLabel, bMeta);
    brandRow.addEventListener('click', () => {
      if (src.expandedBrands.has(brand.brandRaw)) src.expandedBrands.delete(brand.brandRaw);
      else src.expandedBrands.add(brand.brandRaw);
      renderModelTree();
    });
    section.appendChild(brandRow);

    if (isBrandOpen) {
      const childrenWrap = document.createElement('div');
      childrenWrap.className = 'brand-children';

      const sortedFams = [...brand.families.values()].sort((a, b) => {
        if (b.maxIQ !== a.maxIQ) return b.maxIQ - a.maxIQ;
        return b.maxBenchScore - a.maxBenchScore;
      });

      for (const fam of sortedFams) {
        fam.tiers.sort((a, b) => a.effortOrder - b.effortOrder);
        const famIds = fam.tiers.map(t => t.id);
        const famSelCount = famIds.filter(id => src.selectedIds.has(id)).length;
        const isFamOpen = q.length > 0 || src.expandedFamilies.has(fam.releaseSlug);
        const visual = src.familyVisuals.get(fam.releaseSlug) || { color: '#2563eb', shape: 'circle' };

        const famBlock = document.createElement('div');
        famBlock.className = 'family-block';

        const famRow = document.createElement('div');
        famRow.className = 'family-row';

        const fCaret = document.createElement('span');
        fCaret.className = `tree-caret ${isFamOpen ? 'open' : ''}`;
        fCaret.textContent = '▶';

        const famCb = document.createElement('input');
        famCb.type = 'checkbox';
        famCb.checked = famSelCount === famIds.length && famIds.length > 0;
        famCb.indeterminate = famSelCount > 0 && famSelCount < famIds.length;
        famCb.addEventListener('click', e => {
          e.stopPropagation();
          setModelsSelected(famIds, famCb.checked);
          renderModelTree();
          renderChart();
        });

        const shapeIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        shapeIcon.setAttribute('viewBox', '0 0 12 12');
        shapeIcon.setAttribute('class', 'family-shape');
        shapeIcon.innerHTML = shapeSvgMarkup(visual.shape, 6, 6, 4.2, visual.color, '#ffffff', 0.8);

        const fName = document.createElement('span');
        fName.className = 'family-name';
        fName.textContent = fam.releaseName;
        if (famSelCount > 0) fName.style.fontWeight = '600';

        const fIq = document.createElement('span');
        fIq.className = 'family-iq';
        fIq.textContent = fam.maxIQ >= 0 ? `${fam.maxIQ.toFixed(1)}` : `${fam.tiers.length}档`;

        famRow.append(fCaret, famCb, shapeIcon, fName, fIq);
        famRow.addEventListener('click', () => {
          if (src.expandedFamilies.has(fam.releaseSlug)) src.expandedFamilies.delete(fam.releaseSlug);
          else src.expandedFamilies.add(fam.releaseSlug);
          renderModelTree();
        });
        famBlock.appendChild(famRow);

        if (isFamOpen) {
          const tierList = document.createElement('div');
          tierList.className = 'tier-list';

          for (const tier of fam.tiers) {
            const bm = tier.benchmarks[src.activeBench];
            const row = document.createElement('div');
            row.className = 'tier-row';

            const lbl = document.createElement('label');
            lbl.className = 'tier-check-label';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = src.selectedIds.has(tier.id);
            cb.addEventListener('change', () => {
              setModelsSelected([tier.id], cb.checked);
              renderModelTree();
              renderChart();
            });

            const chip = document.createElement('span');
            chip.className = `effort-chip ${tier.effortOrder >= 40 ? 'strong' : ''}`;
            chip.textContent = tier.effortZh;

            const cost = document.createElement('span');
            cost.className = 'tier-cost';
            cost.textContent = bm && bm.x != null ? formatX(bm.x, bench) : '无报价';

            lbl.append(cb, chip, cost);

            const inCmp = compareSet.has(tier.id);
            const cmpBtn = document.createElement('button');
            cmpBtn.type = 'button';
            cmpBtn.className = `tier-cmp-btn ${inCmp ? 'active' : ''}`;
            cmpBtn.textContent = inCmp ? '✓对比' : '+对比';
            cmpBtn.addEventListener('click', e => {
              e.stopPropagation();
              toggleCompareId(tier.id);
            });

            row.append(lbl, cmpBtn);
            tierList.appendChild(row);
          }
          famBlock.appendChild(tierList);
        }

        childrenWrap.appendChild(famBlock);
      }

      section.appendChild(childrenWrap);
    }

    frag.appendChild(section);
  }

  els.modelTree.innerHTML = '';
  els.modelTree.appendChild(frag);
}

// ============================================================
// 图表右上角：品牌多选切换条
// ============================================================
function renderBrandFocusBar(allUnfocusedPoints) {
  const src = curSource();
  const brandMap = new Map();
  for (const p of allUnfocusedPoints) {
    if (!brandMap.has(p.model.brandRaw)) {
      brandMap.set(p.model.brandRaw, {
        raw: p.model.brandRaw,
        zh: p.model.brandZh,
        order: p.model.brandOrder
      });
    }
  }
  const brands = [...brandMap.values()].sort((a, b) => a.order - b.order);

  for (const raw of [...src.mutedBrands]) {
    if (!brandMap.has(raw)) src.mutedBrands.delete(raw);
  }

  if (brands.length <= 1) {
    els.brandFocusBar.hidden = true;
    return;
  }

  els.brandFocusBar.hidden = false;
  const allActive = src.mutedBrands.size === 0;
  const pills = [
    `<button class="focus-pill ${allActive ? 'active' : ''}" data-brand="" type="button">全部</button>`
  ];
  for (const b of brands) {
    const isOn = !src.mutedBrands.has(b.raw);
    pills.push(`<button class="focus-pill ${isOn ? 'brand-on' : 'brand-off'}" data-brand="${escapeHtml(b.raw)}" type="button">${isOn ? '✓ ' : ''}${escapeHtml(b.zh)}</button>`);
  }
  els.brandFocusBar.innerHTML = pills.join('');
}

// ============================================================
// 坐标刻度、智能百分比渐变绿区与散点图绘制
// ============================================================
function niceStep(range, targetTicks = 6) {
  if (range <= 0) return 1;
  const rough = range / targetTicks;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / pow;
  let nice;
  if (norm <= 1) nice = 1;
  else if (norm <= 2) nice = 2;
  else if (norm <= 2.5) nice = 2.5;
  else if (norm <= 5) nice = 5;
  else nice = 10;
  return nice * pow;
}

function buildLinearTicks(minVal, maxVal, step) {
  const ticks = [];
  const start = Math.ceil(minVal / step - 1e-9) * step;
  for (let v = start; v <= maxVal + step * 1e-6; v += step) {
    const clean = Math.abs(v) < 1e-10 ? 0 : Number(v.toPrecision(10));
    ticks.push(clean);
  }
  return ticks;
}

function computeAxisDomainX(values) {
  const maxV = Math.max(...values);
  if (maxV <= 0) return { min: 0, max: 1, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] };
  const padded = maxV * 1.07;
  const step = niceStep(padded, isMobileViewport() ? 4 : 6);
  const niceMax = Math.ceil(padded / step) * step;
  return { min: 0, max: niceMax, ticks: buildLinearTicks(0, niceMax, step) };
}

function computeAxisDomainY(values, clampMin, clampMax) {
  let minV = Math.min(...values);
  let maxV = Math.max(...values);
  if (minV === maxV) {
    const delta = Math.max(Math.abs(minV) * 0.1, 5);
    minV -= delta;
    maxV += delta;
  }
  const span = maxV - minV;
  let lo = minV - span * 0.1;
  let hi = maxV + span * 0.1;
  if (clampMin != null) lo = Math.max(clampMin, lo);
  if (clampMax != null) hi = Math.min(clampMax, hi);

  const step = niceStep(hi - lo, isMobileViewport() ? 4 : 6);
  let niceMin = Math.floor(lo / step) * step;
  let niceMax = Math.ceil(hi / step) * step;
  if (clampMin != null) niceMin = Math.max(clampMin, niceMin);
  if (clampMax != null) niceMax = Math.min(clampMax, niceMax);
  if (niceMax <= niceMin) niceMax = niceMin + step;

  return { min: niceMin, max: niceMax, ticks: buildLinearTicks(niceMin, niceMax, step) };
}

// 统一左上角弧形渐变绿区：直接按统一引擎的距离 d(到左上角理想点) 排序划定前 P%（默认 40%），
// 弧线即等性价比线，颜色由深到浅严格对应距离由近到远，保证「绿区内任意点性价比 100% 高于绿区外任意点」！
function computeGreenZoneBounds(points, domX, domY, benchKey, valueModel) {
  if (state.greenMode === 'custom') {
    const cfg = state.customGreenByBench[benchKey];
    if (cfg && Number.isFinite(cfg.maxX) && Number.isFinite(cfg.minY)) {
      const cutX = Math.max(domX.min, Math.min(domX.max, cfg.maxX));
      const cutY = Math.max(domY.min, Math.min(domY.max, cfg.minY));
      const isInGreen = p => !p.costUnknown && p.x <= cutX + 1e-9 && p.y >= cutY - 1e-9;
      const inCnt = points.filter(isInGreen).length;
      return { mode: 'rect', cutX, cutY, rCut: null, isInGreen, tag: `自定义绿区 (${inCnt}/${points.length})` };
    }
  }

  const pctMap = { p15: 0.15, p25: 0.25, p40: 0.40 };
  const ratio = pctMap[state.greenMode] || 0.40;
  const priced = points.filter(p => !p.costUnknown && p.x != null);

  if (priced.length === 0) {
    const rCut = 0.40;
    const cutX = Math.min(domX.max, valueModel.xMin + rCut * valueModel.xRef);
    const cutY = Math.max(domY.min, valueModel.idealY - rCut * valueModel.yRef);
    return {
      mode: 'arc',
      cutX,
      cutY,
      rCut,
      isInGreen: () => false,
      tag: '高性价比绿区'
    };
  }

  const scores = priced.map(p => valueModel.calcScore(p.x, p.y)).filter(v => v != null).sort((a, b) => b - a);
  const targetK = Math.max(1, Math.min(scores.length, Math.round(scores.length * ratio)));
  const sCut = Math.max(0.1, scores[targetK - 1]);

  const cutX = Math.min(domX.max, valueModel.boundaryXAtTop(sCut));
  const cutY = Math.max(domY.min, Math.min(domY.max, valueModel.boundaryYAt(valueModel.xMin, sCut)));
  const isInGreen = p => !p.costUnknown && p.x != null && valueModel.calcScore(p.x, p.y) >= sCut - 1e-9;
  const inCnt = priced.filter(isInGreen).length;

  return {
    mode: 'arc',
    cutX,
    cutY,
    sCut,
    rCut: null,
    isInGreen,
    tag: `高性价比绿区 (${inCnt}/${points.length})`
  };
}

function computeParetoFrontier(points) {
  const sorted = [...points].sort((a, b) => (a.x !== b.x ? a.x - b.x : b.y - a.y));
  const frontier = [];
  let bestY = -Infinity;
  for (const p of sorted) {
    if (p.y > bestY + 1e-9) {
      frontier.push(p);
      bestY = p.y;
    }
  }
  return frontier;
}

function updateUndoButtons() {
  const src = curSource();
  const hiddenSet = src.hiddenByBench[src.activeBench];
  const undoStack = src.undoByBench[src.activeBench];
  els.btnUndoHide.disabled = undoStack.length === 0;
  els.btnRestoreAll.disabled = hiddenSet.size === 0;
  if (hiddenSet.size > 0) {
    els.hiddenCountBadge.hidden = false;
    els.hiddenCountBadge.textContent = String(hiddenSet.size);
  } else {
    els.hiddenCountBadge.hidden = true;
  }
}

function getBasePointsForActiveBench() {
  const src = curSource();
  const hiddenSet = src.hiddenByBench[src.activeBench];
  const pts = [];
  for (const m of src.models) {
    if (!src.selectedIds.has(m.id)) continue;
    if (hiddenSet.has(m.id)) continue;
    const bm = m.benchmarks[src.activeBench];
    if (!bm) continue;
    pts.push({
      model: m,
      id: m.id,
      x: bm.x != null ? bm.x : 0,
      costUnknown: bm.x == null || Boolean(bm.costUnknown),
      y: bm.y,
      honestRate: bm.honestRate ?? null,
      timeSec: bm.timeSec ?? null,
      outputSpeed: m.outputSpeed ?? null
    });
  }
  return pts;
}

function renderChart() {
  const src = curSource();
  hideTooltip();
  hideContextMenu();
  hideTouchSheet();
  updateUndoButtons();

  const bench = getBenchDef(src.activeBench);
  const basePoints = getBasePointsForActiveBench();
  renderBrandFocusBar(basePoints);

  const points = src.mutedBrands.size > 0
    ? basePoints.filter(p => !src.mutedBrands.has(p.model.brandRaw))
    : basePoints;

  els.visibleStat.textContent = `${points.length} 个点`;

  const rect = els.chartStage.getBoundingClientRect();
  const mobile = isMobileViewport();
  const width = Math.max(300, Math.floor(rect.width));
  const height = Math.max(280, Math.floor(rect.height));
  els.scatterSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);

  if (points.length === 0) {
    els.scatterSvg.innerHTML = '';
    els.emptyState.hidden = false;
    hidePairDock();
    const hiddenCount = src.hiddenByBench[src.activeBench].size;
    if (hiddenCount > 0) {
      els.emptyTitle.textContent = '本图已选模型都被删除了';
      els.emptySub.textContent = `点击右上角「恢复已删」即可找回 ${hiddenCount} 个点`;
    } else if (src.selectedIds.size === 0) {
      els.emptyTitle.textContent = '还没有勾选模型';
      els.emptySub.textContent = '在左侧（或手机点「选模型」）勾选想对比的模型档位';
    } else {
      els.emptyTitle.textContent = '当前勾选的模型在本榜暂无成绩';
      els.emptySub.textContent = '可以切换其他榜单，或在模型列表里多勾选几款';
    }
    state.renderedPoints = [];
    return;
  }

  els.emptyState.hidden = true;

  const topPad = els.brandFocusBar.hidden ? (mobile ? 24 : 34) : (mobile ? 48 : 52);
  const pad = mobile
    ? { top: topPad, right: 16, bottom: 44, left: 46 }
    : { top: topPad, right: 32, bottom: 58, left: 68 };
  const plotW = Math.max(100, width - pad.left - pad.right);
  const plotH = Math.max(100, height - pad.top - pad.bottom);

  const domX = computeAxisDomainX(points.map(p => p.x));
  const domY = computeAxisDomainY(points.map(p => p.y), bench.yClampMin, bench.yClampMax);
  state.currentAxisDomain = { xMin: domX.min, xMax: domX.max, yMin: domY.min, yMax: domY.max };

  const scaleX = x => pad.left + ((x - domX.min) / (domX.max - domX.min)) * plotW;
  const scaleY = y => pad.top + plotH - ((y - domY.min) / (domY.max - domY.min)) * plotH;

  // 统一左上角性价比引擎 + 同步绿区（100% 同源，绿区内性价比必然高于绿区外）
  const valueModel = buildUnifiedValueModel(points, domX, domY);
  state.currentValueModel = valueModel;
  const gz = computeGreenZoneBounds(points, domX, domY, src.activeBench, valueModel);
  state.currentGreenZone = gz;

  const pricedPoints = points.filter(p => !p.costUnknown);
  const frontierPts = computeParetoFrontier(pricedPoints.length ? pricedPoints : points);
  const frontierIds = new Set(frontierPts.map(p => p.id));

  const enriched = points.map(p => {
    const visual = src.familyVisuals.get(p.model.releaseSlug) || { color: '#2563eb', shape: 'circle' };
    return {
      ...p,
      px: scaleX(p.x),
      py: scaleY(p.y),
      color: visual.color,
      shape: visual.shape,
      valueScore: p.costUnknown ? null : valueModel.calcScore(p.x, p.y),
      inGreenZone: gz.isInGreen(p),
      onFrontier: frontierIds.has(p.id)
    };
  });
  state.renderedPoints = enriched;

  const familyGroups = new Map();
  for (const p of enriched) {
    if (!familyGroups.has(p.model.releaseSlug)) familyGroups.set(p.model.releaseSlug, []);
    familyGroups.get(p.model.releaseSlug).push(p);
  }
  for (const arr of familyGroups.values()) {
    arr.sort((a, b) => a.model.effortOrder - b.model.effortOrder);
  }

  const parts = [];

  // 0. 渐变色与裁剪框定义（弧形模式下渐变等值线与性价比等距线 100% 重合！）
  const idealPxY = scaleY(valueModel.idealY);
  const arcRx = gz.mode === 'arc'
    ? Math.max(12, ((gz.rCut * valueModel.xRef) / Math.max(1e-9, domX.max - domX.min)) * plotW)
    : Math.max(12, scaleX(gz.cutX) - pad.left);
  const arcRy = gz.mode === 'arc'
    ? Math.max(12, ((gz.rCut * valueModel.yRef) / Math.max(1e-9, domY.max - domY.min)) * plotH)
    : Math.max(12, scaleY(gz.cutY) - pad.top);

  if (gz.mode === 'arc') {
    parts.push(`
      <defs>
        <clipPath id="greenPlotClip">
          <rect x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}"/>
        </clipPath>
        <radialGradient id="greenCornerGrad" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1"
          gradientTransform="translate(${pad.left} ${idealPxY}) scale(${arcRx} ${arcRy})">
          <stop offset="0%" stop-color="#059669" stop-opacity="0.34"/>
          <stop offset="45%" stop-color="#10b981" stop-opacity="0.16"/>
          <stop offset="82%" stop-color="#34d399" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#34d399" stop-opacity="0.02"/>
        </radialGradient>
      </defs>
    `);
  } else {
    parts.push(`
      <defs>
        <clipPath id="greenPlotClip">
          <rect x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}"/>
        </clipPath>
        <radialGradient id="greenCornerGrad" cx="0%" cy="0%" r="108%" fx="0%" fy="0%">
          <stop offset="0%" stop-color="#059669" stop-opacity="0.34"/>
          <stop offset="38%" stop-color="#10b981" stop-opacity="0.16"/>
          <stop offset="75%" stop-color="#34d399" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="#34d399" stop-opacity="0.015"/>
        </radialGradient>
      </defs>
    `);
  }

  // 1. 均匀网格线
  parts.push('<g class="layer-grid">');
  for (const tx of domX.ticks) {
    const x = scaleX(tx);
    parts.push(`<line x1="${x}" y1="${pad.top}" x2="${x}" y2="${pad.top + plotH}" stroke="#f1f5f9" stroke-width="1"/>`);
  }
  for (const ty of domY.ticks) {
    const y = scaleY(ty);
    parts.push(`<line x1="${pad.left}" y1="${y}" x2="${pad.left + plotW}" y2="${y}" stroke="#f1f5f9" stroke-width="1"/>`);
  }
  parts.push('</g>');

  // 2. 左上角与性价比 100% 同源的等能效渐变绿区
  parts.push('<g class="layer-green-zone">');
  if (gz.mode === 'arc' && gz.sCut != null) {
    const steps = 40;
    const xEnd = Math.min(domX.max, valueModel.boundaryXAtTop(gz.sCut));
    const curvePts = [];
    for (let i = 0; i <= steps; i++) {
      const xv = domX.min + ((xEnd - domX.min) * i) / steps;
      const yv = Math.min(domY.max, valueModel.boundaryYAt(xv, gz.sCut));
      curvePts.push([scaleX(xv), scaleY(yv)]);
    }
    const rightX = scaleX(xEnd);
    const bottomY = curvePts[0][1];
    const curveCmds = curvePts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ');
    const fillPath = `M ${pad.left} ${pad.top} L ${rightX.toFixed(1)} ${pad.top} ` +
      curvePts.slice().reverse().map(pt => `L ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ') + ' Z';
    const borderPath = `${curveCmds} L ${rightX.toFixed(1)} ${pad.top}`;
    parts.push(`<g clip-path="url(#greenPlotClip)">`);
    parts.push(`<path d="${fillPath}" fill="url(#greenCornerGrad)"/>`);
    parts.push(`<path d="${borderPath}" fill="none" stroke="#059669" stroke-width="1.25" stroke-dasharray="4 4" opacity="0.68"/>`);
    parts.push(`</g>`);
    if ((rightX - pad.left) > 76 && (bottomY - pad.top) > 24) {
      parts.push(`<text x="${pad.left + 8}" y="${pad.top + 17}" fill="#047857" font-size="11" font-weight="600" opacity="0.9">${gz.tag}</text>`);
    }
    const labelXPos = Math.min(pad.left + plotW - 46, rightX + 4);
    const labelYPos = Math.min(pad.top + plotH - 6, bottomY - 5);
    parts.push(`
      <text x="${labelXPos}" y="${pad.top + 13}" fill="#059669" font-size="10" font-weight="500" opacity="0.82">≤${formatXAxisTick(gz.cutX, bench)}</text>
      <text x="${pad.left + 6}" y="${labelYPos}" fill="#059669" font-size="10" font-weight="500" opacity="0.82">≥${formatYAxisTick(gz.cutY, bench)}</text>
    `);
  } else {
    const gzPxX = scaleX(gz.cutX);
    const gzPxY = scaleY(gz.cutY);
    const greenW = Math.max(0, gzPxX - pad.left);
    const greenH = Math.max(0, gzPxY - pad.top);
    parts.push(`<rect x="${pad.left}" y="${pad.top}" width="${greenW}" height="${greenH}" fill="url(#greenCornerGrad)" />`);
    parts.push(`<line x1="${gzPxX}" y1="${pad.top}" x2="${gzPxX}" y2="${gzPxY}" stroke="#059669" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.65"/>`);
    parts.push(`<line x1="${pad.left}" y1="${gzPxY}" x2="${gzPxX}" y2="${gzPxY}" stroke="#059669" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.65"/>`);
    if (greenW > 88 && greenH > 24) {
      parts.push(`<text x="${pad.left + 8}" y="${pad.top + 17}" fill="#047857" font-size="11" font-weight="600" opacity="0.9">${gz.tag}</text>`);
    }
    parts.push(`
      <text x="${gzPxX + 4}" y="${pad.top + 13}" fill="#059669" font-size="10" font-weight="500" opacity="0.82">≤${formatXAxisTick(gz.cutX, bench)}</text>
      <text x="${gzPxX + 4}" y="${gzPxY + 3}" fill="#059669" font-size="10" font-weight="500" opacity="0.82">≥${formatYAxisTick(gz.cutY, bench)}</text>
    `);
  }
  parts.push('</g>');

  // 3. 坐标轴
  parts.push('<g class="layer-axes">');
  parts.push(`<line x1="${pad.left}" y1="${pad.top + plotH}" x2="${pad.left + plotW}" y2="${pad.top + plotH}" stroke="#d1d5db" stroke-width="1.2"/>`);
  parts.push(`<line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#d1d5db" stroke-width="1.2"/>`);

  for (const tx of domX.ticks) {
    const x = scaleX(tx);
    parts.push(`<line x1="${x}" y1="${pad.top + plotH}" x2="${x}" y2="${pad.top + plotH + 4}" stroke="#d1d5db"/>`);
    parts.push(`<text x="${x}" y="${pad.top + plotH + 16}" text-anchor="middle" fill="#6b7280" font-size="${mobile ? 10 : 11}">${formatXAxisTick(tx, bench)}</text>`);
  }
  for (const ty of domY.ticks) {
    const y = scaleY(ty);
    parts.push(`<line x1="${pad.left - 4}" y1="${y}" x2="${pad.left}" y2="${y}" stroke="#d1d5db"/>`);
    parts.push(`<text x="${pad.left - 7}" y="${y + 4}" text-anchor="end" fill="#6b7280" font-size="${mobile ? 10 : 11}">${formatYAxisTick(ty, bench)}</text>`);
  }

  parts.push(`<text x="${pad.left + plotW / 2}" y="${height - (mobile ? 8 : 20)}" text-anchor="middle" fill="#4b5563" font-size="${mobile ? 10.5 : 12}" font-weight="500">${bench.xLabel}</text>`);
  if (!mobile) {
    parts.push(`<text x="18" y="${pad.top + plotH / 2}" text-anchor="middle" fill="#4b5563" font-size="12" font-weight="500" transform="rotate(-90 18 ${pad.top + plotH / 2})">${bench.yLabel}</text>`);
  }
  parts.push('</g>');

  // 4. 同价位最优前沿虚线
  if (frontierPts.length >= 2) {
    const fPointsStr = frontierPts.map(p => `${scaleX(p.x)},${scaleY(p.y)}`).join(' ');
    const lastF = frontierPts[frontierPts.length - 1];
    const lx = Math.min(pad.left + plotW - 92, Math.max(pad.left + 8, scaleX(lastF.x) - 36));
    const ly = Math.max(pad.top + 14, scaleY(lastF.y) - 12);
    parts.push('<g class="layer-frontier">');
    parts.push(`<polyline points="${fPointsStr}" fill="none" stroke="#18181b" stroke-width="1.3" stroke-dasharray="5 4" opacity="0.4"/>`);
    parts.push(`<text x="${lx}" y="${ly}" fill="#52525b" font-size="10" font-weight="600">同价位最优前沿</text>`);
    parts.push('</g>');
  }

  // 5. 同模型思考档位折线
  parts.push('<g class="layer-lines">');
  for (const [slug, arr] of familyGroups) {
    if (arr.length < 2) continue;
    const ptsStr = arr.map(p => `${p.px},${p.py}`).join(' ');
    parts.push(`<polyline class="series-line" data-family="${escapeHtml(slug)}" points="${ptsStr}" stroke="${arr[0].color}" opacity="0.52"/>`);
  }
  parts.push('</g>');

  // 6. 散点 + 隐形大感应圈
  const compareSet = new Set(src.compareIds);
  parts.push('<g class="layer-points">');
  for (const p of enriched) {
    const r = p.onFrontier ? 5.6 : 4.8;
    const cmpRing = compareSet.has(p.id)
      ? `<circle cx="${p.px}" cy="${p.py}" r="${r + 3.5}" fill="none" stroke="#059669" stroke-width="1.6"/>`
      : '';
    parts.push(`
      <g class="point-group" data-id="${escapeHtml(p.id)}" data-family="${escapeHtml(p.model.releaseSlug)}">
        ${cmpRing}
        ${shapeSvgMarkup(p.shape, p.px, p.py, r, p.color)}
        <circle class="hit-target" cx="${p.px}" cy="${p.py}" r="${mobile ? 18 : 14}" fill="transparent"/>
      </g>
    `);
  }
  parts.push('</g>');

  // 7. 防重叠智能文字标注
  // 简洁模式：只标每条线的最后一个点（最高思考档），且明确带出该点的思考强度，不再把同价位最优前沿的每个点都标出来！
  if (state.labelMode !== 'clean') {
    parts.push('<g class="layer-labels">');
    let candidates = [];
    if (state.labelMode === 'all') {
      candidates = [...enriched].sort((a, b) => b.y - a.y);
    } else {
      for (const [, arr] of familyGroups) {
        // arr 已按 effortOrder 从低到高排好，最后一个点即该条线的终点
        const lastPt = arr[arr.length - 1];
        if (lastPt) candidates.push(lastPt);
      }
      candidates.sort((a, b) => b.y - a.y);
    }

    const placedBoxes = [];
    const maxLabels = state.labelMode === 'all' ? 85 : 30;
    let count = 0;

    for (const p of candidates) {
      if (count >= maxLabels) break;
      const text = `${p.model.releaseName} (${p.model.effortZh})`;
      const estW = text.length * 6.1 + 8;
      const estH = 14;
      const offsets = [
        { dx: 9, dy: 4, anchor: 'start' },
        { dx: -9, dy: 4, anchor: 'end' },
        { dx: 0, dy: -11, anchor: 'middle' },
        { dx: 0, dy: 17, anchor: 'middle' }
      ];
      for (const off of offsets) {
        const lx = p.px + off.dx;
        const ly = p.py + off.dy;
        let bx = lx;
        if (off.anchor === 'end') bx = lx - estW;
        else if (off.anchor === 'middle') bx = lx - estW / 2;
        const by = ly - estH + 3;

        if (bx < pad.left + 2 || bx + estW > pad.left + plotW - 2) continue;
        if (by < pad.top + 2 || by + estH > pad.top + plotH - 2) continue;

        const collides = placedBoxes.some(b =>
          !(bx + estW < b.x || bx > b.x + b.w || by + estH < b.y || by > b.y + b.h)
        );
        if (!collides) {
          placedBoxes.push({ x: bx, y: by, w: estW, h: estH });
          parts.push(`<text class="point-label" data-id="${escapeHtml(p.id)}" data-family="${escapeHtml(p.model.releaseSlug)}" x="${lx}" y="${ly}" text-anchor="${off.anchor}">${escapeHtml(text)}</text>`);
          count++;
          break;
        }
      }
    }
    parts.push('</g>');
  }

  parts.push('<g class="layer-pair-compare" id="layerPairCompare"></g>');

  els.scatterSvg.innerHTML = parts.join('');
  bindChartPointEvents();
  applyEmphasisVisuals();
  renderPairOverlay();
}

// ============================================================
// 左侧单击强调高亮（支持同时强调多条线 / 多个点；高亮时拖拽对比锁定只选高亮项）
// ============================================================
function hasActiveEmphasis(src = curSource()) {
  return src.emphasizedFamilies.size > 0 || src.emphasizedIds.size > 0;
}

function isPointEmphasized(pt, src = curSource()) {
  return src.emphasizedFamilies.has(pt.model.releaseSlug) || src.emphasizedIds.has(pt.id);
}

function applyEmphasisVisuals() {
  const src = curSource();
  const hasEmph = hasActiveEmphasis(src);
  if (!hasEmph) {
    clearHighlight();
    return;
  }

  els.scatterSvg.querySelectorAll('.series-line').forEach(el => {
    const fam = el.getAttribute('data-family');
    const match = src.emphasizedFamilies.has(fam);
    el.classList.toggle('highlighted-line', match);
    el.classList.toggle('dimmed', !match);
  });

  els.scatterSvg.querySelectorAll('.point-group').forEach(el => {
    const fam = el.getAttribute('data-family');
    const id = el.getAttribute('data-id');
    const match = src.emphasizedFamilies.has(fam) || src.emphasizedIds.has(id);
    el.classList.toggle('dimmed', !match);
  });

  els.scatterSvg.querySelectorAll('.point-label').forEach(el => {
    const fam = el.getAttribute('data-family');
    const id = el.getAttribute('data-id');
    const match = src.emphasizedFamilies.has(fam) || src.emphasizedIds.has(id);
    el.classList.toggle('dimmed', !match);
  });
}

// ============================================================
// 双点拖拽虚线对比（切榜单自动保留，右下角固定可叉掉）
// ============================================================
function getLockedPairPoints() {
  const src = curSource();
  if (!src.lockedPair) return null;
  const a = state.renderedPoints.find(p => p.id === src.lockedPair.aId);
  const b = state.renderedPoints.find(p => p.id === src.lockedPair.bId);
  if (!a || !b) return null; // 不清空 lockedPair，切回有这两款模型的榜单自动恢复
  return { a, b };
}

function renderPairOverlay() {
  const layer = document.getElementById('layerPairCompare');
  if (!layer) return;

  if (state.dragPair && state.dragPair.moved) {
    const src = state.dragPair.sourcePt;
    const tgt = state.dragPair.targetPt;
    const x2 = tgt ? tgt.px : state.dragPair.curX;
    const y2 = tgt ? tgt.py : state.dragPair.curY;
    const srcCol = src.color || '#2563eb';
    const tgtCol = (tgt && tgt.color) || '#059669';
    const snapRing = tgt
      ? `<circle cx="${tgt.px}" cy="${tgt.py}" r="11" fill="none" stroke="${tgtCol}" stroke-width="2.2" opacity="0.9"/>`
      : '';
    layer.innerHTML = `
      <line x1="${src.px}" y1="${src.py}" x2="${x2}" y2="${y2}" stroke="#059669" stroke-width="2.2" stroke-dasharray="6 4" pointer-events="none"/>
      <circle cx="${src.px}" cy="${src.py}" r="9" fill="none" stroke="${srcCol}" stroke-width="2.2" pointer-events="none"/>
      ${snapRing}
    `;
    return;
  }

  const pair = getLockedPairPoints();
  if (!pair) {
    layer.innerHTML = '';
    hidePairDock();
    return;
  }

  const { a, b } = pair;
  const colA = a.color || '#2563eb';
  const colB = b.color || '#d97706';
  layer.innerHTML = `
    <line class="pair-dashed-line" x1="${a.px}" y1="${a.py}" x2="${b.px}" y2="${b.py}" stroke="#059669" stroke-width="2" stroke-dasharray="6 4" pointer-events="none"/>
    <circle cx="${a.px}" cy="${a.py}" r="8.5" fill="none" stroke="${colA}" stroke-width="2.4" pointer-events="none"/>
    <circle cx="${b.px}" cy="${b.py}" r="8.5" fill="none" stroke="${colB}" stroke-width="2.4" pointer-events="none"/>
  `;

  renderPairDock(a, b);
}

function hidePairDock() {
  if (els.pairDock) els.pairDock.hidden = true;
}

function getEffortBadgeMeta(model, srcState) {
  const src = srcState || curSource();
  const key = canonicalEffortKey(model.effortZh);
  let lvClass = 'effort-lv-default';
  if (['low', 'minimal', 'none'].includes(key)) lvClass = 'effort-lv-low';
  else if (key === 'medium') lvClass = 'effort-lv-medium';
  else if (key === 'high') lvClass = 'effort-lv-high';
  else if (key === 'xhigh') lvClass = 'effort-lv-xhigh';
  else if (key === 'max' || key === 'persistent') lvClass = 'effort-lv-max';

  const siblings = (src.models || []).filter(x => x.releaseSlug === model.releaseSlug);
  let isMax = false;
  if (siblings.length >= 2) {
    const maxOrder = Math.max(...siblings.map(x => (typeof x.effortOrder === 'number' ? x.effortOrder : 0)));
    const curOrder = typeof model.effortOrder === 'number' ? model.effortOrder : 0;
    isMax = curOrder === maxOrder;
  } else if (siblings.length === 1 && !['default', 'none', ''].includes(key)) {
    isMax = true;
  }
  const label = isMax ? `👑 ${model.effortZh}` : model.effortZh;
  return { lvClass, isMax, label };
}

function buildPairComparisonHtml(a, b, withCloseBtn) {
  const src = curSource();
  const bench = getBenchDef(src.activeBench);
  const metaA = getEffortBadgeMeta(a.model, src);
  const metaB = getEffortBadgeMeta(b.model, src);
  const nameA = `${a.model.releaseName} (${a.model.effortZh})`;
  const nameB = `${b.model.releaseName} (${b.model.effortZh})`;

  const rows = [];
  const winClass = isA => (isA ? 'pair-color-a' : 'pair-color-b');
  const winDot = isA => `<span class="pair-dot ${isA ? 'pair-dot-a' : 'pair-dot-b'}"></span>`;

  const scoreDiff = Math.abs(a.y - b.y);
  let scoreVerdict = '<span class="pair-verdict neutral">两款得分持平</span>';
  if (scoreDiff > 0.05) {
    const aWins = a.y > b.y;
    const win = aWins ? nameA : nameB;
    const loseVal = Math.min(a.y, b.y);
    const pct = loseVal > 0 ? formatPctGain(Math.max(a.y, b.y), loseVal) : null;
    const unit = bench.yUnit === '%' ? ' 个百分点' : ' 分';
    scoreVerdict = `<span class="pair-verdict ${winClass(aWins)}">${winDot(aWins)}${escapeHtml(win)} 更高 +${scoreDiff.toFixed(1)}${unit}${pct != null ? `（+${pct}%）` : ''}</span>`;
  }
  rows.push(`
    <div class="pair-row">
      <div class="pair-row-top">
        <span class="pair-label">${bench.yLabel.replace(/（.*?）/g, '')}</span>
        <span class="pair-vals"><span class="pair-color-a">${formatY(a.y, bench)}</span> vs <span class="pair-color-b">${formatY(b.y, bench)}</span></span>
      </div>
      ${scoreVerdict}
    </div>
  `);

  const costTitle = bench.isTokens ? '单任务输出' : (bench.isTotalTime ? '评测总花费' : '单任务花费');
  if (!a.costUnknown && !b.costUnknown) {
    let costVerdict = '<span class="pair-verdict neutral">成本几乎相同</span>';
    if (Math.abs(a.x - b.x) > 1e-6) {
      const aWins = a.x < b.x;
      const cheap = aWins ? nameA : nameB;
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      const savePct = formatTimeFasterPct(minX, maxX);
      const ratio = minX > 0 ? (maxX / minX).toFixed(1) : null;
      const verb = bench.isTokens ? '更省字' : '更便宜';
      costVerdict = `<span class="pair-verdict ${winClass(aWins)}">${winDot(aWins)}${escapeHtml(cheap)} ${verb} ${savePct}%${ratio && Number(ratio) >= 1.3 ? `（省 ${ratio}×）` : ''}</span>`;
    }
    rows.push(`
      <div class="pair-row">
        <div class="pair-row-top">
          <span class="pair-label">${costTitle}</span>
          <span class="pair-vals"><span class="pair-color-a">${formatX(a.x, bench)}</span> vs <span class="pair-color-b">${formatX(b.x, bench)}</span></span>
        </div>
        ${costVerdict}
      </div>
    `);

    const vm = state.currentValueModel;
    const vA = a.valueScore != null ? a.valueScore : (vm ? vm.calcScore(a.x, a.y) : null);
    const vB = b.valueScore != null ? b.valueScore : (vm ? vm.calcScore(b.x, b.y) : null);
    if (vA != null && vB != null) {
      let valVerdict = '<span class="pair-verdict neutral">两款性价比基本持平</span>';
      if (Math.abs(vA - vB) / Math.max(vA, vB) > 0.01) {
        const aWins = vA > vB;
        const win = aWins ? nameA : nameB;
        const hi = Math.max(vA, vB);
        const lo = Math.min(vA, vB);
        const pct = formatPctGain(hi, lo);
        const ratio = lo > 0 ? hi / lo : 0;
        const ratioStr = ratio >= 1.8 ? `（高 ${ratio.toFixed(1)}×）` : '';
        valVerdict = `<span class="pair-verdict ${winClass(aWins)}">${winDot(aWins)}⚡ ${escapeHtml(win)} 性价比高 +${pct}%${ratioStr}</span>`;
      }
      rows.push(`
        <div class="pair-row">
          <div class="pair-row-top">
            <span class="pair-label">左上角性价比</span>
            <span class="pair-vals"><span class="pair-color-a">${formatValueIndexDisplay(vA)}</span> vs <span class="pair-color-b">${formatValueIndexDisplay(vB)}</span></span>
          </div>
          ${valVerdict}
        </div>
      `);
    }
  }

  if (a.timeSec != null && b.timeSec != null) {
    let timeVerdict = '<span class="pair-verdict neutral">耗时基本一致</span>';
    if (Math.abs(a.timeSec - b.timeSec) / Math.max(a.timeSec, b.timeSec) > 0.01) {
      const aWins = a.timeSec < b.timeSec;
      const fast = aWins ? nameA : nameB;
      const fastPct = formatTimeFasterPct(Math.min(a.timeSec, b.timeSec), Math.max(a.timeSec, b.timeSec));
      timeVerdict = `<span class="pair-verdict ${winClass(aWins)}">${winDot(aWins)}⏱ ${escapeHtml(fast)} 时间快 ${fastPct}%</span>`;
    }
    rows.push(`
      <div class="pair-row">
        <div class="pair-row-top">
          <span class="pair-label">${bench.isTotalTime ? '评测总耗时' : '单任务耗时'}</span>
          <span class="pair-vals"><span class="pair-color-a">${formatTimeSec(a.timeSec)}</span> vs <span class="pair-color-b">${formatTimeSec(b.timeSec)}</span></span>
        </div>
        ${timeVerdict}
      </div>
    `);
  }

  if (a.outputSpeed != null && b.outputSpeed != null) {
    let spdVerdict = '<span class="pair-verdict neutral">输出速度基本一致</span>';
    if (Math.abs(a.outputSpeed - b.outputSpeed) / Math.max(a.outputSpeed, b.outputSpeed) > 0.02) {
      const aWins = a.outputSpeed > b.outputSpeed;
      const fast = aWins ? nameA : nameB;
      const pct = formatPctGain(Math.max(a.outputSpeed, b.outputSpeed), Math.min(a.outputSpeed, b.outputSpeed));
      spdVerdict = `<span class="pair-verdict ${winClass(aWins)}">${winDot(aWins)}🚀 ${escapeHtml(fast)} 输出快 +${pct}%</span>`;
    }
    rows.push(`
      <div class="pair-row">
        <div class="pair-row-top">
          <span class="pair-label">输出速度</span>
          <span class="pair-vals"><span class="pair-color-a">${a.outputSpeed}</span> vs <span class="pair-color-b">${b.outputSpeed}</span> 字/秒</span>
        </div>
        ${spdVerdict}
      </div>
    `);
  }

  const closeBtnHtml = withCloseBtn
    ? '<button id="btnClosePairDock" class="pair-close-btn" type="button" title="关闭双点对比">×</button>'
    : '';

  const crownFoot = (metaA.isMax || metaB.isMax) ? '👑 代表该模型最高思考强度 · ' : '';

  return `
    <div class="pair-head">
      <div class="pair-model">
        <div class="pair-model-name pair-color-a"><span class="pair-dot pair-dot-a"></span><span class="pair-model-title">${escapeHtml(a.model.releaseName)}</span></div>
        <div class="pair-model-effort-row"><span class="pair-effort-pill ${metaA.lvClass}" title="${metaA.isMax ? '该模型最高思考强度' : ''}">${escapeHtml(metaA.label)}</span><span class="pair-model-sub">${escapeHtml(a.model.brandZh)}</span></div>
      </div>
      <span class="pair-vs">VS</span>
      <div class="pair-model pair-model-right">
        <div class="pair-model-name pair-color-b"><span class="pair-model-title">${escapeHtml(b.model.releaseName)}</span><span class="pair-dot pair-dot-b"></span></div>
        <div class="pair-model-effort-row pair-model-effort-right"><span class="pair-model-sub">${escapeHtml(b.model.brandZh)}</span><span class="pair-effort-pill ${metaB.lvClass}" title="${metaB.isMax ? '该模型最高思考强度' : ''}">${escapeHtml(metaB.label)}</span></div>
      </div>
      ${closeBtnHtml}
    </div>
    <div class="pair-rows">${rows.join('')}</div>
    <div class="pair-foot">${crownFoot}切榜单自动保留对比 · 点右上角 × 可关闭</div>
  `;
}

function renderPairDock(a, b) {
  if (!els.pairDock) return;
  els.pairDock.style.setProperty('--pair-a', a.color || '#2563eb');
  els.pairDock.style.setProperty('--pair-b', b.color || '#d97706');
  els.pairDock.innerHTML = buildPairComparisonHtml(a, b, true);
  els.pairDock.hidden = false;
  const closeBtn = document.getElementById('btnClosePairDock');
  if (closeBtn) {
    closeBtn.addEventListener('click', e => {
      e.stopPropagation();
      curSource().lockedPair = null;
      renderPairOverlay();
    });
  }
}

function showPairTooltip(a, b, ev) {
  els.tooltipCard.className = 'tooltip-card pair-mode';
  els.tooltipCard.style.setProperty('--pair-a', a.color || '#2563eb');
  els.tooltipCard.style.setProperty('--pair-b', b.color || '#d97706');
  els.tooltipCard.innerHTML = buildPairComparisonHtml(a, b, false);
  els.tooltipCard.hidden = false;
  positionTooltip(ev);
}

// ============================================================
// 散点交互绑定（桌面端拖拽/悬停/右键 + 手机端点按底栏与 2-tap 连线）
// ============================================================
function clientToSvgCoords(ev) {
  const rect = els.scatterSvg.getBoundingClientRect();
  return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
}

function bindChartPointEvents() {
  const byId = new Map(state.renderedPoints.map(p => [p.id, p]));
  els.scatterSvg.querySelectorAll('.point-group').forEach(g => {
    const pt = byId.get(g.getAttribute('data-id'));
    if (!pt) return;

    g.addEventListener('mousedown', ev => {
      if (ev.button !== 0 || isMobileViewport()) return;
      if (hasActiveEmphasis() && !isPointEmphasized(pt)) return;
      ev.preventDefault();
      state.dragPair = {
        sourcePt: pt,
        targetPt: null,
        startClientX: ev.clientX,
        startClientY: ev.clientY,
        curX: pt.px,
        curY: pt.py,
        moved: false
      };
    });

    g.addEventListener('click', ev => {
      // 手机端：点按圆点打开底部操作条或完成 2-tap 连线（高亮强调时只允许选高亮中的点）
      if (!isMobileViewport()) return;
      if (hasActiveEmphasis() && !isPointEmphasized(pt)) return;
      ev.stopPropagation();
      if (state.touchPairStart) {
        if (state.touchPairStart.id !== pt.id) {
          curSource().lockedPair = { aId: state.touchPairStart.id, bId: pt.id };
          cancelTouchPairMode();
          renderPairOverlay();
        }
        return;
      }
      openTouchSheet(pt);
    });

    g.addEventListener('mouseenter', ev => {
      if (isMobileViewport() || (state.dragPair && state.dragPair.moved)) return;
      if (hasActiveEmphasis() && !isPointEmphasized(pt)) return;
      highlightFamily(pt.model.releaseSlug);
      showTooltip(pt, ev);
    });
    g.addEventListener('mousemove', ev => {
      if (isMobileViewport() || (state.dragPair && state.dragPair.moved)) return;
      positionTooltip(ev);
    });
    g.addEventListener('mouseleave', () => {
      if (isMobileViewport() || (state.dragPair && state.dragPair.moved)) return;
      applyEmphasisVisuals();
      hideTooltip();
    });
    g.addEventListener('dblclick', ev => {
      if (isMobileViewport()) return;
      ev.preventDefault();
      ev.stopPropagation();
      toggleCompareId(pt.id);
    });
    g.addEventListener('contextmenu', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      hideTooltip();
      openContextMenu(pt, ev);
    });
  });
}

function openTouchSheet(pt) {
  const src = curSource();
  const bench = getBenchDef(src.activeBench);
  state.touchTarget = pt;
  els.touchSheetTitle.textContent = `${pt.model.releaseName} (${pt.model.effortZh})`;
  els.touchSheetSub.textContent = pt.model.brandZh;

  const parts = [];
  parts.push(`<span>${bench.isTokens ? '输出' : '花费'}：<strong>${pt.costUnknown ? '无报价' : formatX(pt.x, bench)}</strong></span>`);
  parts.push(`<span>得分：<strong>${formatY(pt.y, bench)}</strong></span>`);
  if (pt.timeSec != null) parts.push(`<span>耗时：<strong>${formatTimeSec(pt.timeSec)}</strong></span>`);
  if (pt.outputSpeed != null) parts.push(`<span>速度：<strong>${pt.outputSpeed} 字/秒</strong></span>`);
  els.touchSheetMetrics.innerHTML = parts.join('');

  const inCmp = src.compareIds.includes(pt.id);
  els.btnTouchCompare.textContent = inCmp ? '✓ 移出横评' : '+ 加入横评';
  els.touchSheet.hidden = false;
}

function hideTouchSheet() {
  if (els.touchSheet) els.touchSheet.hidden = true;
  state.touchTarget = null;
}

function cancelTouchPairMode() {
  state.touchPairStart = null;
  if (els.touchPairBanner) els.touchPairBanner.hidden = true;
}

function highlightFamily(releaseSlug) {
  els.scatterSvg.querySelectorAll('.series-line').forEach(el => {
    const match = el.getAttribute('data-family') === releaseSlug;
    el.classList.toggle('highlighted-line', match);
    el.classList.toggle('dimmed', !match);
  });
  els.scatterSvg.querySelectorAll('.point-group, .point-label').forEach(el => {
    el.classList.toggle('dimmed', el.getAttribute('data-family') !== releaseSlug);
  });
}

function clearHighlight() {
  els.scatterSvg.querySelectorAll('.dimmed, .highlighted-line').forEach(el => {
    el.classList.remove('dimmed', 'highlighted-line');
  });
}

function showTooltip(pt, ev) {
  const src = curSource();
  const bench = getBenchDef(src.activeBench);
  const m = pt.model;

  const overlaps = state.renderedPoints.filter(other => {
    if (other.id === pt.id) return false;
    return Math.hypot(other.px - pt.px, other.py - pt.py) <= 12;
  }).slice(0, 4);

  const rows = [];
  if (bench.isTokens) {
    rows.push(`<span class="tt-k">单任务输出</span><span class="tt-v">${formatX(pt.x, bench)}</span>`);
    rows.push(`<span class="tt-k">综合智商</span><span class="tt-v">${pt.y.toFixed(1)} 分</span>`);
  } else {
    const xTitle = bench.isTotalTime ? '评测总花费' : '单任务花费';
    rows.push(`<span class="tt-k">${xTitle}</span><span class="tt-v">${pt.costUnknown ? '暂无公开报价' : formatX(pt.x, bench)}</span>`);
    rows.push(`<span class="tt-k">${bench.yLabel.replace(/（.*?）/g, '')}</span><span class="tt-v">${formatY(pt.y, bench)}</span>`);
    if (bench.key === 'omni' && pt.honestRate != null) {
      rows.push(`<span class="tt-k">不胡说率</span><span class="tt-v">${pt.honestRate.toFixed(1)}%</span>`);
    }
    if (state.activeSource === 'aa' && bench.key !== 'iiTask' && bench.key !== 'iiTotal') {
      rows.push(`<span class="tt-k">综合智商</span><span class="tt-v">${m.intelligenceIndex != null ? m.intelligenceIndex.toFixed(1) + ' 分' : '--'}</span>`);
    }
    if (state.activeSource === 'modeldial' && bench.key !== 'mdOverall' && m.intelligenceIndex != null) {
      rows.push(`<span class="tt-k">编程总分</span><span class="tt-v">${m.intelligenceIndex.toFixed(1)} 分</span>`);
    }
  }
  if (pt.timeSec != null) {
    const timeLabel = bench.isTotalTime ? '评测总耗时' : '单任务耗时';
    rows.push(`<span class="tt-k">${timeLabel}</span><span class="tt-v">${formatTimeSec(pt.timeSec)}</span>`);
  }
  if (pt.outputSpeed != null) {
    rows.push(`<span class="tt-k">输出速度</span><span class="tt-v">${pt.outputSpeed} 字/秒</span>`);
  }

  const tags = [];
  if (pt.inGreenZone) tags.push('<span class="tt-tag tt-tag-green">✓ 位于高性价比绿区</span>');
  if (pt.onFrontier) tags.push('<span class="tt-tag tt-tag-frontier">★ 同价位最优前沿</span>');
  if (tags.length === 0) tags.push('<span class="tt-tag tt-tag-neutral">拖到另一点虚线对比 · 双击加入横评</span>');

  let overlapHtml = '';
  if (overlaps.length > 0) {
    const items = overlaps.map(o => `
      <div class="tt-overlap-item">
        <span>${escapeHtml(o.model.releaseName)} (${escapeHtml(o.model.effortZh)})</span>
        <span>${formatX(o.x, bench)} / ${formatY(o.y, bench)}</span>
      </div>
    `).join('');
    overlapHtml = `<div class="tt-overlap"><div class="tt-overlap-title">紧邻重合点</div>${items}</div>`;
  }

  const effMeta = getEffortBadgeMeta(m, src);
  const crownNoteHtml = effMeta.isMax
    ? '<div class="tt-crown-note">👑 代表该模型最高思考强度</div>'
    : '';

  els.tooltipCard.className = 'tooltip-card';
  els.tooltipCard.innerHTML = `
    <div class="tt-head">
      <div>
        <div class="tt-title">${escapeHtml(m.releaseName)}</div>
        <div class="tt-brand">${escapeHtml(m.brandZh)}</div>
      </div>
      <span class="tt-effort ${effMeta.lvClass}">${escapeHtml(effMeta.label)}</span>
    </div>
    <div class="tt-grid">${rows.join('')}</div>
    <div class="tt-tags">${tags.join('')}</div>
    ${crownNoteHtml}
    ${overlapHtml}
  `;
  els.tooltipCard.hidden = false;
  positionTooltip(ev);
}

function positionTooltip(ev) {
  const card = els.tooltipCard;
  if (card.hidden) return;
  const stageRect = els.chartStage ? els.chartStage.getBoundingClientRect() : null;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = card.getBoundingClientRect();

  // 固定停靠在图表右下角，彻底避免遮挡散点曲线
  let rightGap = stageRect ? Math.max(12, vw - stageRect.right + 18) : 18;
  const bottomGap = stageRect ? Math.max(16, vh - stageRect.bottom + 28) : 28;

  // 若右下角已固定打开双点拉线对比卡，单点悬停卡自动避让到对比卡左侧
  if (!card.classList.contains('pair-mode') && els.pairDock && !els.pairDock.hidden) {
    const dockRect = els.pairDock.getBoundingClientRect();
    if (dockRect.width > 0) {
      rightGap = Math.max(rightGap, vw - dockRect.left + 12);
    }
  }

  let left = vw - rightGap - rect.width;
  let top = vh - bottomGap - rect.height;
  if (left < 10) left = 10;
  if (top < 10) top = 10;

  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
}

function hideTooltip() {
  els.tooltipCard.hidden = true;
}

// ============================================================
// 右键删除菜单 & 删除范围确认弹窗（仅当前图 vs 所有图 + 记住习惯）
// ============================================================
function openContextMenu(pt, ev) {
  const src = curSource();
  const bench = getBenchDef(src.activeBench);
  state.contextTarget = pt;

  els.ctxHeader.textContent = `${pt.model.releaseName} (${pt.model.effortZh})`;
  const inCmp = src.compareIds.includes(pt.id);
  els.ctxToggleCompareText.textContent = inCmp ? '移出全榜横评对比' : '加入全榜横评对比';

  const famCount = state.renderedPoints.filter(p => p.model.releaseSlug === pt.model.releaseSlug).length;
  els.ctxHideFamilyText.textContent = `删除该模型全部档位（${famCount} 个）`;

  const rightPts = state.renderedPoints.filter(p => p.x > pt.x + 1e-9);
  if (rightPts.length > 0) {
    els.ctxHideRight.disabled = false;
    const suffix = bench.isTokens ? '更废话的点' : '更贵的点';
    els.ctxHideRightText.textContent = `一键删除右边 ${rightPts.length} 个${suffix}`;
  } else {
    els.ctxHideRight.disabled = true;
    els.ctxHideRightText.textContent = bench.isTokens ? '右边没有更废话的点' : '右边没有更贵的点';
  }

  els.contextMenu.hidden = false;
  const rect = els.contextMenu.getBoundingClientRect();
  let left = ev.clientX || (window.innerWidth - rect.width) / 2;
  let top = ev.clientY || (window.innerHeight - rect.height) / 2;
  if (left + rect.width > window.innerWidth - 10) left = window.innerWidth - rect.width - 10;
  if (top + rect.height > window.innerHeight - 10) top = window.innerHeight - rect.height - 10;
  els.contextMenu.style.left = `${Math.max(10, left)}px`;
  els.contextMenu.style.top = `${Math.max(10, top)}px`;
}

function hideContextMenu() {
  els.contextMenu.hidden = true;
  state.contextTarget = null;
}

function requestDeletePoints(ids, descLabel) {
  if (!ids.length) return;
  if (state.deleteScopePref === 'this') {
    executeDeletePoints(ids, descLabel, 'this');
    return;
  }
  if (state.deleteScopePref === 'all') {
    executeDeletePoints(ids, descLabel, 'all');
    return;
  }
  state.pendingDelete = { ids, label: descLabel };
  els.deleteConfirmDesc.textContent = `即将删除：${descLabel}（共 ${ids.length} 个点）`;
  els.chkRememberDeleteScope.checked = false;
  els.deleteConfirmModal.hidden = false;
}

function closeDeleteConfirm() {
  els.deleteConfirmModal.hidden = true;
  state.pendingDelete = null;
}

function executeDeletePoints(ids, descLabel, scope) {
  const src = curSource();
  if (scope === 'all') {
    setModelsSelected(ids, false);
    renderModelTree();
    renderChart();
    showToast(`已从所有榜单移除：${descLabel}`, 'info', 2400);
    return;
  }
  const hiddenSet = src.hiddenByBench[src.activeBench];
  const added = [];
  for (const id of ids) {
    if (!hiddenSet.has(id)) {
      hiddenSet.add(id);
      added.push(id);
    }
  }
  if (added.length > 0) {
    src.undoByBench[src.activeBench].push(added);
    renderChart();
    showToast(`已从当前榜单删除：${descLabel}（可点右上角恢复）`, 'info', 2400);
  }
}

// ============================================================
// 绿区设置面板
// ============================================================
function openGreenPopover() {
  const src = curSource();
  const bench = getBenchDef(src.activeBench);
  const radios = els.greenPopover.querySelectorAll('input[name="greenMode"]');
  radios.forEach(r => { r.checked = r.value === state.greenMode; });

  els.customGreenXLabel.textContent = bench.isTokens ? '最多输出（千字）' : '最高花费（美元）';
  els.customGreenYLabel.textContent = `最低${bench.yLabel.replace(/（.*?）/g, '')}`;
  const saved = state.customGreenByBench[src.activeBench];
  if (saved) {
    els.inpGreenMaxX.value = saved.maxX;
    els.inpGreenMinY.value = saved.minY;
  } else if (state.currentGreenZone) {
    els.inpGreenMaxX.value = Number(state.currentGreenZone.cutX.toFixed(2));
    els.inpGreenMinY.value = Number(state.currentGreenZone.cutY.toFixed(1));
  }
  els.customGreenInputs.hidden = state.greenMode !== 'custom';
  els.btnResetDeleteHabit.hidden = !state.deleteScopePref;

  els.greenPopover.hidden = false;
  const r = els.btnGreenConfig.getBoundingClientRect();
  const pRect = els.greenPopover.getBoundingClientRect();
  let left = r.right - pRect.width;
  if (left < 10) left = 10;
  els.greenPopover.style.left = `${left}px`;
  els.greenPopover.style.top = `${r.bottom + 6}px`;
}

function closeGreenPopover() {
  els.greenPopover.hidden = true;
}

// ============================================================
// 全榜横评对比
// ============================================================
function updateCompareBadge() {
  const n = curSource().compareIds.length;
  if (n > 0) {
    els.compareCountBadge.hidden = false;
    els.compareCountBadge.textContent = String(n);
  } else {
    els.compareCountBadge.hidden = true;
  }
}

function toggleCompareId(id) {
  const src = curSource();
  const idx = src.compareIds.indexOf(id);
  const m = src.models.find(x => x.id === id);
  if (idx !== -1) {
    src.compareIds.splice(idx, 1);
    if (m) showToast(`已将「${m.releaseName} (${m.effortZh})」移出对比栏`, 'info', 1800);
  } else {
    if (src.compareIds.length >= 6) {
      showToast('最多同时横评 6 个模型档位，请先移出一个再加', 'error', 2800);
      return;
    }
    src.compareIds.push(id);
    if (m) showToast(`已加入横评：「${m.releaseName} (${m.effortZh})」`, 'success', 1800);
  }
  persistPrefs();
  updateCompareBadge();
  renderModelTree();
  renderChart();
  if (!els.compareModal.hidden) renderCompareModal();
}

function openCompareModal() {
  els.compareModal.hidden = false;
  renderCompareModal();
}

function closeCompareModal() {
  els.compareModal.hidden = true;
}

function renderCompareModal() {
  const src = curSource();
  const benches = state.activeSource === 'aa'
    ? curBenchmarks().filter(b => b.pinned || b.cat === state.aaCategory || b.key === src.activeBench)
    : curBenchmarks();
  const byId = new Map(src.models.map(m => [m.id, m]));
  const items = src.compareIds.map(id => byId.get(id)).filter(Boolean);

  if (items.length === 0) {
    els.compareBody.innerHTML = `
      <div class="compare-empty">
        <div class="compare-empty-title">当前榜单还没有加入任何模型档位</div>
        <div>在左侧模型列表点 <strong>+对比</strong>，或在散点图上<strong>双击任意点</strong>（手机点按圆点），就能把不同模型的特定思考档位拉到一起打擂台。</div>
      </div>
    `;
    return;
  }

  const stats = items.map(() => ({ winValue: 0, winScore: 0, winCost: 0, greenCount: 0, benchHas: 0 }));

  const benchModel = {};
  const benchGreen = {};
  for (const b of benches) {
    const selPts = src.models
      .filter(m => src.selectedIds.has(m.id) && m.benchmarks[b.key])
      .map(m => {
        const bm = m.benchmarks[b.key];
        return { x: bm.x != null ? bm.x : 0, costUnknown: bm.x == null || Boolean(bm.costUnknown), y: bm.y };
      });
    const refPts = selPts.length >= 3
      ? selPts
      : src.models
          .filter(m => m.benchmarks[b.key])
          .map(m => {
            const bm = m.benchmarks[b.key];
            return { x: bm.x != null ? bm.x : 0, costUnknown: bm.x == null || Boolean(bm.costUnknown), y: bm.y };
          });
    if (refPts.length > 0) {
      const domX = computeAxisDomainX(refPts.map(p => p.x));
      const domY = computeAxisDomainY(refPts.map(p => p.y), b.yClampMin, b.yClampMax);
      const vm = buildUnifiedValueModel(refPts, domX, domY);
      benchModel[b.key] = vm;
      benchGreen[b.key] = computeGreenZoneBounds(refPts, domX, domY, b.key, vm);
    }
  }

  const rowsHtml = benches.map(b => {
    const vals = items.map(m => m.benchmarks[b.key]);
    const validY = vals.filter(Boolean).map(v => v.y);
    const validX = vals.filter(v => v && v.x != null).map(v => v.x);
    const vm = benchModel[b.key];
    const ratios = vals.map(v => (v && v.x != null && !v.costUnknown && vm ? vm.calcScore(v.x, v.y) : null));
    const validRatios = ratios.filter(r => r != null);
    const times = vals.map(v => (v && v.timeSec != null && v.timeSec > 0 ? v.timeSec : null));
    const validTimes = times.filter(t => t != null);

    const maxY = validY.length ? Math.max(...validY) : null;
    const minY = validY.length ? Math.min(...validY) : null;
    const minX = validX.length ? Math.min(...validX) : null;
    const sortedRatiosDesc = [...validRatios].sort((a, b) => b - a);
    const maxRatio = sortedRatiosDesc.length ? sortedRatiosDesc[0] : null;
    const secondRatio = sortedRatiosDesc.length > 1 ? sortedRatiosDesc[1] : null;
    const minRatio = sortedRatiosDesc.length ? sortedRatiosDesc[sortedRatiosDesc.length - 1] : null;

    const sortedTimesAsc = [...validTimes].sort((a, b) => a - b);
    const minTime = sortedTimesAsc.length ? sortedTimesAsc[0] : null;
    const secondTime = sortedTimesAsc.length > 1 ? sortedTimesAsc[1] : null;

    const cells = vals.map((v, idx) => {
      if (!v) return '<td class="cmp-cell"><span class="cmp-na">暂无数据</span></td>';

      stats[idx].benchHas++;
      const rVal = ratios[idx];
      const tVal = times[idx];
      const hasPrice = v.x != null;
      const isBestY = validY.length > 1 && Math.abs(v.y - maxY) < 1e-6;
      const isBestX = hasPrice && validX.length > 1 && Math.abs(v.x - minX) < 1e-9;
      const isBestRatio = validRatios.length > 1 && rVal != null && Math.abs(rVal - maxRatio) < 1e-9;
      const isBestTime = validTimes.length > 1 && tVal != null && Math.abs(tVal - minTime) < 1e-9;

      if (isBestY) stats[idx].winScore++;
      if (isBestX) stats[idx].winCost++;
      if (isBestRatio) stats[idx].winValue++;
      if (hasPrice && !v.costUnknown && benchGreen[b.key] && benchGreen[b.key].isInGreen({ x: v.x, y: v.y, costUnknown: false })) {
        stats[idx].greenCount++;
      }

      let pct = 100;
      if (maxY != null && minY != null && maxY > minY) {
        pct = Math.max(18, Math.round(((v.y - minY) / (maxY - minY)) * 82 + 18));
      }

      const costRatio = hasPrice && minX && minX > 0 ? v.x / minX : 1;
      let costTag = '';
      if (!hasPrice) costTag = '<span class="cmp-badge cmp-badge-muted">无公开报价</span>';
      else if (isBestX) costTag = `<span class="cmp-badge cmp-badge-cheap">${b.isTokens ? '⚡ 最省字' : '💰 最省钱'}</span>`;
      else if (costRatio >= 1.5) costTag = `<span class="cmp-badge cmp-badge-exp">${b.isTokens ? `多 ${costRatio.toFixed(1)}×` : `贵 ${costRatio.toFixed(1)}×`}</span>`;

      let valueBadge = '';
      if (validRatios.length > 1 && rVal != null) {
        if (isBestRatio && secondRatio != null && secondRatio > 0) {
          const gainPct = formatPctGain(rVal, secondRatio);
          valueBadge = `<span class="cmp-badge cmp-badge-value">⚡ 性价比高 +${gainPct}%</span>`;
        } else if (minRatio != null && minRatio > 0 && rVal > minRatio * 1.01) {
          const gainOverMin = formatPctGain(rVal, minRatio);
          valueBadge = `<span class="cmp-badge cmp-badge-muted">比最差高 +${gainOverMin}%</span>`;
        } else if (maxRatio != null && maxRatio > 0) {
          const lowPct = Math.round(((maxRatio - rVal) / maxRatio) * 100);
          valueBadge = `<span class="cmp-badge cmp-badge-muted">低 ${lowPct}%</span>`;
        }
      }

      const valueRow = `
        <div class="cmp-value-line ${isBestRatio ? 'best-value' : ''}">
          <span>性价比：${formatValueIndexDisplay(rVal)}</span>
          ${valueBadge}
        </div>
      `;

      let timeRow = '';
      if (tVal != null) {
        let timeBadge = '';
        if (validTimes.length > 1) {
          if (isBestTime && secondTime != null) {
            const fastPct = formatTimeFasterPct(tVal, secondTime);
            timeBadge = fastPct != null ? `<span class="cmp-badge cmp-badge-fast">⏱ 快 ${fastPct}%</span>` : '<span class="cmp-badge cmp-badge-fast">⏱ 最快</span>';
          } else if (minTime != null && tVal > minTime * 1.01) {
            const slowPct = formatPctGain(tVal, minTime);
            timeBadge = `<span class="cmp-badge cmp-badge-muted">慢 +${slowPct}%</span>`;
          }
        }
        timeRow = `
          <div class="cmp-time-line ${isBestTime ? 'best-time' : ''}">
            <span>耗时：${formatTimeSec(tVal)}</span>
            ${timeBadge}
          </div>
        `;
      }

      const extra = (b.key === 'omni' && v.honestRate != null)
        ? `<div class="cmp-extra">不胡说率：<strong>${v.honestRate.toFixed(1)}%</strong></div>`
        : '';

      return `
        <td class="cmp-cell ${isBestY ? 'best-score' : ''}">
          <div class="cmp-score-line">
            <span class="cmp-score-val">${formatY(v.y, b)}</span>
            ${isBestY ? '<span class="cmp-badge cmp-badge-win">👑 最高</span>' : ''}
          </div>
          <div class="cmp-bar-track"><div class="cmp-bar-fill" style="width:${pct}%"></div></div>
          <div class="cmp-cost-line">
            <span>${hasPrice ? formatX(v.x, b) : '--'}</span>
            ${costTag}
          </div>
          ${valueRow}
          ${timeRow}
          ${extra}
        </td>
      `;
    }).join('');

    return `
      <tr>
        <td class="cmp-bench-cell">
          <div class="cmp-bench-name">${b.nameEn}</div>
          <div class="cmp-bench-zh">${b.shortZh}</div>
        </td>
        ${cells}
      </tr>
    `;
  }).join('');

  const speeds = items.map(m => (m.outputSpeed != null && m.outputSpeed > 0 ? m.outputSpeed : null));
  const validSpeeds = speeds.filter(s => s != null);
  let speedRowHtml = '';
  if (validSpeeds.length > 0) {
    const sortedSpdDesc = [...validSpeeds].sort((a, b) => b - a);
    const maxSpd = sortedSpdDesc[0];
    const secondSpd = sortedSpdDesc.length > 1 ? sortedSpdDesc[1] : null;
    const spdCells = speeds.map(sp => {
      if (sp == null) return '<td class="cmp-cell"><span class="cmp-na">暂无实测速度</span></td>';
      const isFastest = validSpeeds.length > 1 && Math.abs(sp - maxSpd) < 1e-6;
      let badge = '';
      if (isFastest && secondSpd != null) {
        badge = `<span class="cmp-badge cmp-badge-fast">🚀 快 +${formatPctGain(sp, secondSpd)}%</span>`;
      }
      return `
        <td class="cmp-cell">
          <div class="cmp-score-line">
            <span class="cmp-score-val">${sp} <span style="font-size:11px;font-weight:500;color:#6b7280;">字/秒</span></span>
            ${badge}
          </div>
        </td>
      `;
    }).join('');
    speedRowHtml = `
      <tr>
        <td class="cmp-bench-cell">
          <div class="cmp-bench-name">Output Speed</div>
          <div class="cmp-bench-zh">实测输出速度</div>
        </td>
        ${spdCells}
      </tr>
    `;
  }

  let bestIdx = 0;
  let bestRank = -1;
  stats.forEach((s, i) => {
    const score = s.winValue * 4 + s.greenCount * 3 + s.winScore * 2 + s.winCost;
    if (score > bestRank) {
      bestRank = score;
      bestIdx = i;
    }
  });

  const summaryCards = items.map((m, i) => {
    const s = stats[i];
    const isTop = items.length > 1 && i === bestIdx && bestRank > 0;
    const spdChip = m.outputSpeed != null ? `<span class="stat-chip">🚀 ${m.outputSpeed} 字/秒</span>` : '';
    return `
      <div class="summary-card ${isTop ? 'top-value' : ''}">
        <div class="summary-card-head">
          <div>
            <div class="summary-model">${escapeHtml(m.releaseName)} (${escapeHtml(m.effortZh)})</div>
            <div class="summary-sub">${escapeHtml(m.brandZh)}${isTop ? ' · 本组性价比胜出' : ''}</div>
          </div>
          <button class="summary-remove" data-remove-id="${escapeHtml(m.id)}" type="button" title="移出对比">×</button>
        </div>
        <div class="summary-stats">
          <span class="stat-chip green">⚡ 性价比王 ${s.winValue} 项</span>
          <span class="stat-chip">👑 最高分 ${s.winScore} 项</span>
          <span class="stat-chip gold">💰 最省 ${s.winCost} 项</span>
          <span class="stat-chip">🟢 绿区 ${s.greenCount}/${s.benchHas}</span>
          ${spdChip}
        </div>
      </div>
    `;
  }).join('');

  const headCols = items.map(m => `
    <th>
      <div>${escapeHtml(m.releaseName)}</div>
      <div style="font-size:11px;font-weight:400;color:#6b7280;margin-top:2px;">${escapeHtml(m.brandZh)} · ${escapeHtml(m.effortZh)}</div>
    </th>
  `).join('');

  els.compareBody.innerHTML = `
    <div class="compare-summary-grid">${summaryCards}</div>
    <table class="compare-table">
      <thead>
        <tr>
          <th style="width:200px;">评测榜单</th>
          ${headCols}
        </tr>
      </thead>
      <tbody>${rowsHtml}${speedRowHtml}</tbody>
    </table>
  `;

  els.compareBody.querySelectorAll('[data-remove-id]').forEach(btn => {
    btn.addEventListener('click', () => toggleCompareId(btn.getAttribute('data-remove-id')));
  });
}

// ============================================================
// 数据加载与后台静默更新
// ============================================================
function applySourcePayload(sourceKey, payload, savedSrcPrefs) {
  const src = state.bySource[sourceKey];
  if (!payload) return;
  src.models = payload.models || [];
  src.updatedAt = payload.updatedAt || null;
  src.totalModels = payload.totalModels || src.models.length;
  src.benchCounts = payload.benchCounts || {};
  buildFamilyVisuals(src);

  const validIds = new Set(src.models.map(m => m.id));
  if (savedSrcPrefs) {
    if (Array.isArray(savedSrcPrefs.selectedIds)) {
      src.selectedIds = new Set(savedSrcPrefs.selectedIds.filter(id => validIds.has(id)));
    }
    if (Array.isArray(savedSrcPrefs.compareIds)) {
      src.compareIds = savedSrcPrefs.compareIds.filter(id => validIds.has(id));
    }
    if (savedSrcPrefs.activeBench && SOURCE_BENCHMARKS[sourceKey].some(b => b.key === savedSrcPrefs.activeBench)) {
      src.activeBench = savedSrcPrefs.activeBench;
    }
  } else if (src.selectedIds.size === 0) {
    selectDefaultStarterModels(src);
  } else {
    src.selectedIds = new Set([...src.selectedIds].filter(id => validIds.has(id)));
    src.compareIds = src.compareIds.filter(id => validIds.has(id));
  }
}

async function fetchDataPayload(isRefresh) {
  if (!state.staticMirrorMode) {
    try {
      const url = isRefresh ? '/api/refresh' : '/api/data';
      const res = await fetch(url, isRefresh ? { method: 'POST' } : { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok && json.sources) return json;
      }
    } catch {
      // 若无后台接口（如纯静态国内镜像站点），自动切换为读取最新 data.json
    }
  }
  const staticRes = await fetch(`./data.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!staticRes.ok) throw new Error('无法读取数据文件');
  const staticJson = await staticRes.json();
  state.staticMirrorMode = true;
  if (staticJson && staticJson.sources) return { ok: true, sources: staticJson.sources };
  throw new Error('数据格式异常');
}

async function loadInitialData() {
  try {
    const [dataRes, savedPrefs] = await Promise.all([
      fetchDataPayload(false),
      loadSavedPrefs()
    ]);

    if (!dataRes.ok || !dataRes.sources) {
      showToast(dataRes.error || '读取数据失败', 'error', 6000);
      return;
    }

    if (savedPrefs) {
      if (savedPrefs.activeSource && state.bySource[savedPrefs.activeSource]) {
        state.activeSource = savedPrefs.activeSource;
      }
      if (savedPrefs.aaCategory && AA_CATEGORIES.some(c => c.id === savedPrefs.aaCategory)) {
        state.aaCategory = savedPrefs.aaCategory;
      }
      state.showOlderModels = Boolean(savedPrefs.showOlderModels);
      state.showOtherBrands = Boolean(savedPrefs.showOtherBrands);
      if (['concise', 'clean', 'all'].includes(savedPrefs.labelMode)) state.labelMode = savedPrefs.labelMode;
      if (['p15', 'p25', 'p40', 'custom'].includes(savedPrefs.greenMode)) state.greenMode = savedPrefs.greenMode;
      if (savedPrefs.customGreenByBench) state.customGreenByBench = savedPrefs.customGreenByBench;
      if (['this', 'all'].includes(savedPrefs.deleteScopePref)) state.deleteScopePref = savedPrefs.deleteScopePref;
    }

    const savedAA = savedPrefs && savedPrefs.bySource ? savedPrefs.bySource.aa : null;
    const savedMD = savedPrefs && savedPrefs.bySource ? savedPrefs.bySource.modeldial : null;

    applySourcePayload('aa', dataRes.sources.aa, savedAA);
    applySourcePayload('modeldial', dataRes.sources.modeldial, savedMD);
    persistPrefs();

    els.chkShowOlder.checked = state.showOlderModels;
    els.chkShowOtherBrands.checked = state.showOtherBrands;
    els.labelModeGroup.querySelectorAll('.seg-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-mode') === state.labelMode);
    });

    renderSourceHeader();
    renderBenchTabs();
    renderModelTree();
    renderChart();

    try {
      const aaCount = state.bySource.aa.totalModels || state.bySource.aa.models.length;
      const mdCount = state.bySource.modeldial.totalModels || state.bySource.modeldial.models.length;
      const seenKey = 'ai_value_last_seen_counts_v1';
      const prevRaw = localStorage.getItem(seenKey);
      if (prevRaw) {
        const prev = JSON.parse(prevRaw);
        const addedAA = Math.max(0, aaCount - (Number(prev.aa) || 0));
        const addedMD = Math.max(0, mdCount - (Number(prev.md) || 0));
        showToast(`已自动更新：比上次 AA 榜新增 ${addedAA} 条 · ModelDial 榜新增 ${addedMD} 条`, 'success', 4500);
      }
      localStorage.setItem(seenKey, JSON.stringify({ aa: aaCount, md: mdCount, ts: Date.now() }));
    } catch {}

    try {
      if (!localStorage.getItem(LOCAL_GUIDE_SEEN_KEY)) openGuideModal();
    } catch {}

    if (!state.staticMirrorMode) {
      silentAutoRefresh();
    }
  } catch {
    showToast('无法连接数据服务，请稍后刷新页面重试。', 'error', 6000);
  }
}

async function silentAutoRefresh() {
  try {
    els.refreshBtnText.textContent = '自动更新中...';
    const prevAAIds = new Set(state.bySource.aa.models.map(m => m.id));
    const prevMDIds = new Set(state.bySource.modeldial.models.map(m => m.id));
    const json = await fetchDataPayload(true);
    if (json && json.ok && json.sources) {
      const addedAA = (json.sources.aa.models || []).filter(m => !prevAAIds.has(m.id)).length;
      const addedMD = (json.sources.modeldial.models || []).filter(m => !prevMDIds.has(m.id)).length;
      applySourcePayload('aa', json.sources.aa, null);
      applySourcePayload('modeldial', json.sources.modeldial, null);
      renderSourceHeader();
      renderBenchTabs();
      renderModelTree();
      renderChart();
      if (addedAA > 0 || addedMD > 0) {
        showToast(`已自动更新：AA 榜多了 ${addedAA} 条数据，ModelDial 榜多了 ${addedMD} 条数据`, 'success', 3600);
      }
    }
  } catch {
    // 静默兜底
  } finally {
    if (!els.btnRefresh.disabled) els.refreshBtnText.textContent = '更新数据';
  }
}

async function refreshLatestData() {
  els.btnRefresh.disabled = true;
  els.refreshSpinner.hidden = false;
  els.refreshBtnText.textContent = '更新中...';
  const prevAAIds = new Set(state.bySource.aa.models.map(m => m.id));
  const prevMDIds = new Set(state.bySource.modeldial.models.map(m => m.id));
  try {
    const json = await fetchDataPayload(true);
    if (!json.ok || !json.sources) {
      showToast(json.error || '联网更新失败，已保留旧数据。', 'error', 6000);
      return;
    }
    const addedAA = (json.sources.aa.models || []).filter(m => !prevAAIds.has(m.id)).length;
    const addedMD = (json.sources.modeldial.models || []).filter(m => !prevMDIds.has(m.id)).length;
    applySourcePayload('aa', json.sources.aa, null);
    applySourcePayload('modeldial', json.sources.modeldial, null);
    persistPrefs();
    renderSourceHeader();
    renderBenchTabs();
    renderModelTree();
    renderChart();
    if (json.warning) showToast(json.warning, 'info', 5500);
    else showToast(`已同步最新数据：AA 榜多了 ${addedAA} 条数据，ModelDial 榜多了 ${addedMD} 条数据`, 'success', 3600);
  } catch {
    showToast('联网更新异常，已为你保留上次缓存数据。', 'error', 5500);
  } finally {
    els.btnRefresh.disabled = false;
    els.refreshSpinner.hidden = true;
    els.refreshBtnText.textContent = '更新数据';
  }
}

function openGuideModal() {
  els.guideModal.hidden = false;
}

function closeGuideModal() {
  els.guideModal.hidden = true;
  if (els.chkDontShowGuide && els.chkDontShowGuide.checked) {
    try { localStorage.setItem(LOCAL_GUIDE_SEEN_KEY, '1'); } catch {}
  }
}

function openMobileSidebar() {
  els.sidebar.classList.add('mobile-open');
  els.sidebarBackdrop.hidden = false;
}

function closeMobileSidebar() {
  els.sidebar.classList.remove('mobile-open');
  els.sidebarBackdrop.hidden = true;
}

// ============================================================
// 全局事件绑定
// ============================================================
function bindEvents() {
  // 顶层数据源切换（AA <-> ModelDial，模型勾选已打通同步！）
  els.sourceSwitcher.addEventListener('click', e => {
    const btn = e.target.closest('.source-btn');
    if (!btn) return;
    const next = btn.getAttribute('data-source');
    if (next && next !== state.activeSource && state.bySource[next]) {
      state.activeSource = next;
      state.dragPair = null;
      cancelTouchPairMode();
      persistPrefs();
      renderSourceHeader();
      renderBenchTabs();
      renderModelTree();
      renderChart();
    }
  });

  // 分榜标签切换（切榜保留 lockedPair 虚线与右下角对比卡片！）
  els.benchTabs.addEventListener('click', e => {
    const btn = e.target.closest('.bench-tab');
    if (!btn) return;
    const key = btn.getAttribute('data-bench');
    const src = curSource();
    if (key && key !== src.activeBench) {
      src.activeBench = key;
      persistPrefs();
      renderBenchTabs();
      renderModelTree();
      renderChart();
    }
  });

  els.btnRefresh.addEventListener('click', refreshLatestData);

  els.btnShutdown.addEventListener('click', async () => {
    try {
      await fetch('/api/shutdown', { method: 'POST' });
      showToast('后台小助手已安全关闭，现在可以直接关闭浏览器标签页。', 'success', 7000);
    } catch {
      showToast('后台已关闭。', 'info', 3000);
    }
  });

  els.btnToggleSidebar.addEventListener('click', () => {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    els.sidebar.classList.toggle('collapsed', state.sidebarCollapsed);
    setTimeout(renderChart, 200);
  });

  els.btnMobileModels.addEventListener('click', openMobileSidebar);
  els.btnCloseMobileSidebar.addEventListener('click', closeMobileSidebar);
  els.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  if (els.sidebarTabs) {
    els.sidebarTabs.addEventListener('click', e => {
      const btn = e.target.closest('.sidebar-tab');
      if (!btn) return;
      const tab = btn.getAttribute('data-stab');
      if (tab && tab !== state.sidebarTab) {
        state.sidebarTab = tab;
        renderModelTree();
      }
    });
  }

  els.btnClearEmphasis.addEventListener('click', () => {
    const src = curSource();
    src.emphasizedFamilies.clear();
    src.emphasizedIds.clear();
    renderModelTree();
    applyEmphasisVisuals();
  });

  els.btnOpenGuide.addEventListener('click', openGuideModal);
  els.btnCloseGuide.addEventListener('click', closeGuideModal);
  els.btnCloseGuideX.addEventListener('click', closeGuideModal);
  els.guideModal.addEventListener('click', e => {
    if (e.target === els.guideModal) closeGuideModal();
  });

  els.btnClearSelected.addEventListener('click', () => {
    // 清空同步清空两个数据源的选择
    for (const s of Object.values(state.bySource)) {
      s.selectedIds.clear();
      s.mutedBrands.clear();
      s.emphasizedFamilies.clear();
      s.emphasizedIds.clear();
      s.lockedPair = null;
    }
    persistPrefs();
    renderModelTree();
    renderChart();
  });

  els.modelSearch.addEventListener('input', () => {
    state.searchQuery = els.modelSearch.value;
    els.btnClearSearch.hidden = state.searchQuery.length === 0;
    renderModelTree();
  });
  els.btnClearSearch.addEventListener('click', () => {
    els.modelSearch.value = '';
    state.searchQuery = '';
    els.btnClearSearch.hidden = true;
    renderModelTree();
  });

  els.chkShowOlder.addEventListener('change', () => {
    state.showOlderModels = els.chkShowOlder.checked;
    persistPrefs();
    renderModelTree();
  });
  els.chkShowOtherBrands.addEventListener('change', () => {
    state.showOtherBrands = els.chkShowOtherBrands.checked;
    persistPrefs();
    renderModelTree();
  });

  els.brandFocusBar.addEventListener('click', e => {
    const btn = e.target.closest('.focus-pill');
    if (!btn) return;
    const src = curSource();
    const b = btn.getAttribute('data-brand');
    if (!b) src.mutedBrands.clear();
    else if (src.mutedBrands.has(b)) src.mutedBrands.delete(b);
    else src.mutedBrands.add(b);
    renderChart();
  });

  // 绿区设置弹出层
  els.btnGreenConfig.addEventListener('click', e => {
    e.stopPropagation();
    if (els.greenPopover.hidden) openGreenPopover();
    else closeGreenPopover();
  });

  els.greenPopover.addEventListener('change', e => {
    if (e.target.name === 'greenMode') {
      els.customGreenInputs.hidden = e.target.value !== 'custom';
    }
  });

  els.btnApplyGreen.addEventListener('click', () => {
    const checked = els.greenPopover.querySelector('input[name="greenMode"]:checked');
    if (checked) state.greenMode = checked.value;
    if (state.greenMode === 'custom') {
      const mx = parseFloat(els.inpGreenMaxX.value);
      const my = parseFloat(els.inpGreenMinY.value);
      if (Number.isFinite(mx) && Number.isFinite(my)) {
        state.customGreenByBench[curSource().activeBench] = { maxX: mx, minY: my };
      } else {
        showToast('请填入有效的最高花费和最低得分数字', 'error', 2400);
        return;
      }
    }
    persistPrefs();
    closeGreenPopover();
    renderChart();
  });

  els.btnResetDeleteHabit.addEventListener('click', () => {
    state.deleteScopePref = null;
    persistPrefs();
    els.btnResetDeleteHabit.hidden = true;
    showToast('已重置删除习惯，下次删点会再次询问范围', 'info', 2200);
  });

  els.labelModeGroup.addEventListener('click', e => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    state.labelMode = btn.getAttribute('data-mode');
    els.labelModeGroup.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    persistPrefs();
    renderChart();
  });

  els.btnUndoHide.addEventListener('click', () => {
    const src = curSource();
    const stack = src.undoByBench[src.activeBench];
    if (!stack.length) return;
    const lastBatch = stack.pop();
    const hiddenSet = src.hiddenByBench[src.activeBench];
    lastBatch.forEach(id => hiddenSet.delete(id));
    renderChart();
  });

  els.btnRestoreAll.addEventListener('click', () => {
    const src = curSource();
    const hiddenSet = src.hiddenByBench[src.activeBench];
    if (hiddenSet.size === 0) return;
    hiddenSet.clear();
    src.undoByBench[src.activeBench] = [];
    renderChart();
  });

  // 右键菜单动作
  els.ctxToggleCompare.addEventListener('click', () => {
    if (!state.contextTarget) return;
    const id = state.contextTarget.id;
    hideContextMenu();
    toggleCompareId(id);
  });

  els.ctxHideOne.addEventListener('click', () => {
    if (!state.contextTarget) return;
    const t = state.contextTarget;
    hideContextMenu();
    requestDeletePoints([t.id], `${t.model.releaseName} (${t.model.effortZh})`);
  });

  els.ctxHideFamily.addEventListener('click', () => {
    if (!state.contextTarget) return;
    const t = state.contextTarget;
    const ids = state.renderedPoints.filter(p => p.model.releaseSlug === t.model.releaseSlug).map(p => p.id);
    hideContextMenu();
    requestDeletePoints(ids, `${t.model.releaseName} 全部档位`);
  });

  els.ctxHideRight.addEventListener('click', () => {
    if (!state.contextTarget) return;
    const t = state.contextTarget;
    const ids = state.renderedPoints.filter(p => p.x > t.x + 1e-9).map(p => p.id);
    hideContextMenu();
    requestDeletePoints(ids, `${t.model.releaseName} (${t.model.effortZh}) 右边更贵的点`);
  });

  // 删除范围确认弹窗
  els.btnDeleteThisBench.addEventListener('click', () => {
    if (!state.pendingDelete) return;
    const { ids, label } = state.pendingDelete;
    if (els.chkRememberDeleteScope.checked) {
      state.deleteScopePref = 'this';
      persistPrefs();
    }
    closeDeleteConfirm();
    executeDeletePoints(ids, label, 'this');
  });

  els.btnDeleteAllBenches.addEventListener('click', () => {
    if (!state.pendingDelete) return;
    const { ids, label } = state.pendingDelete;
    if (els.chkRememberDeleteScope.checked) {
      state.deleteScopePref = 'all';
      persistPrefs();
    }
    closeDeleteConfirm();
    executeDeletePoints(ids, label, 'all');
  });

  els.btnCancelDelete.addEventListener('click', closeDeleteConfirm);
  els.deleteConfirmModal.addEventListener('click', e => {
    if (e.target === els.deleteConfirmModal) closeDeleteConfirm();
  });

  // 手机端触屏底栏操作
  els.btnCloseTouchSheet.addEventListener('click', hideTouchSheet);
  els.btnTouchCompare.addEventListener('click', () => {
    if (!state.touchTarget) return;
    const id = state.touchTarget.id;
    hideTouchSheet();
    toggleCompareId(id);
  });
  els.btnTouchPair.addEventListener('click', () => {
    if (!state.touchTarget) return;
    state.touchPairStart = state.touchTarget;
    hideTouchSheet();
    els.touchPairBannerText.textContent = `已选「${state.touchPairStart.model.releaseName} (${state.touchPairStart.model.effortZh})」，请点另一圆点对比`;
    els.touchPairBanner.hidden = false;
  });
  els.btnCancelTouchPair.addEventListener('click', cancelTouchPairMode);
  els.btnTouchDelete.addEventListener('click', () => {
    if (!state.touchTarget) return;
    const pt = state.touchTarget;
    hideTouchSheet();
    openContextMenu(pt, { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
  });

  // 全榜横评弹窗
  els.btnOpenCompare.addEventListener('click', openCompareModal);
  els.btnCloseCompare.addEventListener('click', closeCompareModal);
  els.btnClearCompare.addEventListener('click', () => {
    curSource().compareIds = [];
    persistPrefs();
    updateCompareBadge();
    renderModelTree();
    renderChart();
    renderCompareModal();
  });
  els.compareModal.addEventListener('click', e => {
    if (e.target === els.compareModal) closeCompareModal();
  });

  document.addEventListener('click', e => {
    if (!els.contextMenu.hidden && !els.contextMenu.contains(e.target)) hideContextMenu();
    if (!els.greenPopover.hidden && !els.greenPopover.contains(e.target) && e.target !== els.btnGreenConfig) closeGreenPopover();
    if (activeMoreMenu && !activeMoreMenu.contains(e.target)) closeMoreBenchMenu();
  });

  // 桌面端双点拖拽连线交互（高亮强调开启时，仅吸附高亮中的点，彻底防误触）
  window.addEventListener('mousemove', ev => {
    if (!state.dragPair) return;
    const dist = Math.hypot(ev.clientX - state.dragPair.startClientX, ev.clientY - state.dragPair.startClientY);
    if (!state.dragPair.moved && dist < 8) return;
    state.dragPair.moved = true;
    const emphOnly = hasActiveEmphasis();
    if (!emphOnly) clearHighlight();

    const pos = clientToSvgCoords(ev);
    state.dragPair.curX = pos.x;
    state.dragPair.curY = pos.y;

    let nearest = null;
    let bestD = 24;
    for (const p of state.renderedPoints) {
      if (p.id === state.dragPair.sourcePt.id) continue;
      if (emphOnly && !isPointEmphasized(p)) continue;
      const d = Math.hypot(p.px - pos.x, p.py - pos.y);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    state.dragPair.targetPt = nearest;
    renderPairOverlay();

    if (nearest) showPairTooltip(state.dragPair.sourcePt, nearest, ev);
    else hideTooltip();
  });

  window.addEventListener('mouseup', () => {
    if (!state.dragPair) return;
    const dp = state.dragPair;
    state.dragPair = null;
    if (dp.moved && dp.targetPt) {
      curSource().lockedPair = { aId: dp.sourcePt.id, bId: dp.targetPt.id };
      hideTooltip();
      renderPairOverlay();
    } else if (dp.moved) {
      renderPairOverlay();
      hideTooltip();
    }
    applyEmphasisVisuals();
  });

  els.scatterSvg.addEventListener('click', ev => {
    if (!ev.target.closest('.point-group')) {
      hideTouchSheet();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      hideContextMenu();
      closeGreenPopover();
      closeDeleteConfirm();
      closeCompareModal();
      closeGuideModal();
      hideTouchSheet();
      cancelTouchPairMode();
      const src = curSource();
      if (src.lockedPair) {
        src.lockedPair = null;
        renderPairOverlay();
      }
    }
  });

  const ro = new ResizeObserver(() => {
    if (curSource().models.length > 0) renderChart();
  });
  ro.observe(els.chartStage);
}

bindEvents();
if (!IS_LOCAL_HOST && els.btnShutdown) {
  els.btnShutdown.hidden = true;
}
loadInitialData();
