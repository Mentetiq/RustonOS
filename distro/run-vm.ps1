#Requires -Version 5.1
<#
.SYNOPSIS
  Запускает alpha-образ RustonOS в QEMU с окном (SDL).
.DESCRIPTION
  По умолчанию пробует аппаратное ускорение WHPX; если оно недоступно
  (на этой машине Hypervisor Platform выключен), автоматически переходит
  на программную эмуляцию TCG. В TCG загрузка до рабочего стола занимает
  ~2,5–4 минуты, в WHPX/KVM — секунды.

  Мышь: кликните внутрь окна, чтобы захватить курсор; Ctrl+Alt+G — освободить.
  Полный экран: Ctrl+Alt+F. Закрыть окно QEMU — выключить виртуалку.

.EXAMPLE
  .\distro\run-vm.ps1
  .\distro\run-vm.ps1 -Tcg -MemoryMB 4096 -Cpus 4
#>
param(
  [switch]$Tcg,
  [int]$MemoryMB = 3072,
  [int]$Cpus = 2
)
$ErrorActionPreference = "Stop"

$qemuDir = Join-Path $env:LOCALAPPDATA "tools\qemu"
$qemu = if ($env:QEMU_EXE) { $env:QEMU_EXE } else { Join-Path $qemuDir "qemu-system-x86_64.exe" }
$disk = Join-Path $PSScriptRoot "out\rustonos-alpha.qcow2"

if (!(Test-Path $qemu)) {
  Write-Host "QEMU не найден: $qemu"
  Write-Host "Скачайте QEMU для Windows (https://qemu.weilnetz.de/) и распакуйте в $qemuDir"
  Write-Host "или укажите путь в переменной QEMU_EXE."
  exit 1
}
if (!(Test-Path $disk)) {
  Write-Host "Образ не найден: $disk"
  Write-Host "Скачайте артефакт rustonos-distro (файл rustonos-alpha.qcow2) из workflow Distro в GitHub Actions"
  Write-Host "и положите его в distro\out\, либо соберите образ через distro/build.sh."
  exit 1
}

$common = @(
  "-m", "$MemoryMB",
  "-smp", "$Cpus",
  "-vga", "std",
  "-display", "sdl",
  "-name", "RustonOS alpha",
  "-drive", "file=$disk,format=qcow2,if=virtio",
  "-netdev", "user,id=n0",
  "-device", "virtio-net-pci,netdev=n0"
)

function Start-RustonVM([string]$accel) {
  Write-Host "Запуск QEMU: accel=$accel, RAM=$MemoryMB МБ, CPU=$Cpus"
  $sw = [Diagnostics.Stopwatch]::StartNew()
  & $qemu "-accel" $accel @common
  $code = $LASTEXITCODE
  $sw.Stop()
  return @{ Code = $code; Seconds = $sw.Elapsed.TotalSeconds }
}

if (-not $Tcg) {
  Write-Host "Пробую WHPX (аппаратное ускорение)..."
  $r = Start-RustonVM "whpx"
  if ($r.Code -eq 0 -or $r.Seconds -gt 25) { exit $r.Code }
  Write-Host "WHPX недоступен на этой машине — перехожу на программную эмуляцию TCG."
  Write-Host "Загрузка займёт 2–4 минуты, окно QEMU откроется сразу и покажет загрузку."
}

Start-RustonVM "tcg,thread=multi" | Out-Null
exit 0
