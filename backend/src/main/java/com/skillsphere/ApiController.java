
package com.skillsphere;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {
        "http://localhost:4200",
        "http://localhost:4201",
        "http://localhost:57780"
})
public class ApiController {

    private final JdbcTemplate jdbc;

    public ApiController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // HEALTH CHECK
    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of(
                "status", "UP",
                "app", "SkillSphere Nexus"
        );
    }

    // ================= EMPLOYEES =================

    @GetMapping("/employees")
    public List<Map<String, Object>> getEmployees() {
        return jdbc.queryForList("""
            SELECT
                e.employee_id AS id,
                e.employee_code AS "employeeCode",
                TRIM(CONCAT(e.first_name, ' ',
                    COALESCE(e.last_name, ''))) AS name,
                e.email,
                d.department_name AS department,
                e.job_title AS "jobRole",
                e.phone,
                e.employment_status AS status
            FROM employees e
            LEFT JOIN departments d
                ON d.department_id = e.department_id
            ORDER BY e.employee_id DESC
            """);
    }

    @GetMapping("/employees/{id}")
    public Map<String, Object> getEmployee(@PathVariable Long id) {
        try {
            return jdbc.queryForMap("""
                SELECT
                    e.employee_id AS id,
                    e.employee_code AS "employeeCode",
                    TRIM(CONCAT(e.first_name, ' ',
                        COALESCE(e.last_name, ''))) AS name,
                    e.email,
                    d.department_name AS department,
                    e.job_title AS "jobRole",
                    e.phone,
                    e.employment_status AS status
                FROM employees e
                LEFT JOIN departments d
                    ON d.department_id = e.department_id
                WHERE e.employee_id = ?
                """, id);
        } catch (EmptyResultDataAccessException ex) {
            throw notFound("Employee not found");
        }
    }

    @PostMapping("/employees")
    @Transactional
    public Map<String, Object> createEmployee(
            @RequestBody Map<String, Object> body) {

        String fullName = required(body, "name", "employeeName");
        String[] parts = fullName.trim().split("\\s+", 2);

        String firstName = parts[0];
        String lastName = parts.length > 1 ? parts[1] : "";

        String email = required(body, "email");
        String department = value(body, "department", "General");
        String jobTitle = value(body, "jobRole", null);
        String phone = value(body, "phone", null);

        Long departmentId = findOrCreateDepartment(department);

        String employeeCode = "EMP-" +
                UUID.randomUUID().toString()
                        .substring(0, 8).toUpperCase();

        Long id = jdbc.queryForObject("""
            INSERT INTO employees
                (employee_code, first_name, last_name,
                 email, phone, department_id, job_title,
                 employment_status, date_of_joining)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', CURRENT_DATE)
            RETURNING employee_id
            """,
                Long.class,
                employeeCode,
                firstName,
                lastName,
                email,
                phone,
                departmentId,
                jobTitle
        );

        return getEmployee(id);
    }

    @PutMapping("/employees/{id}")
    @Transactional
    public Map<String, Object> updateEmployee(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {

        getEmployee(id);

        String fullName = required(body, "name", "employeeName");
        String[] parts = fullName.trim().split("\\s+", 2);

        String firstName = parts[0];
        String lastName = parts.length > 1 ? parts[1] : "";

        Long departmentId = findOrCreateDepartment(
                value(body, "department", "General")
        );

        jdbc.update("""
            UPDATE employees
            SET first_name = ?,
                last_name = ?,
                email = ?,
                phone = ?,
                department_id = ?,
                job_title = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE employee_id = ?
            """,
                firstName,
                lastName,
                required(body, "email"),
                value(body, "phone", null),
                departmentId,
                value(body, "jobRole", null),
                id
        );

        return getEmployee(id);
    }

    @DeleteMapping("/employees/{id}")
    @Transactional
    public Map<String, String> deleteEmployee(
            @PathVariable Long id) {

        int deleted = jdbc.update(
                "DELETE FROM employees WHERE employee_id = ?",
                id
        );

        if (deleted == 0) {
            throw notFound("Employee not found");
        }

        return Map.of("message", "Employee deleted");
    }

    private Long findOrCreateDepartment(String name) {

        List<Long> results = jdbc.query(
                """
                SELECT department_id
                FROM departments
                WHERE LOWER(department_name) = LOWER(?)
                """,
                (rs, row) -> rs.getLong("department_id"),
                name
        );

        if (!results.isEmpty()) {
            return results.get(0);
        }

        return jdbc.queryForObject("""
            INSERT INTO departments
                (department_name, description)
            VALUES (?, 'Created from employee form')
            RETURNING department_id
            """, Long.class, name);
    }

    // ================= SKILLS =================

    @GetMapping("/skills")
    public List<Map<String, Object>> getSkills() {
        return jdbc.queryForList("""
            SELECT
                skill_id AS id,
                skill_name AS name,
                skill_category AS category,
                description
            FROM skills
            WHERE is_active = TRUE
            ORDER BY skill_name
            """);
    }

    @PostMapping("/skills")
    @Transactional
    public Map<String, Object> createSkill(
            @RequestBody Map<String, Object> body) {

        String name = required(body, "name", "skillName");

        String category = value(
                body, "category", "General"
        );

        Long id = jdbc.queryForObject("""
            INSERT INTO skills
                (skill_name, skill_category,
                 description, is_active)
            VALUES (?, ?, ?, TRUE)
            RETURNING skill_id
            """,
                Long.class,
                name,
                category,
                value(body, "description", null)
        );

        return jdbc.queryForMap("""
            SELECT
                skill_id AS id,
                skill_name AS name,
                skill_category AS category,
                description
            FROM skills
            WHERE skill_id = ?
            """, id);
    }

    @DeleteMapping("/skills/{id}")
    @Transactional
    public Map<String, String> deleteSkill(
            @PathVariable Long id) {

        int updated = jdbc.update("""
            UPDATE skills
            SET is_active = FALSE
            WHERE skill_id = ?
            """, id);

        if (updated == 0) {
            throw notFound("Skill not found");
        }

        return Map.of("message", "Skill deactivated");
    }

    // ================= EMPLOYEE SKILLS =================

    @GetMapping("/employee-skills/employee/{employeeId}")
    public List<Map<String, Object>> getEmployeeSkills(
            @PathVariable Long employeeId) {

        return jdbc.queryForList("""
            SELECT
                es.employee_skill_id AS id,
                es.employee_id AS "employeeId",
                es.skill_id AS "skillId",
                s.skill_name AS "skillName",
                es.proficiency_level AS "proficiencyLevel",
                es.years_experience AS "yearsExperience",
                es.verified
            FROM employee_skills es
            JOIN skills s
                ON s.skill_id = es.skill_id
            WHERE es.employee_id = ?
            ORDER BY s.skill_name
            """, employeeId);
    }

    @PostMapping("/employee-skills/{employeeId}/{skillId}")
    @Transactional
    public Map<String, Object> addEmployeeSkill(
            @PathVariable Long employeeId,
            @PathVariable Long skillId,
            @RequestParam(defaultValue = "Beginner")
            String proficiencyLevel,
            @RequestParam(defaultValue = "0")
            Double rating) {

        ensureExists(
                "SELECT COUNT(*) FROM employees WHERE employee_id = ?",
                employeeId,
                "Employee not found"
        );

        ensureExists(
                "SELECT COUNT(*) FROM skills WHERE skill_id = ?",
                skillId,
                "Skill not found"
        );

        jdbc.update("""
            INSERT INTO employee_skills
                (employee_id, skill_id, proficiency_level,
                 years_experience, verified)
            VALUES (?, ?, ?, ?, FALSE)
            ON CONFLICT (employee_id, skill_id)
            DO UPDATE SET
                proficiency_level = EXCLUDED.proficiency_level,
                years_experience = EXCLUDED.years_experience
            """,
                employeeId,
                skillId,
                proficiencyLevel,
                rating == null ? 0.0 : Math.max(0.0, rating)
        );

        return jdbc.queryForMap("""
            SELECT
                employee_skill_id AS id,
                employee_id AS "employeeId",
                skill_id AS "skillId",
                proficiency_level AS "proficiencyLevel",
                years_experience AS "yearsExperience",
                verified
            FROM employee_skills
            WHERE employee_id = ? AND skill_id = ?
            """, employeeId, skillId);
    }

    // ================= ASSESSMENTS =================
    // The existing PostgreSQL trigger generates certificates
    // when an assessment attempt reaches the passing percentage.

    @GetMapping("/assessments")
    public List<Map<String, Object>> getAssessments() {
        return jdbc.queryForList("""
            SELECT
                aa.attempt_id AS id,
                aa.employee_id AS "employeeId",
                aa.assessment_id AS "assessmentId",
                a.skill_id AS "skillId",
                s.skill_name AS skill,
                TRIM(CONCAT(e.first_name, ' ',
                    COALESCE(e.last_name, ''))) AS employee,
                aa.marks_obtained AS score,
                aa.percentage,
                aa.evaluated_by AS assessor,
                aa.submitted_at AS "assessedOn",
                aa.passed
            FROM assessment_attempts aa
            JOIN assessments a
                ON a.assessment_id = aa.assessment_id
            JOIN employees e
                ON e.employee_id = aa.employee_id
            LEFT JOIN skills s
                ON s.skill_id = a.skill_id
            ORDER BY aa.attempt_id DESC
            """);
    }

    @PostMapping("/assessments")
    @Transactional
    public Map<String, Object> createAssessment(
            @RequestBody Map<String, Object> body) {

        Long employeeId = longValue(body.get("employeeId"));
        Long skillId = longValue(body.get("skillId"));
        Integer score = integerValue(body.get("score"));

        if (employeeId == null) {
            throw badRequest("Employee ID is required");
        }

        if (skillId == null) {
            throw badRequest("Skill ID is required");
        }

        if (score == null || score < 0 || score > 100) {
            throw badRequest("Score must be between 0 and 100");
        }

        ensureExists(
                "SELECT COUNT(*) FROM employees WHERE employee_id = ?",
                employeeId,
                "Employee not found"
        );

        ensureExists(
                "SELECT COUNT(*) FROM skills WHERE skill_id = ?",
                skillId,
                "Skill not found"
        );

        List<Long> existing = jdbc.query("""
            SELECT assessment_id
            FROM assessments
            WHERE skill_id = ? AND is_active = TRUE
            ORDER BY assessment_id
            LIMIT 1
            """,
                (rs, row) -> rs.getLong("assessment_id"),
                skillId
        );

        Long assessmentId;

        if (existing.isEmpty()) {
            assessmentId = jdbc.queryForObject("""
                INSERT INTO assessments
                    (assessment_title, description, skill_id,
                     total_marks, passing_percentage,
                     duration_minutes, is_active)
                VALUES (?, ?, ?, 100, 70, 30, TRUE)
                RETURNING assessment_id
                """,
                    Long.class,
                    "Skill Assessment",
                    "Assessment submitted through SkillSphere Nexus",
                    skillId
            );
        } else {
            assessmentId = existing.get(0);
        }

        Long attemptId = jdbc.queryForObject("""
            INSERT INTO assessment_attempts
                (assessment_id, employee_id,
                 marks_obtained, total_marks,
                 evaluated_by, remarks)
            VALUES (?, ?, ?, 100, ?, ?)
            RETURNING attempt_id
            """,
                Long.class,
                assessmentId,
                employeeId,
                score,
                value(body, "assessor", "HR"),
                value(body, "remarks", null)
        );

        return jdbc.queryForMap("""
            SELECT
                aa.attempt_id AS id,
                aa.employee_id AS "employeeId",
                aa.assessment_id AS "assessmentId",
                a.skill_id AS "skillId",
                aa.marks_obtained AS score,
                aa.percentage,
                aa.passed,
                aa.evaluated_by AS assessor,
                aa.submitted_at AS "assessedOn"
            FROM assessment_attempts aa
            JOIN assessments a
                ON a.assessment_id = aa.assessment_id
            WHERE aa.attempt_id = ?
            """, attemptId);
    }

    // ================= CERTIFICATES =================

    @GetMapping("/certifications")
    public List<Map<String, Object>> getCertificates() {
        return jdbc.queryForList("""
            SELECT
                c.certificate_id AS id,
                c.employee_id AS "employeeId",
                TRIM(CONCAT(e.first_name, ' ',
                    COALESCE(e.last_name, ''))) AS employee,
                c.certificate_title AS "certificationName",
                'SkillSphere Nexus' AS issuer,
                c.issue_date AS "issueDate",
                c.certificate_status AS status,
                c.certificate_number AS "certificateNumber",
                aa.marks_obtained AS score,
                c.assessment_id AS "assessmentId"
            FROM certificates c
            JOIN employees e
                ON e.employee_id = c.employee_id
            LEFT JOIN assessment_attempts aa
                ON aa.attempt_id = c.attempt_id
            ORDER BY c.certificate_id DESC
            """);
    }

    // ================= COURSES =================

    @GetMapping("/courses")
    public List<Map<String, Object>> getCourses() {
        return jdbc.queryForList("""
            SELECT
                course_id AS id,
                course_code AS "courseCode",
                title,
                description,
                category,
                duration_hours AS "durationHours",
                difficulty_level AS level,
                instructor_id AS "instructorId",
                CASE WHEN is_active THEN 'ACTIVE'
                     ELSE 'INACTIVE' END AS active
            FROM courses
            ORDER BY course_id DESC
            """);
    }

    @PostMapping("/courses")
    @Transactional
    public Map<String, Object> createCourse(
            @RequestBody Map<String, Object> body) {

        String title = required(body, "title", "courseTitle");
        String category = value(body, "category", "General");
        Integer duration = integerValue(body.get("durationHours"));

        if (duration == null || duration < 1) {
            throw badRequest("Duration hours must be at least 1");
        }

        String code = value(
                body,
                "courseCode",
                "CRS-" + UUID.randomUUID()
                        .toString().substring(0, 8).toUpperCase()
        );

        Long id = jdbc.queryForObject("""
            INSERT INTO courses
                (course_code, title, description,
                 category, duration_hours,
                 difficulty_level, is_active)
            VALUES (?, ?, ?, ?, ?, ?, TRUE)
            RETURNING course_id
            """,
                Long.class,
                code,
                title,
                value(body, "description", null),
                category,
                duration,
                value(body, "level", "Beginner")
        );

        return getCourse(id);
    }

    @PutMapping("/courses/{id}")
    @Transactional
    public Map<String, Object> updateCourse(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {

        ensureExists(
                "SELECT COUNT(*) FROM courses WHERE course_id = ?",
                id,
                "Course not found"
        );

        Integer duration = integerValue(body.get("durationHours"));

        if (duration == null || duration < 1) {
            throw badRequest("Duration hours must be at least 1");
        }

        jdbc.update("""
            UPDATE courses
            SET title = ?,
                description = ?,
                category = ?,
                duration_hours = ?,
                difficulty_level = ?
            WHERE course_id = ?
            """,
                required(body, "title", "courseTitle"),
                value(body, "description", null),
                value(body, "category", "General"),
                duration,
                value(body, "level", "Beginner"),
                id
        );

        return getCourse(id);
    }

    @DeleteMapping("/courses/{id}")
    @Transactional
    public Map<String, String> deleteCourse(
            @PathVariable Long id) {

        int changed = jdbc.update("""
            UPDATE courses
            SET is_active = FALSE
            WHERE course_id = ?
            """, id);

        if (changed == 0) {
            throw notFound("Course not found");
        }

        return Map.of("message", "Course deactivated");
    }

    private Map<String, Object> getCourse(Long id) {
        return jdbc.queryForMap("""
            SELECT
                course_id AS id,
                course_code AS "courseCode",
                title,
                description,
                category,
                duration_hours AS "durationHours",
                difficulty_level AS level,
                instructor_id AS "instructorId",
                CASE WHEN is_active THEN 'ACTIVE'
                     ELSE 'INACTIVE' END AS active
            FROM courses
            WHERE course_id = ?
            """, id);
    }

    // ================= HELPER METHODS =================

    private void ensureExists(
            String sql,
            Object parameter,
            String message) {

        Integer count = jdbc.queryForObject(
                sql, Integer.class, parameter
        );

        if (count == null || count == 0) {
            throw notFound(message);
        }
    }

    private String required(
            Map<String, Object> body,
            String... keys) {

        for (String key : keys) {
            Object value = body.get(key);

            if (value != null && !value.toString().isBlank()) {
                return value.toString().trim();
            }
        }

        throw badRequest(keys[0] + " is required");
    }

    private String value(
            Map<String, Object> body,
            String key,
            String fallback) {

        Object value = body.get(key);

        if (value == null || value.toString().isBlank()) {
            return fallback;
        }

        return value.toString().trim();
    }

    private Integer integerValue(Object value) {
        if (value == null || value.toString().isBlank()) {
            return null;
        }

        try {
            return Integer.valueOf(value.toString());
        } catch (NumberFormatException ex) {
            throw badRequest("Invalid number: " + value);
        }
    }

    private Long longValue(Object value) {
        if (value == null || value.toString().isBlank()) {
            return null;
        }

        try {
            return Long.valueOf(value.toString());
        } catch (NumberFormatException ex) {
            throw badRequest("Invalid ID: " + value);
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST, message
        );
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND, message
        );
    }
}
