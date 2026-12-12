
package com.skillsphere;

import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;

import com.fasterxml.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {
        "http://localhost:4200",
        "http://localhost:4201",
        "http://localhost:57780"
})
public class ApiController {

    private final EmployeeRepository employees;
    private final SkillRepository skills;
    private final EmployeeSkillRepository employeeSkills;
    private final AssessmentRepository assessments;
    private final CertificationRepository certifications;
    private final ModuleRecordRepository moduleRecords;
    private final CourseRepository courses;
    private final ObjectMapper objectMapper;

    public ApiController(
            EmployeeRepository e,
            SkillRepository s,
            EmployeeSkillRepository es,
            AssessmentRepository a,
            CertificationRepository c,
            ModuleRecordRepository mr,
            CourseRepository courseRepository,
            ObjectMapper mapper) {

        employees = e;
        skills = s;
        employeeSkills = es;
        assessments = a;
        certifications = c;
        moduleRecords = mr;
        courses = courseRepository;
        objectMapper = mapper;
    }

    // HEALTH CHECK
    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of(
                "status", "UP",
                "app", "SkillSphere Nexus M1"
        );
    }

    // EMPLOYEE APIs
    @GetMapping("/employees")
    public List<Employee> allEmployees() {
        return employees.findAll();
    }

    @GetMapping("/employees/{id}")
    public Employee employee(@PathVariable Long id) {
        return employees.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Employee not found"
                ));
    }

    @PostMapping("/employees")
    public Employee createEmployee(@Valid @RequestBody Employee e) {
        e.id = null;
        return employees.save(e);
    }

    @PutMapping("/employees/{id}")
    public Employee updateEmployee(
            @PathVariable Long id,
            @Valid @RequestBody Employee e) {

        if (!employees.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Employee not found"
            );
        }

        e.id = id;
        return employees.save(e);
    }

    @DeleteMapping("/employees/{id}")
    public void deleteEmployee(@PathVariable Long id) {
        employees.deleteById(id);
    }

    // SKILL APIs
    @GetMapping("/skills")
    public List<Skill> allSkills() {
        return skills.findAll();
    }

    @PostMapping("/skills")
    public Skill createSkill(@Valid @RequestBody Skill s) {
        s.id = null;
        return skills.save(s);
    }

    @DeleteMapping("/skills/{id}")
    public void deleteSkill(@PathVariable Long id) {
        skills.deleteById(id);
    }

    // EMPLOYEE SKILL APIs
    @GetMapping("/employee-skills/employee/{employeeId}")
    public List<EmployeeSkill> skillsForEmployee(
            @PathVariable Long employeeId) {

        return employeeSkills.findByEmployeeId(employeeId);
    }

    @PostMapping("/employee-skills/{employeeId}/{skillId}")
    public EmployeeSkill addSkill(
            @PathVariable Long employeeId,
            @PathVariable Long skillId,
            @RequestParam(defaultValue = "1") Integer rating,
            @RequestParam(defaultValue = "Beginner") String proficiencyLevel) {

        Employee e = employees.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Employee not found"
                ));

        Skill s = skills.findById(skillId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Skill not found"
                ));

        EmployeeSkill es = new EmployeeSkill();
        es.employee = e;
        es.skill = s;
        es.rating = rating;
        es.proficiencyLevel = proficiencyLevel;

        return employeeSkills.save(es);
    }

    // ASSESSMENT APIs
    @GetMapping("/assessments")
    public List<Assessment> allAssessments() {
        return assessments.findAll();
    }

    @PostMapping("/assessments")
    @Transactional
    public Assessment createAssessment(
            @RequestBody Map<String, Object> body) {

        if (body == null || body.get("employeeId") == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Employee ID is required"
            );
        }

        if (body.get("score") == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Assessment score is required"
            );
        }

        Long employeeId = Long.valueOf(
                body.get("employeeId").toString()
        );

        Long skillId = body.get("skillId") == null
                ? null
                : Long.valueOf(body.get("skillId").toString());

        Integer score = Integer.valueOf(
                body.get("score").toString()
        );

        if (score < 0 || score > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Score must be between 0 and 100"
            );
        }

        Assessment a = new Assessment();

        a.employee = employees.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Employee not found"
                ));

        if (skillId != null) {
            a.skill = skills.findById(skillId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Skill not found"
                    ));
        }

        a.score = score;
        a.assessor = Objects.toString(
                body.getOrDefault("assessor", "HR")
        );

        a.passed = score >= 70;

        Assessment saved = assessments.save(a);

        // Automatically create a certificate when score is 70 or above
        if (Boolean.TRUE.equals(saved.passed)) {

            Certification certificate = new Certification();

            certificate.employee = saved.employee;

            certificate.certificationName =
                    (saved.skill == null
                            ? "SkillSphere Competency"
                            : saved.skill.name)
                            + " Assessment Certificate";

            certificate.issuer = "SkillSphere Nexus";
            certificate.issueDate = LocalDate.now();
            certificate.status = "ACTIVE";
            certificate.score = saved.score;
            certificate.assessmentId = saved.id;

            certificate.certificateNumber =
                    "SSN-" + UUID.randomUUID()
                            .toString()
                            .substring(0, 8)
                            .toUpperCase(Locale.ROOT);

            certifications.save(certificate);
        }

        return saved;
    }

    // CERTIFICATION APIs
    @GetMapping("/certifications")
    public List<Certification> allCertifications() {
        return certifications.findAll();
    }

    @PostMapping("/certifications")
    public Certification createCertification(
            @RequestBody Map<String, Object> body) {

        if (body == null || body.get("employeeId") == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Employee ID is required"
            );
        }

        if (body.get("certificationName") == null ||
                body.get("certificationName").toString().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Certification name is required"
            );
        }

        Long employeeId = Long.valueOf(
                body.get("employeeId").toString()
        );

        Certification c = new Certification();

        c.employee = employees.findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Employee not found"
                ));

        c.certificationName =
                body.get("certificationName").toString();

        c.issuer = Objects.toString(
                body.getOrDefault("issuer", "")
        );

        if (body.get("issueDate") != null) {
            c.issueDate = LocalDate.parse(
                    body.get("issueDate").toString()
            );
        }

        if (body.get("expiryDate") != null) {
            c.expiryDate = LocalDate.parse(
                    body.get("expiryDate").toString()
            );
        }

        c.status = (
                c.expiryDate != null &&
                        c.expiryDate.isBefore(LocalDate.now())
        ) ? "EXPIRED" : "ACTIVE";

        c.certificateNumber =
                "SSN-" + UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase(Locale.ROOT);

        return certifications.save(c);
    }

    // COURSE MANAGEMENT APIs - MILESTONE 2

    @GetMapping("/courses")
    public List<Course> allCourses() {
        return courses.findAll();
    }

    @PostMapping("/courses")
    public Course createCourse(@Valid @RequestBody Course course) {
        course.id = null;
        course.createdAt = java.time.LocalDateTime.now();
        course.active = course.active == null ? "ACTIVE" : course.active;
        return courses.save(course);
    }

    @PutMapping("/courses/{id}")
    public Course updateCourse(
            @PathVariable Long id,
            @Valid @RequestBody Course updatedCourse) {

        Course existing = courses.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Course not found"
                ));

        updatedCourse.id = id;
        updatedCourse.createdAt = existing.createdAt;
        return courses.save(updatedCourse);
    }

    @DeleteMapping("/courses/{id}")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id) {
        if (!courses.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Course not found"
            );
        }

        courses.deleteById(id);
        return ResponseEntity.noContent().build();
    }
    // MODULE RECORD APIs
    @GetMapping("/module-records/{moduleKey}")
    public List<ModuleRecord> moduleRecords(
            @PathVariable String moduleKey) {

        return moduleRecords.findByModuleKeyOrderByCreatedAtDesc(
                moduleKey
        );
    }

    @PostMapping("/module-records/{moduleKey}")
    public ModuleRecord createModuleRecord(
            @PathVariable String moduleKey,
            @RequestBody Map<String, Object> body) {

        if (body == null || body.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "At least one field is required"
            );
        }

        ModuleRecord record = new ModuleRecord();
        record.moduleKey = moduleKey;

        Object title = body.get("courseTitle");

        if (title == null) title = body.get("jobTitle");
        if (title == null) title = body.get("initiativeName");
        if (title == null) title = body.get("frameworkName");
        if (title == null) title = body.get("reportName");
        if (title == null) title = body.get("careerGoal");
        if (title == null) title = body.get("employeeName");
        if (title == null) title = body.get("targetSkill");
        if (title == null) title = body.get("competency");
        if (title == null) title = body.get("strengths");
        if (title == null) title = body.get("title");

        record.title = String.valueOf(
                title == null
                        ? moduleKey.replace('-', ' ')
                        : title
        );

        try {
            record.details = objectMapper
                    .writerWithDefaultPrettyPrinter()
                    .writeValueAsString(body);
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Could not save submitted fields"
            );
        }

        return moduleRecords.save(record);
    }

    @DeleteMapping("/module-records/{moduleKey}/{id}")
    public ResponseEntity<Void> deleteModuleRecord(
            @PathVariable String moduleKey,
            @PathVariable Long id) {

        ModuleRecord record = moduleRecords.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Record not found"
                ));

        if (!record.moduleKey.equals(moduleKey)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Record not found in this module"
            );
        }

        moduleRecords.delete(record);

        return ResponseEntity.noContent().build();
    }
}

