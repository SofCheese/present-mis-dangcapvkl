$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$brainScratch = 'C:\Users\admin\.gemini\antigravity\brain\577f944c-2594-4b60-986f-01cdc598b8d0\scratch'
$projRoot = 'C:\Users\admin\.gemini\antigravity\scratch\mis-chapter1-presentation'
$srcDir = Join-Path $projRoot 'src'
$optDir = Join-Path $projRoot 'opt_img'
New-Item -ItemType Directory -Force -Path $srcDir, $optDir | Out-Null

# 1. JPEG encoder helper
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1

function Save-OptimizedJpeg {
    param(
        [string]$InputPath,
        [string]$OutputPath,
        [int]$MaxEdge = 1280,
        [long]$Quality = 80
    )
    $img = [System.Drawing.Image]::FromFile($InputPath)
    try {
        $w = $img.Width
        $h = $img.Height
        $scale = 1.0
        $longest = [Math]::Max($w, $h)
        if ($longest -gt $MaxEdge) {
            $scale = $MaxEdge / [double]$longest
        }
        $nw = [Math]::Max(1, [int][Math]::Round($w * $scale))
        $nh = [Math]::Max(1, [int][Math]::Round($h * $scale))

        $bmp = New-Object System.Drawing.Bitmap($nw, $nh)
        $bmp.SetResolution(96, 96)
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
            $g.Clear([System.Drawing.Color]::FromArgb(8, 9, 10))
            $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
            $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
            $g.DrawImage($img, 0, 0, $nw, $nh)
        } finally {
            $g.Dispose()
        }

        $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $Quality)
        $bmp.Save($OutputPath, $jpegCodec, $ep)
        $bmp.Dispose()
        $ep.Dispose()

        $bytes = [System.IO.File]::ReadAllBytes($OutputPath)
        return @{
            w = $nw
            h = $nh
            size = $bytes.Length
            dataUri = 'data:image/jpeg;base64,' + [Convert]::ToBase64String($bytes)
        }
    } finally {
        $img.Dispose()
    }
}

$imgSpecs = @(
    @{ key = 'pcl';      file = 'pcl2.jpg';     max = 1280; q = 80; credit = 'Photo: Fons Heijnsbroek (CC0, Wikimedia Commons)' },
    @{ key = 'dc';       file = 'dc.jpg';       max = 1280; q = 78; credit = 'Photo: Christopher Bowns (CC BY-SA 2.0, Wikimedia Commons)' },
    @{ key = 'ipad';     file = 'ipad.jpg';     max = 1200; q = 80; credit = 'Photo: Maurizio Pesce (CC BY 2.0, Wikimedia Commons)' },
    @{ key = 'rail';     file = 'rail.jpg';     max = 1200; q = 78; credit = 'Photo: The Departmentals Lad (CC BY 4.0, Wikimedia Commons)' },
    @{ key = 'ba';       file = 'ba.jpg';       max = 1200; q = 80; credit = 'Photo: Beata May (CC BY-SA 3.0, Wikimedia Commons)' },
    @{ key = 'globe';    file = 'globe.jpg';    max = 960;  q = 80; credit = 'Behaim Erdapfel (1492) · CC BY-SA 4.0, Wikimedia Commons' },
    @{ key = 'friedman'; file = 'friedman.jpg'; max = 900;  q = 80; credit = 'Photo: Charles Haynes (CC BY-SA 2.0, Wikimedia Commons)' },
    @{ key = 'port';     file = 'port.jpg';     max = 1280; q = 78; credit = 'Photo: Acstar (CC0, Wikimedia Commons)' },
    @{ key = 'night';    file = 'night.png';    max = 1280; q = 76; credit = 'Visual: NASA Scientific Visualization Studio (Public Domain)' },
    @{ key = 'db';       file = 'db4.jpg';      max = 1100; q = 80; credit = 'Photo: Markus Bernet (CC BY-SA 2.5, Wikimedia Commons)' }
)

$assets = [ordered]@{}
$totalBytes = 0

foreach ($sp in $imgSpecs) {
    $inPath = Join-Path (Join-Path $brainScratch 'img') $sp.file
    $outPath = Join-Path $optDir ($sp.key + '.jpg')
    $res = Save-OptimizedJpeg -InputPath $inPath -OutputPath $outPath -MaxEdge $sp.max -Quality $sp.q
    $totalBytes += $res.size
    $assets[$sp.key] = [ordered]@{
        dataUri = $res.dataUri
        credit  = $sp.credit
        w       = $res.w
        h       = $res.h
    }
    Write-Host ("{0,-10} {1}x{2}  {3,7:N1} KB" -f $sp.key, $res.w, $res.h, ($res.size / 1KB))
}

# SVG logo: Netflix
$netflixPath = Join-Path (Join-Path $brainScratch 'img') 'netflix.svg'
$netflixBytes = [System.IO.File]::ReadAllBytes($netflixPath)
$assets['netflix'] = [ordered]@{
    dataUri = 'data:image/svg+xml;base64,' + [Convert]::ToBase64String($netflixBytes)
    credit  = 'Logo: Netflix Inc. (Public Domain wordmark, Wikimedia Commons)'
    w       = 1024
    h       = 277
}
$totalBytes += $netflixBytes.Length
Write-Host ("{0,-10} SVG       {1,7:N1} KB" -f 'netflix', ($netflixBytes.Length / 1KB))
Write-Host ("TOTAL optimized media: {0:N1} KB" -f ($totalBytes / 1KB))

$assetsJson = $assets | ConvertTo-Json -Depth 5 -Compress
[System.IO.File]::WriteAllText((Join-Path $srcDir 'assets.json'), $assetsJson, (New-Object System.Text.UTF8Encoding($false)))

# 2. Encode WOFF2 fonts into src/fonts.css
$fontDefs = @(
    @{ file = 'chakra500.woff2'; family = 'Chakra Petch';   weight = '500' },
    @{ file = 'chakra600.woff2'; family = 'Chakra Petch';   weight = '600' },
    @{ file = 'chakra700.woff2'; family = 'Chakra Petch';   weight = '700' },
    @{ file = 'exo2.woff2';      family = 'Exo 2';          weight = '300 700' },
    @{ file = 'jbmono.woff2';    family = 'JetBrains Mono'; weight = '400 600' }
)

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine('/* Embedded WOFF2 Fonts — Self-contained Neon Carbon Typography */')
$fontTotal = 0
foreach ($fd in $fontDefs) {
    $fp = Join-Path (Join-Path $brainScratch 'fonts') $fd.file
    $fb = [System.IO.File]::ReadAllBytes($fp)
    $fontTotal += $fb.Length
    $b64 = [Convert]::ToBase64String($fb)
    [void]$sb.AppendLine("@font-face { font-family: '$($fd.family)'; font-style: normal; font-weight: $($fd.weight); font-display: block; src: url('data:font/woff2;base64,$b64') format('woff2'); }")
}
[System.IO.File]::WriteAllText((Join-Path $srcDir 'fonts.css'), $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
Write-Host ("TOTAL embedded fonts:  {0:N1} KB" -f ($fontTotal / 1KB))
