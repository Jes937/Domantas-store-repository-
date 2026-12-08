using LinqToDB;

namespace Infrastructure;

public class Seeder
{
    public static void Seed(UserDataBase db)
    {
            db.CreateTable<UserDB>(tableOptions: TableOptions.CreateIfNotExists);
            db.CreateTable<AuditLogDB>(tableOptions: TableOptions.CreateIfNotExists);
            db.CreateTable<HolidayRequestDB>(tableOptions: TableOptions.CreateIfNotExists);
            db.CreateTable<LedgerEntriesDB>(tableOptions: TableOptions.CreateIfNotExists);  
            db.CreateTable<DatesDB>(tableOptions: TableOptions.CreateIfNotExists);
            db.CreateTable<HolidaysDB>(tableOptions: TableOptions.CreateIfNotExists);
            db.CreateTable<TransferRequestDB>(tableOptions: TableOptions.CreateIfNotExists);
            db.CreateTable<RuleParameterDB>(tableOptions: TableOptions.CreateIfNotExists);
            db.CreateTable<HolidayObstacleDB>(tableOptions: TableOptions.CreateIfNotExists);
    }
}