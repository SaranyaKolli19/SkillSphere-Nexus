import { Component, OnInit } from '@angular/core';
import { jsPDF } from 'jspdf';

interface FieldDef {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}

interface ModuleDef {
  name: string;
  icon: string;
  slug: string;
  fields: FieldDef[];
  description: string;
}

interface RecordDisplayField {
  key: string;
  label: string;
  value: string;
  wide: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  readonly api: string = 'http://localhost:8080/api';

  activeModule = 'Dashboard';

  employees: any[] = [];
  skills: any[] = [];
  assessments: any[] = [];
  certifications: any[] = [];
  records: any[] = [];

  message = '';
  loading = false;
  apiError = '';

  modules: ModuleDef[] = [
    {
      name: 'Dashboard',
      icon: '◫',
      slug: 'dashboard',
      description: 'Live platform overview',
      fields: []
    },
    {
      name: 'Employee Management',
      icon: '♙',
      slug: 'employees',
      description: 'Create and manage employee profiles.',
      fields: [
        { name: 'name', label: 'Full name', required: true, placeholder: 'Enter full name' },
        { name: 'email', label: 'Email address', type: 'email', required: true, placeholder: 'name@company.com' },
        { name: 'department', label: 'Department', required: true, placeholder: 'Engineering' },
        { name: 'jobRole', label: 'Job role', placeholder: 'Software Developer' },
        { name: 'primarySkill', label: 'Primary skill', placeholder: 'Java' },
        { name: 'experienceYears', label: 'Experience (years)', type: 'number', placeholder: '0' }
      ]
    },
    {
      name: 'Skill Management',
      icon: '✦',
      slug: 'skills',
      description: 'Maintain the skill catalogue and proficiency details.',
      fields: [
        { name: 'name', label: 'Skill name', required: true, placeholder: 'Java' },
        { name: 'category', label: 'Category', required: true, placeholder: 'Programming' },
        { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Describe the skill' }
      ]
    },
    {
      name: 'Assessments',
      icon: '✓',
      slug: 'assessments',
      description: 'Record an employee assessment score. A certificate is generated automatically for a score of 70 or above.',
      fields: [
        { name: 'employeeId', label: 'Employee ID', type: 'number', required: true, placeholder: 'ID from employee directory' },
        { name: 'skillId', label: 'Skill ID (optional)', type: 'number', placeholder: 'ID from skills catalogue' },
        { name: 'score', label: 'Score (0–100)', type: 'number', required: true, placeholder: '85' },
        { name: 'assessor', label: 'Assessor', required: true, placeholder: 'HR / Trainer' }
      ]
    },
    {
      name: 'Certifications',
      icon: '▤',
      slug: 'certifications',
      description: 'Certificates are automatically recorded when an assessment score is at least 70.',
      fields: []
    },
    {
      name: 'Career Development',
      icon: '◎',
      slug: 'career-development',
      description: 'Track career goals, target roles and development actions.',
      fields: [
        { name: 'employeeName', label: 'Employee name or ID', required: true, placeholder: 'Employee name / ID' },
        { name: 'careerGoal', label: 'Career goal', required: true, placeholder: 'Become a Senior Developer' },
        { name: 'targetRole', label: 'Target role', required: true, placeholder: 'Senior Developer' },
        { name: 'targetDate', label: 'Target date', type: 'date' },
        { name: 'requiredSkills', label: 'Required skills', type: 'textarea', placeholder: 'Spring Boot, Angular' },
        { name: 'progress', label: 'Progress (%)', type: 'number', placeholder: '0' },
        { name: 'managerComments', label: 'Manager comments', type: 'textarea' }
      ]
    },
    {
      name: 'Training Administration',
      icon: '▣',
      slug: 'training-administration',
      description: 'Create and track training courses and sessions.',
      fields: [
        { name: 'courseTitle', label: 'Course title', required: true, placeholder: 'Spring Boot Fundamentals' },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'instructor', label: 'Instructor', required: true, placeholder: 'Trainer name' },
        { name: 'trainingMode', label: 'Training mode', required: true, placeholder: 'Online / Classroom' },
        { name: 'startDate', label: 'Start date', type: 'date' },
        { name: 'endDate', label: 'End date', type: 'date' },
        { name: 'capacity', label: 'Capacity', type: 'number' },
        { name: 'status', label: 'Status', placeholder: 'Planned' }
      ]
    },
    {
      name: 'Competency Framework',
      icon: '◈',
      slug: 'competency-framework',
      description: 'Define required competencies and evaluate skill gaps.',
      fields: [
        { name: 'frameworkName', label: 'Framework name', required: true, placeholder: 'Java Developer Framework' },
        { name: 'jobRole', label: 'Job role', required: true, placeholder: 'Java Developer' },
        { name: 'competency', label: 'Competency', required: true, placeholder: 'Problem solving' },
        { name: 'requiredLevel', label: 'Required level', required: true, placeholder: 'Advanced' },
        { name: 'actualLevel', label: 'Actual level', placeholder: 'Intermediate' },
        { name: 'reviewer', label: 'Reviewer' },
        { name: 'reviewDate', label: 'Review date', type: 'date' }
      ]
    },
    {
      name: 'Internal Job Opportunities',
      icon: '⌕',
      slug: 'internal-job-opportunities',
      description: 'Publish internal vacancies and track applications.',
      fields: [
        { name: 'jobTitle', label: 'Job title', required: true, placeholder: 'Backend Developer' },
        { name: 'department', label: 'Department', required: true, placeholder: 'Engineering' },
        { name: 'location', label: 'Location', placeholder: 'Chennai' },
        { name: 'description', label: 'Job description', type: 'textarea', required: true },
        { name: 'requiredSkills', label: 'Required skills', type: 'textarea' },
        { name: 'experienceRequired', label: 'Experience required', type: 'number' },
        { name: 'closingDate', label: 'Closing date', type: 'date' },
        { name: 'status', label: 'Status', placeholder: 'Open' }
      ]
    },
    {
      name: 'Learning Analytics',
      icon: '▥',
      slug: 'learning-analytics',
      description: 'Save report requests and view the live totals above.',
      fields: [
        { name: 'reportName', label: 'Report name', required: true, placeholder: 'Quarterly learning summary' },
        { name: 'department', label: 'Department filter', placeholder: 'All departments' },
        { name: 'startDate', label: 'Start date', type: 'date' },
        { name: 'endDate', label: 'End date', type: 'date' },
        { name: 'notes', label: 'Notes', type: 'textarea' }
      ]
    },
    {
      name: 'Workforce Development',
      icon: '♧',
      slug: 'workforce-development',
      description: 'Plan department-level skill development initiatives.',
      fields: [
        { name: 'initiativeName', label: 'Initiative name', required: true, placeholder: 'Cloud upskilling' },
        { name: 'department', label: 'Department', required: true, placeholder: 'Engineering' },
        { name: 'targetSkill', label: 'Target skill', required: true, placeholder: 'Cloud computing' },
        { name: 'identifiedGap', label: 'Identified skill gap', type: 'textarea' },
        { name: 'plannedTraining', label: 'Planned training', placeholder: 'AWS fundamentals' },
        { name: 'budget', label: 'Budget', type: 'number' },
        { name: 'startDate', label: 'Start date', type: 'date' },
        { name: 'endDate', label: 'End date', type: 'date' },
        { name: 'status', label: 'Status', placeholder: 'Planned' }
      ]
    },
    {
      name: 'Enterprise Talent Management',
      icon: '◇',
      slug: 'enterprise-talent-management',
      description: 'Track talent strengths, readiness and succession plans.',
      fields: [
        { name: 'employeeName', label: 'Employee name or ID', required: true, placeholder: 'Employee name / ID' },
        { name: 'strengths', label: 'Strengths', type: 'textarea', required: true },
        { name: 'performanceRating', label: 'Performance rating (1–5)', type: 'number' },
        { name: 'readiness', label: 'Next-role readiness', placeholder: 'Ready in 6 months' },
        { name: 'successionRole', label: 'Succession role', placeholder: 'Team Lead' },
        { name: 'reviewDate', label: 'Review date', type: 'date' },
        { name: 'managerComments', label: 'Manager comments', type: 'textarea' }
      ]
    }
  ];

  ngOnInit(): void {
    void this.refreshCore();
  }

  get activeDef(): ModuleDef {
    return this.modules.find(m => m.name === this.activeModule) ?? this.modules[0];
  }

  get isGenericModule(): boolean {
    return ![
      'Dashboard',
      'Employee Management',
      'Skill Management',
      'Assessments',
      'Certifications'
    ].includes(this.activeModule);
  }

  async request(path: string, options: RequestInit = {}): Promise<any> {
    const response = await fetch(this.api + path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(body || `Request failed (${response.status})`);
    }

    if (response.status === 204) {
      return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  async refreshCore(): Promise<void> {
    try {
      const results = await Promise.all([
        this.request('/employees'),
        this.request('/skills'),
        this.request('/assessments'),
        this.request('/certifications')
      ]);

      [
        this.employees,
        this.skills,
        this.assessments,
        this.certifications
      ] = results;

      this.apiError = '';
    } catch (e) {
      this.apiError = e instanceof Error
        ? e.message
        : 'Backend is unavailable. Start Spring Boot on port 8080.';
    }

    if (this.isGenericModule) {
      await this.loadRecords();
    }
  }

  async selectModule(name: string): Promise<void> {
    this.activeModule = name;
    this.message = '';
    this.apiError = '';

    if (
      name === 'Dashboard' ||
      [
        'Employee Management',
        'Skill Management',
        'Assessments',
        'Certifications'
      ].includes(name)
    ) {
      await this.refreshCore();
    }

    if (this.isGenericModule) {
      await this.loadRecords();
    }
  }

  async loadRecords(): Promise<void> {
    try {
      this.records = await this.request(
        '/module-records/' + this.activeDef.slug
      );
      this.apiError = '';
    } catch (e) {
      this.records = [];
      this.apiError = e instanceof Error
        ? e.message
        : 'Could not load module records.';
    }
  }

  async submitForm(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();

    if (this.loading) {
      return;
    }

    this.message = '';
    this.loading = true;

    const raw: Record<string, any> = Object.fromEntries(
      new FormData(form).entries()
    );

    try {
      if (this.activeModule === 'Employee Management') {
        raw['experienceYears'] = Number(raw['experienceYears'] || 0);

        await this.request('/employees', {
          method: 'POST',
          body: JSON.stringify(raw)
        });

        this.message = 'Employee saved to the database.';
      } else if (this.activeModule === 'Skill Management') {
        await this.request('/skills', {
          method: 'POST',
          body: JSON.stringify(raw)
        });

        this.message = 'Skill saved to the database.';
      } else if (this.activeModule === 'Assessments') {
        raw['employeeId'] = Number(raw['employeeId']);
        raw['skillId'] = raw['skillId']
          ? Number(raw['skillId'])
          : null;
        raw['score'] = Number(raw['score']);

        if (raw['score'] < 0 || raw['score'] > 100) {
          throw new Error('Score must be between 0 and 100.');
        }

        const result = await this.request('/assessments', {
          method: 'POST',
          body: JSON.stringify(raw)
        });

        this.message = result.passed
          ? 'Assessment saved. Employee passed and a certificate was generated automatically.'
          : 'Assessment saved. Score is below 70, so no certificate was generated.';
      } else if (this.isGenericModule) {
        await this.request(
          '/module-records/' + this.activeDef.slug,
          {
            method: 'POST',
            body: JSON.stringify(raw)
          }
        );

        this.message = 'Record saved successfully.';
      }

      form.reset();

      await this.refreshCore();

      if (this.isGenericModule) {
        await this.loadRecords();
      }
    } catch (e) {
      this.message = e instanceof Error
        ? e.message
        : 'Save failed. Check the backend and database connection.';
    } finally {
      this.loading = false;
    }
  }

  async deleteRecord(id: number): Promise<void> {
    if (!confirm('Delete this record?')) {
      return;
    }

    try {
      await this.request(
        '/module-records/' + this.activeDef.slug + '/' + id,
        { method: 'DELETE' }
      );

      this.message = 'Record deleted.';
      await this.loadRecords();
    } catch (e) {
      this.message = e instanceof Error ? e.message : 'Delete failed.';
    }
  }

  async deleteEmployee(id: number): Promise<void> {
    if (!confirm('Delete this employee? Linked records may prevent deletion.')) {
      return;
    }

    try {
      await this.request('/employees/' + id, { method: 'DELETE' });
      await this.refreshCore();
      this.message = 'Employee deleted.';
    } catch (e) {
      this.message = e instanceof Error ? e.message : 'Delete failed.';
    }
  }

  async deleteSkill(id: number): Promise<void> {
    if (!confirm('Delete this skill? It may be linked to other records.')) {
      return;
    }

    try {
      await this.request('/skills/' + id, { method: 'DELETE' });
      await this.refreshCore();
      this.message = 'Skill deleted.';
    } catch (e) {
      this.message = e instanceof Error ? e.message : 'Delete failed.';
    }
  }

  // Convert saved JSON objects into readable fields for every generic module.
  recordEntries(details: any): RecordDisplayField[] {
    let data: any = details;

    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch {
        return data.trim()
          ? [{
              key: 'details',
              label: 'Details',
              value: data,
              wide: true
            }]
          : [];
      }
    }

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return [];
    }

    const ignoredFields = new Set([
      'id',
      'moduleKey',
      'createdAt',
      'updatedAt'
    ]);

    const labels: Record<string, string> = {
      employeeName: 'Employee name',
      careerGoal: 'Career goal',
      targetRole: 'Target role',
      targetDate: 'Target date',
      requiredSkills: 'Required skills',
      managerComments: 'Manager comments',
      courseTitle: 'Course title',
      trainingMode: 'Training mode',
      startDate: 'Start date',
      endDate: 'End date',
      frameworkName: 'Framework name',
      jobRole: 'Job role',
      requiredLevel: 'Required level',
      actualLevel: 'Actual level',
      reviewDate: 'Review date',
      jobTitle: 'Job title',
      experienceRequired: 'Experience required',
      closingDate: 'Closing date',
      reportName: 'Report name',
      initiativeName: 'Initiative name',
      targetSkill: 'Target skill',
      identifiedGap: 'Identified skill gap',
      plannedTraining: 'Planned training',
      performanceRating: 'Performance rating',
      successionRole: 'Succession role',
      createdBy: 'Created by',
      department: 'Department',
      instructor: 'Instructor',
      capacity: 'Training capacity',
      description: 'Description',
      competency: 'Competency',
      reviewer: 'Reviewer',
      location: 'Location',
      strengths: 'Strengths',
      readiness: 'Readiness',
      budget: 'Budget',
      notes: 'Notes',
      status: 'Status',
      progress: 'Progress'
    };

    const dateFields = new Set([
      'targetDate',
      'startDate',
      'endDate',
      'reviewDate',
      'closingDate'
    ]);

    return Object.keys(data)
      .filter(key =>
        !ignoredFields.has(key) &&
        data[key] !== null &&
        data[key] !== undefined &&
        String(data[key]).trim() !== ''
      )
      .map(key => {
        const label = labels[key] ||
          key
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .replace(/^./, letter => letter.toUpperCase());

        let value: string;

        if (typeof data[key] === 'object') {
          value = JSON.stringify(data[key], null, 2);
        } else {
          value = String(data[key]);
        }

        if (
          dateFields.has(key) &&
          /^\d{4}-\d{2}-\d{2}$/.test(value)
        ) {
          const [year, month, day] = value.split('-');
          value = `${day}/${month}/${year}`;
        }

        const wide =
          /description|comments|skills|competency|strengths|identifiedGap|notes/i.test(key);

        return {
          key,
          label,
          value,
          wide
        };
      });
  }

  // Keep progress bars within their valid 0–100 range.
  progressValue(value: any): number {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 0;
    }

    return Math.min(100, Math.max(0, number));
  }

  // Generate and download a PDF certificate for a saved certification.
  downloadCertificate(c: any): void {
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const employeeName = c.employee?.name || 'Employee';
    const certificateNumber = c.certificateNumber || 'CERT-' + c.id;

    // Certificate borders
    pdf.setDrawColor(35, 75, 130);
    pdf.setLineWidth(2);
    pdf.rect(10, 10, 277, 190);

    pdf.setDrawColor(190, 155, 70);
    pdf.setLineWidth(0.7);
    pdf.rect(15, 15, 267, 180);

    // Heading
    pdf.setTextColor(35, 75, 130);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(28);
    pdf.text('SKILLSPHERE NEXUS', 148.5, 43, { align: 'center' });

    pdf.setFontSize(22);
    pdf.text('CERTIFICATE OF ACHIEVEMENT', 148.5, 65, {
      align: 'center'
    });

    // Recipient and achievement
    pdf.setTextColor(70, 70, 70);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(15);
    pdf.text('This certificate is proudly presented to', 148.5, 88, {
      align: 'center'
    });

    pdf.setTextColor(25, 45, 80);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(25);
    pdf.text(employeeName, 148.5, 108, { align: 'center' });

    pdf.setTextColor(70, 70, 70);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(14);
    pdf.text('For successfully completing the competency assessment', 148.5, 125, {
      align: 'center'
    });

    pdf.setFont('helvetica', 'bold');
    pdf.text(c.certificationName || 'Skill Certification', 148.5, 140, {
      align: 'center',
      maxWidth: 240
    });

    // Certificate details
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Assessment Score: ${c.score ?? '—'}/100`, 148.5, 155, {
      align: 'center'
    });

    pdf.text(`Certificate Number: ${certificateNumber}`, 148.5, 165, {
      align: 'center'
    });

    pdf.text(`Issue Date: ${c.issueDate || '—'}`, 148.5, 175, {
      align: 'center'
    });

    pdf.setFont('helvetica', 'bold');
    pdf.text(c.issuer || 'SkillSphere Nexus', 148.5, 185, {
      align: 'center'
    });

    // Download the PDF
    pdf.save(`${certificateNumber}.pdf`);
  }
}
