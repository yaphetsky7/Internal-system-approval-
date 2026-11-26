// ===== Static definitions: departments, people, request catalogue =====
const DEPTS = {
  Design:    { c: '#8B5CF6', icon: 'Palette', boards: 1, sub: [] },
  Data:      { c: '#0EA5A4', icon: 'Database',       sub: [] },
  IT:        { c: '#3B82F6', icon: 'Code',           sub: [['it-workflow','Workflows','Workflow'],['it-tech','Tech queue','Laptop'],['it-summary','Summary','ChartColumn']] },
  Marketing: { c: '#F59E0B', icon: 'Megaphone',      sub: [['mkt-tasks','Vendor tasks','Store'],['mkt-vendors','Vendors','Building2'],['mkt-calendar','Campaign calendar','Calendar'],['mkt-summary','Summary','ChartColumn']] },
  Product:   { c: '#EC4899', icon: 'Package',        sub: [['prod-board','Board','SquareKanban'],['prod-table','Table','Table'],['prod-roadmap','Roadmap','Map']] },
  Account:   { c: '#10B981', icon: 'Calculator',     sub: [['acc-expenses','Expense requests','Receipt'],['acc-rules','Approval rules','SlidersHorizontal'],['acc-payments','Payment queue','Wallet'],['acc-coding','Coding & allocation','ListChecks'],['acc-autocount','AutoCount export','FileSpreadsheet'],['acc-sheets','Finance sheets','Sheet'],['acc-dashboard','Finance dashboard','ChartPie']] },
  HR:        { c: '#F43F5E', icon: 'Users',          sub: [['hr-hiring','Hiring','Briefcase'],['hr-onboarding','Onboarding','UserPlus'],['hr-accounts','Accounts & access','KeyRound'],['hr-leave','Leave & tasks','Plane']] },
  CRM:       { c: '#6366F1', icon: 'HeartHandshake', sub: [['crm-tasks','Tasks','ListTodo'],['crm-campaigns','Campaigns','Mail'],['crm-summary','Summary','ChartColumn']] },
};
const DEPT_KEYS = Object.keys(DEPTS);

// Work styles: every department's tasks can be worked in any of these. Each person picks their own per department.
const STYLES = {
  trello:  { label: 'Trello',  icon: 'SquareKanban', hint: 'Workspaces with lists and cards', home: 'board' },
  jira:    { label: 'Jira',    icon: 'Flag',         hint: 'Sprints, backlog and story points', home: 'sprint-board', pages: [['sprint-board','Sprint board','SquareKanban'],['backlog','Backlog','ListOrdered'],['sprints','Sprints','Flag']] },
  clickup: { label: 'ClickUp', icon: 'Layers',       hint: 'Spaces, board, triage table and timeline', home: 'spaces', pages: [['spaces','Spaces','Layers'],['cu-board','Board','SquareKanban'],['triage','Triage table','Table'],['planning','Planning','ChartGantt']] },
};
const STYLE_OF_PAGE = {}; Object.entries(STYLES).forEach(([k, s]) => (s.pages || [[s.home]]).forEach(([p]) => STYLE_OF_PAGE[p] = k));
const DEFAULT_STYLE = { Design: 'trello', Data: 'clickup', IT: 'jira', Marketing: 'trello', Product: 'clickup', Account: 'trello', HR: 'trello', CRM: 'trello' };
const MKT_BRANCH = ['Marketing', 'Design', 'Data', 'Product', 'CRM'];

// role: staff | hod | director | boss.  perms add special rights.
const SEED_USERS = [
  ['BO','Benjamin Ong','Management','Company owner','boss',{c:'#B45309'}],
  ['PW','Patrick Wee','IT','Director (IT)','director',{branch:['IT'],primary:1,perms:['sysadmin'],c:'#1E3A8A',to:'BO'}],
  ['ST','Simon Teo','Management','Director (MKT)','director',{branch:MKT_BRANCH,primary:1,c:'#0F766E',to:'BO'}],
  ['SA','Sofia Aziz','HR','Director (HR & ACC)','director',{branch:['HR','Account'],primary:1,hodOf:'HR',perms:['hr-accounts'],c:'#BE185D',to:'BO'}],
  ['NL','Nathan Loh','Management','Chief Marketing Officer','director',{branch:MKT_BRANCH,c:'#334155',to:'ST'}],
  ['CY','Chloe Yap','Management','General Manager','director',{branch:MKT_BRANCH,c:'#9D174D',to:'ST'}],
  ['KC','Kelly Chua','Management','Personal Assistant','staff',{c:'#64748B',to:'BO'}],
  ['JH','Jason Ho','IT','Manager (IT)','hod',{hodOf:'IT',c:'#1D4ED8',to:'PW'}],
  ['GY','Gary Yeoh','IT','Senior Executive (Dev) · Lead','staff',{c:'#3B82F6',to:'JH'}],
  ['PK','Peter Khoo','IT','Senior Executive (Dev)','staff',{c:'#0891B2',to:'JH'}],
  ['BS','Brandon Seah','IT','Senior Executive (Dev)','staff',{c:'#EA580C',to:'JH'}],
  ['CJ','Cheryl Jong','IT','Senior Executive (Dev)','staff',{c:'#DB2777',to:'JH'}],
  ['JS','Jared Sim','IT','Junior Executive (Dev)','staff',{c:'#7C3AED',to:'JH'}],
  ['RL','Ryan Low','IT','Junior Executive (IT technician)','staff',{c:'#16A34A',to:'JH'}],
  ['NS','Nicole Song','IT','Senior Executive (QA)','staff',{c:'#E11D48',to:'JH'}],
  ['OL','Olivia Lau','IT','Senior Executive (QA)','staff',{c:'#B45309',to:'JH'}],
  ['FY','Faith Yeo','IT','Senior Executive (UI/UX)','staff',{c:'#6366F1',to:'JH'}],
  ['SL','Stella Lum','Design','Asst. Manager (Design)','hod',{hodOf:'Design',c:'#8B5CF6',to:'CY'}],
  ['GC','Gwen Choo','Design','Senior Executive (Design)','staff',{c:'#F43F5E',to:'SL'}],
  ['VL','Vanessa Liew','Design','Senior Executive (Design)','staff',{c:'#0EA5A4',to:'SL'}],
  ['LK','Leon Kam','Data','Senior Executive (Data) · Lead','hod',{hodOf:'Data',c:'#2563EB',to:'CY'}],
  ['LY','Lisa Yong','Data','Senior Executive (Data)','staff',{c:'#DB2777',to:'LK'}],
  ['XS','Xenia Soh','Data','Junior Executive (Data)','staff',{c:'#0D9488',to:'LK'}],
  ['RT','Rachel Toh','Data','Junior Executive (Data)','staff',{c:'#EA580C',to:'LK'}],
  ['LJ','Luke Joseph','Data','Junior Executive (Data)','staff',{c:'#7C3AED',to:'LK'}],
  ['VW','Victor Wan','Marketing','Manager (Marketing)','hod',{hodOf:'Marketing',c:'#0F766E',to:'CY'}],
  ['JT','Jerome Tang','Marketing','Senior Executive (Performance)','staff',{c:'#3B82F6',to:'VW'}],
  ['IA','Irene Ang','Marketing','Senior Executive (Performance)','staff',{c:'#D97706',to:'VW'}],
  ['ET','Emily Tham','Product','Senior Executive (Product)','hod',{hodOf:'Product',c:'#EC4899',to:'CY'}],
  ['BM','Bella Mak','Product','Senior Executive (Product)','staff',{c:'#14B8A6',to:'ET'}],
  ['CH','Calvin Heng','Account','Manager (Finance)','hod',{hodOf:'Account',perms:['finance-approver'],c:'#0F172A',to:'SA'}],
  ['ES','Evelyn Sia','Account','Senior Executive (Finance)','staff',{perms:['account-check'],c:'#059669',to:'CH'}],
  ['KW','Kimberly Woo','Account','Junior Executive (Finance)','staff',{c:'#8B5CF6',to:'ES'}],
  ['LC','Lydia Cheah','HR','Junior Executive (HR)','staff',{perms:['hr-accounts'],c:'#F43F5E',to:'SA'}],
  ['SW','Sandra Wu','CRM','Senior Executive (CRM)','hod',{hodOf:'CRM',c:'#3B82F6',to:'CY'}],
  ['CC','Crystal Cheong','CRM','Senior Executive (CRM)','staff',{c:'#F59E0B',to:'SW'}],
];
const DEMO_PASSWORD = 'demo2026';
const DEPT_ORDER = ['Management','IT','Design','Data','Marketing','Product','Account','HR','CRM'];

// Approval route step kinds: reqHOD (requester's HOD), hod (of dept), director (of dept), user, sysadmin.
// '$to' = target department, '$from' = requester department, '$new' = department in the form (new account).
const CATALOG = [
  { id:'design-request', to:'Design', name:'Design request', icon:'Palette', sla:'1 day',
    fields:[['title','Title','text',1],['vendor','Vendor / client','text',0],['needed','Needed by','date',1],['sizes','Sizes or formats','text',0],['priority','Priority','select',1,['Low','Medium','High']],['brief','Brief','textarea',1]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'hod',dept:'$to',label:'Design HOD',assign:1}], makes:'task' },
  { id:'design-revision', to:'Design', name:'Revision', icon:'RotateCcw', sla:'1 day',
    fields:[['orig','Design to change','select',1,[]],['title','What should change','text',1],['needed','Needed by','date',1],['brief','Details','textarea',1]],
    route:[], makes:'revision' },
  { id:'data-report', to:'Data', name:'Report or data pull', icon:'Database', sla:'1 day',
    fields:[['title','Report name','text',1],['purpose','Purpose','text',1],['range','Date range','text',1],['format','Output','select',1,['Excel','Dashboard','Excel + chart','CSV']],['needed','Needed by','date',1],['brief','Fields needed','textarea',0]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'hod',dept:'$to',label:'Data Lead',assign:1}], makes:'task' },
  { id:'it-bug', to:'IT', name:'Bug report', icon:'Bug', sla:'4 hours',
    fields:[['title','What is broken','text',1],['severity','Severity','select',1,['Low','Medium','High']],['device','Device / app version','text',0],['brief','Steps to repeat','textarea',1]],
    route:[{kind:'hod',dept:'$to',label:'IT Manager',assign:1}], makes:'task' },
  { id:'it-feature', to:'IT', name:'New feature', icon:'Sparkles', sla:'3 days',
    fields:[['title','Feature','text',1],['needed','Wanted by','date',0],['priority','Priority','select',1,['Low','Medium','High']],['brief','Why it is needed','textarea',1]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'hod',dept:'$to',label:'IT Manager',assign:1},{kind:'director',dept:'$to',label:'Director IT (sprint scope)'}], makes:'task' },
  { id:'it-access', to:'IT', name:'Laptop or access', icon:'Laptop', sla:'2 days',
    fields:[['title','What is needed','text',1],['needed','Needed by','date',1],['brief','Details','textarea',0]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'hod',dept:'$to',label:'IT Manager',assign:1}], makes:'task' },
  { id:'acc-expense', to:'Account', name:'Expense / payment', icon:'Receipt', sla:'1 day',
    fields:[['title','Description','text',1],['amount','Amount (RM)','number',1],['method','Payment method','select',1,['Bank transfer','Card reimbursement','Petty cash']],['payee','Pay to','text',1],['company','Company','select',1,['Company A','Company B']],['etype','Expense type','select',1,['Vendor services','Software','Travel','Printing','Equipment','Marketing co-op','Staff welfare']],['invoice','Invoice no.','text',1],['brief','Notes for Account','textarea',0]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'user',user:'ES',label:'Account check'},{kind:'user',user:'CH',label:'Finance Manager',when:'amount>2000'}], makes:'payment' },
  { id:'acc-edit', to:'Account', name:'Edit a sheet entry', icon:'Table', sla:'1 day',
    fields:[['title','Entry reference (e.g. VP-0415)','text',1],['sheet','Sheet','select',1,['Vendor Payments 2026','Petty Cash','Staff Claims','Main Ledger']],['field','Column to change','text',1],['value','New value','text',1],['brief','Reason','textarea',1]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'user',user:'ES',label:'Account check'}], makes:'sheetedit' },
  { id:'hr-newhire', to:'HR', name:'New hire', icon:'UserPlus', sla:'3 days',
    fields:[['title','Role title','text',1],['reason','Reason','select',1,['Replacement','More workload','New role']],['salary','Salary range','text',1],['needed','Start by','date',1],['brief','What the person will do','textarea',1]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'director',dept:'$from',label:'Director'},{kind:'user',user:'LC',label:'HR'}], makes:'hire' },
  { id:'hr-leave', to:'HR', name:'Leave', icon:'Plane', sla:'1 day', ownDeptOk:1,
    fields:[['title','Leave type','select',1,['Annual leave','Medical leave','Emergency leave','Unpaid leave']],['from','From','date',1],['until','Until','date',1],['brief','Note','textarea',0]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'user',user:'LC',label:'HR confirms'}], makes:'leave' },
  { id:'mkt-support', to:'Marketing', name:'Campaign support', icon:'Megaphone', sla:'2 days',
    fields:[['title','What you need','text',1],['needed','Needed by','date',1],['brief','Details','textarea',1]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'hod',dept:'$to',label:'Marketing Manager',assign:1}], makes:'task' },
  { id:'prod-idea', to:'Product', name:'Feature idea or feedback', icon:'Lightbulb', sla:'3 days',
    fields:[['title','Idea','text',1],['brief','Customer problem','textarea',1]],
    route:[{kind:'hod',dept:'$to',label:'Product review',assign:1}], makes:'task' },
  { id:'crm-list', to:'CRM', name:'Customer list or campaign', icon:'HeartHandshake', sla:'2 days',
    fields:[['title','What you need','text',1],['needed','Needed by','date',1],['brief','Segment and purpose','textarea',1]],
    route:[{kind:'reqHOD',label:'Your HOD'},{kind:'hod',dept:'$to',label:'CRM',assign:1}], makes:'task' },
  // internal types (not in Raise Request)
  { id:'hr-account', to:'HR', name:'New login account', icon:'KeyRound', internal:1,
    fields:[], route:[{kind:'hod',dept:'$new',label:'Department HOD confirms role'},{kind:'director',dept:'$new',label:'Director approves'},{kind:'sysadmin',label:'System admin activates'}], makes:'account' },
  { id:'hr-role', to:'HR', name:'Role change', icon:'UserCog', internal:1,
    fields:[], route:[{kind:'hod',dept:'$new',label:'Department HOD'},{kind:'director',dept:'$new',label:'Director'},{kind:'sysadmin',label:'System admin applies'}], makes:'role' },
  { id:'it-sprint', to:'IT', name:'Sprint plan', icon:'Flag', internal:1,
    fields:[], route:[{kind:'director',dept:'$to',label:'Department director'}], makes:'sprint' },
];
const CAT = Object.fromEntries(CATALOG.map(c => [c.id, c]));

const BOARDS = {
  Design:    [['todo','To do','#94A3B8'],['doing','In progress','#3B82F6'],['hold','On hold','#64748B'],['review','Requester review','#8B5CF6'],['done','Done','#10B981']],
  Data:      [['backlog','Backlog','#94A3B8'],['ready','Ready','#0EA5A4'],['doing','In progress','#3B82F6'],['blocked','Blocked','#DC2626'],['review','Review','#8B5CF6'],['done','Done','#10B981']],
  IT:        [['todo','To do','#94A3B8'],['doing','In development','#3B82F6'],['code','Code review','#8B5CF6'],['qa','QA testing','#14A79E'],['review','Requester check','#D97706'],['done','Done','#10B981']],
  Marketing: [['todo','To do','#94A3B8'],['doing','In progress','#3B82F6'],['waiting','Waiting on others','#D97706'],['review','Review','#8B5CF6'],['done','Done','#10B981']],
  Product:   [['idea','Ideas','#94A3B8'],['todo','Planned','#6366F1'],['doing','In progress','#3B82F6'],['withit','With IT','#0EA5A4'],['review','Review','#8B5CF6'],['done','Launched','#10B981']],
  Account:   [['todo','To do','#94A3B8'],['doing','In progress','#3B82F6'],['review','Review','#8B5CF6'],['done','Done','#10B981']],
  HR:        [['todo','To do','#94A3B8'],['doing','In progress','#3B82F6'],['review','Review','#8B5CF6'],['done','Done','#10B981']],
  CRM:       [['todo','To do','#94A3B8'],['doing','In progress','#3B82F6'],['review','Review','#8B5CF6'],['done','Done','#10B981']],
};
const FIRST_ACTIVE = { Design:'todo', Data:'ready', IT:'todo', Marketing:'todo', Product:'todo', Account:'todo', HR:'todo', CRM:'todo' };
const VENDORS = [['Morning Bakery','MB','#F59E0B','F&B','Ms. Wendy Lim','JT','2026-12-31'],['Petal Skincare','PS','#EC4899','Beauty','Ms. Amanda Chong','IA','2026-12-31'],['Volt Gadgets','VG','#3B82F6','Electronics','Mr. Faizal Hamid','JT','2026-12-31'],['Brew Corner','BC','#92400E','F&B','Mr. Kenneth Ng','IA','+40'],['Bay Holidays','BH','#0EA5A4','Travel','Ms. Nurul Huda','VW','+55'],['Herbal Plus Pharmacy','HP','#16A34A','Health','Mr. Edwin Goh','IA','2026-12-31'],['Peak Gym','PG','#6366F1','Fitness','Ms. Priya Nair','JT','2026-12-31']];
const COVERS = ['#FDE68A,#F97316','#C4B5FD,#7C3AED','#A5F3FC,#0891B2','#FBCFE8,#DB2777','#BBF7D0,#16A34A','#E2E8F0,#475569'];
const LABEL_COLORS = ['#DC2626','#F59E0B','#16A34A','#0EA5A4','#3B82F6','#8B5CF6','#EC4899','#64748B'];
const GL = { 'Vendor services':'6105 · Marketing services','Software':'6320 · Software subscriptions','Travel':'6410 · Travel','Printing':'6120 · Printing','Equipment':'1520 · Office equipment','Marketing co-op':'6110 · Co-op advertising','Staff welfare':'6510 · Staff welfare' };
