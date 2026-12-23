using KidsGameLauncher.Services;
namespace KidsGameLauncher.Models;

public record FishingSettings
{
    public FishingMode Mode { get; init; } = FishingMode.Letters;
    public FishingRoundLength Length { get; init; } = FishingRoundLength.Quick;
    public bool Challenge { get; init; }
    public bool Strikes { get; init; }
    public FishingSettings Validated() => this with {
        Mode = Enum.IsDefined(Mode) ? Mode : FishingMode.Letters,
        Length = Enum.IsDefined(Length) ? Length : FishingRoundLength.Quick
    };
}
