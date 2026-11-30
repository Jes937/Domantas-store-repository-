 namespace Service;

 // Start and end for one weekday, "HH:mm". Both null = day off
 public class DayTimes
 {
     public string? Start { get; set; }
     public string? End { get; set; }

     // Hours worked that day, 0 for a day off or an invalid range
     public decimal HoursWorked()
     {
         if (!TryParse(Start, out var start) || !TryParse(End, out var end) || end <= start)
         {
             return 0;
         }

         return (decimal)(end - start).TotalHours;
     }

     // Returns an error message, or null if the day is valid
     public string? Validate(string dayName)
     {
         var empty = string.IsNullOrWhiteSpace(Start) && string.IsNullOrWhiteSpace(End);
         if (empty) return null;

         if (string.IsNullOrWhiteSpace(Start) || string.IsNullOrWhiteSpace(End))
             return $"{dayName} needs both a start and an end time.";

         if (!TryParse(Start, out var start) || !TryParse(End, out var end))
             return $"{dayName} has an invalid time. Use HH:mm.";

         if (end <= start)
             return $"{dayName} must end after it starts.";

         return null;
     }

     private static bool TryParse(string? value, out TimeOnly time) =>
         TimeOnly.TryParseExact(value, "HH:mm", out time);
 }

 // Start and end per weekday
 public class ScheduleTimes
 {
     public DayTimes Monday { get; set; } = new();
     public DayTimes Tuesday { get; set; } = new();
     public DayTimes Wednesday { get; set; } = new();
     public DayTimes Thursday { get; set; } = new();
     public DayTimes Friday { get; set; } = new();
     public DayTimes Saturday { get; set; } = new();
     public DayTimes Sunday { get; set; } = new();

     public DayTimes ForDay(DayOfWeek day) => day switch
     {
         DayOfWeek.Monday => Monday,
         DayOfWeek.Tuesday => Tuesday,
         DayOfWeek.Wednesday => Wednesday,
         DayOfWeek.Thursday => Thursday,
         DayOfWeek.Friday => Friday,
         DayOfWeek.Saturday => Saturday,
         _ => Sunday,
     };

     public decimal TotalHours() =>
         Monday.HoursWorked() + Tuesday.HoursWorked() + Wednesday.HoursWorked() +
         Thursday.HoursWorked() + Friday.HoursWorked() + Saturday.HoursWorked() +
         Sunday.HoursWorked();

     // First error found, or null if the whole week is valid
     public string? Validate() =>
         Monday.Validate("Monday") ?? Tuesday.Validate("Tuesday") ??
         Wednesday.Validate("Wednesday") ?? Thursday.Validate("Thursday") ??
         Friday.Validate("Friday") ?? Saturday.Validate("Saturday") ??
         Sunday.Validate("Sunday");
 }

 public class ScheduleVersion
 {
     public DateOnly? EffectiveFrom { get; set; }
     public DateOnly? ValidUntil { get; set; }
     public ScheduleTimes Times { get; set; } = new();
 }