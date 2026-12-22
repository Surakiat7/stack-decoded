using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace OptimisticConcurrency;

public class TaskItem
{
    public int Id { get; set; }
    public string Title { get; set; } = "";

    // #region token
    // EF Core adds "AND Version = <value we read>" to every UPDATE of this row.
    // If someone else saved first, zero rows match and SaveChanges throws.
    [ConcurrencyCheck]
    public int Version { get; set; }
    // #endregion
}

/// <summary>Uses the concurrency token.</summary>
public class TaskDb(DbContextOptions options) : DbContext(options)
{
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
}

/// <summary>Same table, token switched off with the Fluent API (it overrides the attribute).</summary>
public class LooseTaskDb(DbContextOptions options) : DbContext(options)
{
    public DbSet<TaskItem> Tasks => Set<TaskItem>();

    protected override void OnModelCreating(ModelBuilder b) =>
        b.Entity<TaskItem>().Property(t => t.Version).IsConcurrencyToken(false);
}

public enum SaveResult { Saved, Conflict }

public static class TaskEdits
{
    // #region save
    /// <summary>Renames a task the caller loaded earlier. Conflict maps to HTTP 409.</summary>
    public static async Task<SaveResult> RenameAsync(DbContext db, TaskItem task, string title)
    {
        task.Title = title;
        task.Version++; // SQLite has no automatic row version, so the app bumps it
        try
        {
            await db.SaveChangesAsync();
            return SaveResult.Saved;
        }
        catch (DbUpdateConcurrencyException)
        {
            return SaveResult.Conflict;
        }
    }
    // #endregion
}
