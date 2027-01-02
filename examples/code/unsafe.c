#include <stdio.h>
#include <string.h>
#include <stdlib.h>

/* Intentional findings fixture for spec 026 (C/C++ source scanning).
   Scanning this file is expected to exit 1. */
int main(void) {
    char buf[64];
    gets(buf);                            /* no-gets */
    strcpy(buf, "hello");                 /* no-unsafe-str-fn */
    sprintf(buf, "%s", "world");         /* no-unsafe-str-fn */
    system("ls -la");                      /* no-system-popen */
    popen("id", "r");                     /* no-system-popen */
    execlp("ls", "ls", (char *)0);        /* no-exec-family */
    return 0;
}
