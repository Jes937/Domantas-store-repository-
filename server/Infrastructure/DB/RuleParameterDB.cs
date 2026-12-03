    using LinqToDB.Mapping;

    namespace Infrastructure;

    [Table("RuleParameters")]
    public sealed class RuleParameterDB
    {
        [PrimaryKey]
        public string ParameterId { get; set; } = null!;

        [Column("RuleKey"), NotNull]
        public string RuleKey { get; set; } = null!;

        [Column("Value"), NotNull]
        public decimal Value { get; set; }

        [Column("EffectiveFrom"), NotNull]
        public DateOnly EffectiveFrom { get; set; }

        [Column("CreatedAt"), NotNull]
        public DateTime CreatedAt { get; set; }

        [Column("CreatedBy"), NotNull]
        public string CreatedBy { get; set; } = null!;

        [Column("Note"), Nullable]
        public string? Note { get; set; }
    }