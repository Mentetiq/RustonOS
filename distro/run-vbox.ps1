#Requires -Version 5.1
<#
.SYNOPSIS
  Запускает alpha-образ RustonOS в Oracle VirtualBox.
.DESCRIPTION
  Использует distro\out\rustonos-alpha.vdi (артефакт rustonos-distro из CI или
  собранный distro/build.sh). Если образа ещё нет, но есть qcow2 + qemu-img,
  скрипт попробует сконвертировать его в VDI.
  Виртуальная машина: BIOS, 2048 МБ RAM, 2 CPU, VMSVGA, диск SATA/AHCI.
  Ядро RustonOS содержит virtio-blk, AHCI/SATA и vmwgfx, а root монтируется по UUID.
.EXAMPLE
  .\distro\run-vbox.ps1
  .\distro\run-vbox.ps1 -MemoryMB 4096 -Cpus 4
#>
param(
  [string]$Name = "RustonOS-alpha",
  [int]$MemoryMB = 2048,
  [int]$Cpus = 2,
  [switch]$Recreate
)
$ErrorActionPreference = "Stop"

$vbox = (Get-Command VBoxManage -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
if (-not $vbox) {
  foreach ($cand in @(
    "$env:ProgramFiles\Oracle\VirtualBox\VBoxManage.exe",
    "${env:ProgramFiles(x86)}\Oracle\VirtualBox\VBoxManage.exe"
  )) {
    if (Test-Path $cand) { $vbox = $cand; break }
  }
}
if (-not $vbox) {
  Write-Host "Не найден VBoxManage. Установите Oracle VirtualBox с https://www.virtualbox.org/wiki/Downloads"
  exit 1
}

$out = Join-Path $PSScriptRoot "out"
$vdi = Join-Path $out "rustonos-alpha.vdi"
$qcow2 = Join-Path $out "rustonos-alpha.qcow2"
if (-not (Test-Path $vdi)) {
  if (Test-Path $qcow2) {
    $qemuImg = Get-Command qemu-img -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source
    if (-not $qemuImg) {
      $qemu = Join-Path $env:LOCALAPPDATA "tools\qemu\qemu-img.exe"
      if (Test-Path $qemu) { $qemuImg = $qemu }
    }
    if ($qemuImg) {
      $raw = Join-Path $env:TEMP "rustonos-alpha.raw"
      Write-Host "Конвертирую qcow2 -> raw -> VDI..."
      & $qemuImg convert -f qcow2 -O raw $qcow2 $raw
      & $vbox convertfromraw $raw $vdi --format VDI
      Remove-Item $raw -ErrorAction SilentlyContinue
    } else {
      Write-Host "Нет $vdi. Скачайте артефакт rustonos-distro (rustonos-alpha.vdi) из GitHub Actions"
      Write-Host "или установите qemu-tools (qemu-img) для конвертации из $qcow2."
      exit 1
    }
  } else {
    Write-Host "Образ не найден: $vdi"
    Write-Host "Скачайте артефакт rustonos-distro или соберите distro/build.sh."
    exit 1
  }
}

$info = & $vbox showvminfo $Name --machinereadable 2>$null
if ($LASTEXITCODE -eq 0) {
  if ($Recreate) {
    $state = (& $vbox showvminfo $Name --machinereadable | Select-String '^VMState=').ToString()
    if ($state -notmatch 'poweroff|aborted') { & $vbox controlvm $Name poweroff }
    & $vbox unregistervm $Name --delete
  } else {
    Write-Host "Запускаю существующую VM $Name..."
    & $vbox startvm $Name --type gui
    exit $LASTEXITCODE
  }
}

Write-Host "Создаю VM $Name (RAM=$MemoryMB МБ, CPU=$Cpus, VMSVGA, SATA)..."
& $vbox createvm --name $Name --ostype Debian_64 --register | Out-Null
& $vbox modifyvm $Name `
  --memory $MemoryMB --cpus $Cpus --vram 64 `
  --graphicscontroller vmsvga --accelerate3d off `
  --boot1 disk --boot2 none --boot3 none --boot4 none `
  --nic1 nat --mouse ps2 --keyboard ps2 --ioapic on --pae on --rtcuseutc on
& $vbox storagectl $Name --name SATA --add sata --controller IntelAhci --portcount 1 --bootable on
& $vbox storageattach $Name --storagectl SATA --port 0 --device 0 --type hdd --medium $vdi

Write-Host "Запускаю $Name..."
& $vbox startvm $Name --type gui
exit $LASTEXITCODE
