package placement_management;

import java.net.URI;
import java.net.http.*;
import java.time.Instant;
import java.util.*;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import placement_management.entity.Admin;
import placement_management.service.AdminService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties={"spring.jpa.hibernate.ddl-auto=validate","server.address=127.0.0.1","spring.jpa.show-sql=false"})
@EnabledIfEnvironmentVariable(named="PLACEMENT_QA_SCHEMA", matches="placement_qa_[a-f0-9]{12}")
class PlacementFlowTest {
    @DynamicPropertySource
    static void isolate(DynamicPropertyRegistry registry) {
        String schema = System.getenv("PLACEMENT_QA_SCHEMA");
        if (schema == null || !schema.matches("placement_qa_[a-f0-9]{12}")) throw new IllegalStateException();
        registry.add("spring.datasource.url", () -> "jdbc:mysql://127.0.0.1:3306/" + schema);
        byte[] secret = new byte[32];
        new java.security.SecureRandom().nextBytes(secret);
        registry.add("jwt.secret", () -> Base64.getEncoder().encodeToString(secret));
    }

    @Autowired AdminService admins;
    @Autowired DataSource source;
    @Autowired JwtEncoder encoder;
    @Value("${local.server.port}") int port;
    private final JsonMapper json = JsonMapper.builder().build();
    private final HttpClient http = HttpClient.newHttpClient();
    private final String password = UUID.randomUUID().toString();
    private final String run = UUID.randomUUID().toString();

    private JsonNode call(String method, String path, Object body, String token, int expected) throws Exception {
        var req = HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/api/"+path));
        if (token!=null) req.header("Authorization","Bearer "+token);
        if (body!=null) req.header("Content-Type","application/json");
        req.method(method,body==null ? HttpRequest.BodyPublishers.noBody() :
            HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        var response = http.send(req.build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(expected,response.statusCode(),method+" "+path);
        assertFalse(response.body().contains("\"password\""));
        assertFalse(response.body().contains(password));
        return json.readTree(response.body().isBlank()?"null":response.body());
    }

    private String login(String type, String mail) throws Exception {
        return call("POST",type+"/login",Map.of("email",mail,"password",password),null,200)
            .get("token").asString();
    }

    @Test void registrationRecruitmentAndAdministration() throws Exception {
        try(var c=source.getConnection()){
            assertEquals(System.getenv("PLACEMENT_QA_SCHEMA"),c.getCatalog());
        }
        var admin = new Admin();
        admin.setName("QA coordinator");
        admin.setEmail("admin"+run+"@example.test");
        admin.setPassword(password);
        admins.registerAdmin(admin);
        String root=login("admins",admin.getEmail());
        String studentMail="student"+run+"@example.test";
        String companyMail="company"+run+"@example.test";
        var student=Map.of("name","QA student","email",studentMail,"password",password);
        var company=Map.of("companyName","QA employer","email",companyMail,"password",password);
        call("POST","students/register",Map.of("name"," ","email",studentMail,"password",password),null,400);
        call("POST","companies/register",Map.of("companyName","QA","email","invalid","password",password),null,400);
        call("POST","students/register",Map.of("name","QA","email",studentMail,"password",password.substring(0,7)),null,400);
        long sid=call("POST","students/register",student,null,200).get("id").asLong();
        long cid=call("POST","companies/register",company,null,200).get("id").asLong();
        call("POST","students/register",Map.of("name","QA","email"," "+studentMail.toUpperCase(Locale.ROOT)+" ","password",password),null,409);
        call("POST","companies/register",company,null,409);
        call("POST","students/login",Map.of("email",studentMail,"password",UUID.randomUUID().toString()),null,401);
        String s=login("students",studentMail), c=login("companies",companyMail);
        call("GET","jobs",null,null,401);
        call("GET","jobs",null,UUID.randomUUID().toString(),401);
        var past=Instant.now().minusSeconds(3600);
        var claims=JwtClaimsSet.builder().issuer("placement-management").subject(studentMail)
            .claim("role","STUDENT").issuedAt(past).expiresAt(past.plusSeconds(300)).build();
        var expired=encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),claims));
        call("GET","jobs",null,expired.getTokenValue(),401);
        call("GET","students",null,c,403);
        call("GET","companies",null,s,403);
        call("POST","admins/register",null,null,401);
        var job=new HashMap<>(Map.of("jobTitle","QA placement","location","Campus","description","Test workflows",
            "salary","Negotiable","eligibility","Final year","requiredSkills","Java"));
        long jid=call("POST","jobs/company",job,c,200).get("id").asLong();
        job.put("jobTitle","QA engineer");
        call("PUT","jobs/company/"+jid,job,c,200);
        assertTrue(call("GET","jobs",null,s,200).toString().contains("QA engineer"));
        String apply="applications/student/apply/"+jid;
        long aid=call("POST",apply,null,s,200).get("id").asLong();
        call("POST",apply,null,s,409);
        assertTrue(call("GET","applications/company",null,c,200).size()>0);
        String second="other"+run+"@example.test";
        call("POST","companies/register",Map.of("companyName","Other QA","email",second,"password",password),null,200);
        call("POST","students/register",Map.of("name","Other QA","email",second,"password",password),null,200);
        String other=login("companies",second);
        assertEquals(0,call("GET","applications/student",null,login("students",second),200).size());
        assertEquals(0,call("GET","applications/company",null,other,200).size());
        call("PUT","jobs/company/"+jid,job,other,404);
        call("DELETE","jobs/company/"+jid,null,other,404);
        String status="applications/company/"+aid+"/status?status=";
        call("PUT",status+"Selected",null,other,404);
        call("PUT",status+"Unknown",null,c,400);
        for(String result: List.of("Selected","Rejected")){
            call("PUT",status+result,null,c,200);
            assertEquals(result,call("GET","applications/student",null,s,200).get(0).get("status").asString());
        }
        for(String path:List.of("students","companies","jobs","applications"))call("GET",path,null,root,200);
        call("PUT","applications/"+aid+"/status?status=Pending",null,root,200);
        for(String path:List.of("students/"+sid,"companies/"+cid,"jobs/"+jid))
            call("DELETE",path,null,root,409);
        call("DELETE","jobs/company/"+jid,null,c,409);
        call("DELETE","applications/"+aid,null,root,200);
        call("DELETE","applications/"+aid,null,root,404);
        call("DELETE","jobs/"+jid,null,root,200);
        call("DELETE","students/"+sid,null,root,200);
        call("DELETE","companies/"+cid,null,root,200);
    }
}
