/*
 * RustonOS: минимальный init для проверочной initramfs.
 * Этап «только ядро»: настоящего userland и оболочки ещё нет.
 * Init монтирует служебные ФС, печатает сведения о ядре и выключает машину.
 */
#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <sys/mount.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <sys/utsname.h>
#include <unistd.h>

#define LINUX_REBOOT_MAGIC1 0xfee1dead
#define LINUX_REBOOT_MAGIC2 672274793
#define LINUX_REBOOT_CMD_POWER_OFF 0x4321fedc

static void dump_file(const char *label, const char *path)
{
    char buf[512];
    int fd = open(path, O_RDONLY);
    if (fd < 0)
        return;
    ssize_t n = read(fd, buf, sizeof(buf) - 1);
    close(fd);
    if (n > 0) {
        buf[n] = '\0';
        printf("[RustonOS] %s%s", label, buf);
    }
}

int main(void)
{
    mkdir("/proc", 0555);
    mkdir("/sys", 0555);
    mkdir("/dev", 0755);
    mount("proc", "/proc", "proc", 0, "");
    mount("sysfs", "/sys", "sysfs", 0, "");
    mount("devtmpfs", "/dev", "devtmpfs", 0, "");

    struct utsname u;
    if (uname(&u) == 0)
        printf("\n[RustonOS] init: kernel %s (%s) on %s\n",
               u.release, u.version, u.machine);
    dump_file("init: ", "/proc/version");
    dump_file("init: uptime ", "/proc/uptime");
    printf("[RustonOS] init: minimal initramfs works, powering off\n");
    fflush(stdout);
    sync();

    syscall(SYS_reboot, LINUX_REBOOT_MAGIC1, LINUX_REBOOT_MAGIC2,
            LINUX_REBOOT_CMD_POWER_OFF, NULL);
    printf("[RustonOS] init: poweroff failed: %s\n", strerror(errno));
    fflush(stdout);
    for (;;)
        pause();
    return 0;
}
