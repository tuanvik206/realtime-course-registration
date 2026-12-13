using CourseRegistration.Api.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CourseRegistration.Api.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261213120000_AddExamScheduleToCourseSections")]
public partial class AddExamScheduleToCourseSections : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateOnly>(
            name: "ExamDate",
            table: "CourseSections",
            type: "date",
            nullable: true);

        migrationBuilder.AddColumn<TimeOnly>(
            name: "ExamEndTime",
            table: "CourseSections",
            type: "time without time zone",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ExamRoom",
            table: "CourseSections",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<TimeOnly>(
            name: "ExamStartTime",
            table: "CourseSections",
            type: "time without time zone",
            nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "ExamDate", table: "CourseSections");
        migrationBuilder.DropColumn(name: "ExamEndTime", table: "CourseSections");
        migrationBuilder.DropColumn(name: "ExamRoom", table: "CourseSections");
        migrationBuilder.DropColumn(name: "ExamStartTime", table: "CourseSections");
    }
}
