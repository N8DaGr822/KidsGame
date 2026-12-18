param([Parameter(Mandatory)][string]$WordNetRoot)
$ErrorActionPreference='Stop'
$repo=Split-Path -Parent $PSScriptRoot
$dict=Join-Path $WordNetRoot 'dict'
$scrabble=[IO.File]::ReadAllText((Join-Path $repo 'Services/ScrabbleRules.cs'))
$raw=[regex]::Match($scrabble,'(?s)private const string WordText = """(.*?)""";').Groups[1].Value
if(!$raw){throw 'No family-curated word list found'}
$extra='ACORN ALBATROSS ALLIGATOR ALMOND ALPACA ANCHOR ANTELOPE BADGER BANDAGE BEETLE BISON BLACKBIRD BLUEBERRY BUTTERFLY CAMPFIRE CANYON CAREFULLY CHEETAH CHIPMUNK CINNAMON COYOTE CROCODILE DOLPHIN DRAGONFLY ELEPHANT FIREFLY FRONTIER GAZELLE GIRAFFE GOBLIN GRASSHOPPER HEDGEHOG HUMMINGBIRD IGUANA JACKAL JELLYFISH JELLY LEMONADE LEMUR LIGHTHOUSE LOBSTER MANGO MERMAID MONGOOSE MOSQUITO NARWHAL NIGHTINGALE OSTRICH OTTER PANTHER PAPAYA PELICAN PLATYPUS PORCUPINE POSSUM PUMPKIN QUICKLY QUIETLY RAINBOW RATTLESNAKE REINDEER SEAWEED SEAHORSE SKYLINE SQUIRREL STARFISH STRAWBERRY SUNFLOWER TANGERINE TARANTULA TORTOISE TRIANGLE TROMBONE TRUMPET VULTURE WATERFALL WOODPECKER ARMADILLO AARDVARK SANDCASTLE SWIFTLY BOLDLY CALMLY NEATLY GENTLY BRIGHTLY SLOWLY HAPPY HAPPIER HAPPIEST HOPPED JUMPED JUMPING DANCING LISTENED LEARNED SPLASHED SWIMMING RUNNING PLAYING WALKED WALKING BUILDS BUILDING FREEZING COLDEST TALLEST SMALLEST SHINIER CLEVER CUTEST STRONGEST LARGER LARGEST SLIPPERY BOUNCY WOBBLY SILENT QUIETER FORD ABBEY ARCHWAY AQUEDUCT BOARDWALK BREAKWATER CAUSEWAY CULVERT DOCKYARD DRAWBRIDGE DUNGEON FERRY FOOTPATH FOOTBRIDGE GANGWAY GATEHOUSE HEADLAND HEDGE HILLTOP HOMESTEAD HUTCH INLET JETTY KEEP KNOLL LANDMARK LOOKOUT LOWLAND MARSHLAND MOAT MONOLITH PALISADE PARAPET PASTURE PAVILION PIER QUAYSIDE RAMPART RIDGELINE RIVULET RUIN SANDDUNE SCAFFOLD SEAWALL SHIPYARD SPILLWAY STOCKADE SUMMIT TRESTLE TRIBUTARY TUNNEL VIADUCT WATCHTOWER WATERWAY WAYPOINT WEIR WHARF WINDMILL WOODLAND WORKSHOP WHITTLE TINKER CARVE CHISEL TRUDGE SCAMPER SCURRY RAMBLE ROAM STROLL WANDER AMBLE WADDLE TUMBLE SLITHER SOAR GLIDE FLUTTER CANTER GALLOP PRANCE POUNCE SPRINT SHUFFLE SCUTTLE TROD TROTTED TRUDGED SCAMPERED SCURRIED ROAMED GLIDED SOARED GALLOPED POUNCED WADDLED FLUTTERED STROLLED CARVED SKETCHED SKETCH FORGED WELDED WELD HAMMERED SOLDER TIGHTEN LOOSEN WEAVE WOVE KNITTED STITCHED STIRRED SIMMERED SIMMER CHURN CHURNED STEAMED SPROUT SPROUTED BLOSSOM BLOSSOMED RIPEN RIPENED HARVESTED GLEAN FORAGE FORAGED SCAVENGE SIFT SIFTED TRICKLE TRICKLED RIPPLE RIPPLED GURGLE CASCADE CASCADED THAW THAWED FLOODED SWIRLED WHIRLED WHIRL SWIRL WHISPERED MURMUR MURMURED HUMMED CHIRPED WARBLE SQUEAKED RUSTLED RUSTLE RATTLE RATTLED RUMBLED RUMBLE VIBRATE VIBRATED POLISHED GLEAM GLEAMED GLOWING GLIMMER GLIMMERED SHIMMERED GLISTEN SPARKLED STURDY STURDIER RICKETY RAMSHACKLE CREAKY DUSTY DUSTIER MUDDY MUDDIER MISTY MISTIER DEWY BREEZY BREEZIER GUSTY STORMY FROTHY BRISK BRISKLY NIMBLE NIMBLY DEFT DEFTLY TIDILY SKILLFULLY SURELY WARILY BRAVELY BOLDLY SOFTLY SMOOTHLY SHARPLY FIRMLY LIGHTLY KEENLY NEARBY UPHILL DOWNHILL SEAWARD INLAND OUTWARD HOMEWARD UPRIVER DOWNRIVER HOLLOW HOLLOWED SHALLOW SHALLOWER STEEP STEEPER DEEPEN FRESHEN HARDEN SOFTEN TAPER TAPERED NARROWED WIDEN WIDENED'
$words=@(($raw+' '+$extra) -split '\s+' | Where-Object {$_ -cmatch '^[A-Z]{3,10}$'} | Sort-Object -Unique)
$blocks=[ordered]@{n='noun'; a='adj'; v='verb'; r='adv'}
$sets=@{}
foreach($role in $blocks.Keys){
    $set=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach($line in [IO.File]::ReadLines((Join-Path $dict ('index.'+$blocks[$role])))){
        if($line -match '^([a-z]+) '){[void]$set.Add($Matches[1])}
    }
    foreach($line in [IO.File]::ReadLines((Join-Path $dict ($blocks[$role]+'.exc')))){
        if($line -match '^([a-z]+) '){[void]$set.Add($Matches[1])}
    }
    $sets[$role]=$set
}
$items=foreach($word in $words){
    $roles=''
    foreach($role in $blocks.Keys){
        $forms=@($word)
        if($role -in 'n','v'){
            if($word -match 'IES$'){$forms+=($word -replace 'IES$','Y')}
            if($word -match 'S$'){$forms+=($word -replace 'S$','')}
            if($word -match 'ES$'){$forms+=($word -replace 'ES$','')}
        }
        if($role -eq 'v' -and $word -match '(?:ED|ING)$'){
            $stem=$word -replace '(?:ED|ING)$',''
            $forms+=@($stem,$stem+'E',($stem -replace '([BDFGLMNPRST])\1$','$1'))
            if($word -match 'IED$'){$forms+=($word -replace 'IED$','Y')}
        }
        if(@($forms | Where-Object {$sets[$role].Contains($_)}).Count){$roles+=$role}
    }
    if($roles){$word+':'+$roles}
}
# Broaden concrete vocabulary without importing the entire general-purpose dictionary.
# WordNet noun file numbers: animals, natural events, foods, natural objects,
# natural phenomena, plants and shapes. Preserve the curated roles above.
$topicIds=@('05','11','13','17','19','20','25')
$excluded='^(?:ale|ales|booze|beer|beers|brandy|cider|cock|cocks|cocktail|gin|gins|liqueur|liquor|mead|rum|sake|schnapps|sherry|tequila|vermouth|vodka|whiskey|whisky|wine|wines|yob|dyke|asshole|bitch|bitches|bong|bongs|breast|breasts|cunt|dildo|faggot|fuck|fuckers|nigger|penis|pussy|pussies|rape|rapeseed|shittah|shittim|tits|vagina|whore)$'
$sensitive='\b(?:alcoholic|obscene|offensive|pornograph\w*|profani\w*|sexual\w*|slur|vulgar\w*)\b'
$themed=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
foreach($line in [IO.File]::ReadLines((Join-Path $dict 'data.noun'))){
    if($line -cnotmatch '^\d{8} (\d{2}) n ([a-f0-9]{2}) '){continue}
    $topic=$Matches[1]; $count=[Convert]::ToInt32($Matches[2],16)
    if($topic -notin $topicIds){continue}
    $definition=$line -split '\|',2
    if($definition.Count -ne 2 -or $definition[1] -match $sensitive){continue}
    $fields=$definition[0] -split ' '
    for($i=0;$i -lt $count;$i++){
        $lemma=$fields[4+2*$i]
        # Proper names in data.noun retain capitals; accept only lowercase simple words.
        if($lemma -cmatch '^[a-z]{4,10}$' -and $lemma -notmatch $excluded){
            [void]$themed.Add($lemma.ToUpperInvariant())
        }
    }
}
$classified=[Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
foreach($entry in $items){$parts=$entry.Split(':',2); $classified.Add($parts[0],$parts[1])}
foreach($word in $themed){if(!$classified.ContainsKey($word)){$classified.Add($word,'n')}}
[string[]]$sorted=@($classified.Keys)
[Array]::Sort($sorted,[StringComparer]::Ordinal)
$items=@(foreach($word in $sorted){$word+':'+$classified[$word]})

$lines=for($i=0;$i -lt $items.Count;$i+=12){'        '+(($items | Select-Object -Skip $i -First 12) -join ' ')}
$nl=[Environment]::NewLine
$code='// Generated by scripts/Build-DefenseLexicon.ps1 from Princeton WordNet 3.0. See THIRD_PARTY/WordNet-3.0-LICENSE.txt.'+$nl+'namespace KidsGameLauncher.Services;'+$nl+$nl+'internal static class DefenseLexiconData'+$nl+'{'+$nl+'    internal const string Entries = """'+$nl+($lines -join $nl)+$nl+'        """;'+$nl+'}'+$nl
[IO.File]::WriteAllText((Join-Path $repo 'Services/DefenseLexicon.Generated.cs'),$code,[Text.UTF8Encoding]::new($false))
Copy-Item -LiteralPath (Join-Path $WordNetRoot 'LICENSE') -Destination (Join-Path $repo 'THIRD_PARTY/WordNet-3.0-LICENSE.txt')
Write-Output ("Classified "+$items.Count+" offline words. Sample: "+(($items | Where-Object {$_ -match '^(FORD|BUTTERFLY|JUMPED|CALMLY|SMOOTH|BICYCLE):'}) -join ', '))
