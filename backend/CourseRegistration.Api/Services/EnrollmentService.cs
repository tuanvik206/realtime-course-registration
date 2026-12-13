using CourseRegistration.Api.Data;
using CourseRegistration.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace CourseRegistration.Api.Services;

public class EnrollmentService(AppDbContext db) : IEnrollmentService
{
    public async Task<EnrollmentResult> EnrollAsync(int studentId, int sectionId)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();

        // Serialize all enrollment changes for this student and all seat changes
        // for this section. A tracked entity read before the transaction would not
        // refresh after waiting for another request, so take the locks first.
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT 1 FROM \"Students\" WHERE \"Id\" = {studentId} FOR UPDATE");
        var studentExists = await db.Students.AnyAsync(s => s.Id == studentId);
        if (!studentExists)
        {
            return EnrollmentResult.Of(EnrollmentResultType.StudentNotFound);
        }

        await db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT 1 FROM \"CourseSections\" WHERE \"Id\" = {sectionId} FOR UPDATE");
        var section = await db.CourseSections
            .Include(s => s.Course)
            .FirstOrDefaultAsync(s => s.Id == sectionId);
        if (section is null)
        {
            return EnrollmentResult.Of(EnrollmentResultType.SectionNotFound);
        }

        var existingEnrollment = await db.Enrollments.SingleOrDefaultAsync(e =>
            e.StudentId == studentId &&
            e.SectionId == sectionId);
        if (existingEnrollment is not null && existingEnrollment.Status != EnrollmentStatus.Dropped)
        {
            return EnrollmentResult.Of(EnrollmentResultType.AlreadyRegistered, "Bạn đã đăng ký hoặc đang ở danh sách chờ của lớp học phần này.");
        }

        var alreadyRegisteredForCourse = await db.Enrollments.AnyAsync(e =>
            e.StudentId == studentId &&
            e.Status != EnrollmentStatus.Dropped &&
            e.SectionId != sectionId &&
            e.Section.CourseId == section.CourseId &&
            e.Section.Semester == section.Semester);
        if (alreadyRegisteredForCourse)
        {
            return EnrollmentResult.Of(
                EnrollmentResultType.AlreadyRegistered,
                "Bạn đã đăng ký hoặc đang chờ một lớp khác của học phần này trong học kỳ.");
        }

        var conflict = await FindScheduleConflictAsync(studentId, section);
        if (conflict is not null)
        {
            return EnrollmentResult.Of(
                EnrollmentResultType.ScheduleConflict,
                $"Lịch lớp này bị trùng với học phần {conflict.Course.Code} ({FormatDays(conflict.ScheduleDays)} {conflict.StartTime.ToString("HH:mm")}-{conflict.EndTime.ToString("HH:mm")}) mà bạn đã đăng ký.");
        }

        var status = section.SeatsTaken < section.Capacity
            ? EnrollmentStatus.Enrolled
            : EnrollmentStatus.Waitlisted;

        if (status == EnrollmentStatus.Enrolled)
        {
            section.SeatsTaken++;
        }

        var enrollment = existingEnrollment ?? new Enrollment
        {
            StudentId = studentId,
            SectionId = sectionId
        };
        enrollment.Status = status;
        enrollment.RegisteredOn = DateTime.UtcNow;
        if (existingEnrollment is null)
        {
            db.Enrollments.Add(enrollment);
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return EnrollmentResult.Of(
            status == EnrollmentStatus.Enrolled ? EnrollmentResultType.Enrolled : EnrollmentResultType.Waitlisted,
            enrollment: enrollment);
    }

    public async Task<EnrollmentResult> DropAsync(int studentId, int enrollmentId, bool isAdmin)
    {
        var enrollmentReference = await db.Enrollments
            .AsNoTracking()
            .Where(e => e.Id == enrollmentId)
            .Select(e => new { e.StudentId, e.SectionId })
            .SingleOrDefaultAsync();
        if (enrollmentReference is null)
        {
            return EnrollmentResult.Of(EnrollmentResultType.EnrollmentNotFound);
        }

        await using var transaction = await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT 1 FROM \"Students\" WHERE \"Id\" = {enrollmentReference.StudentId} FOR UPDATE");
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT 1 FROM \"CourseSections\" WHERE \"Id\" = {enrollmentReference.SectionId} FOR UPDATE");

        var enrollment = await db.Enrollments
            .Include(e => e.Section)
            .FirstOrDefaultAsync(e => e.Id == enrollmentId);
        if (enrollment is null)
        {
            return EnrollmentResult.Of(EnrollmentResultType.EnrollmentNotFound);
        }

        if (!isAdmin && enrollment.StudentId != studentId)
        {
            return EnrollmentResult.Of(EnrollmentResultType.NotOwner);
        }

        if (enrollment.Status == EnrollmentStatus.Dropped)
        {
            return EnrollmentResult.Of(EnrollmentResultType.Dropped, "Đăng ký này đã được hủy trước đó.", enrollment);
        }

        var wasEnrolled = enrollment.Status == EnrollmentStatus.Enrolled;
        enrollment.Status = EnrollmentStatus.Dropped;

        if (wasEnrolled)
        {
            enrollment.Section.SeatsTaken = Math.Max(0, enrollment.Section.SeatsTaken - 1);

            var waitlisted = await db.Enrollments
                .Where(e => e.SectionId == enrollment.SectionId && e.Status == EnrollmentStatus.Waitlisted)
                .OrderBy(e => e.RegisteredOn)
                .ThenBy(e => e.Id)
                .ToListAsync();

            foreach (var nextWaitlisted in waitlisted)
            {
                var conflict = await FindScheduleConflictAsync(nextWaitlisted.StudentId, enrollment.Section);
                if (conflict is not null)
                {
                    continue;
                }

                nextWaitlisted.Status = EnrollmentStatus.Enrolled;
                enrollment.Section.SeatsTaken++;
                break;
            }
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return EnrollmentResult.Of(EnrollmentResultType.Dropped, enrollment: enrollment);
    }

    private async Task<CourseSection?> FindScheduleConflictAsync(int studentId, CourseSection targetSection)
    {
        var activeSections = await db.Enrollments
            .Where(e => e.StudentId == studentId && e.Status == EnrollmentStatus.Enrolled)
            .Include(e => e.Section).ThenInclude(s => s.Course)
            .Select(e => e.Section)
            .Where(s => s.Semester == targetSection.Semester && s.Id != targetSection.Id)
            .ToListAsync();

        return activeSections.FirstOrDefault(s =>
            DaysOverlap(s.ScheduleDays, targetSection.ScheduleDays) &&
            TimesOverlap(s.StartTime, s.EndTime, targetSection.StartTime, targetSection.EndTime));
    }

    private static string FormatDays(string days)
        => string.Join(
            ", ",
            days.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
                .Select(day => day switch
                {
                    "Mon" => "Thứ 2",
                    "Tue" => "Thứ 3",
                    "Wed" => "Thứ 4",
                    "Thu" => "Thứ 5",
                    "Fri" => "Thứ 6",
                    "Sat" => "Thứ 7",
                    "Sun" => "Chủ nhật",
                    _ => day
                }));

    private static bool DaysOverlap(string daysA, string daysB)
    {
        var setA = daysA.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var setB = daysB.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        return setA.Intersect(setB, StringComparer.OrdinalIgnoreCase).Any();
    }

    private static bool TimesOverlap(TimeOnly startA, TimeOnly endA, TimeOnly startB, TimeOnly endB)
        => startA < endB && startB < endA;
}
