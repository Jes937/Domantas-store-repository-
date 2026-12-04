using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;
using Security.Services.Security;

namespace Service;

public class UserService
{
    private readonly UserDataBase _db;
    private readonly Argon2PasswordHasher _passwordHasher;

    public UserService(UserDataBase db, Argon2PasswordHasher passwordHasher)
    {
        _db = db;
        _passwordHasher = passwordHasher;
    }

    public async Task<UserSummary> CreateuserAsync(
        string username,
        string password,
        string email,
        Roles role,
        //Idea of what we could at as a security feature
        //string passwordQuestion,
        //string passwordAnswer,
        CancellationToken ct = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(username);
        ArgumentException.ThrowIfNullOrWhiteSpace(password);

        //Everyone has a working email at Business Esbjerg
        ArgumentException.ThrowIfNullOrEmpty(email);
        email = email.Trim().ToLowerInvariant();
        const string domain = "@businessesbjerg.com";
        if (!email.EndsWith(domain) || email.Length <= domain.Length)
            throw  new ArgumentException("The email must end with @businessesbjerg.com");

        if (await _db.GetTable<UserDB>().AnyAsync(x => x.Email == email, ct))
            throw new InvalidOperationException("A user with this email already exists");

        //Password length can be made longer if necesarry
        if (password.Length < 8)
            throw new ArgumentException("Password must be at least 8 characters long");

        if (await _db.GetTable<UserDB>().AnyAsync(x => x.UserName == username, ct))
            throw new InvalidOperationException("User with the same username already exists");

        if (role != Roles.Employee &&
            await _db.GetTable<UserDB>().AnyAsync(x => x.Role == role && x.IsActive, ct))
            throw new InvalidOperationException($"There is already an active {role} account");

        var user = new UserDB
        {
            UserId = Guid.NewGuid().ToString(),
            UserName = username,
            Email = email,
            Password = _passwordHasher.HashAndSaltPassword(password),
            Role =  role,
            IsActive = true,
            StartDate = DateOnly.FromDateTime(DateTime.Today)
        };

        await _db.InsertAsync(user, token: ct);
        return ToSummary(user);
    }


    public async Task<UserSummary?> GetUserAsync(
        string UserId,
        CancellationToken ct = default)
    {
        var user = await _db.GetTable<UserDB>()
            .FirstOrDefaultAsync(x => x.UserId == UserId, ct);

        return user is null ? null : ToSummary(user);
    }

    public async Task<bool> UpdateUserAsync(
        string userId,
        string userName,
        Roles role,
        CancellationToken ct = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(userName);


        if (role != Roles.Employee &&
            await _db.GetTable<UserDB>().AnyAsync(x => x.Role == role && x.IsActive && x.UserId != userId, ct))
            throw new InvalidOperationException($"There is already an active {role} account");

        var updated = await _db.GetTable<UserDB>()
            .Where(x => x.UserId == userId)
            .Set(x => x.UserName, userName)
            .Set(x => x.Role, role)
            .UpdateAsync(ct);

        return updated > 0;
    }

    public async Task<bool> DeleteUserAsync(
        string userId,
        CancellationToken ct = default)
    {
        var updated = await _db.GetTable<UserDB>()
            .Where(x => x.UserId == userId && x.IsActive)
            .Set(x => x.IsActive, false)
            .Set(x => x.EndDate, DateOnly.FromDateTime(DateTime.Today))
            .UpdateAsync(ct);

        return updated > 0;
    }

    public async Task<bool> ActivateUserAsync(
        string userId,
        CancellationToken ct = default)
    {
        var user = await _db.GetTable<UserDB>()
            .FirstOrDefaultAsync(x => x.UserId == userId, ct);

        if (user is null || user.IsActive)
            return false;


        if (user.Role != Roles.Employee &&
            await _db.GetTable<UserDB>().AnyAsync(x => x.Role == user.Role && x.IsActive, ct))
            throw new InvalidOperationException($"There is already an active {user.Role} account");

        var updated = await _db.GetTable<UserDB>()
            .Where(x => x.UserId == userId && !x.IsActive)
            .Set(x => x.IsActive, true)
            .Set(x => x.EndDate, (DateOnly?)null)
            .UpdateAsync(ct);

        return updated > 0;
    }

    public async Task<List<UserSummary>> GetAllUsersAsync(
        CancellationToken ct = default)
    {
        var users = await _db.GetTable<UserDB>().ToListAsync(ct);
        return users.Select(ToSummary).ToList();
    }

    private static UserSummary ToSummary(UserDB user)
    {
        return new UserSummary(user);
    }
}