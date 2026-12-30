package placement_management;

import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import placement_management.entity.Admin;
import placement_management.entity.Company;
import placement_management.entity.Student;
import placement_management.entity.Job;
import placement_management.service.AdminService;
import placement_management.service.CompanyService;
import placement_management.service.StudentService;
import placement_management.service.JobService;
import placement_management.service.JobApplicationService;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={"spring.jpa.hibernate.ddl-auto=validate","spring.jpa.show-sql=false"})
@EnabledIfEnvironmentVariable(named="PLACEMENT_SEED_DEMO", matches="YES")
class DemoSeed {
    @Autowired DataSource db;
    @Autowired AdminService admins;
    @Autowired StudentService students;
    @Autowired CompanyService companies;
    @Autowired JobService jobs;
    @Autowired JobApplicationService applications;

    @DynamicPropertySource
    static void isolate(DynamicPropertyRegistry r) {
        String url=System.getenv("PLACEMENT_DB_URL");
        if (url==null || !url.matches("jdbc:mysql://127[.]0[.]0[.]1:3306/placement_demo_[a-f0-9]{12}"))
            throw new IllegalStateException("Use an isolated local demo schema");
        r.add("spring.datasource.url",()->url);
    }

    @Test
    @Transactional
    @org.springframework.test.annotation.Commit
    void seedEmptyDemoOnly() throws Exception {
        try(var c=db.getConnection();var s=c.createStatement()){
            assertTrue(c.getCatalog().matches("placement_demo_[a-f0-9]{12}"));
            for(String t:java.util.List.of("students","companies","admins","jobs","job_applications")){
                try(var rows=s.executeQuery("SELECT COUNT(*) FROM "+t)){
                    assertTrue(rows.next() && rows.getLong(1)==0,"Demo must be empty");
                }
            }
        }
        var admin=new Admin();
        admin.setName("Demo Coordinator");
        admin.setEmail("admin@example.test");
        admin.setPassword(System.getenv("DEMO_ADMIN_PASSWORD"));
        admins.registerAdmin(admin);
        var student=new Student();
        student.setName("Demo Student");
        student.setEmail("student@example.test");
        student.setPassword(System.getenv("DEMO_STUDENT_PASSWORD"));
        students.saveStudent(student);
        var company=new Company();
        company.setCompanyName("Campus Demo Labs");
        company.setEmail("employer@example.test");
        company.setPassword(System.getenv("DEMO_COMPANY_PASSWORD"));
        companies.saveCompany(company);
        var job=new Job();
        job.setJobTitle("Graduate Software Developer");
        job.setLocation("Pune");
        job.setDescription("Develop and test placement workflows.");
        job.setRequiredSkills("Java and Angular");
        job.setSalary("Negotiable");
        job.setEligibility("Final-year students");
        var created=jobs.createCompanyJob(job,company.getEmail());
        applications.applyForJob(created.getId(),student.getEmail());
    }
}
