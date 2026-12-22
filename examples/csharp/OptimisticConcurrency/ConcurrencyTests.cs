using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace OptimisticConcurrency;

/// <summary>
/// Two editors load task 42, both rename it, and save one after the other.
/// Each DbContext is a separate "user"; they share one in-memory SQLite database.
/// </summary>
public sealed class ConcurrencyTests : IDisposable
{
    private readonly SqliteConnection _conn = new("DataSource=:memory:");

    public ConcurrencyTests()
    {
        _conn.Open();
        using var db = New<TaskDb>();
        db.Database.EnsureCreated();
        db.Tasks.Add(new TaskItem { Id = 42, Title = "Review checkout", Version = 0 });
        db.SaveChanges();
    }

    public void Dispose() => _conn.Dispose();

    private T New<T>() where T : DbContext =>
        (T)Activator.CreateInstance(typeof(T), new DbContextOptionsBuilder<T>().UseSqlite(_conn).Options)!;

    private string StoredTitle()
    {
        using var db = New<TaskDb>();
        return db.Tasks.AsNoTracking().Single(t => t.Id == 42).Title;
    }

    // #region tests
    [Fact]
    public async Task WithoutTokenTheSecondSaveSilentlyOverwrites()
    {
        using var may = New<LooseTaskDb>();
        using var non = New<LooseTaskDb>();
        var mine = await may.Tasks.SingleAsync(t => t.Id == 42);
        var theirs = await non.Tasks.SingleAsync(t => t.Id == 42);

        Assert.Equal(SaveResult.Saved, await TaskEdits.RenameAsync(may, mine, "Review checkout v2"));
        Assert.Equal(SaveResult.Saved, await TaskEdits.RenameAsync(non, theirs, "Ship release"));

        Assert.Equal("Ship release", StoredTitle()); // May's edit is lost, and nobody was told
    }

    [Fact]
    public async Task WithTokenTheSecondSaveIsAConflict()
    {
        using var may = New<TaskDb>();
        using var non = New<TaskDb>();
        var mine = await may.Tasks.SingleAsync(t => t.Id == 42);
        var theirs = await non.Tasks.SingleAsync(t => t.Id == 42);

        Assert.Equal(SaveResult.Saved, await TaskEdits.RenameAsync(may, mine, "Review checkout v2"));
        Assert.Equal(SaveResult.Conflict, await TaskEdits.RenameAsync(non, theirs, "Ship release"));

        Assert.Equal("Review checkout v2", StoredTitle()); // the first save survives
    }
    // #endregion

    [Fact]
    public async Task AfterReloadTheSecondEditorCanRetryOnPurpose()
    {
        using var may = New<TaskDb>();
        using var non = New<TaskDb>();
        var mine = await may.Tasks.SingleAsync(t => t.Id == 42);
        var theirs = await non.Tasks.SingleAsync(t => t.Id == 42);
        await TaskEdits.RenameAsync(may, mine, "Review checkout v2");
        Assert.Equal(SaveResult.Conflict, await TaskEdits.RenameAsync(non, theirs, "Ship release"));

        // Show Non the current title, then let them decide again.
        await non.Entry(theirs).ReloadAsync();
        Assert.Equal("Review checkout v2", theirs.Title);
        Assert.Equal(SaveResult.Saved, await TaskEdits.RenameAsync(non, theirs, "Ship release"));
        Assert.Equal("Ship release", StoredTitle());
    }
}
