import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

type FieldType = 'text' | 'email' | 'number' | 'date' | 'select' | 'textarea';
interface FieldDef { key: string; label: string; type?: FieldType; required?: boolean; options?: string[]; placeholder?: string; }
interface ModuleDef { name: string; group: string; icon: string; description: string; fields: FieldDef[]; }
interface RowData { id: number; [key: string]: any; }
interface LearningCourse { id:number; title:string; category:string; level:string; duration:string; description:string; videoUrl:string; lessons:string[]; } 
interface QuizQuestion { question:string; options:string[]; answer:number; }

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  constructor(private sanitizer: DomSanitizer) {}
  get selectedVideoUrl(): SafeResourceUrl { return this.sanitizer.bypassSecurityTrustResourceUrl(this.selectedCourse?.videoUrl || 'about:blank'); }
  activeModule = 'Dashboard';
  searchTerm = '';
  toast = '';
  editingId: number | null = null;
  formData: Record<string, any> = {};
  records: Record<string, RowData[]> = {};
  showForm = false;
  mobileNavOpen = false;
  learningCourses: LearningCourse[] = [
    {id:1,title:'Java Programming Essentials',category:'Software Development',level:'Beginner',duration:'45 min',description:'Learn Java fundamentals, variables, loops and object-oriented programming.',videoUrl:'https://www.youtube-nocookie.com/embed/eIrMbAQSU34',lessons:['Introduction to Java','Variables and data types','Control flow and loops','Object-oriented programming']},
    {id:2,title:'Spring Boot REST APIs',category:'Software Development',level:'Intermediate',duration:'55 min',description:'Understand REST controllers, request mappings and service layers.',videoUrl:'https://www.youtube-nocookie.com/embed/9SGDpanrc8U',lessons:['Spring Boot overview','Building REST endpoints','Service and repository layers','Testing APIs']},
    {id:3,title:'SQL & PostgreSQL Basics',category:'Data & Analytics',level:'Beginner',duration:'35 min',description:'Practice tables, queries, filtering and joins using SQL.',videoUrl:'https://www.youtube-nocookie.com/embed/7S_tz1z_5bA',lessons:['Relational database basics','SELECT and filtering','Joins','Grouping and aggregation']}
  ];
  selectedCourse: LearningCourse | null = null;
  selectedLesson = 0;
  quizStarted = false;
  quizSubmitted = false;
  quizAnswers: number[] = [];
  quizScore = 0;
  passedCourseIds: number[] = [];
  enrolledCourseIds: number[] = [];
  readonly passMark = 70;
  private readonly quizQuestionBank: Record<number, QuizQuestion[]> = {
    1: [
      {question:'Which keyword is used to declare a class in Java?',options:['function','class','define','struct'],answer:1},
      {question:'Which method is the usual entry point of a Java application?',options:['start()','run()','main()','init()'],answer:2},
      {question:'Which data type stores a whole number?',options:['int','boolean','char','String'],answer:0},
      {question:'Which OOP concept bundles data and methods together?',options:['Looping','Encapsulation','Compilation','Casting'],answer:1},
      {question:'Which operator compares two primitive values for equality?',options:['=','!=','==','&&'],answer:2}
    ],
    2: [
      {question:'Which annotation is commonly used to create a REST controller?',options:['@Entity','@RestController','@Table','@Bean'],answer:1},
      {question:'Which HTTP method is normally used to retrieve a resource?',options:['POST','GET','DELETE','PATCH'],answer:1},
      {question:'Which annotation maps a method to HTTP GET requests?',options:['@GetMapping','@PostBody','@Autowired','@Service'],answer:0},
      {question:'Which annotation binds a request body to a Java method parameter?',options:['@PathVariable','@RequestParam','@RequestBody','@Component'],answer:2},
      {question:'What is dependency injection used for?',options:['To delete tables','To provide required objects to a class','To style web pages','To compile SQL'],answer:1}
    ],
    3: [
      {question:'Which SQL statement is used to read data from a table?',options:['GET','SELECT','OPEN','FETCH TABLE'],answer:1},
      {question:'Which clause filters rows before grouping?',options:['ORDER BY','GROUP BY','WHERE','HAVING'],answer:2},
      {question:'Which JOIN returns rows with matching values in both tables?',options:['INNER JOIN','CROSS JOIN','FULL OUTER JOIN','LEFT JOIN'],answer:0},
      {question:'Which clause sorts query results?',options:['GROUP BY','ORDER BY','WHERE','VALUES'],answer:1},
      {question:'What is the main purpose of a primary key?',options:['Allow duplicate rows','Store images','Uniquely identify each row','Sort every query'],answer:2}
    ]
  };
  get quizQuestions(): QuizQuestion[] {
    return this.quizQuestionBank[this.selectedCourse?.id ?? 1] ?? [];
  }

  readonly groups = ['Overview', 'Milestone 1 · People & Skills', 'Milestone 2 · Learning', 'Milestone 3 · Career', 'Milestone 4 · Training & Analytics'];
  readonly modules: ModuleDef[] = [
    { name:'Dashboard', group:'Overview', icon:'⌂', description:'Enterprise learning and workforce overview', fields:[] },
    { name:'Employee Management', group:'Milestone 1 · People & Skills', icon:'♙', description:'Employee directory, profiles, roles and departments', fields:[
      {key:'employeeCode',label:'Employee ID',required:true},{key:'name',label:'Full name',required:true},{key:'email',label:'Email',type:'email',required:true},{key:'department',label:'Department',required:true},{key:'jobRole',label:'Job role'},{key:'manager',label:'Reporting manager'},{key:'location',label:'Location'},{key:'joiningDate',label:'Joining date',type:'date'},{key:'employmentStatus',label:'Status',type:'select',options:['Active','On Leave','Inactive']}
    ]},
    { name:'Skill Catalogue', group:'Milestone 1 · People & Skills', icon:'✦', description:'Create and maintain organizational skills', fields:[
      {key:'name',label:'Skill name',required:true},{key:'category',label:'Category',type:'select',required:true,options:['Technical','Soft Skills','Domain','Leadership','Tools']},{key:'description',label:'Description',type:'textarea'},{key:'status',label:'Status',type:'select',options:['Active','Inactive']}
    ]},
    { name:'Employee Skills', group:'Milestone 1 · People & Skills', icon:'▦', description:'Map employee skills and proficiency levels', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'skill',label:'Skill',required:true},{key:'proficiency',label:'Proficiency',type:'select',required:true,options:['Beginner','Intermediate','Advanced','Expert']},{key:'yearsExperience',label:'Years of experience',type:'number'},{key:'verifiedBy',label:'Verified by'},{key:'lastUpdated',label:'Last assessed',type:'date'}
    ]},
    { name:'Skill Assessments', group:'Milestone 1 · People & Skills', icon:'✓', description:'Assess employee competencies and record scores', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'skill',label:'Skill',required:true},{key:'assessmentType',label:'Assessment type',type:'select',options:['Technical Test','Interview','Manager Review','Self Assessment']},{key:'score',label:'Score (0–100)',type:'number',required:true},{key:'assessor',label:'Assessor',required:true},{key:'assessmentDate',label:'Assessment date',type:'date'},{key:'result',label:'Result',type:'select',options:['Passed','Needs Improvement','Pending']}
    ]},
    { name:'Competency Framework', group:'Milestone 1 · People & Skills', icon:'◎', description:'Define role-based competencies and expected proficiency', fields:[
      {key:'framework',label:'Framework name',required:true},{key:'jobRole',label:'Job role',required:true},{key:'competency',label:'Competency',required:true},{key:'requiredLevel',label:'Required level',type:'select',options:['Beginner','Intermediate','Advanced','Expert']},{key:'description',label:'Description',type:'textarea'}
    ]},
    { name:'Certifications', group:'Milestone 1 · People & Skills', icon:'▤', description:'Track employee certificates, issue dates and renewals', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'certification',label:'Certification name',required:true},{key:'provider',label:'Issuing organization'},{key:'issueDate',label:'Issue date',type:'date'},{key:'expiryDate',label:'Expiry date',type:'date'},{key:'credentialId',label:'Credential ID'},{key:'status',label:'Status',type:'select',options:['Valid','Renewal Due','Expired']}
    ]},
    { name:'Course Management', group:'Milestone 2 · Learning', icon:'▣', description:'Create, update and manage the enterprise course catalogue', fields:[
      {key:'title',label:'Course title',required:true},{key:'category',label:'Category',required:true,type:'select',options:['Software Development','Data & Analytics','Cloud','Cybersecurity','Leadership','Communication','Business']},{key:'description',label:'Description',type:'textarea'},{key:'durationHours',label:'Duration (hours)',type:'number',required:true},{key:'level',label:'Difficulty',type:'select',required:true,options:['Beginner','Intermediate','Advanced']},{key:'instructor',label:'Instructor'},{key:'courseType',label:'Course type',type:'select',options:['Self-paced','Instructor-led','Blended']},{key:'capacity',label:'Capacity',type:'number'},{key:'courseUrl',label:'Course / content URL'},{key:'status',label:'Status',type:'select',options:['Active','Draft','Archived']}
    ]},
    { name:'Enrollment Tracking', group:'Milestone 2 · Learning', icon:'⇥', description:'Enroll employees and monitor course registrations', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'course',label:'Course title / ID',required:true},{key:'enrollmentDate',label:'Enrollment date',type:'date'},{key:'dueDate',label:'Due date',type:'date'},{key:'status',label:'Enrollment status',type:'select',options:['Enrolled','In Progress','Completed','Withdrawn']},{key:'progress',label:'Progress (%)',type:'number'}
    ]},
    { name:'Learning Paths', group:'Milestone 2 · Learning', icon:'⌁', description:'Build structured learning journeys with ordered courses', fields:[
      {key:'pathName',label:'Learning path name',required:true},{key:'targetRole',label:'Target role'},{key:'description',label:'Description',type:'textarea'},{key:'courseSequence',label:'Courses (in order)',type:'textarea',placeholder:'Enter course names, one per line'},{key:'estimatedHours',label:'Estimated hours',type:'number'},{key:'status',label:'Status',type:'select',options:['Active','Draft','Retired']}
    ]},
    { name:'Course Completion', group:'Milestone 2 · Learning', icon:'☑', description:'Record course progress, outcomes and completion evidence', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'course',label:'Course title / ID',required:true},{key:'progress',label:'Progress (%)',type:'number'},{key:'score',label:'Assessment score',type:'number'},{key:'completionDate',label:'Completion date',type:'date'},{key:'completionStatus',label:'Status',type:'select',options:['Not Started','In Progress','Completed','Failed']}
    ]},
    { name:'Learning Content', group:'Milestone 2 · Learning', icon:'▧', description:'Organize learning resources, documents, videos and links', fields:[
      {key:'contentTitle',label:'Content title',required:true},{key:'course',label:'Related course'},{key:'contentType',label:'Content type',type:'select',options:['Document','Video','Presentation','Link','Quiz','Other']},{key:'contentUrl',label:'Content URL'},{key:'description',label:'Description',type:'textarea'},{key:'visibility',label:'Visibility',type:'select',options:['All Employees','Assigned Learners','Managers','Administrators']}
    ]},
    { name:'Career Plans', group:'Milestone 3 · Career', icon:'↗', description:'Create employee career goals, aspirations and development plans', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'currentRole',label:'Current role'},{key:'targetRole',label:'Target role',required:true},{key:'targetDate',label:'Target date',type:'date'},{key:'careerGoal',label:'Career goal',type:'textarea'},{key:'status',label:'Status',type:'select',options:['Draft','In Progress','Achieved','On Hold']}
    ]},
    { name:'Skill Gap Analysis', group:'Milestone 3 · Career', icon:'⌖', description:'Compare current skills against target role requirements', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'targetRole',label:'Target role',required:true},{key:'requiredSkills',label:'Required skills',type:'textarea'},{key:'existingSkills',label:'Current skills',type:'textarea'},{key:'gapSummary',label:'Identified gaps',type:'textarea'},{key:'priority',label:'Priority',type:'select',options:['Low','Medium','High','Critical']}
    ]},
    { name:'Internal Job Opportunities', group:'Milestone 3 · Career', icon:'⌑', description:'Publish internal vacancies and track employee applications', fields:[
      {key:'jobTitle',label:'Job title',required:true},{key:'department',label:'Department'},{key:'location',label:'Location'},{key:'requiredSkills',label:'Required skills',type:'textarea'},{key:'description',label:'Job description',type:'textarea'},{key:'closingDate',label:'Closing date',type:'date'},{key:'status',label:'Status',type:'select',options:['Open','Closed','Draft']}
    ]},
    { name:'Job Applications', group:'Milestone 3 · Career', icon:'▱', description:'Review internal applications and hiring progress', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'jobTitle',label:'Applied job',required:true},{key:'applicationDate',label:'Application date',type:'date'},{key:'reviewer',label:'Reviewer'},{key:'status',label:'Application status',type:'select',options:['Submitted','Under Review','Interview','Selected','Rejected','Withdrawn']},{key:'notes',label:'Review notes',type:'textarea'}
    ]},
    { name:'Promotion & Succession', group:'Milestone 3 · Career', icon:'★', description:'Track promotion readiness and succession candidates', fields:[
      {key:'employee',label:'Employee name / ID',required:true},{key:'currentRole',label:'Current role'},{key:'proposedRole',label:'Proposed role'},{key:'readiness',label:'Readiness',type:'select',options:['Ready Now','Ready in 1 Year','Ready in 2 Years','Not Ready']},{key:'reviewDate',label:'Review date',type:'date'},{key:'comments',label:'Comments',type:'textarea'}
    ]},
    { name:'Training Administration', group:'Milestone 4 · Training & Analytics', icon:'▥', description:'Plan training sessions, trainers, batches and attendance', fields:[
      {key:'trainingTitle',label:'Training title',required:true},{key:'trainer',label:'Trainer'},{key:'trainingMode',label:'Mode',type:'select',options:['Classroom','Virtual','Hybrid']},{key:'startDate',label:'Start date',type:'date'},{key:'endDate',label:'End date',type:'date'},{key:'capacity',label:'Capacity',type:'number'},{key:'location',label:'Location / meeting link'},{key:'status',label:'Status',type:'select',options:['Planned','Ongoing','Completed','Cancelled']}
    ]},
    { name:'Training Attendance', group:'Milestone 4 · Training & Analytics', icon:'◷', description:'Capture learner attendance and participation', fields:[
      {key:'trainingTitle',label:'Training / batch',required:true},{key:'employee',label:'Employee name / ID',required:true},{key:'sessionDate',label:'Session date',type:'date'},{key:'attendance',label:'Attendance',type:'select',options:['Present','Absent','Late','Excused']},{key:'remarks',label:'Remarks',type:'textarea'}
    ]},
    { name:'Workforce Development', group:'Milestone 4 · Training & Analytics', icon:'♧', description:'Manage workforce development initiatives and outcomes', fields:[
      {key:'initiative',label:'Initiative name',required:true},{key:'department',label:'Department'},{key:'owner',label:'Program owner'},{key:'startDate',label:'Start date',type:'date'},{key:'endDate',label:'End date',type:'date'},{key:'objective',label:'Objective',type:'textarea'},{key:'status',label:'Status',type:'select',options:['Planned','Active','Completed','On Hold']}
    ]},
    { name:'Learning Analytics', group:'Milestone 4 · Training & Analytics', icon:'▤', description:'Review learning participation, completion and assessment outcomes', fields:[
      {key:'reportName',label:'Report name',required:true},{key:'period',label:'Reporting period'},{key:'department',label:'Department'},{key:'metric',label:'Metric',type:'select',options:['Enrollments','Completion Rate','Assessment Score','Training Hours','Certification Renewals']},{key:'value',label:'Value'},{key:'notes',label:'Notes',type:'textarea'}
    ]},
    { name:'Reports & Exports', group:'Milestone 4 · Training & Analytics', icon:'⇩', description:'Prepare operational reports and export module records', fields:[
      {key:'reportTitle',label:'Report title',required:true},{key:'reportType',label:'Report type',type:'select',options:['Employee Skills','Course Enrollments','Course Completion','Certifications','Training Attendance','Career Development']},{key:'dateFrom',label:'From date',type:'date'},{key:'dateTo',label:'To date',type:'date'},{key:'owner',label:'Prepared by'}
    ]}
  ];

  get skillCategoryData(): {name:string;count:number;color:string}[] {
    const colors = ['#5966dc','#28a879','#e6a15b','#8c70ce','#4c9bc4'];
    const rows = this.records['Skill Catalogue'] ?? [];
    const categories = ['Technical','Soft Skills','Domain','Leadership','Tools'];
    const data = categories.map((name,i) => ({name,count:rows.filter(r => String(r['category'] ?? '') === name).length,color:colors[i]})).filter(x => x.count > 0);
    return data.length ? data : [{name:'Technical',count:2,color:colors[0]},{name:'Soft Skills',count:1,color:colors[1]},{name:'Tools',count:1,color:colors[2]}];
  }
  get skillPieStyle(): string { return this.pieGradient(this.skillCategoryData.map(x=>({value:x.count,color:x.color}))); }
  get certificationHealthData(): {name:string;count:number;color:string}[] {
    const rows = this.records['Certifications'] ?? [];
    const now = new Date(); now.setHours(0,0,0,0);
    let active=0, expiring=0, expired=0;
    for (const row of rows) {
      const expiry = row['expiryDate'] ? new Date(row['expiryDate']+'T00:00:00') : null;
      if (row['status'] === 'Expired' || (expiry && expiry < now)) expired++;
      else if (row['status'] === 'Renewal Due' || (expiry && (expiry.getTime()-now.getTime()) <= 30*86400000)) expiring++;
      else active++;
    }
    if (rows.length === 0) return [{name:'Active',count:3,color:'#28a879'},{name:'Expiring',count:1,color:'#e6a15b'},{name:'Expired',count:1,color:'#df6b78'}];
    return [{name:'Active',count:active,color:'#28a879'},{name:'Expiring',count:expiring,color:'#e6a15b'},{name:'Expired',count:expired,color:'#df6b78'}];
  }
  get certificationPieStyle(): string { return this.pieGradient(this.certificationHealthData.map(x=>({value:x.count,color:x.color}))); }
  pieGradient(parts:{value:number;color:string}[]): string {
    const total=parts.reduce((s,p)=>s+p.value,0);
    if (!total) return 'conic-gradient(#e9ebf2 0deg 360deg)';
    let angle=0; const stops=parts.map(p=>{const start=angle;angle+=p.value/total*360;return `${p.color} ${start}deg ${angle}deg`;});
    return `conic-gradient(${stops.join(',')})`;
  }
  enrollCourse(course: LearningCourse): void {
    if (!this.enrolledCourseIds.includes(course.id)) { this.enrolledCourseIds.push(course.id); this.saveLearning(); }
    this.openCourse(course); this.notify('You are enrolled in '+course.title+'.');
  }
  openCourse(course: LearningCourse): void { this.selectedCourse=course; this.selectedLesson=0; this.quizStarted=false; this.quizSubmitted=false; this.quizAnswers=[]; }
  closeCourse(): void { this.selectedCourse=null; this.quizStarted=false; this.quizSubmitted=false; }
  nextLesson(): void { if (this.selectedCourse && this.selectedLesson < this.selectedCourse.lessons.length-1) this.selectedLesson++; }
  previousLesson(): void { if (this.selectedLesson>0) this.selectedLesson--; }
  startQuiz(): void { this.quizStarted=true; this.quizSubmitted=false; this.quizAnswers=[]; }
  submitQuiz(): void {
    if (this.quizAnswers.length !== this.quizQuestions.length || this.quizAnswers.some(a=>a === undefined || a < 0)) { this.notify('Please answer all quiz questions.'); return; }
    let correct=0; this.quizQuestions.forEach((q,i)=>{if(this.quizAnswers[i]===q.answer) correct++;});
    this.quizScore=Math.round(correct/this.quizQuestions.length*100); this.quizSubmitted=true;
    if (this.quizScore>=this.passMark && this.selectedCourse && !this.passedCourseIds.includes(this.selectedCourse.id)) this.passedCourseIds.push(this.selectedCourse.id);
    this.saveLearning();
  }
  saveLearning(): void {
    localStorage.setItem('skillsphere_learning_demo',JSON.stringify({enrolled:this.enrolledCourseIds,passed:this.passedCourseIds}));
  }
  loadLearning(): void {
    try { const data=JSON.parse(localStorage.getItem('skillsphere_learning_demo')||'{}');this.enrolledCourseIds=data.enrolled||[];this.passedCourseIds=data.passed||[]; }
    catch { this.enrolledCourseIds=[];this.passedCourseIds=[]; }
  }
  downloadCertificate(): void {
    if (!this.selectedCourse || !this.passedCourseIds.includes(this.selectedCourse.id)) return;
    const learner='Administrator';
    const w=window.open('','_blank','width=900,height=650');
    if(!w){this.notify('Please allow pop-ups to print your certificate.');return;}
    w.document.write(`<!doctype html><html><head><title>SkillSphere Certificate</title><style>body{font-family:Georgia,serif;background:#f4f5fb;padding:35px}.certificate{max-width:760px;margin:20px auto;padding:65px 45px;text-align:center;background:white;border:12px double #5966dc;color:#26314d}.brand{font: bold 16px Arial;letter-spacing:4px;color:#5966dc}.name{font-size:38px;color:#5966dc;margin:22px}.course{font-size:25px;margin:20px}.muted{font:14px Arial;color:#69748a}.line{width:220px;border-top:1px solid #9aa1b0;margin:45px auto 8px}</style></head><body><div class="certificate"><div class="brand">SKILLSPHERE NEXUS</div><h1>CERTIFICATE OF COMPLETION</h1><p class="muted">This is to certify that</p><div class="name">${learner}</div><p class="muted">has successfully completed the learning course</p><div class="course">${this.selectedCourse.title}</div><p class="muted">Assessment score: ${this.quizScore}% · Issued: ${new Date().toLocaleDateString()}</p><div class="line"></div><p class="muted">Learning & Development Team</p></div><script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }
  ngOnInit(): void {
    this.loadAll();
    this.seedDemoIfEmpty();
    this.loadLearning();
  }

  get current(): ModuleDef { return this.modules.find(m => m.name === this.activeModule) ?? this.modules[0]; }
  get currentRows(): RowData[] {
    const rows = this.records[this.activeModule] ?? [];
    if (!this.searchTerm.trim()) return rows;
    const q = this.searchTerm.toLowerCase();
    return rows.filter(row => Object.values(row).some(v => String(v ?? '').toLowerCase().includes(q)));
  }
  get totalRecords(): number { return Object.values(this.records).reduce((sum, rows) => sum + rows.length, 0); }
  get employeesCount(): number { return (this.records['Employee Management'] ?? []).length; }
  get coursesCount(): number { return (this.records['Course Management'] ?? []).length; }
  get enrollmentsCount(): number { return (this.records['Enrollment Tracking'] ?? []).length; }
  get completionCount(): number { return (this.records['Course Completion'] ?? []).filter(r => r['completionStatus'] === 'Completed').length; }
  get completionRate(): number {
    const rows = this.records['Course Completion'] ?? [];
    return rows.length ? Math.round(this.completionCount / rows.length * 100) : 0;
  }
  get groupModules(): {group:string; items:ModuleDef[]}[] {
    return this.groups.slice(1).map(group => ({group, items:this.modules.filter(m => m.group === group)}));
  }

  selectModule(name: string): void {
    this.activeModule = name; this.searchTerm = ''; this.showForm = false; this.editingId = null; this.formData = {}; this.mobileNavOpen = false;
  }
  loadAll(): void {
    try { this.records = JSON.parse(localStorage.getItem('skillsphere_frontend_demo') || '{}'); }
    catch { this.records = {}; }
    for (const m of this.modules) if (!this.records[m.name]) this.records[m.name] = [];
  }
  saveAll(): void { localStorage.setItem('skillsphere_frontend_demo', JSON.stringify(this.records)); }
  seedDemoIfEmpty(): void {
    if (this.totalRecords > 0) return;
    this.records['Employee Management'] = [
      {id:1,employeeCode:'EMP-1001',name:'Arun Kumar',email:'arun@company.com',department:'Engineering',jobRole:'Software Developer',manager:'Priya S',location:'Chennai',employmentStatus:'Active'},
      {id:2,employeeCode:'EMP-1002',name:'Meena R',email:'meena@company.com',department:'Data & Analytics',jobRole:'Data Analyst',manager:'Karthik M',location:'Bengaluru',employmentStatus:'Active'},
      {id:3,employeeCode:'EMP-1003',name:'Rahul S',email:'rahul@company.com',department:'Human Resources',jobRole:'HR Associate',manager:'Divya K',location:'Chennai',employmentStatus:'Active'}
    ];
    this.records['Course Management'] = [
      {id:1,title:'Java Full Stack Development',category:'Software Development',description:'Java, Spring Boot, Angular and PostgreSQL',durationHours:40,level:'Beginner',instructor:'Training Team',courseType:'Blended',capacity:50,status:'Active'},
      {id:2,title:'Cloud Fundamentals',category:'Cloud',description:'Core cloud concepts and deployment',durationHours:16,level:'Beginner',instructor:'Cloud Academy',courseType:'Self-paced',capacity:100,status:'Active'}
    ];
    this.records['Enrollment Tracking'] = [
      {id:1,employee:'Arun Kumar',course:'Java Full Stack Development',enrollmentDate:'2026-10-20',dueDate:'2026-12-01',status:'In Progress',progress:45},
      {id:2,employee:'Meena R',course:'Cloud Fundamentals',enrollmentDate:'2026-10-22',dueDate:'2026-11-30',status:'Enrolled',progress:0}
    ];
    this.records['Course Completion'] = [
      {id:1,employee:'Rahul S',course:'Cloud Fundamentals',progress:100,score:88,completionDate:'2026-10-30',completionStatus:'Completed'}
    ];
    this.records['Certifications'] = [
      {id:1,employee:'Arun Kumar',certification:'Java Foundations',provider:'SkillSphere Academy',issueDate:'2026-08-01',expiryDate:'2027-08-01',status:'Valid'},
      {id:2,employee:'Meena R',certification:'Cloud Essentials',provider:'SkillSphere Academy',issueDate:'2025-12-01',expiryDate:'2026-12-01',status:'Renewal Due'},
      {id:3,employee:'Rahul S',certification:'SQL Basics',provider:'SkillSphere Academy',issueDate:'2024-01-01',expiryDate:'2025-01-01',status:'Expired'}
    ];
    this.records['Skill Catalogue'] = [
      {id:1,name:'Java',category:'Technical',description:'Java programming',status:'Active'},
      {id:2,name:'Communication',category:'Soft Skills',description:'Professional communication',status:'Active'}
    ];
    this.saveAll();
  }
  openCreate(): void { this.editingId = null; this.formData = {}; this.showForm = true; }
  openEdit(row: RowData): void { this.editingId = row.id; this.formData = {...row}; this.showForm = true; }
  cancelForm(): void { this.showForm = false; this.editingId = null; this.formData = {}; }
  saveRecord(): void {
    const missing = this.current.fields.find(f => f.required && !String(this.formData[f.key] ?? '').trim());
    if (missing) { this.notify(`${missing.label} is required.`); return; }
    const rows = this.records[this.activeModule] ?? [];
    if (this.editingId !== null) {
      const index = rows.findIndex(r => r.id === this.editingId);
      if (index >= 0) rows[index] = {...this.formData, id:this.editingId};
      this.notify(`${this.activeModule} record updated.`);
    } else {
      const id = rows.reduce((max,r) => Math.max(max, Number(r.id) || 0), 0) + 1;
      rows.unshift({...this.formData, id});
      this.notify(`${this.activeModule} record added.`);
    }
    this.records[this.activeModule] = rows; this.saveAll(); this.cancelForm();
  }
  deleteRecord(row: RowData): void {
    if (!confirm(`Delete this ${this.activeModule} record?`)) return;
    this.records[this.activeModule] = (this.records[this.activeModule] ?? []).filter(r => r.id !== row.id);
    this.saveAll(); this.notify('Record deleted.');
  }
  notify(message: string): void { this.toast = message; window.setTimeout(() => { if (this.toast === message) this.toast = ''; }, 2800); }
  valueFor(row: RowData, field: FieldDef): string { return String(row[field.key] ?? '—'); }
  exportCsv(): void {
    const rows = this.currentRows; if (!rows.length) { this.notify('There are no records to export.'); return; }
    const fields = this.current.fields;
    const csv = [fields.map(f => this.csvCell(f.label)).join(','), ...rows.map(r => fields.map(f => this.csvCell(r[f.key] ?? '')).join(','))].join('\r\n');
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${this.activeModule.toLowerCase().replaceAll(' ','-')}.csv`; a.click(); URL.revokeObjectURL(url);
    this.notify('CSV export downloaded.');
  }
  private csvCell(value: any): string { return `"${String(value ?? '').replaceAll('"','""')}"`; }
  trackByName(_: number, item: ModuleDef): string { return item.name; }
}
