using CourseRegistration.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Data;

public static class AppDbSeeder
{
    public static async Task SeedAsync(AppDbContext db, string adminPassword, string studentPassword)
    {
        if (string.IsNullOrWhiteSpace(adminPassword) || string.IsNullOrWhiteSpace(studentPassword))
        {
            throw new InvalidOperationException("Demo passwords must not be empty when seeding is enabled.");
        }

        await LocalizeExistingDemoContentAsync(db);

        var computerScience = await GetOrCreateDepartmentAsync(db, "Khoa Khoa học máy tính");
        var informationSystems = await GetOrCreateDepartmentAsync(db, "Khoa Hệ thống thông tin");

        await GetOrCreateUserAsync(
            db, "admin@example.com", "Quản trị viên", UserRole.Admin, adminPassword);
        var student = await GetOrCreateUserAsync(
            db, "student1@example.com", "Sinh viên mẫu", UserRole.Student, studentPassword);
        var instructorUser = await GetOrCreateUserAsync(
            db, "instructor@example.com", "Giảng viên mẫu", UserRole.Instructor,
            Convert.ToBase64String(Guid.NewGuid().ToByteArray()));

        if (!await db.Students.AnyAsync(item => item.UserId == student.Id))
        {
            db.Students.Add(new Student
            {
                UserId = student.Id,
                RollNo = "CS-2026-001",
                DepartmentId = computerScience.Id
            });
            await db.SaveChangesAsync();
        }

        var instructor = await db.Instructors.SingleOrDefaultAsync(item => item.UserId == instructorUser.Id);
        if (instructor is null)
        {
            instructor = new Instructor { UserId = instructorUser.Id, DepartmentId = computerScience.Id };
            db.Instructors.Add(instructor);
            await db.SaveChangesAsync();
        }

        var programming = await GetOrCreateCourseAsync(db, new Course
        {
            Code = "CS101", Title = "Nhập môn lập trình", Credits = 3,
            Description = "Kiến thức nền tảng về lập trình, thuật toán và kỹ năng giải quyết vấn đề.",
            DepartmentId = computerScience.Id
        });
        var databases = await GetOrCreateCourseAsync(db, new Course
        {
            Code = "CS220", Title = "Hệ quản trị cơ sở dữ liệu", Credits = 3,
            Description = "Mô hình hóa dữ liệu quan hệ, SQL và thiết kế cơ sở dữ liệu.",
            DepartmentId = computerScience.Id
        });
        var informationSystemsCourse = await GetOrCreateCourseAsync(db, new Course
        {
            Code = "IS210", Title = "Phân tích và thiết kế hệ thống", Credits = 3,
            Description = "Các phương pháp phân tích và thiết kế hệ thống thông tin.",
            DepartmentId = informationSystems.Id
        });
        var webDevelopment = await GetOrCreateCourseAsync(db, new Course
        {
            Code = "CS315", Title = "Phát triển ứng dụng web", Credits = 3,
            Description = "Phát triển ứng dụng hiện đại cho phía máy khách và máy chủ.",
            DepartmentId = computerScience.Id
        });

        if (!await db.Prerequisites.AnyAsync(item =>
                item.CourseId == webDevelopment.Id && item.RequiredCourseId == programming.Id))
        {
            db.Prerequisites.Add(new Prerequisite
            {
                CourseId = webDevelopment.Id,
                RequiredCourseId = programming.Id
            });
            await db.SaveChangesAsync();
        }

        var semester = "Học kỳ Thu 2026";
        await EnsureSectionAsync(db, programming, instructor, semester, 35, "Mon,Wed", "09:00", "10:30");
        await EnsureSectionAsync(db, databases, instructor, semester, 28, "Tue,Thu", "10:00", "11:30");
        await EnsureSectionAsync(db, informationSystemsCourse, instructor, semester, 30, "Mon,Wed", "13:00", "14:30");
        await EnsureSectionAsync(db, webDevelopment, instructor, semester, 24, "Tue,Thu", "14:00", "15:30");
    }

    private static async Task LocalizeExistingDemoContentAsync(AppDbContext db)
    {
        var departmentNames = new Dictionary<string, string>
        {
            ["Computer Science"] = "Khoa Khoa học máy tính",
            ["Information Systems"] = "Khoa Hệ thống thông tin"
        };
        var departments = await db.Departments.ToListAsync();
        foreach (var department in departments)
        {
            if (departmentNames.TryGetValue(department.Name, out var translatedName) &&
                !departments.Any(other => other.Id != department.Id && other.Name == translatedName))
            {
                department.Name = translatedName;
            }
        }

        var demoNames = new Dictionary<string, (string English, string Vietnamese)>
        {
            ["admin@example.com"] = ("Course Administrator", "Quản trị viên"),
            ["student1@example.com"] = ("Demo Student", "Sinh viên mẫu"),
            ["instructor@example.com"] = ("Demo Instructor", "Giảng viên mẫu")
        };
        var demoEmails = demoNames.Keys.ToArray();
        var users = await db.Users.Where(user => demoEmails.Contains(user.Email)).ToListAsync();
        foreach (var user in users)
        {
            var translation = demoNames[user.Email];
            if (user.Name == translation.English)
            {
                user.Name = translation.Vietnamese;
            }
        }

        var courseTranslations = new Dictionary<string, (string EnglishTitle, string VietnameseTitle, string EnglishDescription, string VietnameseDescription)>
        {
            ["CS101"] = (
                "Introduction to Programming",
                "Nhập môn lập trình",
                "Programming fundamentals, algorithms, and problem solving.",
                "Kiến thức nền tảng về lập trình, thuật toán và kỹ năng giải quyết vấn đề."),
            ["CS220"] = (
                "Database Systems",
                "Hệ quản trị cơ sở dữ liệu",
                "Relational data modeling, SQL, and database design.",
                "Mô hình hóa dữ liệu quan hệ, SQL và thiết kế cơ sở dữ liệu."),
            ["CS315"] = (
                "Web Application Development",
                "Phát triển ứng dụng web",
                "Modern client and server application development.",
                "Phát triển ứng dụng hiện đại cho phía máy khách và máy chủ."),
            ["IS210"] = (
                "Systems Analysis and Design",
                "Phân tích và thiết kế hệ thống",
                "Methods for analyzing and designing information systems.",
                "Các phương pháp phân tích và thiết kế hệ thống thông tin.")
        };
        var courseCodes = courseTranslations.Keys.ToArray();
        var courses = await db.Courses.Where(course => courseCodes.Contains(course.Code)).ToListAsync();
        foreach (var course in courses)
        {
            var translation = courseTranslations[course.Code];
            if (course.Title == translation.EnglishTitle)
            {
                course.Title = translation.VietnameseTitle;
            }
            if (course.Description == translation.EnglishDescription)
            {
                course.Description = translation.VietnameseDescription;
            }
        }

        var courseIds = courses.Select(course => course.Id).ToArray();
        var sections = await db.CourseSections
            .Where(section => courseIds.Contains(section.CourseId) && section.Semester == "Fall 2026")
            .ToListAsync();
        foreach (var section in sections)
        {
            section.Semester = "Học kỳ Thu 2026";
        }

        await db.SaveChangesAsync();
    }

    private static async Task<Department> GetOrCreateDepartmentAsync(AppDbContext db, string name)
    {
        var department = await db.Departments.SingleOrDefaultAsync(item => item.Name == name);
        if (department is not null)
        {
            return department;
        }

        department = new Department { Name = name };
        db.Departments.Add(department);
        await db.SaveChangesAsync();
        return department;
    }

    private static async Task<User> GetOrCreateUserAsync(
        AppDbContext db, string email, string name, UserRole role, string password)
    {
        var user = await db.Users.SingleOrDefaultAsync(item => item.Email == email);
        if (user is not null)
        {
            return user;
        }

        user = new User
        {
            Name = name,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = role
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private static async Task<Course> GetOrCreateCourseAsync(AppDbContext db, Course course)
    {
        var existing = await db.Courses.SingleOrDefaultAsync(item => item.Code == course.Code);
        if (existing is not null)
        {
            return existing;
        }

        db.Courses.Add(course);
        await db.SaveChangesAsync();
        return course;
    }

    private static async Task EnsureSectionAsync(
        AppDbContext db, Course course, Instructor instructor, string semester, int capacity,
        string days, string start, string end)
    {
        if (await db.CourseSections.AnyAsync(item => item.CourseId == course.Id && item.Semester == semester))
        {
            return;
        }

        db.CourseSections.Add(CreateSection(course, instructor, semester, capacity, days, start, end));
        await db.SaveChangesAsync();
    }

    private static CourseSection CreateSection(
        Course course, Instructor instructor, string semester, int capacity,
        string days, string start, string end) => new()
    {
        CourseId = course.Id,
        InstructorId = instructor.Id,
        Semester = semester,
        Capacity = capacity,
        SeatsTaken = 0,
        ScheduleDays = days,
        StartTime = TimeOnly.Parse(start),
        EndTime = TimeOnly.Parse(end)
    };
}
