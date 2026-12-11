Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot "..\icons"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function New-AppIcon {
  param(
    [int]$Size,
    [string]$FileName
  )

  $bmp = New-Object System.Drawing.Bitmap $Size, $Size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $scale = $Size / 512.0

  # Background gradient
  $rect = New-Object System.Drawing.Rectangle 0, 0, $Size, $Size
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 31, 26, 22),
    [System.Drawing.Color]::FromArgb(255, 13, 12, 11),
    45
  )
  $g.FillRectangle($bgBrush, $rect)

  # 6 bronze guitar strings
  $xs = @(156, 196, 236, 276, 316, 356)
  $widths = @(10, 8.5, 7.2, 6, 5, 4)
  for ($i = 0; $i -lt 6; $i++) {
    $alpha = [int](245 - ($i * 15))
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb($alpha, 245, 158, 11), ([float]($widths[$i] * $scale)))
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $x = [float]($xs[$i] * $scale)
    $g.DrawLine($pen, $x, [float](76 * $scale), $x, [float](436 * $scale))
    $pen.Dispose()
  }

  # Guitar pick path
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pts = @(
    (New-Object System.Drawing.PointF([float](256 * $scale), [float](124 * $scale))),
    (New-Object System.Drawing.PointF([float](346 * $scale), [float](134 * $scale))),
    (New-Object System.Drawing.PointF([float](374 * $scale), [float](204 * $scale))),
    (New-Object System.Drawing.PointF([float](340 * $scale), [float](310 * $scale))),
    (New-Object System.Drawing.PointF([float](256 * $scale), [float](392 * $scale))),
    (New-Object System.Drawing.PointF([float](172 * $scale), [float](310 * $scale))),
    (New-Object System.Drawing.PointF([float](138 * $scale), [float](204 * $scale))),
    (New-Object System.Drawing.PointF([float](166 * $scale), [float](134 * $scale)))
  )
  $path.AddClosedCurve($pts, 0.52)

  $pickFill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(215, 23, 20, 17))
  $g.FillPath($pickFill, $path)

  $pickPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 245, 158, 11), ([float](14 * $scale)))
  $g.DrawPath($pickPen, $path)

  # 4 colored guitar indicator dots
  $dots = @(
    @{ x = 212; y = 214; c = [System.Drawing.Color]::FromArgb(255, 245, 158, 11) },
    @{ x = 256; y = 214; c = [System.Drawing.Color]::FromArgb(255, 239, 68, 68) },
    @{ x = 300; y = 214; c = [System.Drawing.Color]::FromArgb(255, 16, 185, 129) },
    @{ x = 256; y = 268; c = [System.Drawing.Color]::FromArgb(255, 56, 189, 248) }
  )
  $r = 16 * $scale
  foreach ($d in $dots) {
    $b = New-Object System.Drawing.SolidBrush($d.c)
    $g.FillEllipse($b, [float]($d.x * $scale - $r), [float]($d.y * $scale - $r), [float]($r * 2), [float]($r * 2))
    $b.Dispose()
  }

  $outPath = Join-Path $outDir $FileName
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)

  $pickPen.Dispose()
  $pickFill.Dispose()
  $path.Dispose()
  $bgBrush.Dispose()
  $g.Dispose()
  $bmp.Dispose()
}

New-AppIcon -Size 180 -FileName "apple-touch-icon.png"
New-AppIcon -Size 192 -FileName "icon-192.png"
New-AppIcon -Size 512 -FileName "icon-512.png"
Write-Output "Generated PNG app icons in $outDir"
